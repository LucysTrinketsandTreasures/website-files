/* Zoo3D kit: animals and game helpers shared by the 3D animal games on Trinkets & Treasures.
   Everything here is built from shapes in code (free, nothing to download). Needs three.js r128. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  var COLORS = [
    { name: 'Orange', hex: '#ffc58f', fur: 0xf2a25a }, { name: 'Gray', hex: '#cfd3d8', fur: 0x9ea3aa },
    { name: 'Black', hex: '#8a8a93', fur: 0x3d3d44 }, { name: 'White', hex: '#f7f7f7', fur: 0xf4f1ec },
    { name: 'Brown', hex: '#d2a679', fur: 0x9a6a3e }, { name: 'Cream', hex: '#f6e7c1', fur: 0xeedcb0 },
    { name: 'Golden', hex: '#f7d774', fur: 0xe2b44a }, { name: 'Spotted', hex: '#e9e1d6', fur: 0xe9e1d6 }
  ];
  function colorOf(name) { for (var i = 0; i < COLORS.length; i++) if (COLORS[i].name === name) return COLORS[i]; return COLORS[3]; }
  var CAT_BREEDS = ['Tabby', 'Calico', 'Siamese', 'Persian', 'Tuxedo', 'Maine Coon', 'Ragdoll'];
  var DOG_BREEDS = ['Beagle', 'Poodle', 'Corgi', 'Labrador', 'Pug', 'Golden Retriever', 'Husky', 'Dalmatian'];

  /* ---------- Pets (3D): rounder bodies, breed shapes, lifelike moves ---------- */
  var SPH = new THREE.SphereGeometry(1, 16, 12);
  var LEG = new THREE.CylinderGeometry(1, 0.85, 1, 10);
  var CONE = new THREE.ConeGeometry(1, 1, 12);
  var matCache = {};
  // a soft, made-in-code fur texture: thousands of tiny hair strokes, so animals look furry instead of plastic
  var FUR_TEX = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d');
    g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 5200; i++) {
      var x = Math.random() * 256, y = Math.random() * 256, l = 3 + Math.random() * 7, v = 200 + Math.floor(Math.random() * 55);
      g.strokeStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.55)'; g.lineWidth = 0.8 + Math.random(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 2, y + l); g.stroke();
    }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
  })();
  function lm(c) { var k = new THREE.Color(c).getHex(); return matCache[k] || (matCache[k] = new THREE.MeshPhongMaterial({ color: k, map: FUR_TEX, bumpMap: FUR_TEX, bumpScale: 0.015, shininess: 6, specular: 0x111111 })); }
  var highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  function shade(c, f) { return new THREE.Color(c).multiplyScalar(f).getHex(); }
  function lighten(c, f) { return new THREE.Color(c).lerp(new THREE.Color(0xffffff), f).getHex(); }
  function isDark(c) { var col = new THREE.Color(c); return col.r + col.g + col.b < 0.9; }
  function blob(parent, m, sx, sy, sz, x, y, z) { var b = new THREE.Mesh(SPH, m); b.scale.set(sx, sy, sz); b.position.set(x, y, z); parent.add(b); return b; }
  function seeded(str) { var h = 1779033703; for (var i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return function () { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }

  var CAT_DEF = { size: 1, legLen: 0.5, legT: 0.085, bodyL: 1.15, bodyW: 0.5, bodyH: 0.5, head: 0.32, muzL: 0, muzW: 0.2, ears: 'cat', tail: 'cat', eye: 0x6dbb4f };
  var DOG_DEF = { size: 1, legLen: 0.6, legT: 0.11, bodyL: 1.4, bodyW: 0.62, bodyH: 0.62, head: 0.36, muzL: 0.34, muzW: 0.25, ears: 'floppy', tail: 'thin', eye: 0x3a2a22 };
  var CAT_T = {
    'Tabby': { pattern: 'stripes' },
    'Calico': { pattern: 'calico' },
    'Siamese': { points: true, eye: 0x4fa3e8, bodyW: 0.44, legLen: 0.55, head: 0.3 },
    'Persian': { fluffy: true, ruff: true, head: 0.36, legLen: 0.38, bodyW: 0.6, bodyH: 0.58, tail: 'fluffy', eye: 0xe0902a, flat: true },
    'Tuxedo': { bib: true, whitePaws: true, whiteMuzzle: true, eye: 0xd9b030 },
    'Maine Coon': { size: 1.25, ears: 'tuft', tail: 'fluffy', ruff: true, fluffy: true },
    'Ragdoll': { fluffy: true, ruff: true, points: true, whitePaws: true, eye: 0x4fa3e8, tail: 'fluffy' }
  };
  var DOG_T = {
    'Beagle': { size: 0.9, legLen: 0.5, saddle: true, bib: true, whiteMuzzle: true, whiteTip: true, ears: 'long' },
    'Poodle': { poodle: true, ears: 'pom', tail: 'pom', legLen: 0.75, legT: 0.08, bodyW: 0.5, bodyL: 1.2, muzL: 0.28, muzW: 0.2 },
    'Corgi': { legLen: 0.3, bodyL: 1.5, ears: 'bigup', tail: 'stub', bib: true, whiteMuzzle: true, whitePaws: true },
    'Labrador': { size: 1.05, tail: 'otter' },
    'Pug': { size: 0.8, legLen: 0.42, bodyW: 0.7, bodyH: 0.66, bodyL: 1.1, head: 0.42, muzL: 0.07, muzW: 0.32, mask: true, ears: 'fold', tail: 'curl' },
    'Golden Retriever': { size: 1.15, fluffy: true, ruff: true, tail: 'feather' },
    'Husky': { size: 1.1, ears: 'up', tail: 'curlbushy', husky: true, eye: 0x4fa3e8 },
    'Dalmatian': { size: 1.05, pattern: 'dots', legLen: 0.72, bodyW: 0.55, legT: 0.1 }
  };
  function traitsFor(p) {
    var cat = p.type === 'cat', table = cat ? CAT_T : DOG_T;
    var parts = String(p.breed).replace(/ mix$/, '').split(' & ');
    var t = Object.assign({}, cat ? CAT_DEF : DOG_DEF, table[parts[0]] || {});
    if (parts.length > 1) {   // a mix: body from one parent, ears, tail and markings from the other
      var o = table[parts[parts.length - 1]] || {};
      ['ears', 'tail', 'eye', 'pattern', 'bib', 'saddle', 'points', 'mask', 'whitePaws'].forEach(function (k) { if (k in o) t[k] = o[k]; });
    }
    if (p.color === 'Spotted' && !t.pattern) t.pattern = 'dots';
    return t;
  }

  function petMesh(p) {
    var t = traitsFor(p), cat = p.type === 'cat', rnd = seeded(String(p.id || '') + p.name + p.breed + p.color);
    var fur = colorOf(p.color).fur, furM = lm(fur), light = lighten(fur, 0.35);
    var white = lm(0xf7f3ec), black = lm(0x2b2629), pinkM = lm(0xf2a7b8);
    var darkC = isDark(fur) ? 0x1f1c22 : shade(fur, 0.5);
    var pointM = t.points ? lm(0x5a4033) : furM;
    var root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    var L = t.bodyL, W = t.bodyW * (t.fluffy ? 1.08 : 1), H = t.bodyH * (t.fluffy ? 1.08 : 1), legH = t.legLen, hs = t.head * (p.baby ? 1.2 : 1);
    var by = legH + H * 0.38;
    var torso = blob(body, furM, W / 2, H / 2, L / 2, 0, by, 0);
    blob(body, furM, W * 0.46, H * 0.5, L * 0.28, 0, by - H * 0.06, L * 0.3);   // chest
    [-1, 1].forEach(function (s) { blob(body, furM, W * 0.24, H * 0.34, L * 0.2, s * W * 0.22, by - H * 0.05, -L * 0.3); blob(body, furM, W * 0.2, H * 0.3, L * 0.16, s * W * 0.22, by - H * 0.08, L * 0.3); }); // hips and shoulders

    function onBody(m, r, flat) {   // a little patch sitting on the back or sides
      var z = (rnd() - 0.5) * 0.78 * L, f = Math.sqrt(Math.max(0.05, 1 - Math.pow(2 * z / L, 2))), a = (rnd() - 0.5) * 2.6;
      var s = blob(body, m, r, r * (flat || 0.45), r * 1.1, Math.sin(a) * W / 2 * f * 0.96, by + Math.cos(a) * H / 2 * f * 0.96, z);
      s.rotation.z = -a;
    }
    if (t.pattern === 'stripes') for (var i = 0; i < 5; i++) { var z = -L * 0.32 + i * L * 0.15, f = Math.sqrt(1 - Math.pow(2 * z / L, 2)); blob(body, lm(darkC), W / 2 * f * 1.04, H / 2 * f * 1.04, 0.045, 0, by, z); }
    if (t.pattern === 'calico') { var cols = p.color === 'Orange' ? [white, black] : [lm(0xf2a25a), black]; for (var c = 0; c < 6; c++) onBody(cols[c % 2], 0.13 + rnd() * 0.08); }
    if (t.pattern === 'dots') { var dotM = isDark(fur) ? white : black; for (var d = 0; d < 14; d++) onBody(dotM, 0.06 + rnd() * 0.04); }
    if (t.saddle) blob(body, lm(isDark(fur) ? 0x8a5a3b : 0x2f2a2e), W / 2 * 1.03, H * 0.3, L * 0.32, 0, by + H * 0.18, -L * 0.06);
    if (t.bib) blob(body, white, W * 0.34, H * 0.36, L * 0.24, 0, by - H * 0.07, L * 0.27);
    if (t.husky) blob(body, white, W * 0.42, H * 0.3, L * 0.42, 0, by - H * 0.16, 0);
    if (t.ruff) blob(body, lm(light), W * 0.6, H * 0.6, L * 0.2, 0, by + H * 0.08, L * 0.36);

    // Legs (each swings from the hip)
    var legs = [], hipY = legH + 0.05, legM = t.husky || t.whitePaws && !cat ? furM : furM;
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) {
      var g = new THREE.Group(); g.position.set(q[0] * W * 0.28, hipY, q[1] * L * 0.31); body.add(g);
      var leg = new THREE.Mesh(LEG, legM); leg.scale.set(t.legT, hipY, t.legT); leg.position.y = -hipY / 2; g.add(leg);
      blob(g, legM, t.legT * 1.3, hipY * 0.3, t.legT * 1.45, 0, -hipY * 0.18, 0); // upper leg is thicker than the lower leg
      var pawM = t.whitePaws || t.husky ? white : pointM;
      blob(g, pawM, t.legT * 1.25, t.legT * 0.8, t.legT * 1.5, 0, -hipY + t.legT * 0.8, t.legT * 0.4);
      if (t.poodle) blob(g, lm(light), t.legT * 2, t.legT * 1.8, t.legT * 2, 0, -hipY + t.legT * 2.6, 0);
      legs.push(g);
    });

    // Head
    var head = new THREE.Group(); head.position.set(0, by + H * 0.34, L * 0.44 + hs * 0.55); body.add(head);
    blob(head, furM, hs * (cat ? 1.1 : 1), hs, hs, 0, 0, 0);
    var muzM = t.whiteMuzzle || t.husky ? white : t.mask ? black : t.points ? pointM : lm(lighten(fur, 0.15));
    if (t.husky) blob(head, white, hs * 0.8, hs * 0.55, hs * 0.75, 0, -hs * 0.28, hs * 0.25);
    if (t.points) blob(head, pointM, hs * 0.6, hs * 0.55, hs * 0.45, 0, -hs * 0.12, hs * 0.6);
    var noseZ, noseY;
    if (cat || t.muzL < 0.1) {
      var cheekM = t.mask ? black : (cat && !t.points ? lm(lighten(fur, 0.4)) : muzM);
      var cz = t.mask ? hs * 0.9 : hs * 0.84;
      [-1, 1].forEach(function (s) { blob(head, cheekM, hs * 0.24, hs * 0.19, hs * (t.flat || t.mask ? 0.16 : 0.2), s * hs * 0.15, -hs * 0.3, cz); });
      noseZ = cz + hs * 0.17; noseY = -hs * 0.17;
    } else {
      blob(head, muzM, t.muzW, t.muzW * 0.75, t.muzL, 0, -hs * 0.28, hs * 0.72 + t.muzL * 0.45);
      noseZ = hs * 0.72 + t.muzL * 1.38; noseY = -hs * 0.28 + t.muzW * 0.55;
    }
    blob(head, cat ? pinkM : black, cat ? hs * 0.08 : t.muzW * 0.32, cat ? hs * 0.06 : t.muzW * 0.24, cat ? hs * 0.05 : t.muzW * 0.2, 0, noseY, noseZ);
    if (t.poodle) blob(head, lm(light), hs * 0.72, hs * 0.55, hs * 0.72, 0, hs * 0.62, -hs * 0.05);
    // Eyes with a little shine
    [-1, 1].forEach(function (s) {
      var ex = s * hs * 0.38, ey = hs * 0.14, ez = hs * 0.84;
      if (cat) { blob(head, lm(t.eye), hs * 0.14, hs * 0.16, hs * 0.08, ex, ey, ez); blob(head, black, hs * 0.05, hs * 0.13, hs * 0.05, ex, ey, ez + hs * 0.05); }
      else blob(head, lm(t.eye === DOG_DEF.eye ? 0x2b2026 : t.eye), hs * 0.12, hs * 0.13, hs * 0.08, ex, ey, ez);
      blob(head, highlightMat, hs * 0.035, hs * 0.035, hs * 0.03, ex + hs * 0.04, ey + hs * 0.05, ez + hs * 0.08);
    });
    // Ears
    var ears = [], earM = t.points ? pointM : t.saddle ? lm(isDark(fur) ? 0x8a5a3b : shade(fur, 0.75)) : furM;
    [-1, 1].forEach(function (s) {
      var g = new THREE.Group(); head.add(g); ears.push(g);
      var e = t.ears;
      if (e === 'cat' || e === 'tuft' || e === 'up' || e === 'bigup') {
        var big = e === 'bigup' ? 1.45 : e === 'up' ? 1.15 : 1;
        g.position.set(s * hs * 0.5, hs * 0.68, 0); g.rotation.z = -s * 0.28;
        var o = new THREE.Mesh(CONE, earM); o.scale.set(hs * 0.3 * big, hs * 0.55 * big, hs * 0.16 * big); o.position.y = hs * 0.22 * big; g.add(o);
        var inn = new THREE.Mesh(CONE, cat ? pinkM : lm(lighten(fur, 0.5))); inn.scale.set(hs * 0.18 * big, hs * 0.38 * big, hs * 0.08 * big); inn.position.set(0, hs * 0.18 * big, hs * 0.07 * big); g.add(inn);
        if (e === 'tuft') { var tf = new THREE.Mesh(CONE, lm(darkC)); tf.scale.set(hs * 0.05, hs * 0.28, hs * 0.05); tf.position.y = hs * 0.6; g.add(tf); }
      } else if (e === 'fold') {
        g.position.set(s * hs * 0.6, hs * 0.66, hs * 0.1); g.rotation.z = s * 0.5;
        blob(g, black, hs * 0.22, hs * 0.09, hs * 0.2, s * hs * 0.06, 0, hs * 0.06);
      } else if (e === 'pom') {
        g.position.set(s * hs * 0.85, hs * 0.25, 0);
        blob(g, lm(light), hs * 0.3, hs * 0.45, hs * 0.3, 0, -hs * 0.35, 0);
      } else { // floppy or long
        var lng = e === 'long';
        g.position.set(s * hs * 0.86, hs * 0.42, -hs * 0.05); g.rotation.z = s * 0.22;
        blob(g, earM, hs * 0.12, hs * (lng ? 0.6 : 0.42), hs * 0.3, 0, -hs * (lng ? 0.45 : 0.32), 0);
      }
    });
    // Tail (a chain of segments so it can curve and wag)
    var tail = new THREE.Group(); tail.position.set(0, by + H * 0.2, -L * 0.46); body.add(tail);
    var tailM = t.points ? pointM : furM;
    function chain(n, seg, r0, r1, bends, tipM) {
      var parent = tail;
      for (var k = 0; k < n; k++) {
        var g = new THREE.Group(); g.position.z = k === 0 ? 0 : -seg; g.rotation.x = bends[k] || 0; parent.add(g);
        var r = r0 + (r1 - r0) * k / Math.max(1, n - 1);
        blob(g, k === n - 1 && tipM ? tipM : tailM, r, r, seg * 0.85 + r * 0.4, 0, 0, -seg / 2);
        parent = g;
      }
      return parent;
    }
    var tipWhite = t.whiteTip ? white : null;
    switch (t.tail) {
      case 'cat': chain(5, 0.17, 0.06, 0.05, [0.35, 0.3, 0.28, 0.22, 0.18]); break;
      case 'fluffy': chain(4, 0.18, 0.12, 0.1, [0.45, 0.22, 0.16, 0.1]); break;
      case 'otter': chain(3, 0.2, 0.1, 0.05, [0.35, -0.1, -0.1]); break;
      case 'curl': chain(4, 0.1, 0.065, 0.05, [1.4, 0.95, 0.95, 0.95]); break;
      case 'curlbushy': chain(4, 0.17, 0.11, 0.08, [1.25, 0.7, 0.6, 0.5]); break;
      case 'feather': chain(4, 0.19, 0.1, 0.07, [0.3, 0.05, 0, -0.05]); break;
      case 'stub': blob(tail, tailM, 0.1, 0.09, 0.08, 0, 0, -0.02); break;
      case 'pom': var end = chain(2, 0.14, 0.04, 0.04, [1.1, 0.1]); blob(end, lm(light), 0.13, 0.13, 0.13, 0, 0, -0.16); break;
      default: chain(4, 0.15, 0.06, 0.04, [0.7, 0.15, 0.1, 0.05], tipWhite);
    }
    var sc = t.size * (p.baby ? 0.6 : 1); root.scale.set(sc, sc, sc);
    root.userData = { legs: legs, tail: tail, head: head, headY: head.position.y, ears: ears, torso: torso, torsoY: torso.scale.y, cat: cat, phase: rnd() * 10, look: 0 };
    return root;
  }

  /* ---------- Biome animals: shared building helpers ---------- */
  var BLK = 0x2b2629, WHT = 0xf7f3ec;
  var glowCache = {}, seeCache = {};
  var DOME = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
  function gm(c) { var k = new THREE.Color(c).getHex(); return glowCache[k] || (glowCache[k] = new THREE.MeshLambertMaterial({ color: k, emissive: new THREE.Color(k).multiplyScalar(0.5) })); }
  function tm(c, o) { var k = new THREE.Color(c).getHex() + '_' + o; return seeCache[k] || (seeCache[k] = new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); }
  function newRoot() { var r = new THREE.Group(), b = new THREE.Group(); r.add(b); return { root: r, body: b }; }
  function done(R, ud, size) {
    ud.body = R.body; ud.bodyY = R.body.position.y; ud.phase = Math.random() * 10; ud.look = 0;
    if (!ud.ears) ud.ears = [];
    if (ud.torso && ud.torsoY == null) ud.torsoY = ud.torso.scale.y;
    if (ud.head && ud.headY == null) ud.headY = ud.head.position.y;
    if (ud.bell) ud.bellS = ud.bell.scale.clone();
    R.root.scale.setScalar(size || 1); R.root.userData = ud; return R.root;
  }
  function legPivot(parent, x, y, z, len, thick, m, pawM, dir) {
    var g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    var l = new THREE.Mesh(LEG, m); l.scale.set(thick, len, thick); l.position.y = -len / 2; g.add(l);
    blob(g, m, thick * 1.28, len * 0.3, thick * 1.4, 0, -len * 0.18, 0);
    if (pawM) blob(g, pawM, thick * 1.2, thick * 0.75, thick * 1.4, 0, -len + thick * 0.7, thick * 0.3);
    g.userData.dir = dir; return g;
  }
  function addEyes(parent, hs, x, y, z, eyeC, big) {
    [-1, 1].forEach(function (s) {
      var r = hs * (big || 0.12);
      blob(parent, lm(eyeC != null ? eyeC : 0x2b2026), r, r * 1.08, r * 0.7, s * x, y, z);
      blob(parent, highlightMat, r * 0.32, r * 0.32, r * 0.25, s * x + r * 0.28, y + r * 0.38, z + r * 0.6);
    });
  }
  function chainIn(parent, n, seg, r0, r1, bends, m, tipM) {
    var p = parent;
    for (var k = 0; k < n; k++) {
      var g = new THREE.Group(); g.position.z = k === 0 ? 0 : -seg; g.rotation.x = bends[k] || 0; p.add(g);
      var r = r0 + (r1 - r0) * k / Math.max(1, n - 1);
      blob(g, k === n - 1 && tipM ? tipM : m, r, r, seg * 0.85 + r * 0.4, 0, 0, -seg / 2);
      p = g;
    }
    return p;
  }

  /* Four-legged animals (big cats, horses, bears, dinos, dragons...) */
  function quad(o) {
    var R = newRoot(), body = R.body, rnd = o.rnd;
    var M = o.glow ? gm : lm, furM = M(o.fur), L = o.L, W = o.W, H = o.H, legH = o.legLen, hs = o.head;
    var by = legH + H * 0.38;
    var torso = blob(body, furM, W / 2, H / 2, L / 2, 0, by, 0);
    blob(body, furM, W * 0.46, H * 0.5, L * 0.27, 0, by - H * 0.06, L * 0.3);
    [-1, 1].forEach(function (s) { blob(body, furM, W * 0.24, H * 0.34, L * 0.2, s * W * 0.22, by - H * 0.05, -L * 0.3); });
    var patM = lm(o.patC != null ? o.patC : BLK);
    function fac(z) { return Math.sqrt(Math.max(0.05, 1 - Math.pow(2 * z / L, 2))); }
    if (o.belly != null) blob(body, M(o.belly), W * 0.4, H * 0.3, L * 0.4, 0, by - H * 0.2, 0);
    if (o.saddle != null) blob(body, lm(o.saddle), W / 2 * 1.03, H * 0.3, L * 0.3, 0, by + H * 0.18, -L * 0.08);
    if (o.pattern === 'stripes') {
      var n = o.stripes || 7;
      for (var i = 0; i < n; i++) { var z = -L * 0.38 + i * (L * 0.76 / (n - 1)), f = fac(z); var st = blob(body, patM, W / 2 * f * 1.018, H / 2 * f * 1.018, 0.045 * (o.stripeW || 1), 0, by, z); st.rotation.x = (rnd() - 0.5) * 0.35; }
    }
    if (o.pattern === 'spots') {
      for (var s = 0; s < (o.spotN || 18); s++) { var zz = (rnd() - 0.5) * 0.8 * L, aa = (rnd() - 0.5) * 2.8, ff = fac(zz), r = (o.spotR || 0.07) * (0.7 + rnd() * 0.6); var sp = blob(body, patM, r, r * 0.45, r * 1.1, Math.sin(aa) * W / 2 * ff * 0.97, by + Math.cos(aa) * H / 2 * ff * 0.97, zz); sp.rotation.z = -aa; }
    }
    if (o.hump) for (var h = 0; h < o.hump; h++) blob(body, furM, W * 0.3, H * 0.42, L * 0.2, 0, by + H * 0.42, o.hump === 2 ? (h ? -1 : 1) * L * 0.17 : -L * 0.02);
    if (o.spikes) for (var k = 0; k < 6; k++) { var zk = L * 0.34 - k * L * 0.14, fk = fac(zk); var c = new THREE.Mesh(CONE, lm(o.spikeC)); c.scale.set(0.09, 0.3 * fk + 0.08, 0.14); c.position.set(0, by + H / 2 * fk + 0.08, zk); body.add(c); }
    if (o.plates) for (var q = 0; q < 6; q++) { var zq = L * 0.3 - q * L * 0.13, fq = fac(zq); blob(body, lm(o.plateC), 0.05, 0.2 + 0.18 * fq, 0.2, 0, by + H / 2 * fq + 0.12, zq); }
    if (o.mane) blob(body, lm(o.mane), W * 0.46, H * 0.46, L * 0.22, 0, by + H * 0.08, L * 0.36);
    // Legs swing from the hips
    var legs = [], fx = W * 0.3, fz = L * 0.32, hip = legH + 0.05, pawM = o.pawC != null ? lm(o.pawC) : furM, legM = o.legC != null ? lm(o.legC) : furM;
    [[-1, 1, 1], [1, 1, -1], [-1, -1, -1], [1, -1, 1]].forEach(function (q) { legs.push(legPivot(body, q[0] * fx, hip, q[1] * fz, hip, o.legT, legM, pawM, q[2])); });
    // Neck and head
    var headParent = body, hy = by + H * 0.3, hz = L * 0.44 + hs * 0.6, neckG = null;
    if (o.neck) {
      neckG = new THREE.Group(); neckG.position.set(0, by + H * 0.22, L * 0.36); neckG.rotation.x = o.neck.angle; body.add(neckG);
      var nw = o.neck.w || W * 0.28;
      blob(neckG, furM, nw, o.neck.len / 2 + nw * 0.5, nw * 1.05, 0, o.neck.len / 2, 0);
      if (o.neckSpots) for (var ns = 0; ns < o.neckSpots; ns++) { var yy = 0.15 + rnd() * o.neck.len * 0.9, a2 = (rnd() - 0.5) * 3.4; var nsp = blob(neckG, patM, 0.09, 0.11, 0.04, Math.sin(a2) * nw * 0.95, yy, Math.cos(a2) * nw * 0.95); nsp.rotation.y = a2; }
      if (o.neckStripes) for (var nst = 0; nst < o.neckStripes; nst++) { var ny = 0.15 + nst * (o.neck.len / o.neckStripes); var b2 = blob(neckG, patM, nw * 1.05, 0.05, nw * 1.1, 0, ny, 0); b2.rotation.x = 0.25; }
      if (o.neckMane != null) blob(neckG, lm(o.neckMane), nw * 0.3, o.neck.len / 2 + 0.1, nw * 0.55, 0, o.neck.len / 2 + 0.12, -nw * 0.8);
      headParent = neckG; hy = o.neck.len + hs * 0.15; hz = hs * 0.25;
    }
    var head = new THREE.Group(); head.position.set(0, hy, hz); headParent.add(head);
    if (neckG) head.rotation.x = -o.neck.angle + (o.neck.tilt || 0);
    var headM = o.headC != null ? M(o.headC) : furM, front = hs * (o.headL || 1);
    blob(head, headM, hs * (o.headW || 1), hs, front, 0, 0, 0);
    if (o.maneHead != null) blob(head, lm(o.maneHead), hs * 1.55, hs * 1.55, hs * 0.8, 0, -hs * 0.05, -hs * 0.4);
    if (o.faceC != null) blob(head, lm(o.faceC), hs * 0.72, hs * 0.66, hs * 0.5, 0, -hs * 0.08, front * 0.56);
    var noseZ = front * 0.98, noseY = -hs * 0.18;
    if (o.muzL) {
      var mc = o.muzC != null ? lm(o.muzC) : lm(lighten(o.fur, 0.25));
      blob(head, mc, o.muzW, o.muzW * 0.75, o.muzL, 0, -hs * 0.28, front * 0.72 + o.muzL * 0.45);
      noseZ = front * 0.72 + o.muzL * 1.36; noseY = -hs * 0.28 + o.muzW * 0.5;
    }
    if (o.noseC !== null) { var nr = o.noseR || hs * 0.11; blob(head, lm(o.noseC != null ? o.noseC : BLK), nr, nr * 0.75, nr * 0.6, 0, noseY, noseZ); }
    addEyes(head, hs, hs * (o.eyeX || 0.38), hs * 0.2, front * 0.84, o.eyeC, o.eyeR);
    if (o.tears) [-1, 1].forEach(function (s) { var tr = blob(head, lm(BLK), hs * 0.035, hs * 0.2, hs * 0.04, s * hs * 0.26, -hs * 0.14, front * 0.93); tr.rotation.z = s * 0.25; });
    if (o.eyeStripes != null) [-1, 1].forEach(function (s) { var es = blob(head, lm(o.eyeStripes), hs * 0.28, hs * 0.11, hs * 0.08, s * hs * 0.42, hs * 0.14, front * 0.8); es.rotation.z = s * -0.35; });
    if (o.cheeks) [-1, 1].forEach(function (s) { blob(head, lm(0xf6b8c8), hs * 0.12, hs * 0.08, hs * 0.05, s * hs * 0.48, -hs * 0.12, front * 0.82); });
    // Ears
    var ears = [];
    [-1, 1].forEach(function (s) {
      var e = o.ears; if (!e || e === 'none') return;
      var g = new THREE.Group(); head.add(g); ears.push(g); g.userData.side = s;
      var earM = o.earC != null ? lm(o.earC) : headM;
      if (e === 'round') { g.position.set(s * hs * 0.62, hs * 0.72, -hs * 0.08); blob(g, earM, hs * 0.26, hs * 0.26, hs * 0.12, 0, 0, 0); blob(g, lm(o.earIn != null ? o.earIn : lighten(o.fur, 0.45)), hs * 0.15, hs * 0.15, hs * 0.08, 0, 0, hs * 0.06); }
      else if (e === 'up' || e === 'horse') { g.position.set(s * hs * 0.45, hs * 0.75, -hs * 0.08); g.rotation.z = -s * 0.25; var co = new THREE.Mesh(CONE, earM); co.scale.set(hs * (e === 'horse' ? 0.17 : 0.28), hs * 0.55, hs * 0.12); co.position.y = hs * 0.22; g.add(co); var ci = new THREE.Mesh(CONE, lm(lighten(o.fur, 0.5))); ci.scale.set(hs * (e === 'horse' ? 0.09 : 0.16), hs * 0.36, hs * 0.06); ci.position.set(0, hs * 0.18, hs * 0.06); g.add(ci); }
      else if (e === 'elephant') { g.position.set(s * hs * 0.82, hs * 0.05, -hs * 0.2); blob(g, earM, hs * 0.1, hs * 0.9, hs * 0.8, s * hs * 0.12, -hs * 0.05, -hs * 0.25); blob(g, lm(0xe9b9c2), hs * 0.05, hs * 0.6, hs * 0.52, s * hs * 0.2, -hs * 0.05, -hs * 0.22); g.userData.flap = true; }
      else if (e === 'bunny') { g.position.set(s * hs * 0.3, hs * 0.75, -hs * 0.05); g.rotation.z = -s * 0.15; blob(g, earM, hs * 0.2, hs * 0.85, hs * 0.1, 0, hs * 0.8, 0); blob(g, lm(0xf6b8c8), hs * 0.11, hs * 0.65, hs * 0.05, 0, hs * 0.8, hs * 0.06); }
      else if (e === 'small') { g.position.set(s * hs * 0.62, hs * 0.5, -hs * 0.12); blob(g, earM, hs * 0.14, hs * 0.2, hs * 0.08, 0, 0, 0); }
    });
    // Horns, tusks, trunk
    if (o.horns === 'ossicones') [-1, 1].forEach(function (s) { var c = new THREE.Mesh(LEG, furM); c.scale.set(hs * 0.09, hs * 0.5, hs * 0.09); c.position.set(s * hs * 0.25, hs * 1.08, -hs * 0.12); head.add(c); blob(head, lm(0x6b4a2f), hs * 0.13, hs * 0.13, hs * 0.13, s * hs * 0.25, hs * 1.36, -hs * 0.12); });
    if (o.horns === 'dragon') [-1, 1].forEach(function (s) { var c = new THREE.Mesh(CONE, lm(o.hornC || 0xf3e6c4)); c.scale.set(hs * 0.14, hs * 0.75, hs * 0.14); c.position.set(s * hs * 0.38, hs * 0.95, -hs * 0.4); c.rotation.x = -0.65; c.rotation.z = -s * 0.2; head.add(c); });
    if (o.horns === 'trike') {
      var fr = blob(head, lm(o.frillC), hs * 1.35, hs * 1.15, hs * 0.12, 0, hs * 0.5, -hs * 0.5); fr.rotation.x = -0.45;
      [[-1, 0.6, 0.25], [1, 0.6, 0.25], [0, -0.1, 0.95]].forEach(function (h) { var c = new THREE.Mesh(CONE, lm(0xf6ecd2)); c.scale.set(hs * 0.12, hs * (h[0] ? 0.65 : 0.4), hs * 0.12); c.position.set(h[0] * hs * 0.35, h[1] * hs, h[2] * front); c.rotation.x = 1.15; head.add(c); });
    }
    if (o.horns === 'rhino') [[0.95, 0.68, 0.22, 0.75], [0.6, 0.36, 0.16, 0.62]].forEach(function (h) { var c = new THREE.Mesh(CONE, lm(0xe8dcc4)); c.scale.set(hs * h[2], hs * h[1] * 1.6, hs * h[2]); c.position.set(0, hs * 0.1 + (o.muzW || 0.3) * h[3], front * 0.72 + o.muzL * h[0]); c.rotation.x = -0.35; head.add(c); });
    if (o.horns === 'antlers') [-1, 1].forEach(function (s) {
      var ag = new THREE.Group(); ag.position.set(s * hs * 0.3, hs * 0.85, -hs * 0.15); ag.rotation.z = -s * 0.45; ag.rotation.x = -0.25; head.add(ag);
      var am = lm(0xc8a878);
      var main = new THREE.Mesh(LEG, am); main.scale.set(hs * 0.08, hs * 1.7, hs * 0.08); main.position.y = hs * 0.85; ag.add(main);
      [[0.6, 0.7], [1.05, -0.6], [1.45, 0.6]].forEach(function (t) { var tg = new THREE.Group(); tg.position.y = hs * t[0]; tg.rotation.z = -s * t[1] * 0.9; tg.rotation.x = 0.3; ag.add(tg); var tine = new THREE.Mesh(LEG, am); tine.scale.set(hs * 0.06, hs * 0.65, hs * 0.06); tine.position.y = hs * 0.32; tg.add(tine); });
    });
    if (o.tusks) [-1, 1].forEach(function (s) { var c = new THREE.Mesh(CONE, lm(0xfaf5e8)); c.scale.set(hs * 0.09, hs * 0.5, hs * 0.09); c.position.set(s * hs * 0.32, -hs * 0.55, front * 0.72); c.rotation.x = 2.2; head.add(c); });
    var trunk = null;
    if (o.trunk) { trunk = new THREE.Group(); trunk.position.set(0, -hs * 0.2, front * 0.82); trunk.rotation.x = -1.95; head.add(trunk); chainIn(trunk, 5, hs * 0.3, hs * 0.22, hs * 0.11, [0, 0.12, 0.15, 0.2, 0.35], furM); }
    // Tail
    var tail = new THREE.Group(); tail.position.set(0, by + H * 0.2, -L * 0.47); body.add(tail);
    var tt = o.tail === undefined ? 'thin' : o.tail, ts = o.tailS || 1;
    if (tt === 'thin') chainIn(tail, 5, 0.17 * ts, 0.07, 0.05, [-0.7, 0.2, 0.3, 0.35, 0.3], furM, o.tailTip != null ? lm(o.tailTip) : null);
    else if (tt === 'tuft') { var e2 = chainIn(tail, 3, 0.18 * ts, 0.05, 0.04, [-1.1, 0.1, 0.05], furM); blob(e2, lm(o.tuftC != null ? o.tuftC : shade(o.fur, 0.5)), 0.09, 0.09, 0.16, 0, 0, -0.18 * ts); }
    else if (tt === 'bushy') chainIn(tail, 4, 0.18 * ts, 0.12, 0.1, [-0.6, 0.15, 0.1, 0.1], furM, o.tailTip != null ? lm(o.tailTip) : null);
    else if (tt === 'stub') blob(tail, furM, 0.12, 0.11, 0.1, 0, 0, -0.03);
    else if (tt === 'cotton') blob(tail, lm(WHT), 0.15, 0.15, 0.15, 0, 0.03, -0.04);
    else if (tt === 'curly') chainIn(tail, 7, 0.16 * ts, 0.05, 0.04, [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8], furM);
    else if (tt === 'long') { var e3 = chainIn(tail, 6, L * 0.17 * ts, W * 0.3, 0.05, [-0.25, 0.05, 0.05, 0.05, 0.08, 0.1], furM); if (o.spade) { var sd = new THREE.Mesh(CONE, lm(o.spikeC || o.fur)); sd.scale.set(0.2, 0.3, 0.05); sd.rotation.x = -Math.PI / 2; sd.position.z = -L * 0.2; e3.add(sd); } }
    // Wings
    var wings = [];
    if (o.wings) [-1, 1].forEach(function (s) {
      var g = new THREE.Group(); g.position.set(s * W * 0.32, by + H * 0.4, L * 0.12); body.add(g); g.userData.side = s;
      var wm = lm(o.wingC), ws = o.wingS || 1;
      var arm = new THREE.Mesh(LEG, furM); arm.scale.set(0.05, 1.3 * ws, 0.05); arm.rotation.z = -s * Math.PI / 2 + s * 0.35; arm.position.set(s * 0.6 * ws, 0.2 * ws, 0); g.add(arm);
      blob(g, wm, 0.95 * ws, 0.03, 0.5 * ws, s * 0.85 * ws, 0.05, -0.32 * ws);
      blob(g, wm, 0.55 * ws, 0.03, 0.42 * ws, s * 1.35 * ws, 0.1, -0.5 * ws);
      wings.push(g);
    });
    return done(R, { seatY: by + H * 0.47 + (o.hump ? H * 0.28 : 0), legs: legs, head: head, ears: ears, torso: torso, tail: tail, wings: wings, trunk: trunk, move: o.move || 'walk', hover: o.hover || 0, legSpeed: o.legSpeed, flapSpeed: o.flapSpeed || 2, flapAmp: o.flapAmp != null ? o.flapAmp : 0.25, wingBase: o.wingBase || 0.15 }, o.size);
  }

  /* Birds (parrots, ducks, swans, peacocks, penguins, the phoenix) */
  function bird(o) {
    var R = newRoot(), body = R.body, M = o.glow ? gm : lm;
    var legH = o.legLen != null ? o.legLen : 0.3, W = o.W || 0.5, H = o.H || 0.5, L = o.L || 0.75, hs = o.head || 0.24;
    var up = !!o.upright, by = up ? legH + L * 0.45 : legH + H * 0.45;
    var torso = up ? blob(body, M(o.bodyC), W / 2, L / 2, H / 2, 0, by, 0) : blob(body, M(o.bodyC), W / 2, H / 2, L / 2, 0, by, 0);
    if (o.bellyC != null) { if (up) blob(body, M(o.bellyC), W * 0.4, L * 0.42, H * 0.3, 0, by - L * 0.04, H * 0.2); else blob(body, M(o.bellyC), W * 0.38, H * 0.34, L * 0.36, 0, by - H * 0.12, L * 0.08); }
    var head = new THREE.Group(), neck = null, hp = body;
    if (up) head.position.set(0, by + L * 0.45 + hs * 0.35, 0.02);
    else if (o.neckLen) {
      neck = new THREE.Group(); neck.position.set(0, by + H * 0.2, L * 0.34); neck.rotation.x = o.neckAngle != null ? o.neckAngle : 0.25; body.add(neck);
      blob(neck, M(o.neckC != null ? o.neckC : o.bodyC), hs * 0.45, o.neckLen / 2 + hs * 0.25, hs * 0.45, 0, o.neckLen / 2, 0);
      hp = neck; head.position.set(0, o.neckLen + hs * 0.25, hs * 0.15); head.rotation.x = -(o.neckAngle != null ? o.neckAngle : 0.25);
    } else head.position.set(0, by + H * 0.42, L * 0.4 + hs * 0.35);
    hp.add(head);
    blob(head, M(o.headC != null ? o.headC : o.bodyC), hs, hs, hs * 1.05, 0, 0, 0);
    if (o.faceC != null) blob(head, M(o.faceC), hs * 0.72, hs * 0.62, hs * 0.45, 0, -hs * 0.05, hs * 0.62);
    if (o.flatBeak) blob(head, lm(o.beakC), hs * 0.4, hs * 0.13, hs * 0.6, 0, -hs * 0.18, hs * 1.05);
    else { var bl = o.beakLen || 0.6; var bk = new THREE.Mesh(CONE, lm(o.beakC)); bk.scale.set(hs * 0.3, hs * bl, hs * 0.3); bk.rotation.x = Math.PI / 2 + (o.beakDown || 0); bk.position.set(0, -hs * 0.12, hs * 0.95 + hs * bl * 0.4); head.add(bk); }
    if (o.beakBase != null) blob(head, lm(o.beakBase), hs * 0.22, hs * 0.18, hs * 0.15, 0, -hs * 0.1, hs * 0.95);
    addEyes(head, hs, hs * 0.48, hs * 0.2, hs * 0.78, o.eyeC, 0.17);
    if (o.cheekC != null) [-1, 1].forEach(function (s) { blob(head, lm(o.cheekC), hs * 0.2, hs * 0.16, hs * 0.08, s * hs * 0.62, -hs * 0.05, hs * 0.55); });
    if (o.crest) for (var k = 0; k < 3; k++) { var cg = new THREE.Group(); cg.position.set(0, hs * 0.85, -hs * 0.1); cg.rotation.z = (k - 1) * 0.35; cg.rotation.x = -0.2; head.add(cg); var cs = new THREE.Mesh(LEG, M(o.crestC)); cs.scale.set(hs * 0.05, hs * 0.6, hs * 0.05); cs.position.y = hs * 0.3; cg.add(cs); blob(cg, M(o.crestTip != null ? o.crestTip : o.crestC), hs * 0.11, hs * 0.13, hs * 0.08, 0, hs * 0.62, 0); }
    // Wings
    var wings = [];
    [-1, 1].forEach(function (s) {
      var g = new THREE.Group(); body.add(g); g.userData.side = s; var ws = o.wingS || 1;
      if (o.bigWings) { g.position.set(s * W * 0.35, by + H * 0.2, 0.02); blob(g, M(o.wingC), 0.75 * ws, 0.04, 0.3 * ws, s * 0.65 * ws, 0, -0.04); if (o.wingTip != null) blob(g, M(o.wingTip), 0.35 * ws, 0.045, 0.24 * ws, s * 1.15 * ws, 0, -0.08); }
      else if (up) { g.position.set(s * W * 0.48, by + L * 0.2, 0); blob(g, M(o.wingC), 0.07, L * 0.34, H * 0.25, s * 0.03, -L * 0.25, 0); }
      else { g.position.set(s * W * 0.43, by + H * 0.18, 0.02); blob(g, M(o.wingC), 0.07, H * 0.35, L * 0.4, s * 0.02, -H * 0.12, -L * 0.06); }
      wings.push(g);
    });
    // Legs
    var legs = [];
    if (legH > 0.05) [-1, 1].forEach(function (s) { var g = legPivot(body, s * W * 0.2, legH + 0.05, up ? 0.02 : -L * 0.05, legH + 0.05, 0.035, lm(o.legC), null, s); blob(g, lm(o.legC), 0.09, 0.025, 0.14, 0, -(legH + 0.05) + 0.03, 0.06); legs.push(g); });
    else [-1, 1].forEach(function (s) { blob(body, lm(o.legC), 0.12, 0.04, 0.16, s * W * 0.22, 0.04, 0.12); });
    // Tail
    var tail = new THREE.Group(); tail.position.set(0, up ? legH + 0.15 : by + H * 0.1, up ? -H * 0.4 : -L * 0.45); body.add(tail);
    if (o.tailType === 'fan') {
      for (var f = 0; f < 11; f++) {
        var g2 = new THREE.Group(); g2.rotation.z = -1.3 + f * 0.26; g2.rotation.x = -0.3; tail.add(g2);
        blob(g2, lm(o.tailC), 0.17, 1.05, 0.04, 0, 1.0, 0);
        [0.035, -0.035].forEach(function (zz) { blob(g2, lm(0x3fbf8a), 0.15, 0.16, 0.02, 0, 1.72, zz); blob(g2, lm(0x1f4fb0), 0.08, 0.09, 0.025, 0, 1.72, zz * 1.3); });
      }
    } else if (o.tailType === 'flame') {
      [0xff4a2a, 0xff8c1a, 0xffd23a, 0xff8c1a, 0xff4a2a].forEach(function (col, fl) { var g3 = new THREE.Group(); g3.rotation.y = (fl - 2) * 0.2; g3.rotation.x = 0.2; tail.add(g3); blob(g3, gm(col), 0.1, 0.04, 0.95 - Math.abs(fl - 2) * 0.13, 0, 0, -0.8); });
    } else if (o.tailType === 'long') {
      [-1, 1].forEach(function (s) { var g4 = new THREE.Group(); g4.rotation.y = s * 0.08; g4.rotation.x = 0.3; tail.add(g4); blob(g4, lm(o.tailC), 0.07, 0.03, 0.6, 0, 0, -0.55); });
    } else { var tb = blob(tail, M(o.tailC != null ? o.tailC : o.bodyC), W * 0.25, 0.06, L * 0.22, 0, 0.05, -L * 0.1); tb.rotation.x = up ? 0.5 : -0.35; }
    return done(R, { legs: legs, head: head, torso: torso, tail: o.tailType === 'fan' ? null : tail, wings: wings, move: o.move || 'walk', hover: o.hover || 0, flapSpeed: o.flapSpeed || 3, flapAmp: o.flapAmp != null ? o.flapAmp : 0.15, wingBase: o.wingBase || 0, legSpeed: 12, legAmp: 0.5 }, o.size);
  }

  /* Ocean animals */
  function fish(o) {
    var R = newRoot(), body = R.body, s = 1, c = lm(o.c);
    blob(body, c, 0.17, 0.27, 0.42, 0, 0, 0);
    if (o.bellyC != null) blob(body, lm(o.bellyC), 0.13, 0.14, 0.32, 0, -0.12, 0.02);
    if (o.stripeC != null) [0.17, -0.1].forEach(function (z) { var f = Math.sqrt(1 - Math.pow(z / 0.42, 2)); blob(body, lm(o.stripeC), 0.175 * f, 0.275 * f, 0.05, 0, 0, z); });
    var tail = new THREE.Group(); tail.position.set(0, 0, -0.36); body.add(tail);
    var fin = lm(o.finC != null ? o.finC : o.c);
    [-1, 1].forEach(function (k) { var f = blob(tail, fin, 0.03, 0.2, 0.13, 0, k * 0.1, -0.12); f.rotation.x = k * 0.65; });
    blob(body, fin, 0.025, 0.12, 0.15, 0, 0.26, -0.05).rotation.x = 0.4;
    [-1, 1].forEach(function (k) { blob(body, fin, 0.1, 0.02, 0.07, k * 0.17, -0.06, 0.08).rotation.z = k * -0.5; });
    [-1, 1].forEach(function (k) { blob(body, lm(WHT), 0.03, 0.055, 0.055, k * 0.14, 0.07, 0.25); blob(body, lm(BLK), 0.02, 0.035, 0.035, k * 0.16, 0.07, 0.265); blob(body, highlightMat, 0.01, 0.012, 0.012, k * 0.172, 0.085, 0.275); });
    return done(R, { tail: tail, move: 'swim', hover: 0.5, fishWag: true }, o.size || 1.4);
  }
  function shark(o) {
    var R = newRoot(), body = R.body, c = lm(o.c);
    blob(body, c, 0.38, 0.4, 1.25, 0, 0, 0);
    blob(body, lm(WHT), 0.3, 0.22, 1.05, 0, -0.18, 0.1);
    var dor = new THREE.Mesh(CONE, c); dor.scale.set(0.08, 0.62, 0.4); dor.position.set(0, 0.52, -0.05); dor.rotation.x = -0.35; body.add(dor);
    [-1, 1].forEach(function (k) { var f = blob(body, c, 0.42, 0.04, 0.18, k * 0.45, -0.15, 0.25); f.rotation.z = k * -0.4; f.rotation.y = k * 0.45; });
    var tail = new THREE.Group(); tail.position.set(0, 0.05, -1.1); body.add(tail);
    blob(tail, c, 0.15, 0.15, 0.32, 0, 0, -0.2);
    var t1 = blob(tail, c, 0.05, 0.45, 0.18, 0, 0.3, -0.48); t1.rotation.x = 0.55;
    var t2 = blob(tail, c, 0.05, 0.28, 0.14, 0, -0.18, -0.42); t2.rotation.x = -0.6;
    [-1, 1].forEach(function (k) { blob(body, lm(BLK), 0.07, 0.085, 0.06, k * 0.27, 0.1, 0.92); blob(body, highlightMat, 0.025, 0.025, 0.02, k * 0.29, 0.13, 0.96); });
    blob(body, lm(0x4a3a40), 0.16, 0.025, 0.04, 0, -0.1, 1.13);
    blob(body, lm(0xf6b8c8), 0.07, 0.04, 0.03, -0.28, -0.03, 0.95); blob(body, lm(0xf6b8c8), 0.07, 0.04, 0.03, 0.28, -0.03, 0.95);
    return done(R, { seatY: 0.36, tail: tail, move: 'swim', hover: 0.75, fishWag: true }, o.size || 1);
  }
  function turtle(o) {
    var R = newRoot(), body = R.body, c = lm(o.c), skin = lm(o.skin);
    var shell = new THREE.Mesh(DOME, c); shell.scale.set(0.55, 0.42, 0.66); body.add(shell);
    blob(body, lm(0xe9d79a), 0.5, 0.08, 0.6, 0, 0.02, 0);
    [[0, 0.3, 0.05, 0.16], [0, 0.27, -0.3, 0.14], [0, 0.27, 0.36, 0.13], [-0.27, 0.24, 0.08, 0.12], [0.27, 0.24, 0.08, 0.12], [-0.25, 0.22, -0.25, 0.11], [0.25, 0.22, -0.25, 0.11]].forEach(function (q) {
      var sy = 0.42 * Math.sqrt(Math.max(0.02, 1 - Math.pow(q[0] / 0.55, 2) - Math.pow(q[2] / 0.66, 2)));
      var pl = blob(body, lm(o.plate), q[3], 0.025, q[3] * 1.1, q[0], sy - 0.005, q[2]); pl.rotation.z = -q[0] * 1.3; pl.rotation.x = q[2] * 1.0;
    });
    blob(body, c, 0.57, 0.05, 0.68, 0, 0.03, 0);
    var head = new THREE.Group(); head.position.set(0, 0.1, 0.72); body.add(head);
    blob(head, skin, 0.17, 0.15, 0.2, 0, 0, 0.05);
    addEyes(head, 0.17, 0.09, 0.05, 0.17, 0x2b2026, 0.2);
    blob(head, lm(0x4a3a40), 0.06, 0.012, 0.02, 0, -0.04, 0.24);
    var legs = [];
    [[-1, 1, 0.6, 1], [1, 1, 0.6, -1], [-1, -1, 0.4, -1], [1, -1, 0.4, 1]].forEach(function (q) {
      var g = new THREE.Group(); g.position.set(q[0] * 0.45, 0.02, q[1] * 0.38); body.add(g);
      var f = blob(g, skin, q[2] * 0.55, 0.04, q[2] * 0.3, q[0] * q[2] * 0.45, 0, q[1] * 0.04); f.rotation.y = q[0] * q[1] * -0.5;
      g.userData.axis = 'z'; g.userData.dir = q[3]; legs.push(g);
    });
    var tail = new THREE.Group(); tail.position.set(0, 0.02, -0.66); body.add(tail); blob(tail, skin, 0.06, 0.04, 0.12, 0, 0, -0.06);
    return done(R, { seatY: 0.42, legs: legs, head: head, tail: tail, move: 'swim', hover: 0.6, legSpeed: 4, legAmp: 0.5 }, o.size || 1.15);
  }
  function jelly(o) {
    var R = newRoot(), body = R.body;
    var bell = new THREE.Mesh(DOME, tm(o.c, 0.72)); bell.scale.set(0.5, 0.48, 0.5); bell.position.y = 0.12; body.add(bell);
    blob(body, gm(lighten(o.c, 0.4)), 0.26, 0.2, 0.26, 0, 0.22, 0);
    for (var fr = 0; fr < 10; fr++) { var fa = fr / 10 * Math.PI * 2; blob(body, tm(lighten(o.c, 0.2), 0.8), 0.09, 0.06, 0.09, Math.cos(fa) * 0.47, 0.12, Math.sin(fa) * 0.47); }
    var tents = [];
    for (var i = 0; i < 7; i++) {
      var a = i / 7 * Math.PI * 2, g = new THREE.Group(); g.position.set(Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3); body.add(g);
      blob(g, tm(o.c, 0.7), 0.03, 0.14, 0.03, 0, -0.12, 0); blob(g, tm(lighten(o.c, 0.25), 0.65), 0.028, 0.14, 0.028, 0.04, -0.36, 0); blob(g, tm(lighten(o.c, 0.45), 0.6), 0.024, 0.13, 0.024, 0, -0.6, 0); tents.push(g);
    }
    addEyes(body, 0.4, 0.14, 0.32, 0.44, 0x2b2026, 0.14);
    blob(body, lm(0x4a3a40), 0.06, 0.015, 0.02, 0, 0.22, 0.47);
    return done(R, { move: 'jelly', hover: 0.72, tents: tents, bell: bell }, o.size || 0.95);
  }
  function crab(o) {
    var R = newRoot(), body = R.body, c = lm(o.c), by = 0.38;
    var torso = blob(body, c, 0.5, 0.22, 0.38, 0, by, 0);
    blob(body, lm(lighten(o.c, 0.35)), 0.38, 0.12, 0.28, 0, by - 0.1, 0.02);
    var legs = sideLegs(body, c, 3, by - 0.02, 0.12, 0.16, 0.42, 0.045, 0.75);
    [-1, 1].forEach(function (s) {
      var g = new THREE.Group(); g.position.set(s * 0.32, by + 0.02, 0.28); body.add(g);
      blob(g, c, 0.07, 0.07, 0.2, s * 0.06, 0, 0.14);
      blob(g, c, 0.15, 0.12, 0.17, s * 0.1, 0.04, 0.38);
      blob(g, c, 0.06, 0.05, 0.12, s * 0.14, 0.14, 0.46);
    });
    [-1, 1].forEach(function (s) { var st = new THREE.Mesh(LEG, c); st.scale.set(0.03, 0.22, 0.03); st.position.set(s * 0.12, by + 0.28, 0.24); body.add(st); blob(body, lm(WHT), 0.07, 0.07, 0.07, s * 0.12, by + 0.42, 0.25); blob(body, lm(BLK), 0.04, 0.045, 0.03, s * 0.12, by + 0.43, 0.31); blob(body, highlightMat, 0.013, 0.013, 0.01, s * 0.12 + 0.012, by + 0.45, 0.335); });
    blob(body, lm(0x6a2a2a), 0.1, 0.018, 0.03, 0, by - 0.02, 0.37);
    return done(R, { legs: legs, torso: torso, move: 'side', legSpeed: 15, legAmp: 0.35 }, o.size || 1.15);
  }

  /* Critters: scorpion, spider, snake, caterpillar, frog, bee, butterfly */
  function sideLegs(body, c, n, y, z0, dz, spread, thick, len) {
    var legs = [];
    [-1, 1].forEach(function (s) {
      for (var i = 0; i < n; i++) {
        var g = new THREE.Group(); g.position.set(s * 0.15, y, z0 - i * dz); body.add(g);
        var base = -s * (((n - 1) / 2) - i) * spread; g.rotation.y = base; g.userData.base = base; g.userData.axis = 'y'; g.userData.dir = (i % 2 ? 1 : -1) * s;
        var a = new THREE.Mesh(LEG, c); a.scale.set(thick, len * 0.45, thick); a.rotation.z = -s * 0.78; a.position.set(s * len * 0.16, len * 0.16, 0); g.add(a);
        var b = new THREE.Mesh(LEG, c); b.scale.set(thick * 0.85, len * 0.85, thick * 0.85); b.rotation.z = s * 0.36; b.position.set(s * len * 0.46, -len * 0.09, 0); g.add(b);
        legs.push(g);
      }
    });
    return legs;
  }
  function scorpion(o) {
    var R = newRoot(), body = R.body, c = lm(o.c), dk = lm(shade(o.c, 0.65)), by = 0.3;
    var torso = blob(body, c, 0.3, 0.15, 0.42, 0, by, -0.02);
    [-0.15, 0.05].forEach(function (z) { blob(body, dk, 0.305, 0.06, 0.04, 0, by + 0.09, z); });
    blob(body, c, 0.24, 0.15, 0.2, 0, by + 0.02, 0.38);
    addEyes(body, 0.25, 0.09, by + 0.12, 0.54, 0x2b2026, 0.17);
    var legs = sideLegs(body, c, 4, by - 0.02, 0.18, 0.14, 0.35, 0.03, 0.55);
    [-1, 1].forEach(function (s) { var g = new THREE.Group(); g.position.set(s * 0.2, by, 0.48); body.add(g); blob(g, c, 0.05, 0.05, 0.18, s * 0.08, 0, 0.12); blob(g, c, 0.11, 0.09, 0.14, s * 0.16, 0, 0.32); blob(g, c, 0.045, 0.04, 0.1, s * 0.2, 0.06, 0.42); });
    var tail = new THREE.Group(); tail.position.set(0, by + 0.04, -0.4); body.add(tail);
    var end = chainIn(tail, 5, 0.17, 0.09, 0.065, [0.95, 0.55, 0.55, 0.5, 0.45], c);
    blob(end, dk, 0.09, 0.09, 0.1, 0, 0, -0.2);
    return done(R, { legs: legs, torso: torso, tail: tail, move: 'walk', legSpeed: 14, legAmp: 0.3 }, o.size || 1.1);
  }
  function spider(o) {
    var R = newRoot(), body = R.body, c = lm(o.c), by = 0.48;
    var torso = blob(body, c, 0.36, 0.32, 0.4, 0, by + 0.08, -0.34);
    if (o.markC != null) { blob(body, lm(o.markC), 0.16, 0.05, 0.18, 0, by + 0.38, -0.32); blob(body, lm(o.markC), 0.09, 0.04, 0.09, 0, by + 0.33, -0.08); }
    var head = new THREE.Group(); head.position.set(0, by, 0.1); body.add(head);
    blob(head, c, 0.26, 0.22, 0.26, 0, 0, 0);
    [-1, 1].forEach(function (s) { blob(head, lm(WHT), 0.085, 0.095, 0.05, s * 0.1, 0.08, 0.21); blob(head, lm(BLK), 0.05, 0.06, 0.03, s * 0.1, 0.07, 0.25); blob(head, highlightMat, 0.016, 0.016, 0.01, s * 0.1 + 0.015, 0.1, 0.275); blob(head, lm(BLK), 0.03, 0.03, 0.02, s * 0.06, 0.17, 0.2); });
    blob(head, lm(0xf6b8c8), 0.04, 0.025, 0.02, -0.17, -0.02, 0.19); blob(head, lm(0xf6b8c8), 0.04, 0.025, 0.02, 0.17, -0.02, 0.19);
    var legs = sideLegs(body, c, 4, by, 0.18, 0.12, 0.38, 0.035, 0.95);
    return done(R, { legs: legs, head: head, torso: torso, move: 'walk', legSpeed: 13, legAmp: 0.3 }, o.size || 1);
  }
  function segBody(o, n, rFn, spacing, eyesBig) {
    var R = newRoot(), body = R.body, segs = [];
    for (var i = 0; i < n; i++) {
      var g = new THREE.Group(), r = rFn(i); g.position.set(0, r * 0.85, -i * spacing); body.add(g);
      var mc = o.c2 != null && i % 2 ? lm(o.c2) : lm(o.c);
      blob(g, mc, r, r * 0.85, Math.max(r, spacing * 0.75), 0, 0, 0);
      g.userData.y0 = g.position.y; segs.push(g);
    }
    var h = segs[0], hr = rFn(0);
    [-1, 1].forEach(function (s) { blob(h, lm(WHT), hr * 0.3, hr * 0.32, hr * 0.2, s * hr * 0.42, hr * 0.38, hr * 0.62); blob(h, lm(BLK), hr * 0.17, hr * 0.2, hr * 0.12, s * hr * 0.44, hr * 0.38, hr * 0.76); blob(h, highlightMat, hr * 0.06, hr * 0.06, hr * 0.04, s * hr * 0.44 + hr * 0.06, hr * 0.46, hr * 0.84); });
    return { R: R, segs: segs };
  }
  function snake(o) {
    var S = segBody(o, 13, function (i) { return i === 0 ? 0.19 : 0.15 * (1 - i / 17); }, 0.2);
    var h = S.segs[0];
    var tongue = new THREE.Group(); tongue.position.set(0, -0.02, 0.2); h.add(tongue);
    blob(tongue, lm(0xe84a5f), 0.02, 0.01, 0.1, 0, 0, 0.08); blob(tongue, lm(0xe84a5f), 0.015, 0.01, 0.05, -0.03, 0, 0.17).rotation.y = 0.4; blob(tongue, lm(0xe84a5f), 0.015, 0.01, 0.05, 0.03, 0, 0.17).rotation.y = -0.4;
    return done(S.R, { segs: S.segs, tongue: tongue, move: 'slither' }, o.size || 1.3);
  }
  function caterpillar(o) {
    var S = segBody(o, 7, function (i) { return i === 0 ? 0.2 : 0.17; }, 0.22);
    var h = S.segs[0];
    [-1, 1].forEach(function (s) { var a = new THREE.Mesh(LEG, lm(BLK)); a.scale.set(0.015, 0.22, 0.015); a.position.set(s * 0.08, 0.24, 0.05); a.rotation.z = -s * 0.3; h.add(a); blob(h, lm(o.c2 != null ? o.c2 : 0xffd23a), 0.04, 0.04, 0.04, s * 0.115, 0.34, 0.05); });
    blob(h, lm(0xf6b8c8), 0.05, 0.03, 0.02, -0.13, -0.02, 0.15); blob(h, lm(0xf6b8c8), 0.05, 0.03, 0.02, 0.13, -0.02, 0.15);
    S.segs.slice(1).forEach(function (g) { [-1, 1].forEach(function (s) { blob(g, lm(BLK), 0.03, 0.05, 0.03, s * 0.1, -0.13, 0); }); });
    return done(S.R, { segs: S.segs, move: 'inch' }, o.size || 1.2);
  }
  function frog(o) {
    var R = newRoot(), body = R.body, c = lm(o.c), by = 0.32;
    var torso = blob(body, c, 0.38, 0.27, 0.42, 0, by, 0); torso.rotation.x = -0.2;
    blob(body, lm(o.bellyC != null ? o.bellyC : lighten(o.c, 0.5)), 0.3, 0.2, 0.3, 0, by - 0.08, 0.12);
    if (o.spotC != null) [[0.12, 0.05], [-0.15, -0.08], [0.05, -0.18]].forEach(function (p) { blob(body, lm(o.spotC), 0.07, 0.03, 0.07, p[0], by + 0.24, p[1]); });
    [-1, 1].forEach(function (s) { blob(body, c, 0.14, 0.14, 0.14, s * 0.18, by + 0.22, 0.18); blob(body, lm(WHT), 0.1, 0.1, 0.06, s * 0.18, by + 0.25, 0.28); blob(body, lm(BLK), 0.055, 0.06, 0.03, s * 0.18, by + 0.25, 0.33); blob(body, highlightMat, 0.02, 0.02, 0.015, s * 0.18 + 0.02, by + 0.28, 0.355); });
    blob(body, lm(0x3a3036), 0.2, 0.018, 0.03, 0, by + 0.02, 0.4);
    blob(body, lm(0xf6b8c8), 0.05, 0.03, 0.02, -0.25, by + 0.05, 0.33); blob(body, lm(0xf6b8c8), 0.05, 0.03, 0.02, 0.25, by + 0.05, 0.33);
    [-1, 1].forEach(function (s) { blob(body, c, 0.12, 0.13, 0.22, s * 0.33, 0.15, -0.16); blob(body, c, 0.12, 0.03, 0.17, s * 0.4, 0.03, 0.02); });
    var legs = [-1, 1].map(function (s) { return legPivot(body, s * 0.2, 0.25, 0.25, 0.25, 0.05, c, c, s); });
    return done(R, { legs: legs, torso: torso, move: 'hop' }, o.size || 1.2);
  }
  function bee(o) {
    var R = newRoot(), body = R.body;
    var torso = blob(body, lm(o.c), 0.24, 0.22, 0.32, 0, 0, -0.05);
    [-0.2, -0.05, 0.1].forEach(function (z) { var f = Math.sqrt(Math.max(0.05, 1 - Math.pow((z + 0.05) / 0.32, 2))); blob(body, lm(BLK), 0.245 * f, 0.225 * f, 0.04, 0, 0, z); });
    var head = new THREE.Group(); head.position.set(0, 0.03, 0.3); body.add(head);
    blob(head, lm(0x3a3036), 0.15, 0.15, 0.14, 0, 0, 0);
    [-1, 1].forEach(function (s) { blob(head, lm(WHT), 0.05, 0.055, 0.03, s * 0.06, 0.03, 0.12); blob(head, lm(BLK), 0.028, 0.032, 0.02, s * 0.06, 0.03, 0.145); blob(head, highlightMat, 0.01, 0.01, 0.008, s * 0.06 + 0.01, 0.045, 0.155); var a = new THREE.Mesh(LEG, lm(BLK)); a.scale.set(0.012, 0.16, 0.012); a.position.set(s * 0.06, 0.17, 0.04); a.rotation.z = -s * 0.3; head.add(a); blob(head, lm(BLK), 0.025, 0.025, 0.025, s * 0.085, 0.25, 0.04); });
    blob(head, lm(0xf6b8c8), 0.03, 0.02, 0.01, -0.1, -0.04, 0.11); blob(head, lm(0xf6b8c8), 0.03, 0.02, 0.01, 0.1, -0.04, 0.11);
    var st = new THREE.Mesh(CONE, lm(BLK)); st.scale.set(0.04, 0.1, 0.04); st.rotation.x = -Math.PI / 2; st.position.set(0, 0, -0.4); body.add(st);
    var wings = [-1, 1].map(function (s) { var g = new THREE.Group(); g.position.set(s * 0.08, 0.2, 0); body.add(g); g.userData.side = s; blob(g, tm(0xffffff, 0.75), 0.26, 0.02, 0.14, s * 0.25, 0.02, -0.05); return g; });
    return done(R, { wings: wings, torso: torso, move: 'fly', hover: 1.3, flapSpeed: 40, flapAmp: 0.5, wingBase: 0.3 }, o.size || 1.2);
  }
  function butterfly(o) {
    var R = newRoot(), body = R.body;
    blob(body, lm(0x3a3036), 0.05, 0.05, 0.28, 0, 0, 0);
    var head = new THREE.Group(); head.position.set(0, 0.01, 0.3); body.add(head);
    blob(head, lm(0x3a3036), 0.07, 0.07, 0.07, 0, 0, 0);
    [-1, 1].forEach(function (s) { var a = new THREE.Mesh(LEG, lm(BLK)); a.scale.set(0.01, 0.22, 0.01); a.position.set(s * 0.04, 0.1, 0.08); a.rotation.x = 0.5; a.rotation.z = -s * 0.3; head.add(a); blob(head, lm(BLK), 0.02, 0.02, 0.02, s * 0.07, 0.19, 0.17); });
    var wings = [-1, 1].map(function (s) {
      var g = new THREE.Group(); body.add(g); g.userData.side = s;
      blob(g, lm(o.c), 0.38, 0.015, 0.28, s * 0.36, 0, 0.12); blob(g, lm(o.c2), 0.27, 0.015, 0.2, s * 0.27, 0, -0.2);
      blob(g, lm(o.dotC), 0.08, 0.02, 0.08, s * 0.45, 0.005, 0.15); blob(g, lm(o.dotC), 0.05, 0.02, 0.05, s * 0.28, 0.005, -0.22);
      blob(g, lm(BLK), 0.4, 0.012, 0.035, s * 0.38, 0.001, 0.36).rotation.y = s * 0.15;
      return g;
    });
    return done(R, { wings: wings, move: 'fly', hover: 1.7, flapSpeed: 12, flapAmp: 0.75, wingBase: 0.35 }, o.size || 1.3);
  }

  /* ---------- Every animal in the game ---------- */
  // looks: [name, colour, rare?]. home: where they live once adopted. hab: land, water or air.
  var SPECIES = {
    tiger: { name: 'Tiger', emoji: '🐯', home: 'safari', hab: 'land', v: 25, speed: 2.2, baby: 'tiger cub', looks: [['Orange', 0xf08a2c], ['White', 0xf1eee8, 1], ['Golden', 0xf2c25a, 1]],
      build: function (c, p, r) { var w = p.color === 'White'; return quad({ rnd: r, fur: c, L: 1.7, W: 0.72, H: 0.7, legLen: 0.62, legT: 0.14, head: 0.42, muzL: 0.17, muzW: 0.3, muzC: WHT, noseC: 0xe08a9a, ears: 'round', earIn: WHT, tail: 'thin', tailTip: BLK, pattern: 'stripes', stripes: 9, patC: w ? 0x6b6870 : 0x2b2629, belly: WHT, eyeC: w ? 0x4fa3e8 : 0xc98a10, size: 1.15 }); } },
    lion: { name: 'Lion', emoji: '🦁', home: 'safari', hab: 'land', v: 25, speed: 2, baby: 'lion cub', looks: [['Golden', 0xdcaa5e], ['Sandy', 0xe8c88e], ['White', 0xf1ebdf, 1]],
      build: function (c, p, r) { var w = p.color === 'White'; return quad({ rnd: r, fur: c, L: 1.75, W: 0.74, H: 0.72, legLen: 0.65, legT: 0.15, head: 0.42, muzL: 0.17, muzW: 0.3, muzC: lighten(c, 0.5), noseC: 0x8a5a4a, ears: 'round', tail: 'tuft', tuftC: w ? 0xd9cbb5 : 0x7a4a22, maneHead: p.baby ? null : (w ? 0xe6dccb : 0xa8652a), mane: p.baby ? null : (w ? 0xe6dccb : 0xa8652a), belly: lighten(c, 0.3), eyeC: 0xc98a10, size: 1.15 }); } },
    cheetah: { name: 'Cheetah', emoji: '🐆', home: 'safari', hab: 'land', v: 24, speed: 3.4, baby: 'cheetah cub', looks: [['Spotted', 0xe8b964], ['King', 0xdba552, 1]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 1.6, W: 0.52, H: 0.55, legLen: 0.82, legT: 0.1, head: 0.33, muzL: 0.13, muzW: 0.24, muzC: WHT, noseC: BLK, ears: 'round', earIn: WHT, tail: 'thin', tailTip: BLK, tailS: 1.2, pattern: 'spots', spotN: p.color === 'King' ? 14 : 26, spotR: p.color === 'King' ? 0.11 : 0.06, belly: WHT, tears: true, eyeC: 0xc98a10, size: 1.1 }); } },
    zebra: { name: 'Zebra', emoji: '🦓', home: 'safari', hab: 'land', v: 20, speed: 2.4, baby: 'zebra foal', looks: [['Black & white', 0xf5f2ea], ['Brown & white', 0xf3ece0, 1]],
      build: function (c, p, r) { var pc = p.color === 'Brown & white' ? 0x6b4a2f : 0x2b2629; return quad({ rnd: r, fur: c, L: 1.7, W: 0.62, H: 0.75, legLen: 0.95, legT: 0.12, pawC: BLK, head: 0.3, headL: 1.1, muzL: 0.3, muzW: 0.25, muzC: 0x6a6470, noseC: 0x3a3036, noseR: 0.06, neck: { len: 0.95, angle: 0.55, tilt: 0.35 }, neckStripes: 5, neckMane: pc, ears: 'horse', tail: 'tuft', tuftC: pc, pattern: 'stripes', stripes: 11, stripeW: 1.3, patC: pc, size: 1.15 }); } },
    elephant: { name: 'Elephant', emoji: '🐘', home: 'safari', hab: 'land', v: 30, speed: 1.4, baby: 'baby elephant', looks: [['Gray', 0x9aa0a8], ['Dusty', 0xb3a596], ['Pink', 0xf2b8c6, 1]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 2.1, W: 1.35, H: 1.4, legLen: 0.9, legT: 0.3, pawC: lighten(c, 0.3), head: 0.62, muzL: 0, noseC: null, ears: 'elephant', trunk: true, tusks: !p.baby, tail: 'tuft', eyeR: 0.09, eyeX: 0.45, size: 1.3, legSpeed: 6 }); } },
    fox: { name: 'Fox', emoji: '🦊', home: 'garden', hab: 'land', v: 18, speed: 2.6, baby: 'fox kit', looks: [['Red', 0xe8782a], ['Golden', 0xe8a24a], ['Silver', 0x8a8a94, 1]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 1.25, W: 0.48, H: 0.5, legLen: 0.5, legT: 0.08, legC: 0x3a3036, pawC: 0x2b2629, head: 0.32, headW: 1.08, muzL: 0.36, muzW: 0.17, muzC: WHT, noseC: BLK, noseR: 0.035, ears: 'up', earC: c, tail: 'bushy', tailS: 1.35, tailTip: WHT, belly: WHT, eyeC: 0xd9a020, size: 1.05 }); } },
    deer: { name: 'Deer', emoji: '🦌', home: 'garden', hab: 'land', v: 20, speed: 2.4, baby: 'fawn', looks: [['Brown', 0xa8703e], ['Spotted', 0xb8804a], ['White', 0xf1ece2, 1]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 1.5, W: 0.55, H: 0.62, legLen: 1.0, legT: 0.08, pawC: 0x3a3036, head: 0.3, headL: 1.25, muzL: 0.24, muzW: 0.16, muzC: lighten(c, 0.35), noseC: BLK, noseR: 0.035, neck: { len: 0.7, angle: 0.5, tilt: 0.4, w: 0.15 }, ears: 'up', earC: c, horns: !p.baby && p.gender === 'boy' ? 'antlers' : null, tail: 'cotton', belly: lighten(c, 0.55), pattern: p.baby || p.color === 'Spotted' ? 'spots' : null, spotN: 16, spotR: 0.05, patC: WHT, eyeR: 0.16, size: 1.1, legSpeed: 7 }); } },
    turtle: { name: 'Turtle', emoji: '🐢', home: 'aquarium', hab: 'water', v: 20, speed: 1, baby: 'baby turtle', looks: [['Green', 0x4a8a4a], ['Brown', 0x8a6a3a], ['Golden', 0xc8a03a, 1]],
      build: function (c) { return turtle({ c: c, plate: lighten(c, 0.3), skin: 0x8ab86a }); } },
    rhino: { name: 'Rhino', emoji: '🦏', home: 'safari', hab: 'land', v: 28, speed: 1.6, baby: 'rhino calf', looks: [['Gray', 0x9a9a9e], ['Dusty brown', 0xa89484], ['White', 0xd8d6d0, 1]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 2.0, W: 1.15, H: 1.05, legLen: 0.6, legT: 0.24, pawC: shade(c, 0.8), head: 0.5, headL: 1.25, muzL: 0.42, muzW: 0.36, muzC: shade(c, 0.95), noseC: null, horns: p.baby ? null : 'rhino', ears: 'up', earC: c, tail: 'tuft', tuftC: shade(c, 0.5), saddle: shade(c, 0.93), eyeR: 0.08, eyeX: 0.45, cheeks: true, size: 1.15, legSpeed: 6 }); } },
    giraffe: { name: 'Giraffe', emoji: '🦒', home: 'safari', hab: 'land', v: 28, speed: 1.8, baby: 'giraffe calf', looks: [['Spotted', 0xf1c27a], ['Golden', 0xf6d08a, 1]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 1.5, W: 0.68, H: 0.8, legLen: 1.6, legT: 0.1, pawC: 0x6b4a2f, head: 0.3, headL: 1.1, muzL: 0.26, muzW: 0.18, muzC: lighten(c, 0.3), noseC: null, neck: { len: 2.2, angle: 0.28, tilt: 0.3, w: 0.16 }, neckSpots: 10, ears: 'up', horns: 'ossicones', pattern: 'spots', spotN: 22, spotR: 0.11, patC: 0x9a5a2a, tail: 'tuft', size: 1.15, legSpeed: 6 }); } },
    camel: { name: 'Camel', emoji: '🐫', home: 'safari', hab: 'land', v: 22, speed: 1.6, baby: 'camel calf', looks: [['One-hump', 0xd8aa6e], ['Two-hump', 0xc89a5e]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 1.7, W: 0.72, H: 0.8, legLen: 1.25, legT: 0.12, head: 0.3, headL: 1.4, muzL: 0.28, muzW: 0.24, muzC: lighten(c, 0.2), noseC: 0x6b4a3a, noseR: 0.04, neck: { len: 1.0, angle: 0.95, tilt: 0.6, w: 0.17 }, ears: 'small', hump: p.color === 'Two-hump' ? 2 : 1, tail: 'tuft', eyeR: 0.13, size: 1.15, legSpeed: 6 }); } },
    gorilla: { name: 'Gorilla', emoji: '🦍', home: 'safari', hab: 'land', v: 26, speed: 1.6, baby: 'baby gorilla', looks: [['Black', 0x2f2b2e], ['Silverback', 0x2f2b2e, 1]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 1.1, W: 1.0, H: 1.05, legLen: 0.75, legT: 0.17, head: 0.42, headC: 0x2f2b2e, faceC: 0x5c5352, muzL: 0.15, muzW: 0.26, muzC: 0x5c5352, noseC: 0x1f1c1e, ears: 'small', earC: 0x5c5352, tail: null, belly: 0x4a4345, saddle: p.color === 'Silverback' ? 0xa9a9ad : null, eyeR: 0.11, size: 1.15, legSpeed: 7 }); } },
    monkey: { name: 'Monkey', emoji: '🐒', home: 'safari', hab: 'land', v: 16, speed: 2.6, baby: 'baby monkey', looks: [['Brown', 0x8a5a3b], ['Golden', 0xd9a04a, 1], ['Gray', 0x8c8a8e]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 0.75, W: 0.45, H: 0.5, legLen: 0.48, legT: 0.08, head: 0.32, faceC: 0xf0d2b0, muzL: 0.1, muzW: 0.2, muzC: 0xf0d2b0, noseC: 0x6b4a3a, noseR: 0.03, ears: 'round', earIn: 0xf0d2b0, tail: 'curly', cheeks: true, size: 1.05 }); } },
    sloth: { name: 'Sloth', emoji: '🦥', home: 'safari', hab: 'land', v: 20, speed: 0.45, baby: 'baby sloth', looks: [['Brown', 0x9c8266], ['Tan', 0xbca78a]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 1.0, W: 0.72, H: 0.6, legLen: 0.5, legT: 0.12, pawC: 0xeee2c8, head: 0.34, faceC: 0xf0e2c6, muzL: 0, noseC: 0x3a3036, noseR: 0.05, eyeStripes: 0x5a4636, ears: 'none', tail: 'stub', cheeks: true, size: 1.05, legSpeed: 3 }); } },
    snake: { name: 'Snake', emoji: '🐍', home: 'garden', hab: 'land', v: 16, speed: 1.6, baby: 'baby snake', looks: [['Green', 0x5cbf5a], ['Yellow', 0xf2d04a], ['Red & black', 0xe0503a, 1], ['Blue', 0x5a8de0, 1]],
      build: function (c, p) { return snake({ c: c, c2: p.color === 'Red & black' ? BLK : (p.color === 'Yellow' ? 0xf8e48a : lighten(c, 0.3)) }); } },
    lizard: { name: 'Lizard', emoji: '🦎', home: 'garden', hab: 'land', v: 14, speed: 2.4, baby: 'baby lizard', looks: [['Green', 0x6ac25a], ['Blue', 0x4a9ad8], ['Orange', 0xf08a3a, 1]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 1.0, W: 0.34, H: 0.24, legLen: 0.2, legT: 0.06, head: 0.2, headL: 1.4, headW: 1.1, muzL: 0, noseC: null, ears: 'none', tail: 'long', tailS: 1.1, pattern: 'spots', spotN: 10, spotR: 0.05, patC: lighten(c, 0.45), belly: lighten(c, 0.5), eyeC: 0x2b2026, eyeR: 0.2, size: 1.2, legSpeed: 14 }); } },
    parrot: { name: 'Parrot', emoji: '🦜', home: 'garden', hab: 'air', v: 18, speed: 3, baby: 'parrot chick', looks: [['Scarlet', 0xe8382f], ['Green', 0x3fbf4a], ['Blue & gold', 0x2f8ae0, 1]],
      build: function (c, p) { var sc = p.color === 'Scarlet', bg = p.color === 'Blue & gold'; return bird({ bodyC: c, bellyC: bg ? 0xf6c02a : null, headC: c, faceC: 0xf7f3ec, beakC: 0x3a3036, beakLen: 0.45, beakDown: 0.5, wingC: sc ? 0xf6c02a : (bg ? 0x2f8ae0 : 0x2f9a3a), wingTip: sc ? 0x2f6fd0 : 0x1f4fb0, bigWings: true, tailType: 'long', tailC: sc ? 0x2f6fd0 : c, legC: 0x6b6b6b, move: 'fly', hover: 1.8, flapSpeed: 9, flapAmp: 0.55, wingBase: 0.15, size: 1.1 }); } },
    frog: { name: 'Frog', emoji: '🐸', home: 'garden', hab: 'land', v: 12, speed: 2, baby: 'froglet', looks: [['Green', 0x6cc84a], ['Blue', 0x3a8ae0, 1], ['Red', 0xe8503a, 1]],
      build: function (c, p) { return frog({ c: c, spotC: p.color === 'Green' ? null : BLK }); } },
    shark: { name: 'Shark', emoji: '🦈', home: 'aquarium', hab: 'water', v: 28, speed: 2, baby: 'shark pup', looks: [['Gray', 0x8a98a8], ['Blue', 0x6a8fc0], ['Tiger', 0x9aa27a, 1]],
      build: function (c) { return shark({ c: c }); } },
    fish: { name: 'Fish', emoji: '🐟', home: 'aquarium', hab: 'water', v: 10, speed: 2.4, baby: 'baby fish', looks: [['Orange', 0xf2882a], ['Blue', 0x3a8ae0], ['Yellow', 0xf6d02a], ['Pink', 0xf28ab0, 1]],
      build: function (c, p) { return fish({ c: c, stripeC: p.color === 'Orange' ? WHT : null, finC: p.color === 'Blue' ? 0xf6d02a : null, bellyC: lighten(c, 0.4) }); } },
    crab: { name: 'Crab', emoji: '🦀', home: 'aquarium', hab: 'land', v: 12, speed: 1.6, baby: 'baby crab', looks: [['Red', 0xe8503a], ['Orange', 0xf2882a], ['Blue', 0x4a8ad8, 1]],
      build: function (c) { return crab({ c: c }); } },
    jellyfish: { name: 'Jellyfish', emoji: '🪼', home: 'aquarium', hab: 'water', v: 18, speed: 0.6, baby: 'baby jellyfish', looks: [['Pink', 0xf28ab8], ['Purple', 0xb48cf2], ['Blue', 0x7ec8f5, 1]],
      build: function (c) { return jelly({ c: c }); } },
    scorpion: { name: 'Scorpion', emoji: '🦂', home: 'garden', hab: 'land', v: 16, speed: 1.8, baby: 'baby scorpion', looks: [['Sandy', 0xd9a85e], ['Brown', 0x8a5a3b], ['Black', 0x3a3438, 1]],
      build: function (c) { return scorpion({ c: c }); } },
    spider: { name: 'Spider', emoji: '🕷️', home: 'garden', hab: 'land', v: 14, speed: 2, baby: 'spiderling', looks: [['Black', 0x3a3438], ['Brown', 0x7a5a42], ['Purple', 0x8a5ad0, 1]],
      build: function (c, p) { return spider({ c: c, markC: p.color === 'Black' ? 0xe8503a : (p.color === 'Purple' ? 0xf6c02a : 0xe6d0a8) }); } },
    butterfly: { name: 'Butterfly', emoji: '🦋', home: 'garden', hab: 'air', v: 12, speed: 2.2, baby: 'baby butterfly', looks: [['Blue', 0x4a9ae8], ['Orange', 0xf28a2a], ['Pink', 0xf29ac8], ['Yellow', 0xf6d84a]],
      build: function (c) { return butterfly({ c: c, c2: lighten(c, 0.25), dotC: WHT }); } },
    caterpillar: { name: 'Caterpillar', emoji: '🐛', home: 'garden', hab: 'land', v: 8, speed: 0.5, baby: 'baby caterpillar', looks: [['Green', 0x7ad24a], ['Yellow', 0xf6d84a], ['Rainbow', 0xb48cf2, 1]],
      build: function (c, p) { return caterpillar({ c: c, c2: p.color === 'Rainbow' ? 0x7ec8f5 : (p.color === 'Green' ? 0xb8ee8a : 0xf6a84a) }); } },
    bee: { name: 'Bee', emoji: '🐝', home: 'garden', hab: 'air', v: 10, speed: 2.4, baby: 'baby bee', looks: [['Honey', 0xf6c02a], ['Bumble', 0xf2d86a]],
      build: function (c) { return bee({ c: c }); } },
    swan: { name: 'Swan', emoji: '🦢', home: 'garden', hab: 'water', v: 18, speed: 1.2, baby: 'cygnet', looks: [['White', 0xfbfaf6], ['Black', 0x3a3438, 1]],
      build: function (c, p) { var b = p.color === 'Black'; return bird({ bodyC: c, wingC: b ? 0x2b2629 : 0xf0ede6, beakC: b ? 0xe8503a : 0xf2882a, beakBase: BLK, beakLen: 0.5, neckLen: 0.75, neckAngle: -0.05, head: 0.2, L: 0.95, W: 0.6, H: 0.5, legC: 0x3a3036, eyeC: b ? 0xe8503a : null, move: 'float', hover: -0.15, size: 1.15 }); } },
    duck: { name: 'Duck', emoji: '🦆', home: 'garden', hab: 'water', v: 10, speed: 1.6, baby: 'duckling', looks: [['Mallard', 0x9a7a5a], ['White', 0xfbfaf6], ['Yellow', 0xf6d84a]],
      build: function (c, p) { var m = p.color === 'Mallard'; return bird({ bodyC: c, headC: m ? 0x2f8a4a : c, bellyC: m ? 0xc8b8a0 : null, wingC: m ? 0x7a5a3a : shade(c, 0.93), flatBeak: true, beakC: 0xf2a02a, legC: 0xf2a02a, head: 0.24, move: 'float', hover: -0.15, size: 1.05 }); } },
    goose: { name: 'Goose', emoji: '🪿', home: 'garden', hab: 'land', v: 12, speed: 1.6, baby: 'gosling', looks: [['White', 0xfbfaf6], ['Gray', 0xb8b4ae]],
      build: function (c) { return bird({ bodyC: c, wingC: shade(c, 0.9), beakC: 0xf2882a, beakLen: 0.5, legC: 0xf2882a, neckLen: 0.5, neckAngle: 0.15, head: 0.22, L: 0.85, legLen: 0.35, move: 'waddle', size: 1.1 }); } },
    peacock: { name: 'Peacock', emoji: '🦚', home: 'garden', hab: 'land', v: 22, speed: 1.4, baby: 'peachick', looks: [['Blue', 0x2f6fd0], ['White', 0xf6f4ee, 1]],
      build: function (c, p) { var w = p.color === 'White'; return bird({ bodyC: c, headC: c, wingC: w ? 0xe8e4da : 0x2f9a7a, beakC: 0xb8a890, neckLen: 0.35, neckAngle: 0.1, crest: true, crestC: c, crestTip: w ? 0xf6f4ee : 0x3fbf8a, tailType: p.baby ? null : 'fan', tailC: w ? 0xf2efe6 : 0x3a9a5a, legC: 0x8a8a8a, legLen: 0.4, size: 1.15 }); } },
    polarbear: { name: 'Polar Bear', emoji: '🐻‍❄️', home: 'safari', hab: 'land', v: 26, speed: 1.7, baby: 'polar bear cub', looks: [['Snowy', 0xf6f4ee], ['Cream', 0xf1e6cc]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 1.9, W: 1.0, H: 0.95, legLen: 0.62, legT: 0.22, head: 0.42, muzL: 0.3, muzW: 0.26, muzC: lighten(c, 0.3), noseC: BLK, ears: 'round', tail: 'stub', size: 1.15, legSpeed: 7 }); } },
    wolf: { name: 'Wolf', emoji: '🐺', home: 'safari', hab: 'land', v: 20, speed: 2.6, baby: 'wolf pup', looks: [['Gray', 0x9a9ca4], ['White', 0xf1efea], ['Black', 0x3a3438, 1]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 1.45, W: 0.58, H: 0.6, legLen: 0.75, legT: 0.11, head: 0.36, muzL: 0.4, muzW: 0.22, muzC: lighten(c, 0.45), noseC: BLK, ears: 'up', tail: 'bushy', tailTip: lighten(c, 0.4), belly: lighten(c, 0.5), eyeC: p.color === 'Black' ? 0xd9b030 : 0x4fa3e8, size: 1.1 }); } },
    bunny: { name: 'Bunny', emoji: '🐰', home: 'yard', hab: 'land', v: 10, speed: 2.2, baby: 'baby bunny', looks: [['White', 0xfaf8f4], ['Brown', 0xb08060], ['Gray', 0xb4b2b4], ['Spotted', 0xf6f0e6, 1]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 0.7, W: 0.56, H: 0.56, legLen: 0.16, legT: 0.08, head: 0.3, muzL: 0, noseC: 0xf2a7b8, noseR: 0.045, ears: 'bunny', tail: 'cotton', pattern: p.color === 'Spotted' ? 'spots' : null, spotN: 6, spotR: 0.11, patC: 0x8a6a52, cheeks: true, move: 'hop', size: 1.0 }); } },
    penguin: { name: 'Penguin', emoji: '🐧', home: 'aquarium', hab: 'land', v: 16, speed: 1.3, baby: 'penguin chick', looks: [['Classic', 0x2b2a30], ['Fluffy gray', 0x8c8c94, 1]],
      build: function (c) { return bird({ upright: true, bodyC: c, bellyC: WHT, headC: c, faceC: WHT, beakC: 0xf2882a, beakLen: 0.4, wingC: c, legC: 0xf2882a, legLen: 0.08, W: 0.58, H: 0.5, L: 0.95, head: 0.26, cheekC: 0xf6b8c8, move: 'waddle', size: 1.15 }); } },
    dragon: { name: 'Dragon', emoji: '🐉', home: 'nest', hab: 'land', v: 55, speed: 2, baby: 'baby dragon', looks: [['Green', 0x5cbf6a], ['Red', 0xe0503a], ['Purple', 0x9a6ae0], ['Blue', 0x4a8ae0], ['Gold', 0xf2c23a, 1]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 1.8, W: 0.8, H: 0.8, legLen: 0.65, legT: 0.16, pawC: shade(c, 0.7), head: 0.4, headL: 1.2, muzL: 0.32, muzW: 0.26, muzC: c, noseC: shade(c, 0.6), noseR: 0.05, neck: { len: 0.75, angle: 0.6, tilt: 0.45, w: 0.22 }, horns: 'dragon', belly: 0xf6e3a2, spikes: true, spikeC: 0xf6e3a2, tail: 'long', spade: true, wings: true, wingC: lighten(c, 0.35), wingS: 1.0, eyeC: 0xd9a020, eyeR: 0.14, flapSpeed: 2.2, flapAmp: 0.3, size: 1.2 }); } },
    dinosaur: { name: 'Dinosaur', emoji: '🦕', home: 'nest', hab: 'land', v: 45, speed: 1.5, baby: 'baby dinosaur', looks: [['Long-neck', 0x7ac25a], ['Stego', 0x5aa8a0], ['Trike', 0xe0904a, 1]],
      build: function (c, p, r) {
        var base = { rnd: r, fur: c, L: 2.2, W: 1.1, H: 1.1, legLen: 0.85, legT: 0.24, head: 0.32, muzL: 0.2, muzW: 0.24, muzC: c, noseC: null, ears: 'none', tail: 'long', belly: lighten(c, 0.45), pattern: 'spots', spotN: 12, spotR: 0.12, patC: shade(c, 0.8), eyeR: 0.14, cheeks: true, size: 1.2, legSpeed: 6 };
        if (p.color === 'Long-neck') base.neck = { len: 2.3, angle: 0.4, tilt: 0.35, w: 0.25 };
        if (p.color === 'Stego') { base.plates = true; base.plateC = 0xf0904a; base.head = 0.3; }
        if (p.color === 'Trike') { base.horns = 'trike'; base.frillC = 0xf6c25a; base.head = 0.48; base.muzL = 0.28; base.muzW = 0.3; }
        return quad(base);
      } },
    phoenix: { name: 'Phoenix', emoji: '🔥', home: 'nest', hab: 'air', v: 60, speed: 2.6, baby: 'baby phoenix', looks: [['Fire', 0xff6a2a], ['Golden', 0xffc23a, 1]],
      build: function (c, p) { return bird({ glow: true, bodyC: c, headC: c, bellyC: 0xffd23a, wingC: 0xff8c1a, wingTip: 0xff4a2a, beakC: 0xf6c02a, beakDown: 0.3, bigWings: true, wingS: 1.3, crest: true, crestC: 0xffd23a, tailType: 'flame', legC: 0x8a5a2a, eyeC: 0x3a1a10, move: 'fly', hover: 2.3, flapSpeed: 5, flapAmp: 0.5, wingBase: 0.2, size: 1.2 }); } }
  };
  // Shop lists are sorted A to Z by kind of animal, then by name
  function kindName(p) { return p.type === 'cat' ? 'Cat' : p.type === 'dog' ? 'Dog' : (SPECIES[p.type] ? SPECIES[p.type].name : p.type); }
  function sortPets(list) { return list.slice().sort(function (a, b) { return kindName(a).localeCompare(kindName(b)) || String(a.name).localeCompare(String(b.name)); }); }
  function isPet(type) { return type === 'cat' || type === 'dog'; }
  function lookOf(p) {
    if (isPet(p.type)) return colorOf(p.color);
    var sp = SPECIES[p.type], L0 = sp ? sp.looks : [['?', 0xcccccc]], lk = L0[0];
    for (var i = 0; i < L0.length; i++) if (L0[i][0] === p.color) lk = L0[i];
    var col = new THREE.Color(lk[1]);
    return { name: lk[0], fur: lk[1], hex: '#' + col.clone().lerp(new THREE.Color(0xffffff), 0.35).getHexString(), rare: !!lk[2] };
  }
  /* ---------- Special animals: rainbow, mystic and legendary ---------- */
  var SPECIALS = {
    rainbow: { word: 'rainbow', label: '🌈 Rainbow', emoji: '🌈', v: 30, bg: 'linear-gradient(135deg,#ffb0b0,#ffd9a0,#fff3a0,#b8f0b0,#a8d8ff,#d4b8ff)', spark: 0xffffff },
    mystic: { word: 'mystic', label: '🔮 Mystic', emoji: '🔮', v: 35, bg: 'linear-gradient(135deg,#d4b8ff,#8ae0e8)', tint: 0x9a7aff, glow: 0x5a3aa8, spark: 0xc9a8ff },
    legendary: { word: 'legendary', label: '👑 Legendary', emoji: '👑', v: 50, bg: 'linear-gradient(135deg,#fff3b0,#ffc94a)', tint: 0xffd54a, glow: 0x8a6a10, spark: 0xffe27a }
  };
  var SPECIAL_KEYS = ['rainbow', 'mystic', 'legendary'];
  function rollSpecial() { if (Math.random() > 0.06) return null; var r = Math.random(); return r < 0.45 ? 'rainbow' : r < 0.8 ? 'mystic' : 'legendary'; }
  function specialWord(p) { return p.special && SPECIALS[p.special] ? SPECIALS[p.special].word + ' ' : ''; }
  function applySpecial(root, key) {
    var sp = SPECIALS[key]; if (!sp) return;
    var mats = new Map(), rainbow = [];
    root.traverse(function (o) {
      if (!o.isMesh || !o.material || o.material.isMeshBasicMaterial) return;
      var m = o.material, c = m.color; if (!c || c.r + c.g + c.b < 0.35) return;   // keep eyes and noses
      var nm = mats.get(m);
      if (!nm) {
        nm = m.clone();
        if (key === 'rainbow') rainbow.push({ m: nm, off: rainbow.length * 0.07 });
        else { nm.color.lerp(new THREE.Color(sp.tint), 0.55); nm.emissive = new THREE.Color(sp.glow).multiplyScalar(0.6); }
        mats.set(m, nm);
      }
      o.material = nm;
    });
    var sparks = new THREE.Group(), sm = new THREE.MeshBasicMaterial({ color: sp.spark });
    for (var i = 0; i < 7; i++) { var s = new THREE.Mesh(SPH, sm); s.scale.setScalar(0.07); var a = i / 7 * Math.PI * 2; s.position.set(Math.cos(a) * 1.1, 0.5 + (i % 3) * 0.45, Math.sin(a) * 1.1); sparks.add(s); }
    root.add(sparks);
    root.userData.sparks = sparks; root.userData.rainbow = rainbow;
  }
  function makeMesh(p) {
    var sp = SPECIES[p.type], m;
    if (!sp) m = petMesh(p);
    else { m = sp.build(lookOf(p).fur, p, seeded(String(p.id || '') + p.name + p.type + p.color)); if (p.baby) m.scale.multiplyScalar(0.6); }
    if (p.special) applySpecial(m, p.special);
    if (!m.userData.body) { m.userData.body = m.children[0]; m.userData.bodyY = 0; }
    return m;
  }

  /* ---------- Extra animals made for Animal Simulator ---------- */
  function horseBase(c, p, r, extra) {
    var mane = p.color === 'White' || p.color === 'Pink' ? 0xf2d2e8 : shade(c, 0.5);
    var o = { rnd: r, fur: c, L: 1.7, W: 0.62, H: 0.75, legLen: 0.95, legT: 0.12, pawC: 0x3a3036, head: 0.3, headL: 1.1, muzL: 0.3, muzW: 0.25, muzC: lighten(c, 0.25), noseC: 0x3a3036, noseR: 0.06, neck: { len: 0.95, angle: 0.55, tilt: 0.35 }, neckMane: mane, ears: 'horse', tail: 'tuft', tuftC: mane, size: 1.15, legSpeed: 7 };
    for (var k in extra) o[k] = extra[k];
    return quad(o);
  }
  function addHorn(m, color) {
    var h = m.userData.head, hs = 0.3; if (!h) return m;
    var horn = new THREE.Mesh(CONE, gm(color)); horn.scale.set(0.07, 0.5, 0.07); horn.position.set(0, hs * 1.05, hs * 0.55); horn.rotation.x = 0.55; h.add(horn);
    for (var i = 0; i < 3; i++) { var ring = new THREE.Mesh(new THREE.TorusGeometry(0.055 - i * 0.012, 0.012, 6, 12), lm(0xffffff)); ring.position.set(0, hs * 1.05 + 0.06 + i * 0.1, hs * 0.55 + 0.04 + i * 0.055); ring.rotation.x = 0.55 + Math.PI / 2; h.add(ring); }
    return m;
  }
  function fluff(m, color, n, rx, ry, rz, y) {
    var b = m.userData.body; if (!b) return m;
    for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2, s = 0.18 + (i % 3) * 0.04; blob(b, lm(color), s, s, s, Math.cos(a) * rx, y + Math.sin(a * 2) * ry, Math.sin(a) * rz); }
    return m;
  }
  var EXTRA_SPECIES = {
    horse: { name: 'Horse', emoji: '🐴', hab: 'land', speed: 3.2, baby: 'foal', looks: [['Brown', 0x8a5a3a], ['Chestnut', 0xa8582a], ['Black', 0x3a3036], ['White', 0xf1eee8], ['Palomino', 0xe2b866]],
      build: function (c, p, r) { return horseBase(c, p, r, {}); } },
    unicorn: { name: 'Unicorn', emoji: '🦄', hab: 'land', speed: 3.4, baby: 'baby unicorn', looks: [['White', 0xf7f3ff], ['Pink', 0xffc2dd], ['Lavender', 0xd8c2ff], ['Sky', 0xbfe3ff]],
      build: function (c, p, r) { return addHorn(horseBase(c, p, r, { neckMane: 0xff9ec4, tuftC: 0xb79bff }), 0xffd54a); } },
    cow: { name: 'Cow', emoji: '🐮', hab: 'land', speed: 1.6, baby: 'calf', looks: [['Black & white', 0xf4f1ec], ['Brown', 0x8a5a3a], ['Highland', 0xc0703a]],
      build: function (c, p, r) { var bw = p.color === 'Black & white'; return quad({ rnd: r, fur: c, L: 1.8, W: 0.9, H: 0.85, legLen: 0.7, legT: 0.14, pawC: 0x3a3036, head: 0.36, headL: 1.05, muzL: 0.22, muzW: 0.3, muzC: 0xf2b8c6, noseC: 0xd9849a, noseR: 0.06, ears: 'round', earIn: 0xf2b8c6, horns: 'trike', hornC: 0xf2ead8, tail: 'tuft', tuftC: 0x3a3036, pattern: bw ? 'spots' : null, spotN: 14, spotR: 0.16, patC: 0x2b2629, size: 1.15, legSpeed: 6 }); } },
    pig: { name: 'Pig', emoji: '🐷', hab: 'land', speed: 1.8, baby: 'piglet', looks: [['Pink', 0xf7b8c8], ['Spotted', 0xf3c4cf], ['Black', 0x4a4048]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 1.1, W: 0.72, H: 0.66, legLen: 0.3, legT: 0.1, pawC: shade(c, 0.7), head: 0.36, muzL: 0.12, muzW: 0.2, muzC: lighten(c, 0.15), noseC: 0xe88aa0, noseR: 0.08, ears: 'small', earC: c, tail: 'curly', pattern: p.color === 'Spotted' ? 'spots' : null, spotN: 8, spotR: 0.12, patC: 0x4a4048, cheeks: true, size: 0.95 }); } },
    sheep: { name: 'Sheep', emoji: '🐑', hab: 'land', speed: 1.7, baby: 'lamb', looks: [['White', 0xf7f3ec], ['Cream', 0xeedcb0], ['Black', 0x4a4048]],
      build: function (c, p, r) { var m = quad({ rnd: r, fur: c, L: 1.15, W: 0.85, H: 0.8, legLen: 0.4, legT: 0.08, legC: 0x3a3036, pawC: 0x3a3036, head: 0.3, faceC: 0x3a3036, muzL: 0.12, muzW: 0.18, muzC: 0x3a3036, noseC: 0x1f1c22, ears: 'small', earC: 0x3a3036, tail: 'stub', size: 0.95 }); return fluff(m, c, 12, 0.42, 0.05, 0.52, 0.85); } },
    bear: { name: 'Bear', emoji: '🐻', hab: 'land', speed: 2, baby: 'bear cub', looks: [['Brown', 0x7a5232], ['Black', 0x3a3036], ['Honey', 0xc0853a]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 1.8, W: 1.0, H: 0.95, legLen: 0.6, legT: 0.22, head: 0.42, muzL: 0.28, muzW: 0.26, muzC: lighten(c, 0.35), noseC: 0x1f1c22, ears: 'round', tail: 'stub', size: 1.1, legSpeed: 7 }); } },
    panda: { name: 'Panda', emoji: '🐼', hab: 'land', speed: 1.6, baby: 'panda cub', looks: [['Black & white', 0xf4f1ec], ['Red panda', 0xc0582a]],
      build: function (c, p, r) {
        if (p.color === 'Red panda') return quad({ rnd: r, fur: c, L: 1.0, W: 0.5, H: 0.5, legLen: 0.32, legT: 0.1, legC: 0x3a2622, pawC: 0x3a2622, head: 0.34, faceC: 0xf4f1ec, muzL: 0.1, muzW: 0.18, muzC: 0xf4f1ec, noseC: 0x1f1c22, ears: 'round', earIn: 0xf4f1ec, tail: 'bushy', tailS: 1.4, tailTip: 0x6a2a1a, size: 0.85 });
        return quad({ rnd: r, fur: c, L: 1.6, W: 1.0, H: 0.95, legLen: 0.5, legT: 0.22, legC: 0x2b2629, pawC: 0x2b2629, saddle: 0x2b2629, head: 0.44, muzL: 0.18, muzW: 0.24, muzC: 0xf4f1ec, noseC: 0x1f1c22, ears: 'round', earC: 0x2b2629, eyeStripes: 0x2b2629, tail: 'stub', size: 1.05 }); } },
    koala: { name: 'Koala', emoji: '🐨', hab: 'land', speed: 1.2, baby: 'joey', looks: [['Gray', 0xa8a4a8], ['Silver', 0xc8c4c8]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 0.8, W: 0.6, H: 0.62, legLen: 0.3, legT: 0.11, head: 0.42, muzL: 0, noseC: 0x2b2629, noseR: 0.11, ears: 'round', earIn: 0xf4f1ec, belly: 0xe8e4e0, tail: 'stub', cheeks: true, size: 0.8 }); } },
    mouse: { name: 'Mouse', emoji: '🐭', hab: 'land', speed: 2.4, baby: 'baby mouse', looks: [['Gray', 0xa8a4ac], ['White', 0xf4f1ec], ['Brown', 0x9a7458]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 0.6, W: 0.36, H: 0.34, legLen: 0.12, legT: 0.05, pawC: 0xf2b8c6, head: 0.24, muzL: 0.16, muzW: 0.12, muzC: lighten(c, 0.2), noseC: 0xf28aa8, noseR: 0.04, ears: 'round', earIn: 0xf2b8c6, tail: 'thin', tailS: 1.5, tailTip: 0xf2b8c6, size: 0.6 }); } },
    hamster: { name: 'Hamster', emoji: '🐹', hab: 'land', speed: 1.8, baby: 'baby hamster', looks: [['Golden', 0xe8b46a], ['Cream', 0xf3e0bf], ['Gray', 0xb8b0b0]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 0.55, W: 0.52, H: 0.46, legLen: 0.08, legT: 0.05, pawC: 0xf2b8c6, head: 0.28, muzL: 0.06, muzW: 0.16, muzC: 0xf7f0e4, noseC: 0xf28aa8, noseR: 0.035, ears: 'small', earIn: 0xf2b8c6, belly: 0xf7f0e4, tail: 'stub', cheeks: true, size: 0.6 }); } },
    squirrel: { name: 'Squirrel', emoji: '🐿️', hab: 'land', speed: 3, baby: 'baby squirrel', looks: [['Red', 0xb8642a], ['Gray', 0x9a9496]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 0.62, W: 0.36, H: 0.38, legLen: 0.2, legT: 0.06, head: 0.24, muzL: 0.1, muzW: 0.13, muzC: lighten(c, 0.4), noseC: 0x2b2629, noseR: 0.03, ears: 'up', belly: 0xf4ead8, tail: 'bushy', tailS: 1.8, move: 'hop', size: 0.7 }); } },
    raccoon: { name: 'Raccoon', emoji: '🦝', hab: 'land', speed: 2.2, baby: 'kit', looks: [['Gray', 0x8a8690]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 0.95, W: 0.52, H: 0.52, legLen: 0.3, legT: 0.08, legC: 0x3a3436, pawC: 0x2b2629, head: 0.32, faceC: 0xf0ede8, muzL: 0.16, muzW: 0.14, muzC: 0xf0ede8, noseC: 0x1f1c22, eyeStripes: 0x2b2629, ears: 'round', earIn: 0xf0ede8, tail: 'bushy', tailS: 1.3, tailTip: 0x2b2629, size: 0.85 }); } },
    goat: { name: 'Goat', emoji: '🐐', hab: 'land', speed: 2.2, baby: 'kid', looks: [['White', 0xf1ede6], ['Brown', 0x9a6a3e], ['Black', 0x3d3d44]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 1.15, W: 0.55, H: 0.6, legLen: 0.6, legT: 0.08, pawC: 0x3a3036, head: 0.28, headL: 1.15, muzL: 0.22, muzW: 0.15, muzC: lighten(c, 0.2), noseC: 0x3a3036, neck: { len: 0.45, angle: 0.4, tilt: 0.3 }, ears: 'small', horns: 'trike', hornC: 0xd8cfc0, tail: 'stub', size: 0.95 }); } },
    owl: { name: 'Owl', emoji: '🦉', hab: 'air', speed: 2.2, baby: 'owlet', looks: [['Brown', 0x8a6a4a], ['Snowy', 0xf4f1ec], ['Gray', 0x8a8690]],
      build: function (c) { return bird({ upright: true, bodyC: c, bellyC: lighten(c, 0.5), headC: c, faceC: lighten(c, 0.6), beakC: 0xe2b44a, beakLen: 0.35, beakDown: 0.6, wingC: shade(c, 0.85), legC: 0xe2b44a, legLen: 0.08, W: 0.6, H: 0.5, L: 0.85, head: 0.32, move: 'fly', size: 0.85 }); } },
    chicken: { name: 'Chicken', emoji: '🐔', hab: 'land', speed: 1.8, baby: 'chick', looks: [['White', 0xf7f3ec], ['Brown', 0xa8683a], ['Golden', 0xe8b84a]],
      build: function (c) { return bird({ bodyC: c, headC: c, beakC: 0xf2a02a, beakLen: 0.4, crest: true, crestC: 0xe84a4a, wingC: shade(c, 0.9), legC: 0xf2a02a, move: 'waddle', size: 0.8 }); } },
    eagle: { name: 'Eagle', emoji: '🦅', hab: 'air', speed: 3.2, baby: 'eaglet', looks: [['Bald eagle', 0x5a3a24], ['Golden', 0x9a6a3a]],
      build: function (c, p) { return bird({ bodyC: c, headC: p.color === 'Bald eagle' ? 0xf7f3ec : c, beakC: 0xf2c02a, beakLen: 0.5, beakDown: 0.5, wingC: shade(c, 0.9), bigWings: true, wingS: 1.3, legC: 0xf2c02a, move: 'fly', size: 1.1 }); } },
    flamingo: { name: 'Flamingo', emoji: '🦩', hab: 'land', speed: 2, baby: 'flamingo chick', looks: [['Pink', 0xff9ec4], ['Coral', 0xff8a7a]],
      build: function (c) { return bird({ bodyC: c, headC: c, beakC: 0x2b2629, beakLen: 0.5, beakDown: 0.8, neckLen: 0.9, neckAngle: 0.1, legLen: 0.9, legC: shade(c, 0.85), wingC: shade(c, 0.9), head: 0.2, size: 1.05 }); } },
    dolphin: { name: 'Dolphin', emoji: '🐬', hab: 'water', speed: 3.4, baby: 'calf', looks: [['Blue-gray', 0x8aa8c8], ['Pink', 0xf2b8d0]],
      build: function (c) { return shark({ c: c }); } },
    snowleopard: { name: 'Snow Leopard', emoji: '🐆', hab: 'land', speed: 2.8, baby: 'snow leopard cub', looks: [['Snowy', 0xdcdde2], ['Smoky', 0xbdbac0], ['Golden snow', 0xeadcbc, 1]],
      build: function (c, p, r) { return quad({ rnd: r, fur: c, L: 1.55, W: 0.62, H: 0.6, legLen: 0.55, legT: 0.13, pawC: lighten(c, 0.3), head: 0.36, muzL: 0.14, muzW: 0.26, muzC: WHT, noseC: 0xd99aaa, ears: 'round', earIn: WHT, belly: WHT, tail: 'bushy', tailS: 2, tailTip: 0x3a3436, pattern: 'spots', spotN: 42, spotR: 0.058, patC: 0x4a4650, eyeC: 0x8fc8e0, size: 1.05 }); } },
    whale: { name: 'Whale', emoji: '🐳', hab: 'water', speed: 1.8, baby: 'whale calf', looks: [['Blue', 0x4a78b8], ['Orca', 0x2b2629]],
      build: function (c) { var m = shark({ c: c }); m.scale.multiplyScalar(1.9); return m; } }
  };
  for (var ek in EXTRA_SPECIES) SPECIES[ek] = EXTRA_SPECIES[ek];

  /* ---------- Animation (shared with Pet Shop World 3D) ---------- */
  function animatePet(mesh, t, moving, lookAt) {
    if (!mesh.visible) return;
    var u = mesh.userData, ph = u.phase || 0, i;
    if (u.legs && u.legs.length) {
      var sw = moving ? Math.sin(t * (u.legSpeed || 9) * (moving > 1 ? 1.5 : 1) + ph) * (u.legAmp || 0.55) : 0;
      for (i = 0; i < u.legs.length; i++) {
        var lg = u.legs[i], d = lg.userData.dir != null ? lg.userData.dir : (i === 0 || i === 3 ? 1 : -1);
        if (lg.userData.axis === 'z') lg.rotation.z = sw * d; else if (lg.userData.axis === 'y') lg.rotation.y = (lg.userData.base || 0) + sw * d; else lg.rotation.x = sw * d;
      }
    }
    if (u.tail) {
      if (u.cat === true) { u.tail.rotation.y = Math.sin(t * 1.6 + ph) * 0.35; u.tail.rotation.x = Math.sin(t * 1.1 + ph) * 0.15; }
      else if (u.cat === false) { var spd = lookAt ? 16 : moving ? 9 : 4, amp = lookAt ? 0.75 : 0.35; u.tail.rotation.y = Math.sin(t * spd + ph) * amp; }
      else if (u.fishWag) u.tail.rotation.y = Math.sin(t * (moving ? 10 : 4) + ph) * 0.45;
      else u.tail.rotation.y = Math.sin(t * (moving ? 4 : 1.6) + ph) * 0.3;
    }
    if (u.torso && u.torsoY) u.torso.scale.y = u.torsoY * (1 + Math.sin(t * 2.2 + ph) * 0.03);
    if (u.head && u.headY != null) {
      u.head.position.y = u.headY + (moving ? Math.abs(Math.sin(t * 9 + ph)) * 0.035 : 0);
      var look = moving ? 0 : (lookAt ? Math.atan2(lookAt.x - mesh.position.x, lookAt.z - mesh.position.z) - mesh.rotation.y : Math.sin(t * 0.5 + ph) * 0.6);
      while (look > Math.PI) look -= Math.PI * 2; while (look < -Math.PI) look += Math.PI * 2;
      look = Math.max(-0.9, Math.min(0.9, look));
      u.look = (u.look || 0) + (look - (u.look || 0)) * 0.08; u.head.rotation.y = u.look;
    }
    if (u.ears && u.ears.length > 1) {
      if (u.ears[0].userData.flap) { var fl = Math.sin(t * 2 + ph) * 0.3; u.ears[0].rotation.y = -fl; u.ears[1].rotation.y = fl; }
      else { var tw = Math.sin(t * 0.8 + ph * 3) > 0.985 ? 0.35 : 0; u.ears[0].rotation.x = tw; u.ears[1].rotation.x = -tw * 0.5; }
    }
    if (u.wings) for (i = 0; i < u.wings.length; i++) { var wg = u.wings[i]; wg.rotation.z = wg.userData.side * ((u.wingBase || 0) + Math.sin(t * (u.flying ? 12 : (u.flapSpeed || 3)) + ph) * (u.flapAmp != null ? u.flapAmp : 0.35) * (u.flying ? 2 : 1)); }
    if (u.sparks) { u.sparks.rotation.y = t * 1.2 + ph; u.sparks.position.y = Math.sin(t * 2 + ph) * 0.1; }
    if (u.rainbow) for (i = 0; i < u.rainbow.length; i++) u.rainbow[i].m.color.setHSL((t * 0.15 + u.rainbow[i].off + ph * 0.1) % 1, 0.75, 0.62);
    if (u.trunk) { u.trunk.rotation.z = Math.sin(t * 1.3 + ph) * 0.2; u.trunk.rotation.x = -1.95 + Math.sin(t * 0.9 + ph) * 0.15; }
    if (u.body) {
      var y = (u.bodyY || 0) + (u.hover || 0);
      switch (u.move) {
        case 'hop': y += moving ? Math.abs(Math.sin(t * 7 + ph)) * 0.45 : 0; break;
        case 'fly': y += Math.sin(t * 2 + ph) * 0.25; u.body.rotation.x = moving ? 0.12 : 0; break;
        case 'swim': y += Math.sin(t * 1.5 + ph) * 0.08; u.body.rotation.z = Math.sin(t * 1.5 + ph) * 0.06; break;
        case 'jelly':
          y += Math.sin(t * 1.2 + ph) * 0.25;
          if (u.bell && u.bellS) { var pul = 1 + Math.sin(t * 3 + ph) * 0.08; u.bell.scale.set(u.bellS.x * pul, u.bellS.y / pul, u.bellS.z * pul); }
          if (u.tents) for (i = 0; i < u.tents.length; i++) { u.tents[i].rotation.x = Math.sin(t * 2 + ph + i) * 0.25; u.tents[i].rotation.z = Math.cos(t * 1.7 + ph + i) * 0.2; }
          break;
        case 'float': y += Math.sin(t * 1.8 + ph) * 0.03; break;
        case 'waddle': u.body.rotation.z = moving ? Math.sin(t * 8 + ph) * 0.14 : 0; break;
        case 'slither':
          var amp2 = moving ? 0.2 : 0.05, sp2 = moving ? 6 : 1.5;
          if (u.segs) for (i = 0; i < u.segs.length; i++) u.segs[i].position.x = Math.sin(t * sp2 - i * 0.6 + ph) * amp2 * Math.min(1, 0.3 + i * 0.25);
          if (u.tongue) u.tongue.visible = Math.sin(t * 3 + ph) > 0.55; break;
        case 'inch':
          if (u.segs) for (i = 0; i < u.segs.length; i++) u.segs[i].position.y = u.segs[i].userData.y0 + (moving ? Math.max(0, Math.sin(t * 6 - i * 0.9 + ph)) * 0.14 : 0);
          break;
      }
      u.body.position.y = y;
    }
  }

  /* A one-of-a-kind animal for names we don't have a skin for */
  function customMesh(a) {
    var r = seeded('custom' + a.customName), hue = r();
    var fur = a.tint != null ? a.tint : new THREE.Color().setHSL(hue, 0.55, 0.66).getHex();
    var o = { rnd: r, fur: fur, L: 0.8 + r() * 0.8, W: 0.45 + r() * 0.35, H: 0.45 + r() * 0.35, legLen: 0.2 + r() * 0.55, legT: 0.07 + r() * 0.06, head: 0.28 + r() * 0.14,
      muzL: r() * 0.3, muzW: 0.16 + r() * 0.1, muzC: lighten(fur, 0.45), noseC: pick([0x2b2629, 0xf28aa8]), ears: ['round', 'up', 'small', 'bunny', 'horse'][Math.floor(r() * 5)],
      tail: ['thin', 'bushy', 'cotton', 'curly', 'long', 'tuft'][Math.floor(r() * 6)], belly: lighten(fur, 0.5), cheeks: r() < 0.5, size: 0.95 };
    var pat = r(); if (pat < 0.3) { o.pattern = 'spots'; o.patC = shade(fur, 0.6); } else if (pat < 0.5) { o.pattern = 'stripes'; o.patC = shade(fur, 0.6); }
    if (r() < 0.25) o.horns = 'trike';
    return quad(o);
  }
  var SHADOW_G = new THREE.CircleGeometry(1, 24), SHADOW_M = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,0.38)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  })();
  function makeAnimal(a, baby) {
    var p = { id: a.id || '', name: a.name || '', type: a.type, breed: a.breed, color: a.color, gender: a.gender || 'girl', baby: !!baby, special: a.special || null }, m;
    if (a.type === 'custom') { m = customMesh(a); if (baby) m.scale.multiplyScalar(0.6); if (a.special) applySpecial(m, a.special); }
    else {
      if (a.tint != null) {
        if (a.type === 'cat' || a.type === 'dog') { if (!COLORS.some(function (c) { return c.name === a.tintName; })) COLORS.push({ name: a.tintName, hex: '#' + new THREE.Color(a.tint).getHexString(), fur: a.tint }); }
        else { var L0 = SPECIES[a.type].looks; if (!L0.some(function (l) { return l[0] === a.tintName; })) L0.push([a.tintName, a.tint]); }
        p.color = a.tintName;
      }
      m = makeMesh(p);
      if (baby && (a.type === 'cat' || a.type === 'dog')) m.scale.multiplyScalar(0.6);
    }
    m.userData.phase = m.userData.phase || Math.random() * 10;
    var bb = new THREE.Box3().setFromObject(m), sz = bb.getSize(new THREE.Vector3()), sh = new THREE.Mesh(SHADOW_G, SHADOW_M);
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; sh.scale.set(Math.max(0.4, sz.x * 0.75) / m.scale.x, Math.max(0.5, sz.z * 0.55) / m.scale.z, 1); sh.renderOrder = -1; m.add(sh); m.userData.shadow = sh;
    return m;
  }
  function kindKey(a) { return a.type === 'custom' ? 'custom:' + String(a.customName).toLowerCase() : a.type; }
  function kindLabel(a) { if (a.type === 'custom') return a.customName; if (a.type === 'cat') return 'Cat'; if (a.type === 'dog') return 'Dog'; return SPECIES[a.type] ? SPECIES[a.type].name : a.type; }
  function kindEmoji(a) { if (a.type === 'cat') return '🐱'; if (a.type === 'dog') return '🐶'; if (a.type === 'custom') return '✨'; return SPECIES[a.type] ? SPECIES[a.type].emoji : '🐾'; }
  function habOf(a) { var sp = SPECIES[a.type]; return sp ? sp.hab : 'land'; }
  function canFly(a) { var sp = SPECIES[a.type]; return !!sp && (sp.hab === 'air' || ['dragon', 'phoenix', 'butterfly', 'bee', 'parrot', 'owl', 'eagle'].indexOf(a.type) > -1); }

  /* ---------- Game helpers ---------- */
  var BOXG = new THREE.BoxGeometry(1, 1, 1), CYLG = new THREE.CylinderGeometry(1, 1, 1, 14), SPHG = new THREE.SphereGeometry(1, 16, 12), CONEG = new THREE.ConeGeometry(1, 1, 12);
  var lamCache = {};
  function lam(c, o) { if (o) { var p = { color: c }; for (var k in o) p[k] = o[k]; return new THREE.MeshLambertMaterial(p); } return lamCache[c] || (lamCache[c] = new THREE.MeshLambertMaterial({ color: c })); }
  function mk(geo, m, x, y, z, sx, sy, sz, parent) { var o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.scale.set(sx || 1, sy == null ? (sx || 1) : sy, sz == null ? (sx || 1) : sz); if (parent) parent.add(o); return o; }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function textSprite(text, size, bg, fg) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 100; var g = c.getContext('2d');
    g.font = '700 ' + (size || 40) + 'px Quicksand, sans-serif'; var w = Math.min(500, g.measureText(text).width + 40);
    if (bg !== 'none') { g.fillStyle = bg || 'rgba(255,255,255,.9)'; roundRect(g, 256 - w / 2, 14, w, 72, 36); g.fill(); }
    g.fillStyle = fg || '#4a3f4f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 52);
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); sp.renderOrder = 10; return sp;
  }
  function setup(game, canvas, sky, fog) {
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    var scene = new THREE.Scene(); scene.background = new THREE.Color(sky == null ? 0xa8dcff : sky);
    scene.fog = new THREE.Fog(fog == null ? 0xbfe6ff : fog, 80, 240);
    var camera = new THREE.PerspectiveCamera(60, 1, 0.1, 800);
    var hemi = new THREE.HemisphereLight(0xffffff, 0x8fbf7a, 0.7); scene.add(hemi);
    var sun = new THREE.DirectionalLight(0xfff2d8, 0.7); sun.position.set(80, 140, 60); scene.add(sun);
    function resize() { var w = game.clientWidth, h = game.clientHeight, pr = renderer.getPixelRatio(); if (canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr)) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } }
    return { renderer: renderer, scene: scene, camera: camera, hemi: hemi, sun: sun, resize: resize };
  }
  // keyboard + on-screen buttons; keys.up/down/left/right/run/jump/sink are true while held
  function controls(isBlocked, onKey) {
    var keys = {}, MAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump', KeyC: 'sink', KeyQ: 'sink' };
    function typing(e) { var t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT'); }
    addEventListener('keydown', function (e) {
      if (typing(e)) return;
      if (onKey && onKey(e) === true) { e.preventDefault(); return; }
      if (isBlocked && isBlocked()) return;
      var k = MAP[e.code]; if (k) { keys[k] = true; e.preventDefault(); }
    });
    addEventListener('keyup', function (e) { var k = MAP[e.code]; if (k) keys[k] = false; });
    addEventListener('blur', function () { for (var k in keys) keys[k] = false; });
    document.querySelectorAll('[data-k]').forEach(function (b) {
      var k = b.getAttribute('data-k');
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); keys[k] = true; });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, function () { keys[k] = false; }); });
    });
    keys.clear = function () { for (var k in keys) if (typeof keys[k] === 'boolean') keys[k] = false; };
    return keys;
  }
  function news(box, text, color) {
    var d = document.createElement('div'); d.className = 'z3-newsitem'; d.textContent = text; if (color) d.style.borderLeftColor = color; box.appendChild(d);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(function () { d.style.opacity = '0'; setTimeout(function () { if (d.parentNode) d.remove(); }, 600); }, Math.max(4500, text.length * 70));
  }
  function fullscreen(btn, game) {
    btn.addEventListener('click', function () {
      var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      if (fsEl || game.classList.contains('z3-fake-fs')) { if (fsEl) (document.exitFullscreen || document.webkitExitFullscreen).call(document); game.classList.remove('z3-fake-fs'); }
      else { var req = game.requestFullscreen || game.webkitRequestFullscreen; if (req) { try { var r = req.call(game); if (r && r.catch) r.catch(function () { game.classList.add('z3-fake-fs'); }); } catch (e) { game.classList.add('z3-fake-fs'); } } else game.classList.add('z3-fake-fs'); }
      btn.blur();
    });
  }
  function turnTo(a, b, k) { var d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * Math.min(1, k); }
  // smooth camera behind something
  function follow(cam, st, pos, yaw, back, up, dt, lookUp) {
    var want = new THREE.Vector3(pos.x - Math.sin(yaw) * back, pos.y + up, pos.z - Math.cos(yaw) * back);
    if (!st.pos) { st.pos = want.clone(); st.look = pos.clone(); }
    st.pos.lerp(want, Math.min(1, dt * 4)); st.look.lerp(new THREE.Vector3(pos.x, pos.y + (lookUp || 1), pos.z), Math.min(1, dt * 6));
    cam.position.copy(st.pos); cam.lookAt(st.look);
  }
  // a friendly person (vet, rider, pet owner)
  function makePerson(o) {
    o = o || {}; var g = new THREE.Group(), skin = lam(o.skin || 0xf6d2b4), shirt = lam(o.shirt || 0xff8fb8), pants = lam(o.pants || 0x5a7ab0), hair = lam(o.hair || 0x6b4a2f);
    var body = new THREE.Group(); g.add(body);
    mk(new THREE.CylinderGeometry(0.42, 0.48, 1.1, 14), shirt, 0, 1.55, 0, 1, 1, 1, body);
    var head = new THREE.Group(); head.position.set(0, 2.45, 0); body.add(head);
    mk(SPHG, skin, 0, 0, 0, 0.42, 0.44, 0.42, head);
    mk(new THREE.SphereGeometry(1, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, 0, 0.05, -0.02, 0.45, 0.45, 0.45, head);
    if (o.long) mk(SPHG, hair, 0, -0.25, -0.2, 0.38, 0.5, 0.2, head);
    [-1, 1].forEach(function (s) { mk(SPHG, lam(0x2b2629), s * 0.15, 0.02, 0.38, 0.055, 0.07, 0.04, head); mk(SPHG, lam(0xff9ab8), s * 0.25, -0.1, 0.34, 0.07, 0.045, 0.03, head); });
    mk(new THREE.TorusGeometry(0.1, 0.022, 6, 12, Math.PI), lam(0x8a3a3a), 0, -0.14, 0.39, 1, 1, 1, head).rotation.z = Math.PI;
    if (o.hat) { mk(CYLG, lam(o.hat), 0, 0.4, 0, 0.5, 0.06, 0.5, head); mk(CYLG, lam(o.hat), 0, 0.55, 0, 0.32, 0.32, 0.32, head); }
    var arms = [], legs = [];
    [-1, 1].forEach(function (s) {
      var a = new THREE.Group(); a.position.set(s * 0.52, 2.0, 0); body.add(a); mk(CYLG, shirt, 0, -0.35, 0, 0.12, 0.7, 0.12, a); mk(SPHG, skin, 0, -0.78, 0, 0.12, a); arms.push(a);
      var l = new THREE.Group(); l.position.set(s * 0.2, 1.0, 0); body.add(l); mk(CYLG, pants, 0, -0.45, 0, 0.15, 0.9, 0.15, l); mk(SPHG, lam(0x4a3a3a), 0, -0.93, 0.08, 0.16, 0.1, 0.24, l); legs.push(l);
    });
    if (o.coat) { mk(new THREE.CylinderGeometry(0.46, 0.6, 1.4, 14, 1, true), lam(o.coat, { side: THREE.DoubleSide }), 0, 1.35, 0, 1, 1, 1, body); }
    g.userData = { body: body, head: head, arms: arms, legs: legs, phase: Math.random() * 6 };
    var sh = new THREE.Mesh(SHADOW_G, SHADOW_M); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; sh.scale.set(0.7, 0.5, 1); g.add(sh);
    return g;
  }
  function animatePerson(p, t, moving, sitting) {
    var u = p.userData, sw = moving ? Math.sin(t * 9 + u.phase) * 0.6 : 0;
    u.legs[0].rotation.x = sitting ? -1.4 : sw; u.legs[1].rotation.x = sitting ? -1.4 : -sw;
    u.legs[0].rotation.z = sitting ? 0.35 : 0; u.legs[1].rotation.z = sitting ? -0.35 : 0;
    u.arms[0].rotation.x = sitting ? -0.6 : -sw * 0.8; u.arms[1].rotation.x = sitting ? -0.6 : sw * 0.8;
    u.body.position.y = moving && !sitting ? Math.abs(Math.sin(t * 9 + u.phase)) * 0.06 : 0;
    u.head.rotation.y = moving ? 0 : Math.sin(t * 0.6 + u.phase) * 0.25;
  }
  function confetti(scene, pos, list) {
    var cols = [0xff8fb8, 0xffd84a, 0x8fd694, 0x6ec6ff, 0xb79bff, 0xffb347];
    for (var i = 0; i < 60; i++) (function () {
      var m = new THREE.Mesh(BOXG, new THREE.MeshBasicMaterial({ color: pick(cols), transparent: true })); m.scale.set(0.15, 0.02, 0.25);
      var v = new THREE.Vector3(rand(-4, 4), rand(6, 11), rand(-4, 4)); m.position.copy(pos); scene.add(m);
      list.push({ o: m, t: 0, life: 2.4, up: function (e, dt) { v.y -= dt * 9; e.o.position.addScaledVector(v, dt); e.o.rotation.x += dt * 6; e.o.rotation.y += dt * 4; e.o.material.opacity = 1 - e.t / e.life; } });
    })();
  }
  function runFx(scene, list, dt) { for (var i = list.length - 1; i >= 0; i--) { var e = list[i]; e.t += dt; e.up(e, dt); if (e.t >= e.life) { scene.remove(e.o); list.splice(i, 1); } } }
  function load(key, fresh) { var s = null; try { s = JSON.parse(localStorage.getItem(key)); } catch (e) {} if (!s || typeof s !== 'object') s = fresh(); var f = fresh(); for (var k in f) if (s[k] == null) s[k] = f[k]; return s; }
  function store(key, s) { try { localStorage.setItem(key, JSON.stringify(s)); return true; } catch (e) { return false; } }
  var NAMES = ['Coco', 'Kiwi', 'Mango', 'Ollie', 'Rocket', 'Shadow', 'Sparky', 'Teddy', 'Ginger', 'Daisy', 'Rosie', 'Zuzu', 'Fig', 'Poppy', 'Willow', 'Bean', 'Muffin', 'Pip', 'Clover', 'Nugget', 'Toffee', 'Waffles', 'Bubbles', 'Sprout', 'Pebble', 'Button', 'Honey', 'Noodle', 'Pumpkin', 'Sprinkles', 'Biscuit', 'Maple', 'Juniper', 'Scout', 'Sunny', 'Luna', 'Max', 'Milo', 'Bella', 'Charlie'];
  var NOT_OK = ['poop', 'stupid', 'idiot', 'dumb', 'kill', 'dead', 'blood', 'gun', 'hate', 'butt', 'damn', 'hell', 'crap', 'sexy', 'naked'];
  function niceName(v) { v = String(v || '').replace(/\s+/g, ' ').trim().slice(0, 12); if (!v) return ''; if (NOT_OK.some(function (w) { return v.toLowerCase().indexOf(w) > -1; })) return null; return v; }
  function randomLook(type) {
    if (type === 'cat') return { breed: pick(CAT_BREEDS), color: pick(COLORS.slice(0, 8)).name };
    if (type === 'dog') return { breed: pick(DOG_BREEDS), color: pick(COLORS.slice(0, 8)).name };
    var L = SPECIES[type].looks.filter(function (l) { return !l[2] || Math.random() < 0.3; });
    return { color: pick(L.length ? L : SPECIES[type].looks)[0] };
  }
  function looksOf(type) { if (type === 'cat' || type === 'dog') return COLORS.slice(0, 8).map(function (c) { return c.name; }); return SPECIES[type].looks.map(function (l) { return l[0]; }); }
  function tagHeight(m) { var b = new THREE.Box3().setFromObject(m); return Math.max(1.2, (b.max.y - m.position.y) / Math.max(0.01, m.scale.y) + 0.5); }

  window.Z3 = {
    rand: rand, pick: pick, clamp: clamp, lerp: function (a, b, t) { return a + (b - a) * t; }, turnTo: turnTo,
    COLORS: COLORS, CAT_BREEDS: CAT_BREEDS, DOG_BREEDS: DOG_BREEDS, SPECIES: SPECIES, NAMES: NAMES,
    makeAnimal: makeAnimal, animatePet: animatePet, kindEmoji: kindEmoji, kindLabel: kindLabel, habOf: habOf, canFly: canFly, randomLook: randomLook, looksOf: looksOf, tagHeight: tagHeight,
    lm: lm, lam: lam, mk: mk, BOXG: BOXG, CYLG: CYLG, SPHG: SPHG, CONEG: CONEG, lighten: lighten, shade: shade, seeded: seeded,
    textSprite: textSprite, setup: setup, controls: controls, news: news, fullscreen: fullscreen, follow: follow,
    makePerson: makePerson, animatePerson: animatePerson, confetti: confetti, runFx: runFx, load: load, store: store, niceName: niceName, SHADOW_G: SHADOW_G, SHADOW_M: SHADOW_M
  };
})();
