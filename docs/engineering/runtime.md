# A frame in the city

[Engineering guide](README.md) / Runtime and rendering

A browser tab stalls for 400 milliseconds. How much time should pass in the city when it wakes up? Commonstreet uses that delay twice. The simulation catches up by at most 100 ms. The graphics controller sees the full 400 ms, so it can react to sustained slow frames.

## Before Play

[The game shell](../../commonstreet/index.html) loads classic scripts in order. They share bindings. A file that defines a function can refer to a later script if that function runs after setup, but an expression evaluated at load time needs its dependencies immediately. Keep that distinction in mind when moving a definition.

In [main.js](../../commonstreet/js/main.js), `boot` starts loading decorative placements, sky, scenery catalog, resident roster and motion data. `buildCityRest` seeds each block from its grid coordinates, handles authored sites and reserved roads, then fills the remaining lots by district. Every four rows it flushes geometry and yields to the browser. After street construction, physics setup, weather cover and the first render, the Play button becomes available. Detailed appearances can still arrive later.

The grid seed helps keep buildings in place across runs. Traffic choice and resident selection also use `Math.random`, so two sessions can have different occupants on the same block.

## The frame boundary

```mermaid
flowchart TD
    Frame["400 ms since last frame"] -->|"Clamp to 100 ms"| City["Two 50 ms updates"]
    Frame -->|"Full interval"| Sample["Auto quality sample"]
    City --> Bodies["Nine physics steps"]
    Bodies --> View["Updated scene and HUD"]
    View --> Draw["Render one frame"]
    Sample --> Draw
```

The diagram follows a stall during active play with Auto sampling enabled and an empty physics accumulator. The browser skips the update and render when the tab is hidden, the map is open or the controller is paused. [`loop`](../../commonstreet/js/main.js) divides a long interval into equal slices. For the 400 ms example it calls `step(0.05)` twice, then renders once. The skipped 300 ms never becomes a backlog. This trades continuity with wall time for a bounded amount of catch-up work.

[`physStep`](../../commonstreet/js/vehicles/phys.js) adds each slice to an accumulator. It advances lifts, doors and freight mechanisms before stepping the rigid-body world at 90 Hz. The first 50 ms slice yields four physics steps. The next yields five because the accumulator carries the remainder forward. A separate cap limits the accumulator to six physics intervals per call.

