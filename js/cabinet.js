// Tủ kính 3D (three.js). Nhận danh sách tầng + món, trả về setActive / panBy / dispose.
function makeCab(T, canvas, data, onPick) {
  var A = 5 * Math.PI / 180;
  var SP = 1.05, MAXC = Math.max.apply(null, data.tiers.map(function (t) { return t.count; }));
  var NT = data.tiers.length, W = Math.max(2, MAXC) * SP + 0.5, Dp = 1.05, B = 0.16, TH = 0.8, TH0 = 0.86, SH = 0.04, H = B + TH0 + TH * (NT - 1) + 0.07, FT = 0.065;
  var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  renderer.useLegacyLights = true;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  var scene = new T.Scene();
  var camera = new T.PerspectiveCamera(26, 1, 0.1, 60);

  // environment for reflections
  var pm = new T.PMREMGenerator(renderer);
  var es = new T.Scene();
  var room = new T.Mesh(new T.BoxGeometry(12, 8, 12), new T.MeshBasicMaterial({ color: 0x8a7a6a, side: T.BackSide }));
  room.position.y = 2; es.add(room);
  function soft(w, h, x, y, z, ry, c) { var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; es.add(m); }
  soft(2.5, 4, 4.5, 3, 2.5, -Math.PI / 2.6, 0xffffff);
  soft(1.2, 3, -4.5, 3, 1, Math.PI / 2, 0xfff3e0);
  var top = new T.Mesh(new T.PlaneGeometry(4, 4), new T.MeshBasicMaterial({ color: 0xfff6e8 })); top.position.y = 5.9; top.rotation.x = Math.PI / 2; es.add(top);
  var env = pm.fromScene(es, 0.03).texture;
  scene.environment = env;

  // wood grain texture
  function grain(base, dark) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 1024;
    var g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 1024);
    for (var k = 0; k < 220; k++) {
      var x = Math.random() * 256, w = 0.6 + Math.random() * 2.2, a = 0.05 + Math.random() * 0.16;
      g.strokeStyle = Math.random() < 0.7 ? 'rgba(' + dark + ',' + a + ')' : 'rgba(255,230,200,' + a * 0.5 + ')';
      g.lineWidth = w; g.beginPath(); g.moveTo(x, 0);
      for (var y = 0; y <= 1024; y += 32) g.lineTo(x + Math.sin(y / 120 + k) * 3, y);
      g.stroke();
    }
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
  }
  var wood = new T.MeshStandardMaterial({ map: grain('#7a4a2c', '40,20,8'), roughness: 0.5, metalness: 0, envMapIntensity: 0.55 });
  var woodLight = new T.MeshStandardMaterial({ map: grain('#ebdcc4', '170,130,90'), roughness: 0.9, metalness: 0, envMapIntensity: 0.4 });
  var glass = new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.035, roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.7, side: T.DoubleSide, depthWrite: false });
  var shelfGlass = new T.MeshPhysicalMaterial({ color: 0xdff0ea, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0, clearcoat: 1, envMapIntensity: 1.2, depthWrite: false });

  var cab = new T.Group(); scene.add(cab);
  function box(w, h, d, x, y, z, mat, cast) {
    var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z);
    m.castShadow = cast !== false; m.receiveShadow = true; cab.add(m); return m;
  }
  var hx = W / 2 - FT / 2, hz = Dp / 2 - FT / 2;
  // plinth & floor
  box(W + 0.06, B, Dp + 0.06, 0, B / 2, 0, wood);
  // posts
  [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]].forEach(function (p) { box(FT, H - B, FT, p[0], B + (H - B) / 2, p[1], wood); });
  // top rails
  box(W, FT, FT, 0, H - FT / 2, hz, wood); box(W, FT, FT, 0, H - FT / 2, -hz, wood);
  box(FT, FT, Dp, -hx, H - FT / 2, 0, wood); box(FT, FT, Dp, hx, H - FT / 2, 0, wood);
  // back panel
  box(W - FT * 2, H - B - FT, 0.03, 0, B + (H - B - FT) / 2, -Dp / 2 + 0.03, woodLight, false);
  // glass panels
  var gl = [];
  function pane(w, h, x, y, z, ry) { var m = new T.Mesh(new T.PlaneGeometry(w, h), glass); m.position.set(x, y, z); m.rotation.y = ry || 0; m.renderOrder = 10; cab.add(m); gl.push(m); }
  pane(W - FT * 2, H - B - FT, 0, B + (H - B - FT) / 2, Dp / 2 - 0.01);
  pane(Dp - FT * 2, H - B - FT, -W / 2 + 0.01, B + (H - B - FT) / 2, 0, Math.PI / 2);
  pane(Dp - FT * 2, H - B - FT, W / 2 - 0.01, B + (H - B - FT) / 2, 0, Math.PI / 2);
  var tg = new T.Mesh(new T.PlaneGeometry(W - FT * 2, Dp - FT * 2), glass); tg.rotation.x = -Math.PI / 2; tg.position.y = H - 0.005; tg.renderOrder = 10; cab.add(tg);

  // shelves (glass with wooden lip) at tier 1 and 2 tops
  var tierY = [], tierTop = [];
  for (var q0 = 0; q0 < NT; q0++) { tierY.push(B + (q0 ? TH0 + TH * (q0 - 1) : 0)); tierTop.push(q0 === NT - 1 ? H - 0.07 : B + TH0 + TH * q0 - SH); }
  tierY.slice(1).forEach(function (y) {
    box(W - FT * 2, SH, Dp - FT * 2, 0, y - SH / 2, 0, woodLight);
    box(W - FT * 2, SH + 0.02, 0.035, 0, y - SH / 2 - 0.005, Dp / 2 - FT - 0.02, wood);
  });

  // labels
  function labelTex(text, bg, fg, w, h, size, weight, rad) {
    var s = 4, c = document.createElement('canvas'); c.width = w * s; c.height = h * s;
    var g = c.getContext('2d'); g.scale(s, s);
    var r = rad || 4; g.fillStyle = bg; g.beginPath(); g.moveTo(r, 0); g.arcTo(w, 0, w, h, r); g.arcTo(w, h, 0, h, r); g.arcTo(0, h, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.fill();
    g.fillStyle = fg; g.font = (weight || 600) + ' ' + size + "px 'Be Vietnam Pro', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
    var t = text; while (g.measureText(t).width > w - 10 && t.length > 4) t = t.slice(0, -2) + '…';
    g.fillText(t, w / 2, h / 2 + 1);
    var tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; return tx;
  }
  function labelMesh(tex, w, h) { var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); m.renderOrder = 12; cab.add(m); return m; }

  // lights
  scene.add(new T.HemisphereLight(0xfff6ea, 0x6b5442, 0.55));
  var key = new T.DirectionalLight(0xffffff, 0.35);
  key.position.set(3, 6, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -3; key.shadow.camera.right = 3; key.shadow.camera.top = 3; key.shadow.camera.bottom = -3; key.shadow.radius = 6; key.shadow.bias = -0.0005;
  scene.add(key);
  var ground = new T.Mesh(new T.PlaneGeometry(14, 10), new T.ShadowMaterial({ opacity: 0.16 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  function beamTex() {
    var c = document.createElement('canvas'); c.width = 4; c.height = 128; var g = c.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,226,170,0.55)'); gr.addColorStop(1, 'rgba(255,226,170,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 128); var t = new T.CanvasTexture(c); return t;
  }
  function poolTex() {
    var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
    var gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,230,180,0.85)'); gr.addColorStop(1, 'rgba(255,230,180,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
  }
  var bt = beamTex(), pt = poolTex();
  var lampMat = new T.MeshBasicMaterial({ color: 0xfff1d6, toneMapped: false });
  var lampRim = new T.MeshStandardMaterial({ color: 0xc9a56b, metalness: 0.8, roughness: 0.3 });

  var tierSpots = [], plates = [];
  data.tiers.forEach(function (tier, ti) {
    var y0 = tierY[ti], y1 = tierTop[ti];
    var sp = new T.SpotLight(0xffe0b0, 1.1, 2.2, 0.95, 0.75, 1.2);
    sp.position.set(0, y1 - 0.03, 0.1); sp.target.position.set(0, y0, -0.05);
    sp.castShadow = true; sp.shadow.mapSize.set(512, 512); sp.shadow.radius = 5; sp.shadow.bias = -0.002;
    scene.add(sp); scene.add(sp.target); tierSpots.push(sp);
    var plate = labelMesh(labelTex(tier.label.toUpperCase(), 'rgba(79,49,34,0.92)', '#F3E3C6', 300, 46, 22, 700, 8), 1.1, 0.169);
    plate.material.depthTest = false; plate.renderOrder = 20;
    plate.position.set(-W / 2 + 0.6, y1 - 0.12, Dp / 2 + 0.002); plates.push(plate);
  });

  var items = [];
  var loader = new T.TextureLoader();
  data.items.forEach(function (it) {
    var ti = it.tier, row = data.tiers[ti].count, idx = it.col;
    var x = (idx - (row - 1) / 2) * SP;
    var y0 = tierY[ti], y1 = tierTop[ti];
    var grp = new T.Group(); grp.position.set(x, y0, -0.14); grp.rotation.y = A; cab.add(grp);
    var mat = new T.MeshBasicMaterial({ transparent: true, alphaTest: 0.4, side: T.DoubleSide, toneMapped: false });
    var o3 = { sc0: 1 };
    var mesh = new T.Mesh(new T.PlaneGeometry(1, 1), mat); mesh.castShadow = true; mesh.receiveShadow = false; mesh.userData.k = it.k; grp.add(mesh);
    loader.load(it.img, function (t) {
      t.colorSpace = T.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      var ar = t.image.width / t.image.height, h = 0.6, w = h * ar;
      if (w > 0.9) { w = 0.9; h = w / ar; }
      mesh.scale.set(w, h, 1); mesh.position.y = h / 2;
      mat.map = t; mat.needsUpdate = true;
      var L = Math.max(0.2, o3.top - (o3.y0 + h * 0.25)), rb = Math.max(0.4, w * 0.55);
      o3.beam.geometry.dispose(); o3.beam.geometry = new T.CylinderGeometry(0.05, rb, L, 32, 1, true);
      o3.beam.position.y = o3.top - L / 2;
      mesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: t, alphaTest: 0.5 });
      dirty = true;
    });
    // lamp, beam, pool
    var lamp = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.012, 24), lampMat); lamp.position.set(x, y1 - 0.008, 0); cab.add(lamp);
    var rim = new T.Mesh(new T.CylinderGeometry(0.065, 0.065, 0.01, 24), lampRim); rim.position.set(x, y1 - 0.002, 0); cab.add(rim);
    var bh = y1 - y0 - 0.02;
    var beamM = new T.MeshBasicMaterial({ map: bt, transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    var beam = new T.Mesh(new T.CylinderGeometry(0.05, 0.38, bh, 32, 1, true), beamM); beam.position.set(x, y1 - 0.01 - bh / 2, 0); beam.renderOrder = 4; cab.add(beam); o3.beam = beam; o3.top = y1 - 0.01; o3.y0 = y0;
    var poolM = new T.MeshBasicMaterial({ map: pt, transparent: true, opacity: 0.45, blending: T.AdditiveBlending, depthWrite: false });
    var pool = new T.Mesh(new T.PlaneGeometry(0.9, 0.6), poolM); pool.rotation.x = -Math.PI / 2; pool.position.set(x, y0 + 0.004, 0); pool.renderOrder = 11; cab.add(pool);
    var tagN = labelTex(it.name, 'rgba(255,253,248,0.85)', '#2B2118', 260, 46, 19, 600, 20), tagA = labelTex(it.name, 'rgba(255,240,205,0.9)', '#4F3122', 260, 46, 19, 800, 20);
    var holder = new T.Group(); holder.position.set(x, y0, Dp / 2 - FT - 0.08); holder.rotation.y = A; cab.add(holder);
    var tag = new T.Mesh(new T.PlaneGeometry(0.8, 0.142), new T.MeshBasicMaterial({ map: tagN, transparent: true, toneMapped: false }));
    tag.renderOrder = 12; tag.position.set(0, 0.074, 0.0); tag.rotation.x = -0.22; holder.add(tag);
    items.push({ k: it.k, x: x, grp: grp, mesh: mesh, beam: beamM, pool: poolM, tag: tag, tagN: tagN, tagA: tagA, lift: 0, target: 0, sc: 1, tsc: 1 });
  });

  var active = -1, dirty = true, raf = 0, alive = true;
  function setActive(k) {
    active = k;
    var at = -1;
    items.forEach(function (o) {
      var on = o.k === k; o.target = on ? 0.05 : 0; o.tsc = on ? 1.1 : 1;
      o.beam.opacity = on ? 0.6 : 0.5; o.pool.opacity = on ? 0.95 : 0.8; o.mesh.material.color.setScalar(on ? 1 : 0.93);
      o.tag.material.map = on ? o.tagA : o.tagN; o.tag.material.needsUpdate = true;
      if (on) { at = data.items.filter(function (d) { return d.k === k; })[0].tier; var px = o.x * Math.cos(A); if (Math.abs(px - panT) > vw * 0.55) panT = clampP(px); }
    });
    tierSpots.forEach(function (s, i) { s.intensity = i === at ? 1.5 : 0.9; });
    dirty = true;
  }
  function fit() {
    var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    var ls = w < 600 ? 1.2 : 1;
    items.forEach(function (o) { o.tag.parent.scale.setScalar(ls); });
    plates.forEach(function (p) { p.scale.setScalar(ls); }); plateS = ls;
    var vf = camera.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
    var ew = W * Math.cos(A) + Dp * Math.sin(A), eh = Math.max(H + 0.3, 2.3);
    var d = Math.max((eh / 2 * 1.03) / Math.tan(vf / 2), Math.min((ew / 2 * 1.06) / Math.tan(hf / 2), (eh / 2 * 1.03) / Math.tan(vf / 2) * 99)) ;
    d = (eh / 2 * 1.03) / Math.tan(vf / 2) + Dp / 2;
    dist = d; vw = Math.tan(hf / 2) * (d - Dp / 2);
    panMax = Math.max(0, ew / 2 - vw + 0.12);
    panT = clampP(panT); pan = panT;
    place(); dirty = true;
  }
  var plateS = 1, dist = 8, vw = 1, panMax = 0, pan = 0, panT = 0, el = 0.035;
  function clampP(p) { return Math.max(-panMax, Math.min(panMax, p)); }
  function place() {
    var cy = H * 0.5;
    camera.position.set(Math.sin(A) * dist * Math.cos(el) + pan, cy + Math.sin(el) * dist, Math.cos(A) * dist * Math.cos(el));
    camera.lookAt(pan, cy - 0.02, 0); camera.updateProjectionMatrix();
    var half = 0.55 * plateS, px = pan + Math.tan(A) * (Dp / 2) - vw * 0.97 + half + 0.05;
    px = Math.max(-W / 2 + FT + half, Math.min(W / 2 - FT - half, px));
    plates.forEach(function (p) { p.position.x = px; });
  }
  function loop() {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    var moving = false;
    items.forEach(function (o) {
      var dl = o.target - o.lift, ds = o.tsc - o.sc;
      if (Math.abs(dl) > 0.0005 || Math.abs(ds) > 0.0005) { o.lift += dl * 0.18; o.sc += ds * 0.18; moving = true; }
      o.grp.position.y = (o.grp.userData.y0 === undefined ? (o.grp.userData.y0 = o.grp.position.y) : o.grp.userData.y0) + o.lift;
      o.grp.scale.setScalar(o.sc);
    });
    if (Math.abs(panT - pan) > 0.0005) { pan += (panT - pan) * (dragging ? 0.5 : 0.14); place(); moving = true; }
    if (moving || dirty) { renderer.render(scene, camera); dirty = false; }
  }
  var ray = new T.Raycaster(), v = new T.Vector2();
  function hit(e) {
    var r = canvas.getBoundingClientRect();
    v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v, camera);
    var hs = ray.intersectObjects(items.map(function (o) { return o.mesh; }), false);
    for (var q = 0; q < hs.length; q++) { if (hs[q].object.material.map) return hs[q].object.userData.k; }
    return -1;
  }
  var down = null, last = 0, dragging = false;
  function onDown(e) { down = [e.clientX, e.clientY]; last = e.clientX; dragging = false; }
  function onUp(e) { if (!down) return; var dx = e.clientX - down[0], dy = e.clientY - down[1]; down = null; var was = dragging; dragging = false; if (was || dx * dx + dy * dy > 64) return; var k = hit(e); if (k >= 0) onPick(k); }
  function onMove(e) {
    if (down) {
      var mx = e.clientX - last; last = e.clientX;
      if (!dragging && Math.abs(e.clientX - down[0]) > 6) { dragging = true; try { canvas.setPointerCapture(e.pointerId); } catch (er) {} }
      if (dragging) { panT = clampP(panT - mx * (2 * vw / canvas.clientWidth) * 1.1); canvas.style.cursor = 'grabbing'; return; }
    }
    if (e.pointerType === 'mouse') canvas.style.cursor = hit(e) >= 0 ? 'pointer' : (panMax > 0 ? 'grab' : 'default');
  }
  function onCancel() { down = null; dragging = false; }
  canvas.addEventListener('pointercancel', onCancel);
  canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointermove', onMove);
  var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null; if (ro) ro.observe(canvas); else window.addEventListener('resize', fit);
  fit(); loop();
  return {
    setActive: setActive,
    panBy: function (dir) { panT = clampP(panT + dir * vw * 0.9); },
    canPan: function () { return panMax > 0; },
    dispose: function () { alive = false; cancelAnimationFrame(raf); if (ro) ro.disconnect(); canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointercancel', onCancel); renderer.dispose(); renderer.forceContextLoss(); }
  };
}
