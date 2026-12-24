/*
 * ScrollFilter Guard for the web: the purple shield from the app, drawn as SVG.
 * Port of GuardianScene + shieldPath in android/.../ui/filterhome/FilterHome.kt (same 0..100 units and colors).
 *
 *   Guard.mount(el, { h, stars, aspect }) -> { setMood(h), jump(), scan(), destroy() }
 *   h: mood -1..1 (1 = jumping for joy, 0.1 = calm, -0.35 = worried). stars: 0..3 gold stars for the streak.
 */
(function (root) {
  "use strict";
  var TAU = Math.PI * 2, INK = "#1E1E24", BODY = "#8A5CFF", EDGE = "#6140B3", FEET = "#56399E", PLATE = "#E8DEFF",
      GOLD = "#F5B82E", GREEN = "#34C759", BLUSH = "#FF7A8A", TEAR = "#6EC3FF", uid = 0;
  var SW = 58, SH = 68, TOP = 13, GROUND = 90;

  function n(v) { return Math.round(v * 100) / 100; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function path(d, fill, a) { return '<path d="' + d + '" fill="' + fill + '"' + (a == null ? "" : ' fill-opacity="' + n(a) + '"') + "/>"; }
  function stroke(d, w) { return '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="' + n(w) + '" stroke-linecap="round"/>'; }
  function oval(cx, cy, rx, ry, fill, a) {
    return '<ellipse cx="' + n(cx) + '" cy="' + n(cy) + '" rx="' + n(rx) + '" ry="' + n(ry) + '" fill="' + fill + '"' + (a == null ? "" : ' fill-opacity="' + n(a) + '"') + "/>";
  }
  function P(c) { for (var i = 1, s = c; i < arguments.length; i++) s += (i > 1 ? " " : "") + n(arguments[i]); return s; }

  function shield(cx, top, sw, sh) {
    var l = cx - sw / 2, r = cx + sw / 2, rc = sw * 0.16;
    return P("M", l, top + rc) + P("Q", l, top, l + rc, top) + P("Q", cx, top - sh * 0.05, r - rc, top) + P("Q", r, top, r, top + rc) +
      P("L", r, top + sh * 0.42) + P("C", r, top + sh * 0.74, cx + sw * 0.2, top + sh * 0.9, cx, top + sh) +
      P("C", cx - sw * 0.2, top + sh * 0.9, l, top + sh * 0.74, l, top + sh * 0.42) + "Z";
  }
  function star(cx, cy, r) {
    for (var d = "", i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r;
      d += P(i ? "L" : "M", cx + Math.cos(a) * q, cy + Math.sin(a) * q);
    }
    return path(d + "Z", GOLD);
  }
  function sparkle(x, y, r, a) {
    return path(P("M", x, y - r) + P("Q", x, y, x + r, y) + P("Q", x, y, x, y + r) + P("Q", x, y, x - r, y) + P("Q", x, y, x, y - r) + "Z", GOLD, a);
  }
  function face(cx, cy, r, h, blink) {
    var s = "", ey = cy - r * 0.05, my = cy + r * 0.33, mw = r * (0.2 + 0.06 * Math.abs(h)), k, x;
    for (k = -1; k < 2; k += 2) {
      x = cx + k * r * 0.38;
      if (h > 0.85) s += stroke(P("M", x - r * 0.13, ey + r * 0.04) + P("Q", x, ey - r * 0.16, x + r * 0.13, ey + r * 0.04), r * 0.07);
      else {
        s += oval(x, ey, r * 0.11, r * 0.15 * (1 - blink * 0.92), INK);
        if (blink < 0.5) s += oval(x + r * 0.04, ey - r * 0.06, r * 0.035, r * 0.035, "#fff");
      }
      if (h < 0.1) {
        var w = clamp(0.1 - h, 0, 1.1);
        s += stroke(P("M", cx + k * r * 0.2, ey - r * (0.26 + 0.08 * w)) + P("L", cx + k * r * 0.55, ey - r * (0.25 - 0.04 * w)), r * 0.05);
      }
      s += oval(cx + k * r * 0.62, cy + r * 0.22, r * 0.14, r * 0.14, BLUSH, 0.15 + 0.35 * Math.max(h, 0));
    }
    if (h > 0.85) {
      s += path(P("M", cx - mw, my - r * 0.02) + P("Q", cx, my + r * 0.42, cx + mw, my - r * 0.02) + "Z", "#7A2E3A") + oval(cx, my + r * 0.15, r * 0.09, r * 0.09, "#FF8A9B");
    } else {
      var c = h * r * 0.22;
      s += stroke(P("M", cx - mw, my - c * 0.3) + P("Q", cx, my + c, cx + mw, my - c * 0.3), r * 0.065);
    }
    if (h < -0.1) {
      var tx = cx + r * 0.78, ty = cy - r * 0.45, q = r * 0.09;
      s += path(P("M", tx, ty - q * 1.8) + P("Q", tx + q * 1.1, ty - q * 0.2, tx, ty + q) + P("Q", tx - q * 1.1, ty - q * 0.2, tx, ty - q * 1.8) + "Z", TEAR, 0.85);
    }
    return s;
  }

  function mount(el, o) {
    var id = "gd" + ++uid, W = 100 * (o.aspect || 1), cx = W / 2, h = o.h, tween = null, stars = o.stars || 0;
    var reduced = root.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var st = "", i;
    for (i = 0; i < stars; i++) st += star(cx + (i - (stars - 1) / 2) * 7.5, TOP - 1.5, 3.6);

    el.insertAdjacentHTML("beforeend",
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n(W) + ' 100" aria-hidden="true" focusable="false" style="display:block;width:100%;height:100%;overflow:visible">' +
      '<defs><radialGradient id="' + id + 'g" gradientUnits="userSpaceOnUse" cx="' + n(cx) + '" cy="50" r="50"><stop offset="0" stop-color="' + GREEN + '" stop-opacity=".22"/><stop offset="1" stop-color="' + GREEN + '" stop-opacity="0"/></radialGradient>' +
      '<clipPath id="' + id + 'c"><path d="' + shield(cx, TOP, SW, SH) + '"/></clipPath>' +
      '<linearGradient id="' + id + 'l"><stop offset="0" stop-color="' + GREEN + '" stop-opacity="0"/><stop offset=".5" stop-color="' + GREEN + '"/><stop offset="1" stop-color="' + GREEN + '" stop-opacity="0"/></linearGradient></defs>' +
      '<circle data-k="glow" cx="' + n(cx) + '" cy="50" r="50" fill="url(#' + id + 'g)"/><g data-k="spark"></g><g data-k="shadow"></g>' +
      '<g data-k="body">' + oval(cx - SW * 0.17, TOP + SH + 0.25, 6.5, 3.25, FEET) + oval(cx + SW * 0.17, TOP + SH + 0.25, 6.5, 3.25, FEET) +
      path(shield(cx, TOP + 3.2, SW, SH), EDGE) + path(shield(cx, TOP, SW, SH), BODY) + path(shield(cx, TOP + SH * 0.1, SW * 0.78, SH * 0.78), PLATE) +
      '<rect x="' + n(cx - SW * 0.38) + '" y="' + n(TOP + SH * 0.035) + '" width="' + n(SW * 0.3) + '" height="' + n(SH * 0.045) + '" rx="2" fill="#fff" fill-opacity=".3"/>' +
      '<g data-k="scan" clip-path="url(#' + id + 'c)"></g><g data-k="face"></g>' + st + "</g></svg>");
    var svg = el.lastElementChild, ref = {}, last = {};
    svg.querySelectorAll("[data-k]").forEach(function (g) { ref[g.getAttribute("data-k")] = g; });
    function put(k, html) { if (last[k] !== html) { last[k] = html; ref[k].innerHTML = html; } }

    var t0 = performance.now(), raf = 0, visible = true, dead = false, jumpAt = -1, scanAt = -1, blinkAt = t0 + 2500;
    function draw(now) {
      if (tween) {
        var k = (now - tween.at) / 900;
        h = k >= 1 ? tween.to : tween.from + (tween.to - tween.from) * ease(k);
        if (k >= 1) tween = null;
      }
      var t = reduced ? 0 : ((now - t0) % 4000) / 4000, dy = Math.sin(t * TAU * 2) * 1.2;
      if (h > 0.85) dy -= Math.abs(Math.sin(t * TAU * 2)) * 3.5;
      if (jumpAt >= 0) {
        var e = now - jumpAt, s = (e - 190) / 1000, w0 = Math.sqrt(260), wd = w0 * Math.sqrt(0.84), env = Math.exp(-0.4 * w0 * s);
        if (e < 190) dy -= ease(e / 190) * 16;
        else if (env > 0.004) dy -= env * (Math.cos(wd * s) + (0.4 * w0 / wd) * Math.sin(wd * s)) * 16;
        else jumpAt = -1;
      }
      ref.body.setAttribute("transform", "translate(0 " + n(dy) + ")");
      var lift = clamp((GROUND - (TOP + dy + SH)) / 12, 0, 1);
      put("shadow", oval(cx, GROUND, SW * 0.36, 2.2, "#000", 0.3 * (1 - lift * 0.4)));

      var sp = "";
      if (h > 0.75) for (var i = 0, a = clamp((h - 0.75) / 0.25, 0, 1); i < 7; i++) {
        var g = i / 7 * TAU + t * 0.6, rr = 36 + 5 * Math.sin(t * TAU * 2 + i), tw = 0.5 + 0.5 * Math.sin(t * TAU * 3 + i * 1.7);
        sp += sparkle(cx + Math.cos(g) * rr * 1.3, 48 + Math.sin(g) * rr * 0.85, 2.2 + 2.5 * tw, a * (0.35 + 0.65 * tw));
      }
      put("spark", sp);

      var b = 0, q = now - blinkAt;
      if (!reduced && q >= 0) { b = q < 70 ? q / 70 : q < 180 ? 1 - (q - 70) / 110 : 0; if (q >= 180) blinkAt = now + 2200 + Math.random() * 3000; }
      put("face", face(cx, TOP + SH * 0.43, SW * 0.36, h, n(b)));

      var sc = "";
      if (scanAt >= 0) {
        var z = (now - scanAt) / 1100;
        if (z >= 2) scanAt = -1;
        else {
          var y = TOP + SH * (z % 1);
          sc = '<rect x="' + n(cx - SW / 2) + '" y="' + TOP + '" width="' + SW + '" height="' + n(y - TOP) + '" fill="' + GREEN + '" fill-opacity=".12"/>' +
            '<rect x="' + n(cx - SW / 2) + '" y="' + n(y - 0.7) + '" width="' + SW + '" height="1.4" fill="url(#' + id + 'l)"/>';
        }
      }
      put("scan", sc);
    }
    function on() { return !dead && !reduced && visible && !document.hidden; }
    function frame(now) { raf = 0; if (on()) { draw(now); raf = requestAnimationFrame(frame); } }
    function update() { if (on()) { if (!raf) raf = requestAnimationFrame(frame); } else if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    var io = "IntersectionObserver" in root ? new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; update(); }) : null;
    if (io) io.observe(el);
    document.addEventListener("visibilitychange", update);
    draw(t0); update();

    return {
      setMood: function (to) { if (reduced) { h = to; draw(t0); } else tween = { from: h, to: to, at: performance.now() }; },
      jump: function () { if (!reduced) jumpAt = performance.now(); },
      scan: function () { if (!reduced) scanAt = performance.now(); },
      destroy: function () { dead = true; update(); if (io) io.disconnect(); document.removeEventListener("visibilitychange", update); svg.remove(); }
    };
  }
  root.Guard = { mount: mount };
})(window);
