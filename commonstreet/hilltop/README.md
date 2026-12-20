# Hill Battle

This separate game lives under Commonstreet’s served root. It uses the local Three.js r128 engine, two existing Commonstreet surface maps and the artwork in this folder. No package install or outside service is needed.

Start the existing server with `python3 tools/serve.py` from the parent game folder. Open [Hill Battle](http://127.0.0.1:8765/hilltop/) or the [turntable](http://127.0.0.1:8765/hilltop/models.html). Run `node portable.cjs "/path/to/Hill Battle.html"` here to bundle both views into one file for a WebGL browser. The local preview server is loopback-only. For an iPhone, serve the portable file from a web server accessible to the phone and open it in Safari.

## Defend the crest

Play starts a solo run of 30 levels, each lasting 40 seconds. Survivors carry over. The first trio appears ahead and the next squads approach from all sides. Every fifth level has a crowned boss. Clear the remaining enemies at the end of level 30 to win.

- Move the mouse or trackpad to look. Click or hold to fire. Space also fires. Hold ↑ to zoom in and ↓ to zoom out. Release at any magnification from 1× to 8×. A full sweep takes 1.45 seconds. The wheel or trackpad scroll also adjusts zoom. Right-click or press Q to toggle the previous magnification, initially 4×. R switches weapons. Tap ← or → for a 4° turn. Hold to continue at 96° per second after 130 ms. Magnification reduces both the step and turning speed for precise aiming. W and S tilt it.
- Press B to open or close the store. P pauses. Escape releases captured mouse input or closes a menu. If capture is unavailable, move near the left or right edge to continue turning. Sound starts off.
- On a phone, swipe to look. Tap an enemy or hold the fire button. Tap Scope and drag the slider for continuous zoom. Use the on-screen weapon and Store controls. Landscape gives the widest field of view.
- The radar turns with the camera. The wedge shows your field of view, colored dots are enemies and blue squares are towers. Enemies head for the summit, pick routes through weak spots and may fly or dodge. Reaching the inner ring costs hill health. Damage strips colored layers, so a wounded runner can cost fewer lives.

## Store and economy

- Both guns have finite reserves. Start with 72 carbine rounds and 12 sniper rounds. Every shot costs a round, including misses. The center of the crosshair or the exact touch point must intersect an animated enemy triangle. The hills, rocks and visible towers block the shot. The carbine deals 2 damage. The slower rifle deals 10 and can pierce two more enemies along the same straight ray. Buy 36 carbine rounds for 10 coins or 8 rifle rounds for 16. If both guns are empty and you cannot afford a pack, spend 10 hill health for 12 emergency rounds while you have more than 10 health.
- Earn coins only for defeated enemies. A green runner pays 7 at level 1 and 1 at level 30. Bounties use the level and color at spawn. Health and ammo do not refill between levels.
- The store pauses the wave. Choose Towers and tap clear ground in the ring to place up to nine machines. Select a placed tower to move it, sell it for 60% of its cost including upgrades, or cycle targeting between First, Strong and Air. First prioritizes whoever is closest to the summit.
- Each design starts at rank 1. Choose one of two exclusive branches at rank 2 and continue to rank 4. Preview all 30 evolutions with the selector on the tower pages in the 3D viewer. Select the cube on the title screen to enter it.

| Tower | First path | Second path |
| --- | --- | --- |
| Sentry | Rapid volleys | Long-range heavy rounds |
| Gale | Wider wind cone | Stronger push and slowdown |
| Coil | Longer chains | Harder individual shocks |
| Pulse | Extended slow field | Area damage |
| Atlas | More simultaneous beams | Extra range and anti-air damage |

## Source and checks

- `waves.js` owns combat, spawn timing, prices, collision response, rewards and tower logic. `node check.cjs` runs seeded economy, defeat, targeting and full campaign simulations. Run `node check-shots.cjs` to verify hits against the animated geometry. The campaign simulation uses programmatic hits and cannot measure human difficulty or frame rate.
- `pilot.js`, `flock.js` and `towers.js` build the original meshes. `studio.js` batches rigid parts, manages shadows, reduces distant meshes and shades surfaces. `meadow.js` covers the hill, swaying blades and distant panorama. `game.js` handles input, rendering, effects and the shop.
- Run `node bake-light.cjs` after editing the pilot or tower meshes to regenerate `light.js`. This offline pass samples 86 directions. Keep the generated file next to the sources.
- Add `?stats` to display rendering statistics in the browser title, or `?mobile&stats` to exercise the reduced geometry and pixel budget on desktop. Both modes still use the host GPU. The slow count records two-second samples averaging under 30 fps. It excludes paused frames, initial warmup and intervals of 200 ms or more.

## Texture provenance

The built-in image generation tool produced two original texture maps for this project. They were converted to JPEG for delivery. The eight user-provided images informed the 3D art direction. All playable objects are generated meshes.

### hills.jpg

Create a high resolution panoramic PHOTO backdrop for the distant landscape of a 3D game. Super wide 3:1 aspect ratio. Looking straight out over endless undulating bright yellow green sunlit grassland in the rolling summer hills of Tuscany, distant blue-green hills layered along horizon under brilliant clear blue sky with a few small fluffy white cumulus fair-weather clouds. Horizon line exactly halfway down the image, sky occupies top 50%. Warm low sunlight from left. A few clusters of tiny dark green broadleaf trees in the far middle distance only, graceful bands of light and shade across the curves, clear dry sunny weather, luminous air, atmospheric depth. Lower third is all unobstructed smooth golden olive-green grassy meadow, descending gently away from viewer. No clutter, no foreground objects, no paths, no tall grass, no people, no buildings, no mountains, no text, no identifiable subjects. Rich natural details and immersive photorealism.

### meadow.jpg

High-resolution seamless tileable square texture for 3D graphics, an orthographic photograph looking DIRECTLY STRAIGHT DOWN at 2 square meters of a lush, dense, wild summer hillside meadow. Naturally green, yellow-green and olive meadow grass, mixed medium and fine curved blades, lovely tiny clover leaves, some delicate small yellow buttercups, and a few tiny white daisies scattered sparsely. Deep olive ambient occlusion below the dense blades. Natural muted warm colors, soft diffuse lighting. Edge to edge continuous grass on all four sides, evenly detailed and sharply focused across the entire image. Full bleed square, no horizon, no perspective, no text, no objects, no other surroundings, no bare earth.

## Local game platform

Start `python3 playground/preview.py` from the repository root and open [Choose a game](http://127.0.0.1:8743/). [Hill Battle](http://127.0.0.1:8743/hilltop/platform/) has its own library, separate from the city. **Change it** or **New** asks for just a name. **Create version** makes a real working copy under `Hill Battle Versions/<id>/` and gives you a prompt for a coding agent on this Mac. The website never starts an agent for you.

1. Give the prompt to your coding agent, then describe your change. The [editing rules](AGENTS.md) cover the files and how to build the copy.
2. The agent runs `python3 commonstreet/tools/hill_versions.py build <id> --port 8743` from the repository root. The server packages the files listed in the copy’s `files.json`. An unbuilt draft previews its initial copy. After a build, **My versions** shows the revision available for testing. Use **Play** to try it or **… → Change it** to get the prompt again.
3. **Share** on a draft follows its latest build. **Publish** saves the selected revision separately under **Published**. **Remix** starts a new source folder from that snapshot. **Unpublish** withdraws the published link without changing the draft. Removing a draft from the library keeps its source directory on disk.

The preview is local to this computer. It keeps build archives in `~/.local/share/commonstreet/hill-battle/versions.sqlite`. The browser on this origin holds the draft list and local management keys. These are browser-local controls, not an authenticated cloud account. The standalone HTML remains a separate game export. To check the build lifecycle run `python3 commonstreet/tools/test_hill_versions.py` from the repository root.
