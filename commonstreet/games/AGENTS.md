# Add a game to Commonstreet

Use this guide when adding a **new game** to [Choose a game](index.html). For a player's existing copy, follow the instructions inside that copy. [Hill Battle's editing rules](../hilltop/AGENTS.md) show what the player’s agent receives.

The working example is Hill Battle. Its folder is `hilltop`, its platform lives at `/hilltop/platform/`, and its runtime lives at `/hilltop/`. The city’s original Playground still simulates publication. Use Hill Battle as the reference for real editable copies and local builds.

## Start a new task

Give a coding agent this prompt, replacing the bracketed parts.

> Add [game name] to the Commonstreet chooser using [game folder or game brief]. Read AGENTS.md, commonstreet/AGENTS.md and commonstreet/games/AGENTS.md. Use Hill Battle as the working example. Give the game its own platform, a current in-game cover, a recognizable logo and isolated local versions. Verify that an agent can change the actual code, build it, play it and publish a local snapshot that survives later edits. Check the existing games too. Leave the local chooser open and report the URLs, files and test results. Keep the website and versions local unless I explicitly request deployment.

## 1. Choose names and create the runtime

Work from the repository root. Follow the [root instructions](../../AGENTS.md) and [game instructions](../AGENTS.md). Check existing changes and sparse paths first. Pick a unique URL slug, display name and storage namespace. The right column below uses **Sky Run** as an example only.

| Purpose | Hill Battle reference | Example new game |
| --- | --- | --- |
| Game entry | [hilltop/index.html](../hilltop/index.html) | `commonstreet/sky-run/index.html` |
| Platform entry | [platform/index.html](../hilltop/platform/index.html) | `commonstreet/sky-run/platform/index.html` |
| Card link from the chooser | `../hilltop/platform/` | `../sky-run/platform/` |
| Rules for a player's agent | [hilltop/AGENTS.md](../hilltop/AGENTS.md) | `commonstreet/sky-run/AGENTS.md` |
| Source copies outside the served tree | `Hill Battle Versions/<id>/` | `Sky Run Versions/<id>/` |
| Browser keys and local data directory | `hill-battle` | `sky-run` |
| Build command implementation | [hill_versions.py](../tools/hill_versions.py) | `commonstreet/tools/sky_run_versions.py` |

Put game-specific scripts, styles and assets under the new game folder. Make the direct game playable with relative URLs, sound off, keyboard and touch controls, pause, restart and exit. Keep heavy game assets out of the chooser and platform until **Play**. Document controls and tests in the game's README.

## 2. Add the card and platform

- Add one `a.game` inside `.games` in [index.html](index.html). Follow the existing cover, caption, genre and arrow markup. Link to the platform. Preserve both existing destinations, the root redirect and incoming game or shared-version links.
- Capture a fresh **1440 × 900** frame from the running game at high quality. Export the canvas without HUD or menus. Use that frame for the card. Keep generated promotional art off the cards. Record the capture source in [README.md](README.md). Check cropping at desktop and phone widths, including the last card of an odd-sized grid.
- Use the game's character or identifying mark above its name. Follow the [Hill Battle layout](../hilltop/platform/platform.css) for **Play**, **Change it** and **My versions**, with a **Games** link back to `../../games/`.
- Reuse [site.css](site.css), [support.css](support.css) and [theme.js](theme.js). Keep **Account**, **Report a bug** and **Ask a question** visible on platform screens. Extend the feedback subject lookup in `theme.js` for the new title. Keep theme controls inside Account. Hide the footer for the entire match, including pause, and restore it on exit.

## 3. Connect the game and version library

Use [platform.js](../hilltop/platform/platform.js) as a map. Replace all game-specific paths, names, settings, message types and storage keys. There is no automatic game registry.

1. **Play.** Load the base game or the selected build in a full-window frame. Pass validated settings as Hill Battle does with `#run=` in [game.js](../hilltop/game.js) and [rules.js](../hilltop/rules.js). Keep custom builds sandboxed. Check the message source before accepting exit or resize events. Exit releases pointer capture and returns to the same library or platform.
2. **Change it.** Match `nameCopy()`. Open a name-only dialog with a suggested unique name and **Create version**. Creating a version must write an independent source copy. Use a server-generated ID for its directory. Treat the name as display text.
3. **Agent handoff.** Match `agent()`. Show **Copy prompt** immediately. Include the repo root, exact copy directory and ID, agent rules, build command, current preview port and playable draft URL. Tell the agent to ask what to change, edit only the copy, rebuild after changes, test muted and return the link and revision. The player chooses when to publish.
4. **My versions.** Persist drafts across reloads. Show the latest build number and keep Publish disabled until a successful build. Include Play, Share, Change it and the ability to duplicate or remix a copy. Keep management keys out of shared URLs, prompts and published content.
5. **Publish.** Snapshot the selected built files and settings together. Refuse stale revisions. Draft links follow later builds. Published links stay pinned. Remix starts a new folder from the selected snapshot. Unpublish withdraws the release while retaining the draft. Removing a library entry preserves source files.

## 4. Wire up local builds

Read [tools/AGENTS.md](../tools/AGENTS.md). Follow `create`, `pack`, `build`, `request` and `asset` in [hill_versions.py](../tools/hill_versions.py). Reuse the lifecycle with separate game configuration or add a dedicated handler. Register it for GET, POST and DELETE in [serve.py](../tools/serve.py) without intercepting the existing routes.

- Give the new game its own draft, release and asset endpoints, analogous to `/hilltop/drafts`, `/hilltop/versions` and `/hilltop/builds/<id>/`. Keep the server on loopback and preserve same-origin write checks and owner checks.
- List the game's actual runtime dependencies. Include any shared libraries and textures in the copy and rewrite their relative URLs. Keep the default settings, browser validation and server validation consistent. Copy the game's own editing guide into each workspace. Ignore its source-copy directory in the root `.gitignore`.
- Package only manifest-listed, bounded, regular files inside the copy. Reject broken manifests, links and escaping paths. Exclude keys, development notes and the platform itself. Keep the last working revision if a build fails. Serve edited code in the isolated browser frame and never execute it on the server.

## 5. Prove it works

Run these existing checks from the repository root, plus the new game's own tests. Adapt [the version lifecycle test](../tools/test_hill_versions.py) to exercise the new handler with temporary storage.

```sh
python3 commonstreet/tools/test_hill_versions.py
node commonstreet/hilltop/check.cjs
node commonstreet/hilltop/check-shots.cjs
python3 playground/preview.py
```

Use the [muted browser workflow](../../AGENTS.md#launching-and-inspecting-the-game) at [the local chooser](http://127.0.0.1:8743/). Test desktop and phone layouts.

- Open every card. Verify **Play**, **Sound off**, pause, exit, return to Games, and footer visibility. Confirm that the new game leaves existing saves untouched.
- Create a disposable copy through the UI. Follow its generated prompt. Change a visible code detail and a setting. Build, reload and play the draft. Verify both changes and the unchanged base game.
- Publish the test build locally. Change the draft again and rebuild. Open the published link and remix it. Both should still show the first build. Test a failed build, stale publication and unpublish. Clean up only your test entries.
- Link the new game and its rules from the relevant indexes. Follow the [repository checks](../../docs/development.md#verify-the-change). Report the local links and what you verified. A local release stays on this computer. Public deployment is a separate action.
