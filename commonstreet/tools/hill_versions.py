"""Loopback-only, file-backed Hill Battle copies. Never execute game code on the server."""
import argparse
from contextlib import closing
from io import BytesIO
import json
import mimetypes
from pathlib import Path
import re
import secrets
import sqlite3
import zipfile
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
GAME = ROOT / "commonstreet" / "hilltop"
WORK = ROOT / "Hill Battle Versions"
STORE = Path.home() / ".local/share/commonstreet/hill-battle"
ID = r"[a-f0-9]{20}"
ENDPOINT = "/hilltop/versions"
DRAFTS = "/hilltop/drafts"
BUILD = "/hilltop/builds/"
TEMPLATE = """index.html game.css badge.svg light.js studio.js meadow.js pilot.js waves.js
              flock.js towers.js shots.js controls.js game.js rules.js models.html models.js
              hills.jpg meadow.jpg""".split()
SHARED = ["lib/three.min.js", "tex/grass_d.webp", "tex/hq-carpet_d.webp"]
LIMITS = dict(levels=(1, 30), seconds=(20, 60), pace=(60, 180), crowd=(50, 150),
              health=(10, 250), coins=(0, 1000), carbine=(1, 300), rifle=(0, 60),
              towers=(1, 9), scarf=(0, 4))
EXTENSIONS = {".html", ".css", ".js", ".json", ".png", ".jpg", ".webp", ".svg", ".glb",
              ".woff2", ".wav", ".mp3", ".ogg", ".bin"}


def database():
    STORE.mkdir(parents=True, exist_ok=True, mode=0o700)
    db = sqlite3.connect(STORE / "versions.sqlite")
    db.row_factory = sqlite3.Row
    db.execute("""CREATE TABLE IF NOT EXISTS copies(
      id TEXT PRIMARY KEY, owner_key TEXT, name TEXT, rules TEXT, revision INTEGER,
      published INTEGER, archive BLOB)""")
    return db


def validate(rules):
    if not isinstance(rules, dict) or rules.keys() != LIMITS.keys():
        raise ValueError("Check fields in settings.json")
    for key, (lo, hi) in LIMITS.items():
        if type(rules[key]) is not int or not lo <= rules[key] <= hi:
            raise ValueError(f"{key} must be an integer between {lo} and {hi}")
    return json.dumps(rules, sort_keys=True)


def folder(uid):
    if not re.fullmatch(ID, uid) or WORK.is_symlink() or (WORK / uid).is_symlink():
        raise ValueError("Invalid workspace")
    return WORK / uid


def pack(path):
    """Accept only explicit game files. Exclude development notes and private files."""
    manifest = path / "files.json"
    if manifest.is_symlink():
        raise ValueError("A regular files.json is required")
    names = json.loads(manifest.read_text())
    if not isinstance(names, list) or len(names) > 180 or not set(TEMPLATE + SHARED + ["settings.json"]).issubset(names):
        raise ValueError("The game manifest is incomplete")
    if len(set(names)) != len(names):
        raise ValueError("Duplicate file in files.json")
    bundle = BytesIO()
    size = 0
    with zipfile.ZipFile(bundle, "w") as archive:
        for name in names:
            if not re.fullmatch(r"(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_-]+(?:[.][A-Za-z0-9_-]+)+", name):
                raise ValueError("Use simple relative filenames")
            file = path / name
            if (file.suffix not in EXTENSIONS or file.resolve() != file or not file.is_file()
                    or file.stat().st_nlink != 1):
                raise ValueError(f"Expected a regular game file: {name}")
            size += file.stat().st_size
            if size > 32 * 1024 * 1024:
                raise ValueError("This preview supports builds up to 32 MiB")
            data = file.read_bytes()
            if name == "settings.json":
                settings = validate(json.loads(data))
            archive.writestr(name, data)
    return settings, bundle.getvalue()


def build(uid):
    path = folder(uid)
    settings, archive = pack(path)
    with closing(database()) as db, db:
        count = db.execute("UPDATE copies SET archive=?,rules=?,revision=revision+1 WHERE id=? AND published=0",
                           (archive, settings, uid)).rowcount
        if not count:
            raise ValueError("Unknown draft")
        return db.execute("SELECT revision FROM copies WHERE id=?", (uid,)).fetchone()[0]


def meta(row):
    return dict(id=row["id"], name=row["name"], rules=json.loads(row["rules"]),
                revision=row["revision"], published=bool(row["published"]))


def create(db, data):
    name = data.get("name")
    if not isinstance(name, str) or not 1 <= len(name.strip()) <= 60 or any(ord(c)<32 for c in name):
        return 400, {}
    name = name.strip()
    uid, key = secrets.token_hex(10), secrets.token_urlsafe(24)
    path = folder(uid)
    source = data.get("source")
    if source:
        row = db.execute("SELECT archive FROM copies WHERE id=?", (source,)).fetchone()
        if not row:
            return 404, {}
        with zipfile.ZipFile(BytesIO(row["archive"])) as archive:
            files = {n:archive.read(n) for n in archive.namelist()}
    else:
        files = {n:(GAME / n).read_bytes() for n in TEMPLATE}
        for name_in_game in ("index.html", "models.html", "studio.js"):
            files[name_in_game] = files[name_in_game].replace(b"../lib/", b"lib/").replace(b"../tex/", b"tex/")
        files.update({n:(GAME.parent / n).read_bytes() for n in SHARED})
        files["settings.json"] = (GAME / "settings.json").read_bytes()
    path.mkdir(mode=0o700, parents=True, exist_ok=False)
    for n, contents in files.items():
        (path / n).parent.mkdir(parents=True, exist_ok=True)
        (path / n).write_bytes(contents)
    (path / "files.json").write_text(json.dumps(list(files),indent=2)+"\n")
    (path / "AGENTS.md").write_bytes((GAME / "AGENTS.md").read_bytes())
    rules, archive = pack(path)
    db.execute("INSERT INTO copies VALUES(?,?,?,?,0,0,?)", (uid,key,name,rules,archive))
    return 201,dict(id=uid,key=key,name=name,revision=0,root=str(ROOT))


