/* ArrowStudy 3D Dragon Pet — Blender GLB viewer (lazy ES-module Three.js).
   Loaded only for dragon-type pets; any failure falls back to the
   procedural pet renderer in app.js. Existing pet XP/stage/outfit/accessory
   state is read through callbacks — this module never writes pet data. */
(function () {
  'use strict';
  let modPromise = null;
  function loadModules() {
    if (!modPromise) {
      modPromise = (async () => {
        const THREE = await import('three');
        const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
        const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
        return { THREE, GLTFLoader, RoomEnvironment };
      })();
    }
    return modPromise;
  }

  /* Blender-authored actions (assets/pet/blender/build_pet_animations.py):
     one dedicated clip per skill button. */
  const CLIP_FOR_MODE = {
    idle: 'Idle', dance: 'Dance', jump: 'Jump', study: 'Study',
    fly: 'Fly', sparkles: 'Sparkles', victory: 'Victory',
    aura: 'Aura', legendary: 'Legendary', evolve: 'Victory'
  };

  async function mount(el, opts) {
    if (el.__sbDragon) { try { el.__sbDragon.dispose(); } catch (e) {} el.__sbDragon = null; }
    const { THREE, GLTFLoader, RoomEnvironment } = await loadModules();
    el.innerHTML = '<div class="pet-fallback" style="font-size:2.2rem">🐉</div><p class="micro" style="text-align:center;margin:0">Summoning your dragon…</p>';
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync('assets/pet/arrowstudy-dragon.glb');
    const model = gltf.scene;

    const isMobile = Math.min(window.innerWidth || 999, window.innerHeight || 999) < 500;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.38;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.touchAction = 'none';
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    // Cinematic three-point lighting + contact shadow ground.
    const key = new THREE.DirectionalLight(0xfff2df, 2.3);
    key.position.set(3.2, 5, -2.5);
    key.castShadow = true;
    key.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
    key.shadow.camera.left = key.shadow.camera.bottom = -3.4;
    key.shadow.camera.right = key.shadow.camera.top = 3.4;
    key.shadow.camera.far = 14; key.shadow.bias = -0.0004;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x6fc3ff, 1.15); rim.position.set(-3.5, 2.6, 3.2); scene.add(rim);
    const fill = new THREE.DirectionalLight(0xbcd8ff, 0.5); fill.position.set(-2.5, 1.4, -3); scene.add(fill);
    scene.add(new THREE.AmbientLight(0x8fb8ff, 0.5));
    const ground = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40), new THREE.ShadowMaterial({ opacity: 0.28 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40),
      new THREE.MeshBasicMaterial({ color: 0x0e86c8, transparent: true, opacity: 0.10 }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = -0.001; scene.add(disc);

    // Normalize: centre on origin, ground at y=0, height fit by stage.
    const bbox = new THREE.Box3().setFromObject(model);
    const size = bbox.getSize(new THREE.Vector3());
    const centre = bbox.getCenter(new THREE.Vector3());
    const stageF = opts.stage === 'baby' ? 0.66 : opts.stage === 'adult' ? 1.0 : 0.84;
    const fit = (1.95 * stageF) / Math.max(size.y, 0.001);
    const wrap = new THREE.Group();
    model.position.set(-centre.x, -bbox.min.y, -centre.z);
    wrap.add(model); wrap.scale.setScalar(fit);
    scene.add(wrap);
    model.traverse(o => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; }
      if (o.material && o.material.isMeshStandardMaterial) {
        o.material.envMapIntensity = 0.55; // richer env reflections (quality pass)
        o.material.metalness = Math.min(0.6, (o.material.metalness || 0) * 0.7 + 0.08);
        o.material.roughness = Math.min(1, (o.material.roughness || 1) * 1.15);
        if ((o.material.name || '').includes('Scale')) {
          o.material.roughnessMap = null; o.material.roughness = 0.62; o.material.needsUpdate = true;
        }
      }
    });
    /* Skin colour (pet.skin / pet.skinCustom): tint by material name.
       Scales materials carry textures, so `color` multiplies the map;
       Belly/Spine/Wing are flat tints and take the colour directly. */
    function applySkin(pet) {
      if (!pet) return;
      const skinId = pet.skin || 'midnight';
      const SK = (window.StudyCore && StudyCore.petSkinDef) ? StudyCore.petSkinDef(skinId) : null;
      const custom = pet.skinCustom && /^#[0-9a-fA-F]{6}$/.test(pet.skinCustom) ? pet.skinCustom : '';
      const base = custom || (SK && SK.scales) || '#9db4d6';
      const dark = custom || (SK && SK.dark) || '#5a6d8f';
      const belly = custom || (SK && SK.belly) || '#d7e3f5';
      const accent = (SK && SK.accent) || '#16283f';
      const tint = (matName, hex) => {
        model.traverse(o => {
          if (o.isMesh && o.material && o.material.name === matName && o.material.color) {
            try {
              // Viewer works in linear workflow: convert sRGB hex -> linear so
              // presets render their true colour (Crimson stays red, not olive).
              if (THREE.ColorManagement && THREE.ColorManagement.setRGBColorSpace) {
                o.material.color.setStyle(hex, THREE.SRGBColorSpace);
              } else { o.material.color.set(hex); }
              o.material.needsUpdate = true;
            } catch (e) {}
          }
        });
      };
      tint('DragonScales', base);
      tint('DragonScalesDark', dark);
      tint('DragonBelly', belly);
      tint('DragonSpine', accent);
      tint('DragonWing', accent);
    }
    applySkin((opts.getState && opts.getState() || {}).pet);
    disc.scale.setScalar(Math.max(size.x, size.z) * fit * 0.40 / 2.6);
    ground.scale.copy(disc.scale);

    const height = size.y * fit;
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    const target = new THREE.Vector3(0, height * 0.48, 0);
    // Dragon faces -Z in glTF space; default view is front-right three-quarter.
    const aspect0 = (el.clientWidth || 300) / Math.max(1, el.clientHeight || 300);
    const tanHalfV = Math.tan(THREE.MathUtils.degToRad(21));
    const distV = (height * 1.18) / tanHalfV;
    const distH = (size.x * fit * 0.72) / Math.max(0.35, tanHalfV * aspect0);
    const HOME = { theta: 2.42, phi: 1.28, radius: Math.max(3.1, distV, distH) };
    const goal = { ...HOME }, cur = { ...HOME };
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Sparkles + aura (level-celebration dressing, textures stay subtle).
    const sparkGeo = new THREE.BufferGeometry(); const sp = [];
    for (let i = 0; i < 110; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.9 + Math.random() * 1.5;
      sp.push(Math.cos(a) * r, Math.random() * height * 1.25, Math.sin(a) * r);
    }
    sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    const sparkles = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0x8fe3ff, size: 0.045, transparent: true, opacity: 0.95 }));
    sparkles.visible = false; scene.add(sparkles);
    const aura = new THREE.Mesh(new THREE.SphereGeometry(height * 0.95, 28, 20),
      new THREE.MeshBasicMaterial({ color: 0x1fb6e8, transparent: true, opacity: 0.10, depthWrite: false }));
    aura.position.y = height * 0.5; aura.visible = false; scene.add(aura);

    // Animation clips from Blender.
    const mixer = new THREE.AnimationMixer(model);
    const clips = {};
    (gltf.animations || []).forEach(c => { clips[c.name.toLowerCase()] = c; });
    const pick = wants => clips[wants] || gltf.animations.find(c => c.name.toLowerCase().includes(wants));
    let current = null, currentName = '';
    function play(name, fade = 0.4) {
      const clip = pick(String(name || 'idle').toLowerCase());
      if (!clip || name === currentName) return;
      const act = mixer.clipAction(clip);
      act.reset(); act.setLoop(THREE.LoopRepeat, Infinity);
      act.enabled = true; act.setEffectiveWeight(1);
      if (current) { current.fadeOut(fade); }
      act.fadeIn(fade).play();
      current = act; currentName = name;
    }
    play('idle', 0.05);

    // Camera orbit (drag / wheel / pinch), damped, auto-return after idle.
    let lastInteract = Date.now();
    const pointers = new Map(); let pinchDist = 0;
    const cvs = renderer.domElement;
    cvs.addEventListener('pointerdown', e => {
      try { cvs.setPointerCapture(e.pointerId); } catch (err) {}
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      lastInteract = Date.now();
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      }
    });
    cvs.addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return;
      const prev = pointers.get(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      lastInteract = Date.now();
      if (pointers.size === 1) {
        goal.theta -= (e.clientX - prev.x) * 0.008;
        goal.phi = Math.max(0.45, Math.min(1.48, goal.phi - (e.clientY - prev.y) * 0.006));
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDist > 0) goal.radius = Math.max(2.3, Math.min(8.5, goal.radius * (pinchDist / d)));
        pinchDist = d;
      }
    });
    const endPointer = e => { pointers.delete(e.pointerId); lastInteract = Date.now(); };
    cvs.addEventListener('pointerup', endPointer);
    cvs.addEventListener('pointercancel', endPointer);
    cvs.addEventListener('wheel', e => {
      e.preventDefault(); lastInteract = Date.now();
      goal.radius = Math.max(2.3, Math.min(8.5, goal.radius + Math.sign(e.deltaY) * 0.4));
    }, { passive: false });

    // Bone-attached cosmetics: glasses / scarf / outfit props follow the rig.
    let bones = {};
    model.traverse(o => { if (o.isBone && !bones[o.name]) bones[o.name] = o; });
    const outfitGroup = new THREE.Group(); scene.add(outfitGroup);
    let cosmeticStars = []; // twinkling stars + fluttering scarf/tassel tails
    let flourishUntil = 0;  // equip flourish window (ms epoch)
    const M = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: r == null ? 0.7 : r, metalness: 0.05 });
    function buildCosmetics(pet) {
      cosmeticStars = [];
      while (outfitGroup.children.length) {
        const ch = outfitGroup.children.pop();
        ch.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        outfitGroup.remove(ch);
      }
      const S = fit, unit = S; // offsets are in original Blender metres
      const add = (mesh, kind, off) => { mesh.userData.cosmetic = { kind, off }; outfitGroup.add(mesh); return mesh; };
      const at = (x, y, z) => new THREE.Vector3(x * unit, y * unit, z * unit);
      if (pet.accessories && pet.accessories.glasses || pet.outfit === 'scientist') {
        const g = new THREE.Group();
        [-1, 1].forEach(sx => {
          const rimT = new THREE.Mesh(new THREE.TorusGeometry(0.085 * unit, 0.016 * unit, 8, 22), M(0x10131a, 0.4));
          rimT.position.x = sx * 0.105 * unit; g.add(rimT);
        });
        const br = new THREE.Mesh(new THREE.BoxGeometry(0.09 * unit, 0.02 * unit, 0.02 * unit), M(0x10131a, 0.4));
        g.add(br);
        add(g, 'head', at(0, 0.02, 0));
      }
      if (pet.accessories && pet.accessories.scarf || pet.outfit === 'seasonal') {
        const sc = new THREE.Mesh(new THREE.TorusGeometry(0.30 * unit, 0.085 * unit, 10, 24), M(pet.outfit === 'seasonal' ? 0xc22424 : 0x0ea5b7, 0.9));
        add(sc, 'neck', at(0, 0, 0));
        // fluttering scarf tail (animated in tick)
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16 * unit, 0.42 * unit, 0.045 * unit), M(pet.outfit === 'seasonal' ? 0xc22424 : 0x0ea5b7, 0.9));
        tail.geometry.translate(0, -0.21 * unit, 0);
        tail.position.set(0.24 * unit, -0.02 * unit, 0.10 * unit);
        tail.userData.scarfTail = true;
        sc.add(tail); cosmeticStars.push(tail);
      }
      if (pet.outfit === 'seasonal') {
        // earmuffs: two puffs + band, bone-attached to the head
        const em = new THREE.Group();
        [-1, 1].forEach(sx => {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11 * unit, 14, 10), M(0xc22424, 0.95));
          puff.position.set(sx * 0.34 * unit, 0.06 * unit, 0); puff.scale.y = 1.25; em.add(puff);
        });
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.34 * unit, 0.035 * unit, 8, 20, Math.PI), M(0x7f1d1d, 0.8));
        band.position.y = 0.10 * unit; em.add(band);
        add(em, 'head', at(0, 0, 0));
      }
      if (pet.outfit === 'wizard') {
        const hat = new THREE.Group();
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.27 * unit, 0.62 * unit, 22), M(0x5b21b6, 0.85));
        cone.position.y = 0.30 * unit; cone.rotation.z = 0.16; hat.add(cone);
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.44 * unit, 0.44 * unit, 0.035 * unit, 24), M(0x4c1d95, 0.85));
        hat.add(brim);
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.09 * unit), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        star.position.set(0.10 * unit, 0.64 * unit, 0); star.userData.star = true; hat.add(star); cosmeticStars.push(star);
        add(hat, 'headTop', at(0, 0, 0));
      } else if (pet.outfit === 'graduation') {
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.62 * unit, 0.05 * unit, 0.62 * unit), M(0x111827, 0.8));
        board.rotation.y = 0.4;
        const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * unit, 0.025 * unit, 0.30 * unit, 8), M(0xfacc15, 0.6));
        tassel.position.set(0.34 * unit, -0.17 * unit, 0.10 * unit); tassel.userData.scarfTail = true;
        board.add(tassel); cosmeticStars.push(tassel);
        const button = new THREE.Mesh(new THREE.SphereGeometry(0.045 * unit, 10, 8), M(0xfacc15, 0.5));
        button.position.y = 0.05 * unit; board.add(button);
        add(board, 'headTop', at(0, 0, 0));
      } else if (pet.outfit === 'astronaut') {
        const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.52 * unit, 24, 18),
          new THREE.MeshPhongMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.25, shininess: 90 }));
        add(helmet, 'head', at(0, 0.05, 0));
      } else if (pet.outfit === 'school') {
        const pack = new THREE.Mesh(new THREE.BoxGeometry(0.5 * unit, 0.62 * unit, 0.26 * unit), M(0xb91c1c, 0.85));
        add(pack, 'back', at(0, 0, 0));
      }
    }
    buildCosmetics({ outfit: '', accessories: {} });
    const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion();
    function placeCosmetics() {
      outfitGroup.visible = !!(bones.head || bones.neck || bones.spine);
      outfitGroup.children.forEach(ch => {
        const c = ch.userData.cosmetic; if (!c) return;
        if (c.kind === 'head' || c.kind === 'headTop') {
          const b = bones.head; if (!b) return;
          b.getWorldPosition(v1); b.getWorldQuaternion(q1);
          const fwd = v2.set(0, 1, 0).applyQuaternion(q1).clone();
          const up = v3.set(0, 0, 1).applyQuaternion(q1).clone();
          const skull = v1.clone().addScaledVector(fwd, 0.34 * fit).addScaledVector(up, 0.18 * fit);
          if (c.kind === 'head') {
            ch.position.copy(skull).addScaledVector(fwd, 0.30 * fit);
            ch.lookAt(v1.clone().add(fwd));
          } else {
            ch.position.copy(skull).addScaledVector(up, 0.34 * fit);
            ch.quaternion.copy(q1);
          }
        } else if (c.kind === 'neck') {
          const b = bones.neck || bones.chest; if (!b) return;
          b.getWorldPosition(v1); b.getWorldQuaternion(q1);
          const fwd = v2.set(0, 1, 0).applyQuaternion(q1).clone();
          const up = v3.set(0, 0, 1).applyQuaternion(q1).clone();
          const neckC = v1.clone().addScaledVector(fwd, 0.10 * fit).addScaledVector(up, 0.05 * fit);
          ch.position.copy(neckC);
          const m = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), fwd, up);
          ch.quaternion.setFromRotationMatrix(m);
          ch.rotateX(Math.PI / 2);
        } else if (c.kind === 'back') {
          const b = bones.spine || bones.chest; if (!b) return;
          b.getWorldPosition(v1); b.getWorldQuaternion(q1);
          const up = v3.set(0, 0, 1).applyQuaternion(q1).clone();
          const fwd = v2.set(0, 1, 0).applyQuaternion(q1).clone();
          ch.position.copy(v1).addScaledVector(up, -0.42 * fit).addScaledVector(fwd, -0.15 * fit);
          ch.quaternion.copy(q1);
        }
      });
    }

    const clock = new THREE.Clock();
    let raf = 0, disposed = false, lastMode = '', lastPetKey = '';
    const mountTime = Date.now();
    function tick() {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      if (!el.isConnected) { dispose(); return; }
      const st = (opts.getState && opts.getState()) || {};
      const dt = Math.min(0.05, clock.getDelta()) || 0.016; // declared first: cosmetic/mixer code below uses it
      const rawMode = st.mode || 'idle';
      const active = (rawMode !== 'idle' && Date.now() <= (st.until || 0)) ? rawMode : 'idle';
      const evolving = opts.evolved && Date.now() - mountTime < 3000;
      const mode = evolving ? 'evolve' : active;
      if (mode !== lastMode) { play(CLIP_FOR_MODE[mode] || 'idle', mode === 'idle' ? 0.5 : 0.3); lastMode = mode; }
      sparkles.visible = (mode === 'sparkles' || mode === 'evolve' || mode === 'legendary');
      aura.visible = (mode === 'aura' || mode === 'legendary' || mode === 'evolve');
      if (sparkles.visible) sparkles.rotation.y += 0.012;
      if (aura.visible) { const s = 1 + Math.sin(clock.elapsedTime * 3) * 0.04; aura.scale.setScalar(s); }
      // Cosmetic life: twinkling wizard star, fluttering scarf tail / tassel.
      cosmeticStars.forEach(o => {
        if (o.userData.star) { o.rotation.y += dt * 3; o.scale.setScalar(1 + Math.sin(clock.elapsedTime * 5) * 0.25); }
        else if (o.userData.scarfTail) { o.rotation.z = Math.sin(clock.elapsedTime * 3.2) * 0.28; o.rotation.x = Math.sin(clock.elapsedTime * 2.3) * 0.15; }
      });
      // Equip flourish: pop-in spring when outfit/accessories change.
      const fl = flourishUntil - Date.now();
      if (fl > 0) {
        const p = 1 - fl / 550, c1 = 1.70158, c3 = c1 + 1;
        const e = 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
        const s = Math.max(0.35, Math.min(1.25, 0.45 + 0.65 * e));
        outfitGroup.children.forEach(ch => ch.scale.setScalar(s));
      } else if (outfitGroup.children.length && outfitGroup.children[0].scale.x !== 1) {
        outfitGroup.children.forEach(ch => ch.scale.setScalar(1));
      }

      const pet = st.pet || null;
      const petKey = pet ? (pet.outfit || '') + '|' + JSON.stringify(pet.accessories || {}) + '|' + (pet.skin || '') + '|' + (pet.skinCustom || '') : '';
      if (pet && petKey !== lastPetKey) { buildCosmetics(pet); applySkin(pet); lastPetKey = petKey; flourishUntil = Date.now() + 550; }

      if (!reduced && Date.now() - lastInteract > 6000 && pointers.size === 0) {
        goal.theta = HOME.theta; goal.phi = HOME.phi; goal.radius = HOME.radius;
      }
      const damp = 1 - Math.pow(0.0018, dt);
      cur.theta += (goal.theta - cur.theta) * damp;
      cur.phi += (goal.phi - cur.phi) * damp;
      cur.radius += (goal.radius - cur.radius) * damp;
      const w = el.clientWidth || 300, h = el.clientHeight || 300;
      if (cvs.width !== Math.floor(w * renderer.getPixelRatio())) renderer.setSize(w, h);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      const sp2 = Math.sin(cur.phi), cp2 = Math.cos(cur.phi);
      camera.position.set(
        target.x + cur.radius * sp2 * Math.sin(cur.theta),
        target.y + cur.radius * cp2,
        target.z + cur.radius * sp2 * Math.cos(cur.theta));
      camera.lookAt(target);

      if (!document.hidden) {
        mixer.update(dt);
        model.updateMatrixWorld(true);
        placeCosmetics();
        renderer.render(scene, camera);
      }
    }
    function dispose() {
      if (disposed) return; disposed = true;
      cancelAnimationFrame(raf);
      try {
        mixer.stopAllAction();
        scene.traverse(o => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); }
        });
        pmrem.dispose(); renderer.dispose();
        if (cvs.parentNode === el) el.removeChild(cvs);
      } catch (e) {}
      if (el.__sbDragon === handle) el.__sbDragon = null;
    }
    const handle = { dispose, renderer, scene, camera };
    el.__sbDragon = handle;
    tick();
    return handle;
  }

  window.SBDragonPet = { mount };
})();
