# ArrowStudy — Premium 3D Dragon Pet Upgrade Report (2026-12-16)

## Blender production
- **Version used:** Blender **5.0.1** (build 2025-12-16), found at
  `C:\Program Files\Blender Foundation\Blender 5.0\blender.exe`. Hardware: Intel i7-1165G7, 8 GB RAM.
- **Pipeline (all inside Blender via the reproducible script `assets/pet/blender/build_dragon.py`):**
  factory-empty scene → procedural texture generation (overlapping-scale albedo/roughness/normal
  at 1024², belly plate albedo at 512², saved under `assets/pet/blender/textures/`) → PBR materials
  (Principled BSDF: obsidian scales with normal detail, slate belly plates, translucent wing
  membrane, bone horns/teeth, dark claws, glossy eyes with emissive blue irises, metallic-blue
  dorsal spines with subtle emissive) → modelling → rigging → animation → Cycles QC renders
  (front/side/top/head) → `.blend` save → GLB export. (A texture-export bug where setting an
  Image's colorspace after writing pixels reset it to black in Blender 5 was caught by PNG
  hash checks and fixed in the script; final textures verified non-black and distinct in both
  the PNG sources and the GLB-embedded images.)
- **Modelling:** sculpt-displaced ellipsoids for body/chest/hips/skull/snout/brows/jaw; tube
  meshes (custom ring geometry with UVs) for neck, curved horns, legs, wing arms/fingers and a
  long tapering tail with club tip; custom subdivided wing membranes with scalloped trailing
  edges and sag; dorsal spines, overlapping scale plates, toes and individual claws, teeth,
  nostrils, ear fins, cheek/crown horns. 118 meshes, ~15.3k polygons total — deliberately
  mid-density for phones. QC iterations fixed inverted tube winding (inside-out normals on
  neck/limbs), oversized horns/ear-fins/iris, and a protruding mouth plate.
- **Rig:** single armature, 29 bones (hips/spine/chest/neck/head/jaw, tail1–4, wingRoot/Mid/Tip
  L/R, eyeLid L/R, legUpper/Lower/foot ×4). Weights painted procedurally per-vertex (body blends
  hips→spine→chest by position; tail/wing membranes blend along their length). One skin in GLB.
- **Animations (30 fps, sampled into GLB, cross-faded in Three.js):**
  `Idle` (120f: breathing scale, head sway, tail drift, eyelid-bone blinks ×2),
  `Attention` (90f: head/neck turns toward viewer, jaw, wing lift, blinks),
  `Happy` (120f: head bob, jaw smile, wing flaps, tail wag, hip bounce),
  `Resting` (150f: lowered hips, neck/head down, folded wings, slow breathing),
  `Excited` (90f: fast wing flaps, head up, jaw open, tail wag). Loop endpoints match.

## Deliverables
- `assets/pet/blender/arrowstudy-dragon.blend` (539 KB, editable source incl. camera/lights)
- `assets/pet/blender/build_dragon.py` (full reproducible build; `DRAGON_RENDER=1` for QC stills)
- `assets/pet/blender/textures/*.png` (4 generated PBR textures)
- `assets/pet/arrowstudy-dragon.glb` (**3,373,680 bytes ≈ 3.4 MB** with the embedded 1024²
  PBR textures, 118 meshes, 1 skin,
  10 materials, 4 embedded textures, 5 animation clips) — verified by parsing the GLB header
  and by an automated test.

## Web integration (`js/dragon-pet.js`, loaded lazily only for dragon pets)
- ES-module Three.js 0.160 via import map + GLTFLoader (RoomEnvironment PMREM for reflections);
  the existing UMD Three.js procedural pet remains untouched and is the fallback for
  non-dragon pets and for any GLB/WebGL failure (emoji fallback if that also fails).
- Cinematic lighting: warm key directional with soft shadows, blue rim, fill, ambient,
  ACES tone mapping, contact-shadow ground disc. Scale materials get a fixed 0.82 roughness
  at runtime (removes RoomEnvironment streaking); metalness damped.
- Camera: aspect-aware home framing (whole dragon incl. raised wings fits desktop and
  portrait containers), damped drag-orbit, wheel zoom, two-finger pinch, second-pointer
  handling, gentle auto-return to the home angle after 6 s idle (disabled under
  `prefers-reduced-motion`). Rendering pauses while the tab is hidden; pixel ratio capped
  (1.75 mobile / 2 desktop); shadow map 1024 on small screens, 2048 otherwise.
- State mapping preserves the existing system exactly: XP/level/stage (baby/growing/adult
  scaling), skill buttons map dance→Happy, jump/fly/victory/legendary→Excited (+sparkles/
  aura where the procedural pet showed them), study→Attention, aura→Idle+aura; evolution
  celebration plays Excited+sparkles for 3 s. Existing pet data is read-only for the viewer —
  nothing is reset or rewritten. Outfits/accessories (glasses, scarf, wizard hat, graduation
  board, astronaut helmet, school backpack, seasonal scarf) are bone-attached cosmetic groups
  that follow head/neck/spine bones and rebuild when the saved outfit/accessories change;
  they hide themselves if skeleton bone names are unavailable.

## Verification (actual behaviour, not file existence)
- Blender Cycles QC renders inspected at front/side/top/head across 5 build iterations.
- Browser (local server): demo account → Pet Companion → chose Dragon → GLB canvas mounted,
  **0 console errors**; Happy Dance skill button triggered the Happy clip (wing-raise pose
  captured); synthetic pointer drag orbited the camera to a side view; default framing shows
  the complete dragon (head, wings, tail) inside the panel. Screenshots reviewed after each fix.
- Tests: core **33/33** · tutor **1000/1000** · cloud-read safety **13/13** · upgrade **19/19**
  (new test parses the GLB animations/skins and checks blend/script/viewer wiring) · syntax OK.
- **Not verified:** accessory/outfit visuals at their unlock levels (demo account is Level 1;
  the code path runs error-free but was not screenshot-verified at Lv 2+); pinch/wheel zoom on a
  physical touch device (implemented; drag verified in-browser); physical phone rendering;
  Resting/Attention clips are in the GLB and mapped, but only Idle/Happy were visually
  confirmed in-browser.

## Honest quality notes
The dragon is a procedurally modelled, stylised-realistic creature (mid-poly, baked texture
detail), not a hand-sculpted film asset; the silhouette (horns, wings, claws, spined tail)
reads clearly as a dragon at pet-viewer size. Scale detail comes from the generated
albedo/normal maps plus geometry plates/spines. It is intentionally dark obsidian/blue to match
ArrowStudy's cosmic theme and stays readable under the viewer's lighting.

## Deployment
Branch `feat/dragon-pet` → PR → merge to `main` → GitHub Pages. SW cache `arrowstudy-v46`
(includes `js/dragon-pet.js`; the 1.5 MB GLB is runtime-cached on first pet view).
Exact SHAs and live verification are in the delivery message. No other sections
(Paper Hub, libraries, auth, sync, branding) were modified.