def request(method, endpoint, data):
    with closing(database()) as db, db:
        if method == "GET":
            if endpoint == ENDPOINT:
                return 200,[meta(r) for r in db.execute(
                    "SELECT id,name,rules,revision,published FROM copies WHERE published=1 ORDER BY rowid DESC")]
            uid = endpoint.rsplit("/",1)[-1]
            row = db.execute("SELECT id,name,rules,revision,published FROM copies WHERE id=?", (uid,)).fetchone()
            return (200,meta(row)) if row else (404,{})
        if not isinstance(data,dict):
            return 400,{}
        if endpoint == DRAFTS and method == "POST":
            return create(db,data)
        uid, key = data.get("id"),data.get("key")
        if not isinstance(uid,str) or not isinstance(key,str):
            return 400,{}
        published = int(endpoint==ENDPOINT and method=="DELETE")
        row = db.execute("SELECT * FROM copies WHERE id=? AND owner_key=? AND published=?",
                         (uid,key,published)).fetchone()
        if not row:
            return 404,{}
        if method=="DELETE":
            # Keep source files on disk. Only withdraw this snapshot from the server.
            db.execute("DELETE FROM copies WHERE id=?", (uid,))
            return 200,{}
        if method!="POST" or endpoint!=ENDPOINT:
            return 405,{}
        if not row["revision"] or data.get("revision")!=row["revision"]:
            return 409,{"error":"Build the draft and reload My versions before publishing."}
        release, token = secrets.token_hex(10),secrets.token_urlsafe(24)
        db.execute("INSERT INTO copies VALUES(?,?,?,?,?,1,?)",
                   (release,token,row["name"],row["rules"],row["revision"],row["archive"]))
        return 201,dict(id=release,key=token)


def asset(handler, path, host):
    match = re.fullmatch(BUILD+"("+ID+")/(.+)",path)
    if not match:
        return handler.send_error(404)
    uid, name = match.groups()
    with closing(database()) as db:
        row = db.execute("SELECT archive FROM copies WHERE id=?", (uid,)).fetchone()
    if not row:
        return handler.send_error(404)
    try:
        with zipfile.ZipFile(BytesIO(row["archive"])) as archive:
            payload = archive.read(name)
    except KeyError:
        return handler.send_error(404)
    base = f"http://{host}{BUILD}{uid}/"
    handler.send_response(200)
    handler.send_header("Content-Security-Policy",
        f"sandbox allow-scripts allow-pointer-lock; default-src 'none'; script-src {base} 'unsafe-inline'; "
        f"style-src {base} 'unsafe-inline'; img-src {base} data: blob:; media-src {base} blob:; "
        f"font-src {base}; connect-src {base}; base-uri 'none'; frame-ancestors 'self'")
    handler.send_header("Access-Control-Allow-Origin","null")
    handler.send_header("X-Content-Type-Options","nosniff")
    handler.send_header("Content-Type",mimetypes.guess_type(name)[0] or 'application/octet-stream')
    handler.send_header("Content-Length",str(len(payload)))
    handler.send_header("Cache-Control","no-store")
    handler.end_headers()
    handler.wfile.write(payload)


def handles(path):
    path=urlsplit(path).path
    return path in {ENDPOINT,DRAFTS} or path.startswith((BUILD,DRAFTS+"/"))


def handle(handler):
    host = handler.headers.get("Host")
    port = handler.server.server_port
    method = handler.command
    path = urlsplit(handler.path).path
    if host not in {f"127.0.0.1:{port}", f"localhost:{port}"}:
        return handler.send_error(403)
    if method=="GET" and path.startswith(BUILD):
        return asset(handler,path,host)
    data = None
    if method != "GET":
        if (handler.headers.get("Origin") != f"http://{host}" or
                handler.headers.get_content_type() != "application/json" or path not in {DRAFTS,ENDPOINT}):
            return handler.send_error(403)
        lengths = handler.headers.get_all("Content-Length", [])
        if ("Transfer-Encoding" in handler.headers or len(lengths) != 1 or
                not re.fullmatch(r"[0-9]{1,4}", lengths[0]) or int(lengths[0]) > 4096):
            return handler.send_error(400)
        handler.connection.settimeout(10)
        try:
            data = json.loads(handler.rfile.read(int(lengths[0])))
        except (ValueError, RecursionError):
            return handler.send_error(400)
    try:
        code, result = request(method,path,data)
    except (sqlite3.Error,OSError,ValueError,TypeError):
        return handler.send_error(400)
    raw = json.dumps(result).encode()
    handler.send_response(code)
    handler.send_header("Content-Type", "application/json")
    handler.send_header("Cache-Control", "no-store")
    handler.send_header("Content-Length", str(len(raw)))
    handler.end_headers()
    handler.wfile.write(raw)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("operation",choices=["build"])
    parser.add_argument("id")
    parser.add_argument("--port",type=int,default=8743)
    args=parser.parse_args()
    revision=build(args.id)
    print(f"Built local revision {revision}. No release created.")
    print(f"http://127.0.0.1:{args.port}/hilltop/platform/#draft/{args.id}")
