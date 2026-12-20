# Chomp

[Game chooser](../games/index.html) · [Local platform](http://127.0.0.1:8743/chomp/platform/) · [Copy editing guide](AGENTS.md)

Run `python3 playground/preview.py` from the repository root. Open the platform and choose **Play**. The [direct game](http://127.0.0.1:8743/chomp/) also has its own Play button. Both start muted.

Steer the golden snapper with the pointer, touch, arrows or WASD. Click, double tap or press Space to dash. Press P or Escape for pause, restart and exit. M toggles sound, F requests full screen and G opens the Ocean Guide. Eat lower numbers. A tie still ends the dive. Reaching a score reveals that species on the reef. The guide remembers discoveries on the same browser origin when storage is available.

## Versions

**Change it** creates an isolated copy under `Chomp Versions/<id>/`. Use the generated prompt for the exact build command and link. **My versions** keeps local drafts and published snapshots separate. A published URL is local to this computer. Copies run in a sandbox with independent settings and no access to the base game's browser storage.

The 24 textured models, sounds and scenery are bundled in `assets.js`. The chooser and platform load only their own images until Play. The runtime and mesh collision checks are in `game.js`. Keep the shader deformation and collision projection in sync.

Run `node commonstreet/chomp/check.cjs` and `python3 commonstreet/tools/test_chomp_versions.py` from the root. For a manual check, play muted, open the guide, pause, restart, exit and play an edited draft. Verify that the base game stays unchanged.