In [agent mode](../../commonstreet/README.md#agent-controller), the browser loop yields while paused. Each requested tick advances the same `step` function by 1/30 s. The [controller](../../commonstreet/js/agent-controller.js) draws after the command. This makes it possible to inspect changes between ticks without evaluating the automatic quality policy on the command’s wall time.

## Measure active frames

For a silent contact study launch with `agent=1&frames=1`. Press **Play**, verify **Sound off**, expand the controller and run `{"op":"help"}`. Start a reach or an interrupted gesture while paused. **Record 60 frames** draws the current pose, then advances 59 ticks of 1/30 second at the current look angle, with no movement input. Use **Save frames** to download the Motion JPEG stream. Decode at 30 Hz, for example with `ffmpeg -framerate 30 -i study.mjpeg -an -pix_fmt yuv420p study.mp4` after substituting the saved name. Resizing or exceeding 48 MiB rejects the take. The study advances the actual simulation and does not rewind it. Use a separate wall-clock run for performance. Compare the decoded count and duration against every real-time clip before grading a release.

For an on-foot comparison choose **Record move** in the same paused panel. Enter `{"op":"step","forward":0.586,"turn":0,"sprint":false}` without sending the command first. The first pose is the current one and 59 steps at 30 Hz follow the ordinary movement path. Only signed forward inputs outside the 0.12 dead zone are accepted. Turn and sprint are optional. A move study keeps the current view, including a nearby tripod. The controller checks that sound is off. The scene stays paused when recording ends. The file name includes `-move-30hz.mjpeg`. Use the clock for separate real-time measurements.

In the agent controller with `profile=1`, **Save timings** downloads the completed run locally. The JSON contains quality segments, the district, every measured interval in milliseconds, game positions in metres, stage and pass counters, plus summaries for all frames and those after four seconds of warm-up. Keep the early intervals when reporting stalls. Check `truncated` before using a file as a complete run. Starting another timed run replaces the previous in-memory sample. Verve's separate street survey uses its own **Save measurements** control.

Use [the optional meter](http://127.0.0.1:8765/index.html?profile=1) in a muted local session. Its [implementation](../../commonstreet/js/ui/frame-profile.js) keeps the last 360 active frame intervals in memory. It excludes four seconds of warmup and the interval across a pause. Graphics or drawing-buffer changes start a new sample. It includes stalls at their actual length even when simulation catches up for only 100 ms. The display reports mean frame rate, intervals longer than 33.33 ms, median, 95th percentile and worst interval, JavaScript update and render-submission times, draw calls and triangles across render passes. Submission time cannot isolate GPU work. Nothing is sent over the network. [Controlled meter test](../../commonstreet/tests/frame-profile-test.js)

The overlay is a rolling window. To measure **the entire run**, use `?profile=1&agent=1`, run `{"op":"clock","paused":false,"seconds":14}`, then use `{"op":"profile"}` after it pauses. The `all` result includes warmup. The `warm` result excludes the first four active seconds after each graphics or resolution change. A short test may have no warm sample. Check the settings list before comparing runs. `{"op":"profile","offset":0,"limit":120}` pages through the raw intervals, including the warmup flag and the previous frame's CPU and drawing counts. The page size limit is 120. The meter flags truncation at 32,768 intervals or 256 graphics changes. It measures active frame intervals in the running game. Loading before the first frame and the interval across a pause or mode switch are outside its scope.

The overlay and the exported summaries include the lowest frame rate over a continuous two-second window. The field `minimumFps2s` counts completed frames in each window and divides by two. A pause or a change of dimensions starts a separate sequence. If no sequence lasts two seconds, the result is null. A two-second window with no completed frames scores zero. Check `worst` alongside this metric because a single long frame can interrupt movement even when the average looks good.

### Comparing player and crowd costs

Use the same entrance, viewport, weather, camera, activity and input on both runs. Do not use `bench=before` for a wardrobe comparison because that also changes the texture policy. The runtime prepares the fitted player for city play even when a study parameter is supplied. The original player remains a failure fallback. District checks wait for the fit and start with all 28 street bodies. Full-city play downloads two street templates first and refines nearby actors. Check ordinary Play separately for startup.

| Independent URL parameter | Behavior |
| --- | --- |
| `fitPack=0` | Revert from the default [city subset](../../commonstreet/assets/residents/coastal-player/gameplay.bin) to the complete fabric recording. The workshop always uses the complete version. |
| `fitNormals=0` | Recompute garment normals after each intermediate write. The default completes the final shading update before leaving the fitted player tick. |
| `fitDriver=late` | Trial loading near a compatible car. An occupied seat stays on live fitting if the table arrives late. The default waits for verified steering before attaching the player. |
| `crowdCache=1` | Trial eviction in the streamed full city. Both fallback bodies, active users and pending scans stay protected. Hidden distant actors can return to a fallback and retain their intended outfit. The temporary idle allowance is 16 MiB on Mobile Auto and 48 MiB otherwise. Revisited scans have longer grace within that allowance. |
| `crowdLod=1` | Trial distance index sets on street scans 01 and 23. Full vertex streams stay allocated. Return to close view to check full detail. |
| `crowdMaps=1` | Trial single-channel roughness for eligible nonmetallic street materials after canvas resizing on WebGL2. Compressed textures keep their existing representation. |

Use `profile=1&agent=1` with a timed clock. The `wardrobe` section of the report samples current resources when requested. It lists player pack and steering bytes, resident mesh buffers, estimated texture bytes, cumulative load and release counts, and renderer counts. The texture cache's own counters are cumulative. Neither estimates nor renderer counts are total process or GPU memory. The timing summary includes `over50ms` and `over100ms`. Retain the raw frames and check the warmup and truncation flags.

After changing the expanded player recording run `node commonstreet/tools/art/pack-gameplay.cjs` from the repository root, update the expected digest in [player-wardrobe.js](../../commonstreet/js/residents/player-wardrobe.js) and verify with `--check`. City playback consumes idle, walk, run and agree. Retain both shirt layers, loop corrections, ground, eyes and skeleton data. Extend the subset before introducing another city clip. Missing or incorrect subsets fall back to the complete recording. The [index generator](../../commonstreet/tools/art/street-indices.cjs) uses the tools package's meshoptimizer dependency. After regenerating pilot indices update both digests in [street-wardrobe.js](../../commonstreet/js/residents/street-wardrobe.js) and verify with `--check`.

Run `node commonstreet/tests/player-budget-test.js`, `node commonstreet/tests/street-textures-test.js` and `node commonstreet/tests/street-budget-test.js`. To isolate memory, run one fresh process per configuration such as `node --expose-gc commonstreet/tests/street-budget-test.js commonstreet '{"cache":true}'` and repeat with `'{}'`. These tests stub texture decoding. Compare live GPU and visual behavior separately.

### Jacket motion and first-use stalls

The fitted player uses the [recorded surface](../../commonstreet/js/residents/player-wardrobe.js), then [action fitting](../../commonstreet/js/residents/player-actions.js), then the [outer hem](../../commonstreet/js/residents/player-study.js). The hem has 49 spring displacements along the lower edge, distributed over ten rows of the jacket. A 120 Hz step uses the local wind, speed, acceleration and heading. The open panels have independent ends. During handling, falling and mounting, a shaped back panel provides waistband clearance. Dismounts suppress free motion until the transfer finishes. This is a bounded approximation. It does not solve every fabric collision. The recorded driver adjusts the last five rings of each sleeve only when a new steering pose is applied. Workshop playback and other residents retain their original motion.

The city defaults to `jacket=live` and `cuffFit=1`. Use `jacket=fit` to inspect the fit without springs or `jacket=off&cuffFit=0` for the previous shape. The moving hem needs the default final normal pass. `fitNormals=0` also turns it off. `surfaceNormals=0` keeps the same final pass with Three.js arithmetic. Compare the visible outfit, steering, release from equipment, quick turns and a tab switch. Run `node commonstreet/tests/jacket-motion-test.js` for rate, reset, hand and hold checks.

[Window fittings](../../commonstreet/js/buildings/glazing.js) submit a zero-count instanced mesh in the opening render when no nearby sash is active. It prepares the real material and instance colour buffer without advancing the game. Test `warmGlass=0` to measure first use instead. In ordinary High district previews, `streetPasses=0` disables reuse of the city's reflection and sun scheduling. Dedicated review modes and the full city already have separate scheduling. Compare timing files at the same drawing-buffer size. Check the program count and first-use submission time in addition to frame rate. A long interval outside JavaScript may have other causes.

The opening preview also prepares the brake light, rear glow and existing street furniture finish with a zero draw range. Use `warmStreet=0` to skip this preparation. In an ordinary district on High, `streetCrowd=0` disables per-camera actor culling and the associated busy-frame policy. Active shadow passes without a complete combined projection retain all casters. The logical crowd and vehicle simulation continue throughout.

At exactly 1920 × 1080 the [recorder](../../commonstreet/js/ui/motion-capture.js) prefers AVC level 4.0 at 30 Hz. Add `filmRate=60` to request up to 60 Hz with AVC level 4.2 if available. The game still renders at the speed of the device. Other sizes keep their existing codec order. Verify decoded timestamps and duration, especially on fallback encoders. Use `node commonstreet/tests/motion-capture-test.js` for codec and recording limit checks.

### Streaming detailed construction

[Construction streaming](../../commonstreet/js/buildings/building-construction.js) keeps the 24 m detail radius and reevaluates it on the 8 m visual grid. Ordinary movement processes detached instance batches in short slices, with one 3 ms work budget per rendered frame even when the simulation splits a long interval. The actual detailed meshes, including their material grouping and culling ranges, replace a block's existing proxy together; pending jobs are cancelled when their block leaves the radius. Window motion and damage keep their live handles during preparation. Collision streaming remains independent. The initial Play loading screen and explicit relocation still prepare the destination synchronously.

Run `node commonstreet/tests/verve-shells-test.js` for the two authored Verve blocks, exact finished matrices and tints, cancellation, moving and broken glazing, proxy handoff and shadow/reflection culling. To compare entry stalls and the following slices on the same CPU fixture, run `CONSTRUCTION_BENCH=sync node commonstreet/tests/verve-shells-test.js` and `CONSTRUCTION_BENCH=1 node commonstreet/tests/verve-shells-test.js` in fresh processes. Each reports 35 crossings from (253.64, 304) to (253.64, 312), summary of all slice timings and the final instance count. This is isolated JavaScript work, not a live frame-rate or GPU upload measurement; the 3 ms budget is a target between work units, not a hard guarantee against allocation or system pauses. Check actual frame tails and the first detailed draw in a muted in-app preview using the timed profiler.

### Repeating a drive

The optional frame meter starts a fresh capture for a timed clock or a film. The `stages` entries report average and peak JavaScript milliseconds per frame and the mean in intervals slower than 30 fps. A step split into multiple substeps counts all of them. The few milliseconds spent submitting a render are separate from these CPU sections. A slow interval can also reflect the GPU, encoder or system scheduling.

For an encoder comparison, launch the same quiet district, sit in the same car and match the camera and weather. Use the same command in fresh runs, replacing only `clock` with `film` for the recorded run. Wait for each to finish before asking for `{"op":"profile"}`. The film limit is eight seconds. For a longer unrecorded route the clock accepts up to 60 seconds.

```json
{"op":"clock","paused":false,"seconds":6.9,"lookYaw":0,"lookPitch":0,"moves":[{"seconds":0.85},{"seconds":1.15,"forward":0.42,"turn":-0.47},{"seconds":1,"forward":0.24,"turn":0.68},{"seconds":0.84,"turn":-0.38},{"seconds":0.65,"forward":-0.36},{"seconds":0.55,"turn":0.42}]}
```

## Contact between frames

The 90 Hz [physics pass](../../commonstreet/js/vehicles/phys.js) checks relative translation across each tick for moving rigid bodies. The broad phase uses sorted extents. A narrow check casts the individual children of compound shapes, keeping open gaps intact. Cannon handles the ensuing contact. This targets motion of at least 25 mm in one tick. A rapidly rotating tip with negligible centre movement and a heightfield still rely on the native solver.

[Walking](../../commonstreet/js/game.js) uses rounded sweeps, with individual projected [fixture shapes](../../commonstreet/js/scenery/props.js) clipped to the walker's height. A [moving door](../../commonstreet/js/buildings/access.js) tests its path against occupants and nearby dynamic bodies before advancing. The [slab cases](../../commonstreet/tests/contact-stress-test.js) check both crossings and deliberate clearances. The [walking and door cases](../../commonstreet/tests/contact-motion-test.js) include a low passage and an obstructed shutter. Keep a near miss alongside a hit, since an oversized blocking box can pass a hit-only test.

## Three different lifetimes

| System | What becomes active | What happens on departure |
| --- | --- | --- |
| [Local collision](../../commonstreet/js/game.js) | `refreshPhysicalWorld` gathers terrain and ordinary building bodies within two grid cells in each direction of the player. Construction and doors have their own updates. | Changing grid cell removes bodies outside the required set. The underlying world records remain. |
| [Outdoor scenery](../../commonstreet/js/scenery/scenery.js) | About every 0.65 simulation seconds, `updateOutdoorModels` checks a 43 m radius on Low or 68 m otherwise. A fallback can stay visible while a detailed model loads. | An installed display is hidden when distant. Moving away does not evict the shared [model template](../../commonstreet/js/scenery/scenery-library.js). |
| [Resident appearances](../../commonstreet/js/residents/resident-cast.js) | Roughly every 0.15 simulation seconds, visible candidates compete for five fitted appearances, or nine on High. Selection considers explicit priority and distance with extra weight on vertical separation. | A fitted instance can be released while the named actor remains bound. The cache retains up to four unused, non-loading templates. |

For residents, 52 m is the entry threshold and 62 m is the retention threshold. A walker hovering near 52 m does not continually gain and lose a fitted model. The slot limit still applies. At most two template loads can be pending in this selector. The [Wash House](residents.md) uses a separate loader.

[ResidentAssets](../../commonstreet/js/residents/resident-assets.js) shares eligible external glTF resources. For instance, two accessors can reference different slices of one buffer. Their keys include the view range, stride and accessor details. A per-owner set avoids counting the same resource twice within one load. Disposal frees private assets and releases the owner’s keys. The pool removes a shared entry when its last reference goes away.

## Scenery memory

[Catalog loading](../../commonstreet/js/scenery/scenery-library.js) allows two new scenery decodes at a time on Low and three on other settings. Direct users of the template, such as roof tiles and trees, keep it because they use its geometry in other batches. A [temporary placement](../../commonstreet/js/scenery/scenery.js) or [shop fixture](../../commonstreet/js/buildings/interiors.js) takes a separate reference. Crossing an outer boundary releases that reference and removes its detailed mesh. An outstanding request checks that it still has the same owner before attaching. Returning before eviction reuses the existing buffers.

Unused temporary models have up to eight seconds of grace. Together they may retain 4,194,304 distinct image pixels on Low or three times that on higher levels. Free older items first. This allowance excludes permanent assets, currently visible items, buffer objects and targets for the drawing passes. At initial Low decode a temporary texture can be reduced to a longest side of 1,024 pixels for colour or 512 for other maps. This uses browser bitmap resizing if available, preserves the original files, and has a native fallback. A loaded template keeps its current resolution until it leaves the pool. Changing graphics mid-visit has no effect on its existing bitmaps.

In an agent test, compare `scenery` in `{"op":"draws"}` on the same street before leaving and after returning. Let pending loads finish and step again. `originalPixels` and `pixels` are source and retained image area in the templates currently resident. `released` counts disposed templates. `instances` counts temporary references, including pending ones. These metrics help detect a growing cache. They cannot report system RAM or GPU allocation. [Cancellation, retention, retry and return tests](../../commonstreet/tests/scenery-pool-test.js)

### Full-resolution texture cache

For an optional local cache, install Pillow and astc-encoder-py 0.1.12 in a Python environment. From the repository root run `python3 commonstreet/tools/art/texture_cache.py` and launch with `python3 commonstreet/tools/serve.py`. The [generator](../../commonstreet/tools/art/texture_cache.py) writes complete ASTC 4×4 mip chains to the ignored `commonstreet/tex/astc/` directory. Only opaque images with unchanged base dimensions and at least 38 dB peak signal-to-noise ratio in each base channel qualify. The original files remain authoritative. Rebuild after changing artwork.

The [loader](../../commonstreet/js/city-textures.js) checks the local server header, device extension, source digest and cache digest. Other servers, unsupported devices, missing entries and corrupt files use the original images. After upload the loader drops the compressed mip buffers and can fetch the same verified content again after WebGL context recovery. Keep the local server running and its cache intact while playing. The counters in `CityTextures.stats()` are cumulative loads and bytes, not current device allocation. Base character templates load in groups of five. Full-city fittings release their loans when their last local batch disappears. Permanent consumers still keep their resources.

The local cache also covers the fitted player and the coastal cast when those packages are present. On High, the full city can also use cached surface maps. The generator flips ordinary colour, normal and roughness maps before compression to preserve the [world loader’s](../../commonstreet/js/world.js) texture coordinates. Its glTF images keep their original orientation. The loader checks source and cache digests separately, and releases unclaimed surface data after city construction. The full city and compact preview share [display recovery](../../commonstreet/js/streets/compact-render.js). If WebGL can restore the context, playback waits for the texture refill, regenerates the sky lighting and reflection targets, and resumes the same visit. If restoration stalls, the player can choose to restart. The [recovery check](../../commonstreet/tests/compact-render-test.js) covers a second interruption and a delayed refill.

The full city stores the [contact light](../../commonstreet/js/environment/contact-light.js) pass in two half-float channels for visibility and depth. Its [resolution and sampling check](../../commonstreet/tests/contact-light-test.js) exercises both render paths. [Vehicle seams](../../commonstreet/js/vehicles/cargen.js) use one channel for opaque grayscale art at the original size, with the same filtering and mipmaps. Colour, alpha, livery lettering and unreadable canvases retain the original canvas path. See the [texture sharing check](../../commonstreet/tests/texture-sharing-test.js).

[Static vertex storage](../../commonstreet/js/streets/static-buffers.js) retains a lossless copy of eligible merged city attributes. A first upload or context restore reconstructs the original typed array. Three r128 keeps its reference during the upload, then the game drops the expanded copy. Index buffers, moving instances and editable models stay on their normal paths. The [buffer check](../../commonstreet/tests/static-buffers-test.js) verifies exact bytes, large spans and successive uploads. `CityBuffers.stats()` reports compressed attribute count, bytes saved before temporary reads, total expansions and currently expanded bytes.

### Visibility, suspension and walking checks

[CityView](../../commonstreet/js/city-view.js) packs only completed static normals into normalized vertex attributes. It preserves positions and UVs. Axis-aligned normals use signed bytes exactly. Other unit normals use signed shorts, with a maximum component error of 1/65534. On a shadow refresh, reject static geometry only if both the camera and sun can omit it. A second active shadow light retains the full caster list. The [full city check](../../commonstreet/tests/full-city-test.js) exercises both projections and the drawing modules.

The [street broadphase](../../commonstreet/js/vehicles/phys.js) reuses a padded set of suspension candidates within a fixed tick. The narrow query still tests each wheel in the original order. The walking query rejects ordered runs of fixed rectangles and tests moving panels separately. Compare with the full scans using `node commonstreet/tests/wheel-query-test.js` and `node commonstreet/tests/contact-motion-test.js` from the repository root.

In the full city, the foundation consists of multiple slabs around the shafts and water. The wheel query must include the first finite slab after the original ground plane is removed. The [suspension check](../../commonstreet/tests/wheel-query-test.js) compares individual results and ordering against a full scan in both layouts.

Distant metal window frames and fire escapes share a box mesh wherever all corners match. A moving sash updates its source transform before the sector repacks visible instances. The full city on High also draws the opening street in four directions behind the title so that starting a turn can reuse the programs. This preparation can extend startup. It does not advance the simulation.

Repeated opaque stock and display cases use shared geometry. [Room placement](../../commonstreet/js/buildings/access.js) registers a transform for each copy in [CityView](../../commonstreet/js/city-view.js). In Three r128 a geometry clone shares its source’s user data, so the transform is keyed by the copy itself. [The fixture test](../../commonstreet/tests/city-fixtures-test.js) checks opposed cameras, travel and return. Static batches omit unused UVs on plain untextured surfaces, keep binary UVs exactly in normalized bytes and store in-range linear vertex colours in normalized 16-bit channels.

[Uniform fitting](../../commonstreet/js/residents/chars.js) reuses the posed source surface while sampling multiple locations on the same garment. A microtask releases temporary coordinates. The [fit check](../../commonstreet/tests/uniform-surface-test.js) compares front, back, fallback and shared templates.

The regular lift gates and cabin panels share [box draws](../../commonstreet/js/city-view.js) during rendering. Their original nodes, landing contacts and individual lamps stay with the lifts. The [fixture check](../../commonstreet/tests/city-fixtures-test.js) covers simultaneous movement, a hidden cabin, and individually fitted lifts.

The full city supplies an optional integration list to the [local Cannon build](../../commonstreet/lib/cannon.js). Sleeping fixed bodies stay available to the broadphase, suspension, contact events and public world queries. A changed pose or pending bounds update includes the body on the next step. Every dynamic and kinematic body stays on the list. Run the [paired physics check](../../commonstreet/tests/compact-physics-test.js) before replacing the engine or changing the [selection rules](../../commonstreet/js/vehicles/phys.js).

The ordinary city retains the pose and tint of each folded cargo side while sharing its geometry with panels of matching length and orientation. The original sector still owns the distance and shadow limits. See [panel placement](../../commonstreet/js/world.js) and [geometry checks](../../commonstreet/tests/city-fixtures-test.js).

After 12 seconds in a hidden browser tab, the full city releases intermediate colour, depth, bloom, mirror and shadow buffers. The renderer allocates them again at the selected resolution when the view resumes. An unfocused game beside another window continues to draw. The [visibility checks](../../commonstreet/tests/compact-render-test.js) cover brief switches and interrupted graphics.

Streamed building components, grouped street fixtures and terrain tiles finish their compound bounds once, immediately before the [physics world](../../commonstreet/lib/cannon.js) publishes the new body. Simple extents are sufficient for most queries. The first precise contact or ray can materialize an individual box hull. Reserve its usual shape ID at creation to keep later IDs and contact records stable. The [comparison test](../../commonstreet/tests/compact-physics-test.js) covers lazy and eager hulls, resizing, re-entry and raycast order.

## The cost of drawing the street twice

[`capturePlanar`](../../commonstreet/js/core.js) reflects the camera across a plane and renders the scene into a texture. It hides selected objects during capture, turns off shadow updates for that pass and restores the previous render state afterward. The [wet road shader](driving.md#where-the-road-gets-its-state) samples the result.

Low disables this reflection pass. On Medium, a sufficiently small change in viewpoint can reuse the last capture for up to 75 ms of simulation time. A dry scene with no tracked water bounds in the camera frustum can skip it entirely. On WebGL2, `renderFrame` also runs a final composition pass with optional occlusion and bloom. Otherwise it renders the main view directly.

In the full city, High shares [camera checks](../../commonstreet/js/streets/verve/render-budget.js) and [visibility tests](../../commonstreet/js/city-view.js) with the street previews. Each eye has its own projection. A shadow refresh keeps offscreen casters and uses the original shadow resolution. A stationary camera can reuse a recent wet-road capture, while rapid turns and travel invalidate it. The temporary spotlight keeps its shader slot between appearances. The contact solver prepares only bodies involved in equations and retains the same 90 Hz step. Run `node commonstreet/tests/full-city-test.js` and `node commonstreet/tests/compact-physics-test.js` to check these paths.

The [Coastal Coupe mirrors](../../commonstreet/js/vehicles/road-mirrors.js) share one rear image only while the fitted driver view is active. Low, Medium and High allocate 288 × 96, 384 × 128 and 480 × 160 respectively. The renderer targets 12, 16 or 20 rear updates per second, with additional refreshes for a quick turn or relocation. Each level limits street submissions to 30, 42 or 56 and selects up to four, six or eight traffic bodies. The rear view borrows materials and transforms from existing geometry. It cannot show details omitted from this list. Test the difference at a crossing by letting another car pass and observing both its direction and apparent size over time.

On a dry street far from shore, [the reflection crop](../../commonstreet/js/streets/verve/render-budget.js) bounds the water and shoreline samples around the reflected horizon. Pixel spacing and refresh timing stay unchanged. Rain, a nearby shore or a steep camera uses the normal reflection window. The [full-city check](../../commonstreet/tests/full-city-test.js) exercises projected samples across view angles and aspect ratios.

The [stationary layer](../../commonstreet/js/streets/opaque-layer.js) keeps one full-size opaque HDR colour buffer for the main High camera. Between shadow updates, it can reuse those colours for at most 105 ms of simulation. It still draws the real depth geometry with four coverage samples, then shades people, traffic, moving parts, cutouts and transparent objects. Resolution, camera projection, local lights, materials, movement and a new shadow pass invalidate reuse. A camera move immediately returns to an ordinary draw. The layer depends on the r128 render list and framebuffer layout. Check the [layer tests](../../commonstreet/tests/street-layer-test.js), dynamic silhouettes and a visibility change when modifying those hooks.

## Test a slow frame without a slow computer

Run `node commonstreet/tests/frame-test.js`. The [test](../../commonstreet/tests/frame-test.js) substitutes a clock, controls and a render recorder around the shipped frame loop. It measures decisions, not GPU performance.

| Input to the loop | Result to look for |
| --- | --- |
| Hidden tab, open map or paused controller | No simulated time or rendered frames from the loop. |
| One 400 ms stall in play | Two 50 ms updates, one render. |
| Steady 60 Hz | Auto stays at Medium. |
| Sustained 40 ms frames | Auto first reduces the render scale to 80%, then selects Low if overload persists. |
| Sustained 60 ms frames | Auto goes directly to Low. A manual Medium selection stays put. |

After a one-second grace period, a sample needs at least 1.2 s and three frames. Three intervals over 50 ms or a mean over 1/30 s signal overload. Full-scale Medium tries 80% scale only when the mean is at most 1/24 s. The policy steps down during play. It has no automatic promotion path.

[Change to the sampling policy](https://github.com/HareliField/OpenCity/commit/91690d5385031b8ed1fa916c2af58bc7d3231b80) · [Runtime ownership map](../architecture.md#system-ownership) · [Engineering guide](README.md)
