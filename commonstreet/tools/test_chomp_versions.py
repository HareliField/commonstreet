"""Focused checks for draft isolation, immutable published files, and remixes."""
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import chomp_versions as hv


class Versions(unittest.TestCase):
    def test_lifecycle(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(hv, "WORK", Path(temp).resolve() / "copies"), patch.object(hv, "STORE", Path(temp) / "db"):
            def create(name, source=None):
                code, data = hv.request("POST", hv.DRAFTS, dict(name=name, source=source))
                self.assertEqual(code, 201)
                return data

            original = create("Test")
            uid = original["id"]
            path = hv.folder(uid)
            self.assertTrue((path / "AGENTS.md").exists())
            self.assertEqual(hv.request("POST", hv.ENDPOINT, original)[0], 409)
            self.assertNotIn("key",hv.request("GET",hv.DRAFTS+"/"+uid,None)[1])
            js = path / "game.js"
            js.write_text(js.read_text()+"\n// Version one\n")
            (path/"settings.json").write_text('{"speed":120,"dashMs":1200}')
            self.assertEqual(hv.build(uid), 1)
            original["revision"] = 1
            code, release = hv.request("POST", hv.ENDPOINT, original)
            self.assertEqual(code,201)
            js.write_text(js.read_text()+"\n// Version two\n")
            (path/"settings.json").write_text('{"speed":85,"dashMs":1900}')
            self.assertEqual(hv.build(uid),2)
            self.assertEqual(hv.request("POST", hv.ENDPOINT, original)[0],409)
            remix = create("Remix", release["id"])
            text = (hv.folder(remix["id"]) / "game.js").read_text()
            self.assertEqual(json.loads((hv.folder(remix["id"])/"settings.json").read_text())["speed"],120)
            self.assertIn("Version one",text)
            self.assertNotIn("Version two",text)
            self.assertNotIn("Version one",(hv.GAME / "game.js").read_text())
            self.assertEqual(hv.request("DELETE",hv.ENDPOINT,dict(release,key="wrong"))[0],404)
            self.assertEqual(hv.request("DELETE",hv.ENDPOINT,release)[0],200)
            self.assertEqual(hv.request("GET",hv.ENDPOINT,None)[1],[])
            config = path / "settings.json"
            config.write_text(json.dumps(dict(json.loads(config.read_text()),speed=151)))
            with self.assertRaises(ValueError):
                hv.build(uid)
            self.assertEqual(hv.request("GET",hv.DRAFTS+"/"+uid,None)[1]["revision"],2)
            (path / "files.json").write_text('["../game.js"]')
            with self.assertRaises(ValueError):
                hv.build(uid)


if __name__ == "__main__":
    unittest.main()
