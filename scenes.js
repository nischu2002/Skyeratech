/* The two bot scenes. Each scene is a function of time (in seconds) that poses
   the SVG in index.html, so a scene can be played, paused or drawn at any frame. */
(() => {
  const $ = (id) => document.getElementById(id);
  const TAU = Math.PI * 2;
  const COOK_LOOP = 6;
  const BUILD_LOOP = 8;

  const put = (id, value) => $(id).setAttribute('transform', value);
  const show = (id, amount) => $(id).setAttribute('opacity', Math.max(0, Math.min(1, amount)).toFixed(3));

  /* Value at time t from [time, value] stops, eased between each pair. */
  function key(t, stops) {
    if (t <= stops[0][0]) return stops[0][1];
    for (let i = 1; i < stops.length; i++) {
      const [t1, v1] = stops[i];
      if (t <= t1) {
        const [t0, v0] = stops[i - 1];
        const u = (t - t0) / (t1 - t0);
        return v0 + (v1 - v0) * u * u * (3 - 2 * u);
      }
    }
    return stops[stops.length - 1][1];
  }

  /* Two-segment arm: finds the elbow so the hand lands on (hx, hy). */
  function arm(name, sx, sy, hx, hy, length, bend) {
    const dx = hx - sx;
    const dy = hy - sy;
    const reach = Math.min(Math.hypot(dx, dy), length * 2 - 0.5);
    const base = Math.atan2(dy, dx);
    const lift = Math.acos(reach / (2 * length)) * bend;
    const ex = sx + Math.cos(base + lift) * length;
    const ey = sy + Math.sin(base + lift) * length;
    const d = `M${sx} ${sy}L${ex.toFixed(1)} ${ey.toFixed(1)}L${hx.toFixed(1)} ${hy.toFixed(1)}`;
    $(name).setAttribute('d', d);
    $(name + '-light').setAttribute('d', d);
  }

  const blink = (t, at) => (Math.abs(t - at) < 0.09 ? 0.12 : 1);

  const look = { x: 0, y: 0 };

  function eyes(prefix, cx, cy, t, happy, blinkAt) {
    put(prefix + '-eyes', `translate(${(cx + look.x * 9).toFixed(1)} ${(cy + look.y * 6).toFixed(1)}) scale(1 ${blink(t, blinkAt)})`);
    show(prefix + '-eyes', happy ? 0 : 1);
    show(prefix + '-happy', happy ? 1 : 0);
  }

  /* ---------- Cooking and tasting ---------- */
  function cook(time) {
    const t = time % COOK_LOOP;

    // Pan: one toss every two seconds.
    const p = (t % 2) / 2;
    const px = 236 + key(p, [[0, 0], [0.22, 14], [0.36, -12], [0.6, 0], [1, 0]]);
    const py = 486 + key(p, [[0, 0], [0.22, 14], [0.36, -40], [0.6, -4], [0.8, 8], [1, 0]]);
    const tilt = key(p, [[0, 0], [0.22, -7], [0.36, 15], [0.6, 0], [1, 0]]);
    arm('cook-arm-l', 316, 440, px, py, 74, -1);
    put('pan', `translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${tilt.toFixed(1)})`);
    put('cook-hand-l', `translate(${px.toFixed(1)} ${py.toFixed(1)})`);

    // Food leaves the pan at the flick and falls back in.
    const heights = [200, 262, 170, 235];
    const homes = [-166, -140, -110, -86];
    for (let i = 0; i < 4; i++) {
      const u = Math.max(0, Math.min(1, (p - 0.32 - i * 0.015) / 0.5));
      const air = 4 * u * (1 - u);
      const x = px + homes[i] + Math.sin(u * Math.PI) * (i - 1.5) * 12;
      const y = py + 2 + homes[i] * Math.sin(tilt * Math.PI / 180) - air * heights[i];
      put('food-' + i, `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(u * 360 * (i % 2 ? 1 : -1)).toFixed(1)})`);
    }

    // Spoon: stir the pot, lift, taste, go back.
    const stirring = key(t, [[0, 1], [2.4, 1], [2.7, 0], [5.4, 0], [6, 1]]);
    const hx = key(t, [[2.5, 612], [3, 612], [3.6, 526], [4.7, 526], [5.2, 612]]) + Math.cos((t / 1.5) * TAU) * 24 * stirring;
    const hy = key(t, [[2.5, 368], [3, 312], [3.6, 330], [4.7, 330], [5.2, 312], [5.7, 368]]) + Math.sin((t / 1.5) * TAU) * 7 * stirring;
    const spoon = key(t, [[2.7, -4], [3.6, 86], [4.6, 86], [5.3, -4]]);
    arm('cook-arm-r', 484, 440, hx, hy, 74, -1);
    put('spoon', `translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(${spoon.toFixed(1)})`);
    show('spoon-soup', key(t, [[2.6, 0], [2.9, 1], [4, 1], [4.15, 0]]));

    // Head: leans in for the taste, then approves.
    const lean = key(t, [[3.2, 0], [3.7, 5], [4.2, 5], [4.5, -5], [4.8, 3], [5.1, -3], [5.5, 0]]);
    const bob = Math.sin((t / 2) * TAU) * 3;
    put('cook-head', `translate(0 ${bob.toFixed(1)}) rotate(${lean.toFixed(1)} 400 380)`);
    put('hat-top', `rotate(${(-lean * 0.9 + Math.sin((t / 2) * TAU) * 1.6).toFixed(1)} 400 214)`);
    const tasting = t > 3.5 && t < 4.15;
    show('mouth-open', tasting ? 1 : 0);
    show('mouth-smile', tasting ? 0 : 1);
    eyes('cook', 400, 292, t, t > 3.9 && t < 5.4, 1.4);

    // Steam and flames.
    for (let i = 0; i < 3; i++) {
      const u = (t / 3 + i / 3) % 1;
      put('steam-' + i, `translate(${(590 + i * 42 + Math.sin(u * TAU) * 8).toFixed(1)} ${(440 - u * 150).toFixed(1)}) scale(${(0.7 + u * 0.7).toFixed(2)})`);
      show('steam-' + i, Math.sin(u * Math.PI) * 0.75);
    }
    const lick = 1 + Math.sin((t / 0.5) * TAU) * 0.13;
    const lick2 = 1 + Math.cos((t / 0.5) * TAU) * 0.13;
    put('flame-pan', `translate(110 580) scale(1 ${lick.toFixed(3)})`);
    put('flame-pot', `translate(632 580) scale(1 ${lick2.toFixed(3)})`);
    put('lid', `translate(0 ${(-Math.abs(Math.sin((t / 1) * TAU)) * 3).toFixed(1)})`);
    return t;
  }

  /* ---------- Building the mark ---------- */
  const HITS = [3.5, 4.1, 4.7, 5.3];

  function build(time) {
    const t = time % BUILD_LOOP;

    // The crane lowers the orange half, then takes it up again.
    const drop = key(t, [[0, -112], [0.4, -112], [2.6, 0], [2.75, -5], [2.9, 0], [6.9, 0], [8, -112]]);
    const sway = key(t, [[0, 0], [1, 2.2], [1.9, -1.6], [2.6, 0], [6.9, 0], [7.4, -1.4], [8, 0]]);
    let knock = 0;
    let spark = 0;
    let swing = 0;
    for (const hit of HITS) {
      const since = t - hit;
      if (since >= 0 && since < 0.22) {
        knock = 5 * (1 - since / 0.22);
        spark = 1 - since / 0.22;
      }
      if (since > -0.32 && since <= 0) swing = Math.max(swing, (since + 0.32) / 0.32);
      if (since > 0 && since < 0.28) swing = Math.max(swing, 1 - since / 0.28);
    }
    swing = swing * swing;
    put('top-half', `translate(${knock.toFixed(1)} ${drop.toFixed(1)}) rotate(${sway.toFixed(2)} 623 20)`);
    $('cable').setAttribute('y2', (166 + drop).toFixed(1));
    put('spark', `translate(402 316) scale(${(0.6 + (1 - spark) * 0.8).toFixed(2)})`);
    show('spark', spark);

    const dust = Math.max(0, Math.min(1, (t - 2.6) / 0.7));
    show('dust', dust > 0 && dust < 1 ? 1 - dust : 0);
    put('dust', `translate(570 400) scale(${(0.7 + dust * 0.6).toFixed(2)})`);

    // Hammer arm: wait, hit four times, celebrate.
    const cheer = key(t, [[5.7, 0], [6.05, 1], [6.8, 1], [7.2, 0]]);
    const ready = key(t, [[2.7, 0], [3.1, 1], [5.6, 1], [5.9, 0]]);
    const wave = Math.sin(t * TAU * 2) * 8 * cheer;
    const hx = 300 + ready * (6 + swing * 26) + cheer * 12;
    const hy = 470 - ready * (112 - swing * 34) - cheer * 146 + wave;
    const angle = 66 - ready * (96 - swing * 88) - cheer * 48 + wave;
    arm('build-arm-r', 262, 446, hx, hy, 70, 1);
    put('hammer', `translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(${angle.toFixed(1)})`);

    const lx = 104 - cheer * 14;
    const ly = 500 - cheer * 172 - wave;
    arm('build-arm-l', 138, 446, lx, ly, 70, 1);
    put('plan', `translate(${lx.toFixed(1)} ${ly.toFixed(1)}) rotate(${(-8 - cheer * 14).toFixed(1)})`);

    const jump = -Math.abs(Math.sin((t - 6) * TAU)) * 18 * cheer;
    put('build-bot', `translate(0 ${jump.toFixed(1)})`);
    const watch = key(t, [[0, -7], [0.6, -7], [2.6, 3], [5.6, 3], [6, 0], [6.8, 0], [7.4, 2], [8, -7]]);
    put('build-head', `rotate(${(watch + (spark > 0.5 ? 1.5 : 0)).toFixed(1)} 200 420)`);
    eyes('build', 208, 350, t, cheer > 0.5, 1.7);

    put('beacon', `scale(${(1 + Math.sin(t * TAU) * 0.18).toFixed(2)})`);
    return t;
  }

  /* ---------- Clock ---------- */
  const scenes = {
    cook: { draw: cook, loop: COOK_LOOP, still: 4.02, time: 0, visible: true },
    build: { draw: build, loop: BUILD_LOOP, still: 4.7, time: 0, visible: true },
  };
  const listeners = [];
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = 0;

  function frame(now) {
    if (!playing) return;
    const step = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const name in scenes) {
      const scene = scenes[name];
      if (!scene.visible) continue;
      scene.time += step;
      const t = scene.draw(scene.time);
      for (const fn of listeners) fn(name, t, Math.floor(scene.time / scene.loop));
    }
    requestAnimationFrame(frame);
  }

  function play(on) {
    playing = on;
    if (on) {
      last = performance.now();
      requestAnimationFrame(frame);
    }
  }

  for (const name in scenes) scenes[name].draw(playing ? 0 : scenes[name].still);

  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) scenes[entry.target.dataset.scene].visible = entry.isIntersecting;
  });
  document.querySelectorAll('[data-scene]').forEach((el) => watcher.observe(el));

  addEventListener('pointermove', (event) => {
    look.x = (event.clientX / innerWidth) * 2 - 1;
    look.y = (event.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  if (playing) play(true);

  window.bot = {
    play,
    isPlaying: () => playing,
    onFrame: (fn) => listeners.push(fn),
    // Draws one exact frame. Used to export the GIFs in assets/.
    drawAt: (name, t) => { play(false); scenes[name].draw(t); },
  };
})();
