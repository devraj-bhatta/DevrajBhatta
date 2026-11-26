/**
 * Hero scroll story: a moonlit street.
 * The hero is a tall scroll track with a sticky panel. Scroll progress (0 → 1)
 * drives the scene: a car drives past, "You" and Devraj walk in, meet under a
 * street lamp and chat about building your app. At the end, a circle of light
 * grows out of the moon and reveals the Contact / Projects buttons.
 */
(function () {
  'use strict';

  const hero = document.getElementById('hero');
  const svg = hero && hero.querySelector('.story-svg');
  if (!svg) return;

  const NS = 'http://www.w3.org/2000/svg';
  const q = (s) => svg.querySelector(s);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeBack = (t) => {
    const c1 = 1.6, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  // Only touch the DOM when a value actually changes (keeps frames cheap)
  const setT = (el, v) => {
    if (el.__t !== v) {
      el.style.transform = v;
      el.__t = v;
    }
  };
  const setO = (el, v) => {
    v = Math.round(v * 1000) / 1000;
    if (el.__o !== v) {
      el.style.opacity = v;
      el.__o = v;
    }
  };
  const make = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  // Small seeded random so the skyline is the same on every visit
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  /* ---------- Build the scene ---------- */
  const stars = q('#sStars');
  for (let i = 0; i < 60; i++) {
    const s = make('circle', {
      cx: (rand() * 400).toFixed(1),
      cy: (rand() * 200).toFixed(1),
      r: (0.4 + rand() * 1.2).toFixed(2),
      fill: '#fff',
      class: 'twinkle',
    }, stars);
    s.style.animationDuration = (1.8 + rand() * 3).toFixed(2) + 's';
    s.style.animationDelay = (-rand() * 4).toFixed(2) + 's';
  }

  const far = q('#sCityFar'), near = q('#sCityNear'), wins = q('#sWindows');
  for (let x = -10; x < 410;) {
    const w = 26 + rand() * 30, h = 50 + rand() * 70;
    make('rect', { x: x.toFixed(1), y: (236 - h).toFixed(1), width: w.toFixed(1), height: h.toFixed(1) }, far);
    x += w + 2;
  }
  for (let x = -6; x < 410;) {
    const w = 30 + rand() * 34, h = 36 + rand() * 56;
    if (rand() > 0.2) {
      const top = 236 - h;
      make('rect', { x: x.toFixed(1), y: top.toFixed(1), width: w.toFixed(1), height: h.toFixed(1) }, near);
      for (let wy = top + 8; wy < 226; wy += 12) {
        for (let wx = x + 6; wx < x + w - 8; wx += 10) {
          if (rand() > 0.58) {
            const r = make('rect', { x: wx.toFixed(1), y: wy.toFixed(1), width: 4, height: 6, rx: 1, fill: '#ffd98a', opacity: (0.5 + rand() * 0.4).toFixed(2) }, wins);
            if (rand() > 0.85) {
              r.setAttribute('class', 'win-flicker');
              r.style.animationDelay = (-rand() * 6).toFixed(2) + 's';
            }
          }
        }
      }
    }
    x += w + 8 + rand() * 18;
  }

  const lane = q('#sLane');
  for (let x = 6; x < 400; x += 44) make('rect', { x, y: 263, width: 22, height: 3, rx: 1.5 }, lane);
  const tiles = q('#sTiles');
  for (let x = 20; x < 400; x += 40) make('line', { x1: x, y1: 297, x2: x - 6, y2: 324 }, tiles);

  const lamps = q('#sLamps');
  [62, 200, 338].forEach((x, i) => {
    const g = make('g', {}, lamps);
    make('path', { d: `M${x + 12} 176 L${x - 32} 306 L${x + 56} 306 Z`, fill: 'url(#sgCone)', class: i === 2 ? 'lamp-flicker' : '' }, g);
    make('ellipse', { cx: x + 12, cy: 306, rx: 46, ry: 7, fill: '#ffd98a', opacity: 0.22 }, g);
    make('rect', { x: x - 2, y: 172, width: 4, height: 132, rx: 2, fill: '#3a4775' }, g);
    make('path', { d: `M${x} 174 Q${x} 166 ${x + 10} 167`, fill: 'none', stroke: '#3a4775', 'stroke-width': 3 }, g);
    make('rect', { x: x + 5, y: 167, width: 15, height: 7, rx: 3, fill: '#ffe9a8' }, g);
    make('rect', { x: x - 4, y: 300, width: 8, height: 5, rx: 1.5, fill: '#3a4775' }, g);
  });

  /* ---------- The conversation ---------- */
  const messages = [
    { who: 'you', lines: ["Hey! You're Devraj,", 'the app guy, right?'] },
    { who: 'dev', lines: ["That's me! Moonlit walk,", 'or an app idea?'] },
    { who: 'you', lines: ['App idea. I need a mobile', 'app for my business.'] },
    { who: 'dev', lines: ['Love it. iOS and Android,', 'one Flutter codebase. Easy.'] },
    { who: 'you', lines: ['It has to be fast.', 'Faster than that car.'] },
    { who: 'dev', lines: ['Faster. And it never', 'needs a fuel stop.'] },
    { who: 'you', lines: ["My customers' data must", 'be secure. Non-negotiable.'] },
    { who: 'dev', lines: ['Encrypted and authenticated.', 'Tighter than my coffee stash.'] },
    { who: 'you', lines: ['And reliable? No crashes', 'at 2 a.m., please.'] },
    { who: 'dev', lines: ['Tested before launch,', "monitored after. You sleep."] },
    { who: 'you', lines: ["Okay, I'm sold.", 'When can we start?'] },
    { who: 'dev', lines: ["Right now. Let's build", 'something people love.'] },
  ];

  const chat = q('#sChat');
  const PAD_X = 12, PAD_Y = 9, LH = 15, FONT = 11.5;
  // Bubbles hug the circle's sides; tails point at each speaker
  const YOU_EDGE = 40, DEV_EDGE = 360, YOU_HEAD = 168, DEV_HEAD = 236, BASE_Y = 230;
  const bubbles = messages.map((m) => {
    const isDev = m.who === 'dev';
    const g = make('g', { class: 'bubble ' + m.who }, chat);
    const body = make('g', {}, g);
    const rect = make('rect', { rx: 12, fill: isDev ? '#ffffff' : 'url(#sgDev)' }, body); // You = blue, Devraj = white
    const tail = make('path', { fill: isDev ? '#ffffff' : '#0563bb' }, body);
    const text = make('text', { 'font-size': FONT, fill: isDev ? '#1b1f24' : '#ffffff', 'font-weight': 500 }, body);
    m.lines.forEach((line, i) => {
      const t = make('tspan', { x: 0, dy: i === 0 ? 0 : LH }, text);
      t.textContent = line;
    });
    // typing indicator
    const typing = make('g', {}, g);
    make('rect', { x: isDev ? -46 : 0, y: -28, width: 46, height: 24, rx: 12, fill: isDev ? '#ffffff' : '#0563bb' }, typing);
    [0, 1, 2].forEach((d) => {
      const dot = make('circle', { cx: (isDev ? -46 : 0) + 14 + d * 9, cy: -16, r: 2.6, fill: isDev ? '#8a96a8' : '#ffffff', class: 'typing-dot' }, typing);
      dot.style.animationDelay = d * 0.15 + 's';
    });
    return { g, body, rect, tail, text, typing, isDev, w: 0, h: 0 };
  });

  // Lay out each bubble relative to its tail point (0,0)
  function layoutBubbles() {
    bubbles.forEach((b) => {
      let w = 0;
      try { w = b.text.getBBox().width; } catch (e) { w = 150; }
      if (!w) w = 150;
      const lines = b.text.childNodes.length;
      const bw = w + PAD_X * 2, bh = (lines - 1) * LH + FONT + PAD_Y * 2;
      const x0 = b.isDev ? -bw : 0;
      b.rect.setAttribute('x', x0);
      b.rect.setAttribute('y', -bh - 6);
      b.rect.setAttribute('width', bw);
      b.rect.setAttribute('height', bh);
      b.text.setAttribute('x', x0 + PAD_X);
      b.text.setAttribute('y', -bh - 6 + PAD_Y + FONT - 2);
      Array.from(b.text.childNodes).forEach((t) => t.setAttribute('x', x0 + PAD_X));
      // Tail points down toward the speaker's head
      const tx = b.isDev
        ? clamp(DEV_HEAD - DEV_EDGE, -bw + 22, -22)
        : clamp(YOU_HEAD - YOU_EDGE, 22, bw - 22);
      b.tail.setAttribute('d', `M${tx - 8} -7 L${tx + 6} -7 L${tx - 1} 2 Z`);
      b.tx = tx;
      b.w = bw;
      b.h = bh;
    });
  }

  /* ---------- References ---------- */
  const car = q('#sCar');
  const wheels = Array.from(svg.querySelectorAll('#sCar .wheel'));
  const you = q('#sYou'), dev = q('#sDev');
  const limbs = (p) => ({
    legF: p.querySelector('.legF'), legB: p.querySelector('.legB'),
    armF: p.querySelector('.armF'), armB: p.querySelector('.armB'),
    tag: p.querySelector('.tag'),
  });
  const youL = limbs(you), devL = limbs(dev);
  const moon = q('#sMoon');

  const stage = hero.querySelector('.story-stage');
  const end = hero.querySelector('.story-end');
  const endLinks = Array.from(hero.querySelectorAll('.story-end a'));
  const skip = hero.querySelector('.story-skip');
  const bar = hero.querySelector('.story-progress .bar');
  const C = 2 * Math.PI * 48;
  if (bar) bar.style.strokeDasharray = C;

  /* ---------- Timeline ---------- */
  const CHAT_START = 0.17, CHAT_END = 0.85;
  const slot = (CHAT_END - CHAT_START) / messages.length;
  const FOOT_Y = 318;

  function pose(L, x, walking, talk) {
    const phase = x * 0.16;
    const swing = walking ? Math.sin(phase) * 26 : 0;
    setT(L.legF, `rotate(${swing}deg)`);
    setT(L.legB, `rotate(${-swing}deg)`);
    const gesture = talk * -55;
    setT(L.armF, `rotate(${-swing * 0.8 + gesture}deg)`);
    setT(L.armB, `rotate(${swing * 0.8}deg)`);
    return walking ? -Math.abs(Math.sin(phase)) * 1.6 : 0;
  }

  let endOpen = false;

  function render(P) {
    /* Car: drives left → right across the whole story */
    const carX = lerp(-100, 520, seg(P, 0, 0.94));
    setT(car, `translate(${carX}px, ${Math.sin(carX * 0.15) * 0.6}px)`);
    wheels.forEach((w) => setT(w, `rotate(${carX * 7}deg)`));

    /* People walk in and meet under the middle lamp */
    const wY = easeOut(seg(P, 0.0, 0.16));
    const youX = lerp(-30, 168, wY);
    const devX = lerp(430, 236, wY);
    const walking = wY > 0 && wY < 1;

    // Who is talking right now (for arm gestures)
    const cur = Math.floor((P - CHAT_START) / slot);
    const curT = seg(P - CHAT_START - cur * slot, 0, slot * 0.5);
    const talkWave = cur >= 0 && cur < messages.length ? Math.sin(curT * Math.PI) : 0;
    const youTalk = cur >= 0 && cur < messages.length && messages[cur].who === 'you' ? talkWave : 0;
    const devTalk = cur >= 0 && cur < messages.length && messages[cur].who === 'dev' ? talkWave : 0;

    const yb = pose(youL, youX, walking, youTalk);
    const db = pose(devL, devX, walking, devTalk);
    setT(you, `translate(${youX}px, ${FOOT_Y + yb}px)`);
    setT(dev, `translate(${devX}px, ${FOOT_Y + db}px)`);
    const tagOp = seg(P, 0.1, 0.16);
    setO(youL.tag, tagOp);
    setO(devL.tag, tagOp);

    /* Conversation: newest bubble sits lowest; older ones float up and fade */
    const chatOut = 1 - seg(P, 0.86, 0.9);
    let stackY = 0, rank = 0;
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      const t = seg(P, CHAT_START + i * slot, CHAT_START + (i + 0.85) * slot);
      if (t <= 0) {
        setO(b.g, 0);
        continue;
      }
      const entering = ease(seg(t, 0, 0.3));
      const typingOn = t < 0.45;
      const reveal = easeBack(seg(t, 0.45, 0.75));
      const op = entering * clamp(2 - rank) * chatOut; // newest + previous stay visible
      setO(b.g, op);
      setT(b.g, `translate(${b.isDev ? DEV_EDGE : YOU_EDGE}px, ${BASE_Y - stackY}px)`);
      setO(b.typing, typingOn ? 1 : 0);
      setO(b.body, typingOn ? 0 : 1);
      const s = 0.6 + 0.4 * reveal;
      setT(b.body, `translate(${b.tx}px, 0px) scale(${s}) translate(${-b.tx}px, 0px)`);
      stackY += (typingOn ? 34 : b.h + 16) * entering;
      rank += entering;
    }

    /* Ending: light grows out of the moon and reveals the buttons */
    const e = ease(seg(P, 0.88, 0.97));
    const clip = `circle(${(e * 150).toFixed(2)}% at 75% 18%)`;
    if (end.__c !== clip) {
      end.style.clipPath = clip;
      end.style.webkitClipPath = clip;
      end.__c = clip;
    }
    setO(moon, 1 - seg(P, 0.9, 0.95));
    const inner = end.firstElementChild;
    const ci = seg(P, 0.93, 0.99);
    setO(inner, ci);
    setT(inner, `translateY(${16 * (1 - ci)}px)`);
    const open = e > 0.6;
    if (open !== endOpen) {
      endOpen = open;
      end.classList.toggle('open', open);
      end.setAttribute('aria-hidden', open ? 'false' : 'true');
      endLinks.forEach((a) => a.setAttribute('tabindex', open ? '0' : '-1'));
      stage.classList.toggle('ended', open);
    }

    if (bar) bar.style.strokeDashoffset = C * (1 - P);
  }

  /* ---------- Scroll wiring ---------- */
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function start() {
    layoutBubbles();
    if (reduce) {
      render(1);
      svg.classList.add('ready');
      return;
    }

    const sticky = hero.querySelector('.hero-sticky');
    let target = 0, current = 0, raf = 0, last = 0;

    // Scroll progress through the hero track. Uses the sticky panel's height
    // (not innerHeight) so mobile address-bar resizes don't make it jump.
    const measure = () => {
      const total = hero.offsetHeight - sticky.offsetHeight;
      const raw = total > 0 ? -hero.getBoundingClientRect().top / total : 1;
      target = clamp(raw / 0.96); // hold the ending for the last few percent
    };

    // Ease the story toward the scroll position so wheel "steps" glide
    const tick = (now) => {
      const dt = last ? Math.min(64, now - last) : 16.7;
      last = now;
      const k = 1 - Math.pow(1 - 0.15, dt / 16.7);
      current += (target - current) * k;
      if (Math.abs(target - current) < 0.0003) current = target;
      render(current);
      if (current !== target) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
        last = 0;
      }
    };

    const onScroll = () => {
      measure();
      if (!raf) raf = requestAnimationFrame(tick);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    measure();
    current = target; // no catch-up animation on first load
    render(current);
    svg.classList.add('ready');
  }

  // Bubble sizes depend on the web font, so measure after fonts load
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(start);
  } else {
    window.addEventListener('load', start);
  }
})();
