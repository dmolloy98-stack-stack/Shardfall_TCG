// The main menu background. Loaded after js/ui.js; showScreen() starts and stops it.

// ---------------------------------------------------------------------------
// Menu background: crystal shards falling like meteors through a night sky, drawn like the cards
// (js/art-kit.js): flat facets, a dark ink line and one white glint, over flat bands of night.
// Each shard spins and tumbles; nearer ones are bigger, faster and leave a trail.
// ---------------------------------------------------------------------------
const storm = (() => {
  const cv = $("#storm"), ctx = cv.getContext("2d");
  const INK = "#17142b", NIGHT = [11, 17, 44];
  // The sky's bands, top to bottom: where each starts (share of the height) and its colour.
  const BANDS = [[0, "#080c1e"], [0.2, "#0b112c"], [0.44, "#0f1838"], [0.68, "#142045"], [0.88, "#1a2952"]];
  // Shard colours: mostly the game's ice blue, now and then a violet, teal or pink one.
  const PALETTE = ["#7fb2ff", "#7fb2ff", "#a9cbff", "#5c8df0", "#a78bfa", "#a78bfa", "#4fd0dc", "#f07ab0"];
  // Outline of a crystal shard (unit size): a long, uneven hexagon with a sharp tip, and the point
  // inside it where its facets meet.
  const SHAPE = [[0, -1.7], [0.6, -0.6], [0.47, 0.85], [0, 1.3], [-0.52, 0.75], [-0.62, -0.65]], HEART = [0.06, -0.25];
  // The facets by corner (6 is the heart) and how much white (+) or ink (-) each gets, lit from the left.
  const FACETS = [[[0, 5, 6], 0.68], [[0, 1, 6], 0.34], [[5, 4, 6], 0.16], [[1, 2, 6], -0.12], [[4, 3, 6], -0.16], [[2, 3, 6], -0.34]];
  const DIR = { x: -0.34, y: 0.94 };   // falling down and slightly to the left
  let rate = 1, want = 1;   // how fast they fall: the star map's ending stops them (js/campaign.js)
  let raf = 0, last = 0, w = 0, h = 0, shards = [], stars = [], nextStar = 3;
  const motionOff = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let reduce = motionOff;   // still: reduced motion, or Heavy effects turned off in Settings

  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const css = c => `rgb(${c.join()})`;
  // A shard's paints: far ones fade into the night, so they stay behind the words.
  function paints(hex, z) {
    const far = 0.52 * (1 - z), base = rgb(hex), ink = rgb(INK), dusk = c => css(mix(c, NIGHT, far));
    const lit = FACETS.map(([, k]) => dusk(k > 0 ? mix(base, [255, 255, 255], k) : mix(base, ink, -k)));
    return { lit, turned: [1, 0, 3, 2, 5, 4].map(i => lit[i]), glint: dusk([255, 255, 255]), ink: css(mix(ink, NIGHT, far * 0.5)), rim: dusk(mix(base, [255, 255, 255], 0.55)),
      trail: css(mix(base, NIGHT, 0.86 - z * 0.12)), core: css(mix(base, NIGHT, 0.72 - z * 0.2)) };
  }
  function shard(anywhere, big) {
    const z = big ? 1 : Math.random() ** 1.6;                 // depth: most shards are far away
    return {
      x: Math.random() * (w + h * 0.4),
      y: anywhere ? Math.random() * h : -40 - Math.random() * h * 0.4,
      z, big,
      size: big ? 30 : 5 + z * 19,
      speed: big ? 760 : 70 + z * 330,
      rot: Math.random() * Math.PI * 2, spin: (Math.random() - 0.5) * (1 + z * 3),
      flip: Math.random() * Math.PI * 2, flipSpeed: 1 + Math.random() * 3,
      paint: paints(PALETTE[Math.floor(Math.random() * PALETTE.length)], z),
    };
  }
  function size() {
    w = innerWidth; h = innerHeight;
    cv.width = w * devicePixelRatio; cv.height = h * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    ctx.lineJoin = ctx.lineCap = "round";
    const n = Math.min(55, Math.round((w * h) / 16000));
    shards = Array.from({ length: n }, () => shard(true));
    // small stars twinkle; one in nine is a bigger four-pointed one
    stars = Array.from({ length: Math.round((w * h) / 11000) }, (_, i) => ({ x: Math.random() * w, y: Math.random() * h * 0.9, r: i % 9 ? Math.random() * 1 + 0.5 : 3 + Math.random() * 3, t: Math.random() * 6 }));
  }

  function sky(t) {
    BANDS.forEach(([top, color], i) => {
      ctx.fillStyle = color;
      if (!i) return ctx.fillRect(0, 0, w, h);
      // each band's edge is a long, slow wave, like the land on the Two Worlds board
      const y = top * h, up = h * 0.035 * (i % 2 ? 1 : -1);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(w * 0.3, y - up * 2, w * 0.62, y + up * 2, w, y - up); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
    });
    ctx.fillStyle = "#dfe9ff";
    for (const s of stars) {
      ctx.globalAlpha = 0.4 + 0.3 * Math.sin(t * 1.3 + s.t);
      if (s.r < 2) { ctx.fillRect(s.x, s.y, s.r * 1.4, s.r * 1.4); continue; }
      const r = s.r, q = r * 0.24;
      ctx.beginPath(); ctx.moveTo(s.x, s.y - r); ctx.lineTo(s.x + q, s.y - q); ctx.lineTo(s.x + r, s.y); ctx.lineTo(s.x + q, s.y + q);
      ctx.lineTo(s.x, s.y + r); ctx.lineTo(s.x - q, s.y + q); ctx.lineTo(s.x - r, s.y); ctx.lineTo(s.x - q, s.y - q); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // A long flat wedge from the shard back up the way it came.
  function wedge(s, len, half, color) {
    const nx = -DIR.y * half, ny = DIR.x * half;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(s.x + nx, s.y + ny); ctx.lineTo(s.x - DIR.x * len, s.y - DIR.y * len); ctx.lineTo(s.x - nx, s.y - ny); ctx.fill();
  }
  function drawShard(s) {
    const p = s.paint, turn = Math.cos(s.flip), c = Math.cos(s.rot) * s.size, d = Math.sin(s.rot) * s.size;
    if (s.z > 0.3) {
      const len = s.size * 5 + s.speed * 0.22;
      wedge(s, len, s.size * 0.44, p.trail); wedge(s, len * 0.62, s.size * 0.22, p.core);
    }
    // Tumbling: squashing it sideways makes it look like it turns in 3D. Its corners are worked out
    // here, so the ink line keeps one thickness all round.
    const slim = 0.3 + 0.7 * Math.abs(turn), at = ([x, y]) => [s.x + x * slim * c - y * d, s.y + x * slim * d + y * c];
    const pts = [...SHAPE, HEART].map(at), path = ids => { ctx.beginPath(); ids.forEach((k, i) => (i ? ctx.lineTo(...pts[k]) : ctx.moveTo(...pts[k]))); };
    const edge = [0, 1, 2, 3, 4, 5], ink = Math.max(1, s.size * 0.15), fills = turn > 0 ? p.lit : p.turned;
    if (s.z > 0.12) { path(edge); ctx.closePath(); ctx.strokeStyle = p.rim; ctx.lineWidth = ink + Math.max(1.6, s.size * 0.14); ctx.stroke(); }
    FACETS.forEach(([ids], i) => { path(ids); ctx.fillStyle = fills[i]; ctx.fill(); });
    ctx.strokeStyle = p.ink;
    if (s.size > 9) {
      ctx.lineWidth = ink * 0.45;
      path([5, 6, 1]); ctx.moveTo(...pts[6]); ctx.lineTo(...pts[3]); ctx.stroke();
    }
    path(edge); ctx.closePath(); ctx.lineWidth = ink; ctx.stroke();
    if (s.size > 13 && slim > 0.55) {   // the glint, on the side the light comes from
      const g = turn > 0 ? 1 : -1;
      ctx.strokeStyle = p.glint; ctx.lineWidth = ink * 0.62;
      ctx.beginPath(); ctx.moveTo(...at([-0.4 * g, -0.42])); ctx.lineTo(...at([-0.36 * g, 0.18])); ctx.stroke();
    }
  }

  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    rate += (want - rate) * Math.min(1, dt * 3);
    sky(t / 1000);
    if (!reduce) {
      // now and then a big, bright shard streaks across
      nextStar -= dt;
      if (nextStar <= 0) { shards.push(shard(false, true)); nextStar = 4 + Math.random() * 5; }
    }
    shards.sort((a, b) => a.z - b.z);
    for (const s of shards) {
      if (!reduce) {
        const k = dt * rate;
        s.x += DIR.x * s.speed * k; s.y += DIR.y * s.speed * k;
        s.rot += s.spin * k; s.flip += s.flipSpeed * k;
      }
      drawShard(s);
    }
    // shards that fall off the screen start again at the top; big ones just go
    shards = shards.flatMap(s => (s.y > h + 80 || s.x < -120 ? (s.big ? [] : [shard(false)]) : [s]));
    if (!reduce) raf = requestAnimationFrame(frame);
  }
  addEventListener("resize", () => { if (raf || reduce) { size(); if (reduce) frame(performance.now()); } });
  return {
    start() { reduce = motionOff || document.documentElement.classList.contains("light-fx"); if (!raf) { size(); last = performance.now(); if (reduce) frame(last); else raf = requestAnimationFrame(frame); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    speed(v) { want = v; },
  };
})();
