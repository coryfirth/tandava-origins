/* ==========================================================================
   Why Holistic Longevity — the three steps and their canvas.

   Same component as Why Neuroscience: three steps that open one at a time
   and advance on their own, beside a square panel that redraws for each one.
   The drawing is a single thing that grows across the three states. Roots
   first, then a trunk and seven branches, then leaves filling in over ninety
   days. Every label sits in a panel-coloured pill and is clamped inside the
   panel, so a label can never land on top of a line.
   ========================================================================== */
(function () {
  'use strict';

  var DUR = 7000;
  var STEPS = [
    { caption: 'Your genetics form the roots',
      aria: 'Five roots grow outward from one point, ending in sleep, nutrition, movement, stress and energy.' },
    { caption: 'Your whole life shapes what grows',
      aria: 'A trunk rises from the same point and opens into seven branches, one for each area of wellbeing.' },
    { caption: 'Daily rituals become how you live',
      aria: 'Leaves appear one at a time along the seven branches as new rituals are added across ninety days.' }
  ];

  var sec = document.querySelector('[data-why]');
  if (!sec) { return; }

  var tabs    = [].slice.call(sec.querySelectorAll('.nu-why__step'));
  var canvas  = sec.querySelector('canvas');
  var capText = sec.querySelector('[data-why-caption]');
  var still   = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var step = 0, t0 = 0, paused = false, inView = false, raf = null;

  /* On a phone the one panel moves into whichever step is open, so the
     picture is always beside the words it illustrates. */
  var art = sec.querySelector('.nu-why__art');
  var art_panel = sec.querySelector('.nu-why__panel');
  var narrow = window.matchMedia('(max-width: 760px)');

  function place(i) {
    var home = narrow.matches ? tabs[i].querySelector('.nu-why__body') : art;
    if (art_panel.parentNode !== home) { home.appendChild(art_panel); }
  }
  narrow.addEventListener('change', function () { place(step); });

  /* ------------------------------------------------------- the palette -- */
  var CLAY  = '#C8875A';
  var SAGE  = '#8FA594';
  var CREAM = '#F2EEE6';
  var MUTED = '#B9B4A8';
  var PANEL = '#18221C';
  var CLAY_RGB = '200,135,90';
  var SAGE_RGB = '143,165,148';

  /* One seeded generator, so the sky is identical on every visit. */
  var seed = 11;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  /* ------------------------------------------------------ the geometry -- */
  var C = [.50, .60];   /* snapped onto a star once the sky is sown */

  var ROOTS = [
    { path: [C, [.36, .645], [.24, .700], [.13, .735]], name: 'Sleep',     dy:  26 },
    { path: [C, [.42, .710], [.33, .820], [.27, .895]], name: 'Nutrition', dy:  24 },
    { path: [C, [.495, .745], [.515, .850], [.50, .945]], name: 'Movement', dy: 20 },
    { path: [C, [.58, .710], [.67, .820], [.73, .895]], name: 'Stress',    dy:  24 },
    { path: [C, [.64, .645], [.76, .700], [.87, .735]], name: 'Energy',    dy:  26 }
  ];

  var TRUNK = [C, [.505, .520], [.50, .400]];

  var BRANCH = [
    { path: [[.50, .440], [.34, .440], [.18, .445], [.10, .450]], dy:  28, name: 'Spiritual' },
    { path: [[.50, .420], [.36, .370], [.25, .325], [.17, .300]], dy: -24, name: 'Emotional' },
    { path: [[.50, .405], [.44, .310], [.37, .240], [.32, .205]], dy: -24, name: 'Mental' },
    { path: [[.50, .400], [.50, .305], [.50, .225], [.50, .165]], dy: -26, name: 'Nutritional' },
    { path: [[.50, .405], [.56, .310], [.63, .240], [.68, .205]], dy: -24, name: 'Physical' },
    { path: [[.50, .420], [.64, .370], [.75, .325], [.83, .300]], dy: -24, name: 'Social' },
    { path: [[.50, .440], [.66, .440], [.82, .445], [.90, .450]], dy:  28, name: 'Financial' }
  ];

  var LEAF_AT = [.52, .86];

  /* ---------------------------------------------------------- the sky -- */
  /* The field comes first and the tree is found inside it. Every path is
     resampled into a chain of points roughly as far apart as the stars
     around them, each one snapped onto a star, and every link in that
     chain is added to the faint network. So the orange never draws a line
     that was not already in the sky: it travels dot to line to dot along
     one that was. With the field this full you cannot pick the route out
     until it lights.
     Nothing here moves. Drift or sway would slide the drawing off its own
     stars, so only the twinkle changes. */
  var SKY = [], EDGES = [], seenEdge = {};

  function star(q) {
    for (var k = 0; k < SKY.length; k++) {
      if (Math.hypot(SKY[k][0] - q[0], SKY[k][1] - q[1]) < .013) { return SKY[k]; }
    }
    SKY.push(q);
    return q;
  }

  function key(a, b) {
    var x1 = a[0].toFixed(4) + ',' + a[1].toFixed(4), x2 = b[0].toFixed(4) + ',' + b[1].toFixed(4);
    return x1 < x2 ? x1 + '|' + x2 : x2 + '|' + x1;
  }
  function edge(a, b) {
    if (a === b) { return; }
    var k = key(a, b);
    if (seenEdge[k]) { return; }
    seenEdge[k] = 1;
    EDGES.push([a, b]);
  }

  /* A smooth path becomes a run of stars about one star-gap apart. */
  var GAP = .046;
  function chain(path) {
    var n = Math.max(2, Math.round(lens(path).tot / GAP)), out = [], k, q;
    for (k = 0; k <= n; k++) {
      q = star(at(path, k / n));
      if (out[out.length - 1] !== q) { out.push(q); }
    }
    for (k = 1; k < out.length; k++) { edge(out[k - 1], out[k]); }
    return out;
  }

  C = star(C);
  ROOTS.forEach(function (r) { r.path = chain(r.path); });
  TRUNK = chain(TRUNK);
  BRANCH.forEach(function (b) { b.path = chain(b.path); });

  /* The rituals hang just off their branch, each on a star of its own. */
  var LEAVES = [];
  BRANCH.forEach(function (b, bi) {
    LEAF_AT.forEach(function (f, li) {
      var q = at(b.path, f);
      var side = ((bi + li) % 2 ? 1 : -1) * .018;
      LEAVES.push(star([q[0] + side, q[1] + side * (li % 2 ? 1 : -1)]));
    });
  });

  var i;
  for (i = 0; i < 190; i++) { star([0.02 + rnd() * 0.96, 0.02 + rnd() * 0.96]); }

  /* Then every star reaches for its two nearest, which fills the rest of
     the field with the same kind of line the tree is made of. */
  SKY.slice().forEach(function (q) {
    SKY.filter(function (r) { return r !== q; })
       .map(function (r) { return [r, Math.hypot(q[0] - r[0], q[1] - r[1])]; })
       .sort(function (a, b) { return a[1] - b[1]; })
       .slice(0, 2)
       .forEach(function (e) { edge(q, e[0]); });
  });

  /* --------------------------------------------------------- the steps -- */
  function show(i, manual) {
    if (manual) { paused = true; }
    step = i;
    t0 = performance.now();
    tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
    place(i);
    /* This page shows no caption over the panel, so the line is only set
       when the element is there. The aria label still names each state. */
    if (capText) { capText.textContent = STEPS[i].caption; }
    canvas.setAttribute('aria-label', STEPS[i].aria);
    /* With motion turned off there is no animation frame running, so the
       panel is redrawn here instead, straight to this step's end state. */
    if (still) { draw(performance.now()); }
  }

  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { show(i, true); });
    t.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') { return; }
      e.preventDefault();
      show(i, true);
    });
  });

  /* -------------------------------------------------------- path maths -- */
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); }

  function lens(path) {
    var L = [], tot = 0, k;
    for (k = 1; k < path.length; k++) {
      var l = Math.hypot(path[k][0] - path[k-1][0], path[k][1] - path[k-1][1]);
      L.push(l); tot += l;
    }
    return { L: L, tot: tot };
  }

  function at(path, f) {
    var m = lens(path), d = f * m.tot, k;
    for (k = 0; k < m.L.length; k++) {
      if (d <= m.L[k]) {
        var r = m.L[k] ? d / m.L[k] : 0;
        return [lerp(path[k][0], path[k+1][0], r), lerp(path[k][1], path[k+1][1], r)];
      }
      d -= m.L[k];
    }
    return path[path.length - 1];
  }

  /* The line drawing itself: the path cut off part way through. */
  function partial(path, f) {
    if (f >= 1) { return path; }
    if (f <= 0) { return [path[0]]; }
    var m = lens(path), d = f * m.tot, out = [path[0]], k;
    for (k = 0; k < m.L.length; k++) {
      if (d <= m.L[k]) {
        var r = m.L[k] ? d / m.L[k] : 0;
        out.push([lerp(path[k][0], path[k+1][0], r), lerp(path[k][1], path[k+1][1], r)]);
        return out;
      }
      d -= m.L[k];
      out.push(path[k+1]);
    }
    return out;
  }

  /* -------------------------------------------------------- the canvas -- */
  function draw(now) {
    var dpr = window.devicePixelRatio || 1, W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W) { return; }
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    var x = canvas.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, W, H);

    var t = inView ? now - t0 : 0;
    if (still) { t = DUR; }
    if (!still && inView && !paused && t > DUR) { show((step + 1) % 3, false); t = 0; }

    var bar = tabs[step].querySelector('.nu-why__bar');
    if (bar) { bar.style.width = (paused ? 100 : Math.min(100, t / DUR * 100)) + '%'; }

    function P(p) { return [p[0] * W, p[1] * H]; }
    function line(pts, color, w, a) {
      if (pts.length < 2) { return; }
      x.globalAlpha = a; x.strokeStyle = color; x.lineWidth = w;
      x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath();
      pts.forEach(function (p, k) { var q = P(p); if (k) { x.lineTo(q[0], q[1]); } else { x.moveTo(q[0], q[1]); } });
      x.stroke(); x.globalAlpha = 1;
    }
    function dot(p, r, color, a) {
      if (r <= 0) { return; }
      var q = P(p); x.globalAlpha = a; x.fillStyle = color;
      x.beginPath(); x.arc(q[0], q[1], r, 0, Math.PI * 2); x.fill(); x.globalAlpha = 1;
    }
    function glow(p, r, rgb, a) {
      var q = P(p);
      var g = x.createRadialGradient(q[0], q[1], 0, q[0], q[1], r);
      g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
      x.globalAlpha = a; x.fillStyle = g;
      x.beginPath(); x.arc(q[0], q[1], r, 0, Math.PI * 2); x.fill(); x.globalAlpha = 1;
    }

    /* A pill behind every label. The x is clamped so a pill never hangs off
       the panel, and the top guard keeps it clear of the caption, which
       wraps to two lines on a narrow panel. */
    var FS = W < 430 ? 11 : 13;
    var PH = FS + 11;
    var guard = capText ? capText.getBoundingClientRect().bottom -
                          canvas.getBoundingClientRect().top + 10 : 16;
    function label(p, txt, color, dy, a) {
      var q = P(p);
      x.globalAlpha = a === undefined ? 1 : a;
      x.font = "500 " + FS + "px 'Hanken Grotesk', system-ui, sans-serif";
      var w = x.measureText(txt).width + 18;
      var cx = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, q[0]));
      var top = Math.max(PH / 2 + 8, guard + PH / 2);
      var cy = Math.max(top, Math.min(H - PH / 2 - 8, q[1] + dy - 4));
      x.fillStyle = PANEL; x.strokeStyle = 'rgba(143,165,148,.30)'; x.lineWidth = 1;
      x.beginPath();
      if (x.roundRect) { x.roundRect(cx - w/2, cy - PH/2, w, PH, 12); }
      else { x.rect(cx - w/2, cy - PH/2, w, PH); }
      x.fill(); x.stroke();
      x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(txt, cx, cy + .5);
      x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.globalAlpha = 1;
    }

    /* Seven pills do not fit a phone-sized panel, so below that width each
       branch tip carries its number instead and the names live in the step
       text beside it. */
    function numNode(p, n) {
      var q = P(p);
      var cy = Math.max(guard + 12, q[1]);
      x.fillStyle = PANEL; x.strokeStyle = 'rgba(200,135,90,.55)'; x.lineWidth = 1.5;
      x.beginPath(); x.arc(q[0], cy, 11, 0, Math.PI * 2); x.fill(); x.stroke();
      x.font = "600 11px 'Hanken Grotesk', system-ui, sans-serif";
      x.fillStyle = CLAY; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(String(n), q[0], cy + .5);
      x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    }

    /* A node that breathes, on a slow four second loop. */
    function node(p, r, color, a) {
      var b = still ? 1 : 1 + Math.sin(now / 1900 + p[0] * 11 + p[1] * 7) * .12;
      dot(p, r * b, color, a);
    }

    /* ------------------------------------------------------- the sky -- */
    /* The stars hold still. They are the points the tree is drawn through,
       so anything that moved them would pull the drawing off its own
       field. Only the twinkle changes. */
    EDGES.forEach(function (e) { line(e, SAGE, 1, .055); });
    SKY.forEach(function (p, k) {
      var tw = still ? 1 : .55 + .45 * Math.sin(now / 3400 + k * 1.7);
      dot(p, 1.4 + (k % 3) * .4, SAGE, .17 * tw + .07);
    });

    /* --------------------------------------------------- 01 the roots -- */
    /* The roots keep their weight in every state. They draw themselves in
       on the first one and simply stay there for the other two, a shade
       quieter than the branches so the eye still goes up the tree. */
    function drawRoots(drawing, labels) {
      ROOTS.forEach(function (r, k) {
        var f = drawing && !still ? ease((t - k * 220) / 950) : 1;
        line(partial(r.path, f), CLAY, drawing ? 2.6 : 2.2, drawing ? .85 : .7);
        if (f >= 1) {
          var end = r.path[r.path.length - 1];
          node(end, drawing ? 5 : 4.5, CLAY, drawing ? 1 : .9);
          if (labels) { label(end, r.name, CREAM, r.dy); }
        }
      });
      node(C, drawing ? 6.5 : 6, CLAY, 1);
    }

    if (step === 0) {
      drawRoots(true, true);
      if (t > 900) { label(C, 'Your design', MUTED, -30); }
    }

    /* ----------------------------------- 02 the trunk and the branches -- */
    if (step === 1) {
      drawRoots(false, false);

      var ft = still ? 1 : ease(t / 1100);
      line(partial(TRUNK, ft), CLAY, 3.4, .9);

      BRANCH.forEach(function (b, k) {
        var f = still ? 1 : ease((t - 1100 - k * 190) / 1000);
        if (f <= 0) { return; }
        var pts = partial(b.path, f);
        line(pts, CLAY, 2.4, .85);
        if (f >= 1) {
          var tip = b.path[b.path.length - 1];
          if (W < 430) { numNode(tip, k + 1); }
          else { node(tip, 4.5, CLAY, 1); label(tip, b.name, CREAM, b.dy); }
        }
      });

      if (t > 800) { label([.50, .555], 'Seven Areas', MUTED, 0); }
    }

    /* ------------------------------------------------- 03 the leaves -- */
    /* The same tree as step two, already grown, with the rituals arriving
       one at a time along the branches. */
    if (step === 2) {
      drawRoots(false, false);

      line(TRUNK, CLAY, 3.4, .9);
      BRANCH.forEach(function (b) { line(b.path, CLAY, 2.4, .85); });

      /* One ritual at a time, filling the tree from the inside out. Each one
         arrives with a ring that opens and fades, so it reads as unlocked
         rather than simply drawn. */
      var order = [], bi, li;
      for (li = 0; li < LEAF_AT.length; li++) {
        for (bi = 0; bi < BRANCH.length; bi++) { order.push([bi, li]); }
      }
      order.forEach(function (o, k) {
        var a = still ? 1 : ease((t - 500 - k * 320) / 480);
        if (a <= 0) { return; }
        /* The star this ritual lights was already in the sky. */
        var q = LEAVES[o[0] * LEAF_AT.length + o[1]];
        var sage = k % 3 === 1;
        /* A soft halo on each one, so a new ritual registers as a small
           light coming on rather than another dot on the branch. */
        glow(q, 13 * a, sage ? SAGE_RGB : CLAY_RGB, .22);
        dot(q, 3.6 * a, sage ? SAGE : CLAY, .6 + .4 * a);
      });

      /* The seven areas stay named, so the rituals are clearly landing in
         the parts of life step two set out. */
      BRANCH.forEach(function (b, k) {
        var tip = b.path[b.path.length - 1];
        if (W < 430) { numNode(tip, k + 1); }
        else { node(tip, 4.5, CLAY, 1); label(tip, b.name, CREAM, b.dy); }
      });

      label([.50, .555], 'Rooted', MUTED, 0);

      var day = still ? 90 : Math.max(1, Math.min(90, Math.round(t / DUR * 90)));
      x.font = "500 15px 'Outfit', system-ui, sans-serif";
      x.fillStyle = MUTED; x.textAlign = 'right';
      x.fillText('Day ' + day, W - 22, H - 22);
      x.textAlign = 'left';
    }
  }

  function loop(now) { draw(now); raf = requestAnimationFrame(loop); }

  new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting && !inView) { inView = true; t0 = performance.now(); }
    });
  }, { threshold: .3 }).observe(canvas);

  show(0, false);
  if (still) { inView = true; draw(performance.now()); }
  else { raf = requestAnimationFrame(loop); }

  window.addEventListener('pagehide', function () { cancelAnimationFrame(raf); });
})();
