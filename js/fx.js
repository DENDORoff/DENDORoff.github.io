/* ============================================================
   DENDOR bio — interaction layer
   Inertia scroll, idle auto-scroll, particles, custom cursor,
   compact/expand cards, FX dropdown. All toggles are persisted.
   ============================================================ */
(() => {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const PREFIX = "bio:fx:";

  function getOpt(name, def) {
    try {
      const v = localStorage.getItem(PREFIX + name);
      return v === null ? def : v === "1";
    } catch (e) { return def; }
  }
  function setOpt(name, val) {
    try { localStorage.setItem(PREFIX + name, val ? "1" : "0"); } catch (e) { /* private mode */ }
  }

  const opts = {
    inertia: getOpt("inertia", !reduced),
    auto: getOpt("auto", !reduced),
    particles: getOpt("particles", !reduced && fine),
    music: getOpt("music", !reduced),
    click: getOpt("click", !reduced),
  };
  const body = document.body;
  const pcanvas = $("#fx-particles");
  const scanvas = $("#fx-sparks");
  const cursor = $("#fx-cursor");
  const sbWrap = $("#scrollbar-wrap");
  const sbThumb = $("#scrollbar-thumb");

  function applyOpts() {
    Object.keys(opts).forEach((k) => body.classList.toggle("fx-flag-" + k, opts[k]));
    body.classList.toggle("fx-no-native-cursor", opts.particles && fine);
    if (pcanvas) pcanvas.hidden = !opts.particles;
    if (scanvas) scanvas.hidden = !opts.particles;
    if (cursor && !opts.particles) cursor.classList.remove("on");
    $$("[data-fx]").forEach((input) => { input.checked = opts[input.dataset.fx]; });
  }
  applyOpts();

  /* ---------- FX dropdown (>2 options → dropdown, swipe/Esc/outside to close) ---------- */

  const menu = $("#fx-menu");
  const trigger = $("#fx-trigger");
  const panel = $("#fx-panel");

  function togglePanel(show) {
    if (!panel || !trigger) return;
    if (show) {
      panel.hidden = false;
      requestAnimationFrame(() => panel.classList.add("open"));
    } else {
      panel.classList.remove("open");
      panel.addEventListener("transitionend", () => {
        if (!panel.classList.contains("open")) panel.hidden = true;
      }, { once: true });
    }
    trigger.setAttribute("aria-expanded", show ? "true" : "false");
  }

  if (trigger) {
    trigger.addEventListener("click", (ev) => {
      ev.stopPropagation();
      togglePanel(panel.hidden);
    });
  }
  document.addEventListener("click", (ev) => {
    if (panel && !panel.hidden && menu && !menu.contains(ev.target)) togglePanel(false);
  });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") togglePanel(false); });

  if (panel) {
    let startY = 0;
    panel.addEventListener("touchstart", (e) => { startY = e.touches[0].clientY; }, { passive: true });
    panel.addEventListener("touchmove", (e) => {
      if (e.touches[0].clientY - startY > 40) togglePanel(false);
    }, { passive: true });
  }

  $$("[data-fx]").forEach((input) => {
    input.addEventListener("change", () => {
      opts[input.dataset.fx] = input.checked;
      setOpt(input.dataset.fx, input.checked);
      applyOpts();
      wake();
    });
  });

  /* ---------- звук клика ---------- */
  let clickCtx = null;
  function clickSound() {
    if (!opts.click || !fine) return;
    try {
      if (!clickCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        clickCtx = new AC();
      }
      if (clickCtx.state === "suspended") clickCtx.resume().catch(() => {});
      const t = clickCtx.currentTime;
      // основной тон + обертон для приятного щелчка
      const osc = clickCtx.createOscillator();
      const osc2 = clickCtx.createOscillator();
      const gain = clickCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(900, t);
      osc.frequency.exponentialRampToValueAtTime(1400, t + 0.04);
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(1800, t);
      osc2.frequency.exponentialRampToValueAtTime(2800, t + 0.04);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(clickCtx.destination);
      osc.start(t);
      osc.stop(t + 0.06);
      osc2.start(t);
      osc2.stop(t + 0.06);
    } catch (e) { /* audio blocked */ }
  }

  document.addEventListener("click", clickSound, true);
  document.addEventListener("contextmenu", clickSound, true);

  /* ---------- эквалайзер в шапке: спектр плеера на всю ширину ---------- */
  const eqCanvas = document.getElementById("top-eq");
  const eqCtx = eqCanvas && eqCanvas.getContext ? eqCanvas.getContext("2d") : null;
  const eqSmooth = new Float32Array(128);

  function drawTopEq() {
    const eq = eqCanvas;
    if (!eq || !eqCtx) return;
    const playing = !!(window.MUSIC && window.MUSIC.playing) && opts.music;
    if (!playing) {
      if (!eq.hidden) eq.setAttribute("hidden", "");
      document.body.classList.remove("fx-eq");
      return;
    }
    if (eq.hidden) eq.removeAttribute("hidden");
    document.body.classList.add("fx-eq");

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = eq.clientWidth || window.innerWidth;
    const h = eq.clientHeight || 26;
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    if (eq.width !== pw || eq.height !== ph) {
      eq.width = pw;
      eq.height = ph;
    }
    eqCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    eqCtx.clearRect(0, 0, w, h);

    const freq = window.MUSIC.freq;
    const bins = Math.max(24, Math.min(96, Math.floor(w / 10)));
    const gap = w < 600 ? 1 : 2;
    const bw = Math.max(1, (w - gap * (bins - 1)) / bins);
    const grad = eqCtx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "rgba(0,229,255,0.55)");
    grad.addColorStop(1, "rgba(57,255,136,0.3)");
    eqCtx.fillStyle = grad;

    for (let i = 0; i < bins; i++) {
      let v;
      if (freq && freq.length) {
        // как в виджете: первые ~128 спектральных бинов растянуты на всю шапку
        const idx = Math.min(freq.length - 1, Math.floor((i / bins) * Math.min(freq.length, 128)));
        v = freq[idx] / 255;
      } else {
        const b = window.MUSIC.bars || [0, 0, 0, 0, 0];
        v = b[Math.floor((i / bins) * b.length)] || 0;
      }
      eqSmooth[i] += (v - eqSmooth[i]) * 0.38;
      const bh = Math.max(1, Math.pow(eqSmooth[i], 0.85) * (h - 3));
      eqCtx.fillRect(i * (bw + gap), h - bh, bw, bh);
    }
  }
  drawTopEq();
  setInterval(drawTopEq, 33);

  /* ---------- compact cards: expand in viewport ---------- */

  const cards = $$(".card");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.target.classList.toggle("in-view", e.isIntersecting));
    }, { threshold: 0.2 });
    cards.forEach((c) => io.observe(c));
  } else {
    cards.forEach((c) => c.classList.add("in-view"));
  }

  /* ---------- smooth anchors (CSS scroll-behavior is auto) ---------- */

  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (ev) => {
      const id = a.getAttribute("href").slice(1);
      const target = document.getElementById(id);
      if (!target) return;
      ev.preventDefault();
      target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      try { history.replaceState(null, "", "#" + id); } catch (e) { /* file:// */ }
      vel = 0;
      wake();
    });
  });

  /* ---------- canvases ---------- */

  let pctx = null, sctx = null;
  let pw = 0, ph = 0, dpr = 1;
  let dots = [], sparks = [];

  function resizeCanvas(c, ctx) {
    c.width = Math.round(pw * dpr);
    c.height = Math.round(ph * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seedDots() {
    const n = Math.min(26, Math.max(10, Math.round(pw / 60)));
    dots = [];
    for (let i = 0; i < n; i++) {
      dots.push({
        x: Math.random() * pw,
        y: Math.random() * ph,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.18,
        r: 0.8 + Math.random() * 1.3,
        cyan: Math.random() > 0.72,
      });
    }
  }

  function resize() {
    pw = innerWidth;
    ph = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    if (pcanvas && pctx) resizeCanvas(pcanvas, pctx);
    if (scanvas && sctx) resizeCanvas(scanvas, sctx);
    if (!dots.length) seedDots();
  }

  if (pcanvas) pctx = pcanvas.getContext("2d");
  if (scanvas) sctx = scanvas.getContext("2d");
  if (pctx || sctx) {
    resize();
    addEventListener("resize", resize);
  }

  let mx = -100, my = -100, cx = -100, cy = -100, lastSpark = 0;

  /* ---------- scroll: inertia + idle auto-scroll state ---------- */
  let vel = 0;
  let autoVel = 0;
  let idleAt = performance.now();
  let autoDir = 1; // 1 = вниз, -1 = вверх
  let autoPhase = "idle"; // idle, accel, cruise, decel, pause
  let autoTargetSpeed = 0;
  let autoPhaseStart = 0;
  let autoBrakeFrom = 0;

  function wake() { idleAt = performance.now(); autoPhase = "idle"; autoVel = 0; }

  function maxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - innerHeight);
  }

  /* кастомный скроллбар */
  function updateScrollbar() {
    if (!sbWrap || !sbThumb) return;
    const max = maxScroll();
    if (max <= 0) { sbWrap.style.opacity = "0"; return; }
    sbWrap.style.opacity = "1";
    const view = innerHeight;
    const total = document.documentElement.scrollHeight;
    const thumbHeight = Math.max(24, (view / total) * view * 0.45);
    const scrollPct = window.scrollY / max;
    const trackH = innerHeight;
    const thumbTop = scrollPct * (trackH - thumbHeight);
    sbThumb.style.height = thumbHeight + "px";
    sbThumb.style.top = thumbTop + "px";
    updateThumbStretch();
  }

  function updateThumbStretch() {
    if (!sbThumb) return;
    const stretch = Math.min(1.8, 1 + Math.abs(vel + autoVel) * 0.06);
    sbThumb.style.transform = `scaleY(${stretch.toFixed(3)})`;
  }

  if (sbWrap && sbThumb) {
    addEventListener("scroll", updateScrollbar, { passive: true });
    addEventListener("resize", updateScrollbar, { passive: true });
    let sbDrag = false;
    let grabOffset = 0;

    sbThumb.addEventListener("pointerdown", (ev) => {
      const r = sbThumb.getBoundingClientRect();
      grabOffset = ev.clientY - r.top;
      sbDrag = true;
      try { sbThumb.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      ev.preventDefault();
    });
    addEventListener("pointermove", (ev) => {
      if (!sbDrag || !(ev.buttons & 1)) return;
      const max = maxScroll();
      const top = ev.clientY - grabOffset;
      const pct = top / Math.max(1, innerHeight - sbThumb.offsetHeight);
      window.scrollTo(0, Math.max(0, Math.min(1, pct)) * max);
    }, { passive: true });
    const endDrag = () => { sbDrag = false; };
    addEventListener("pointerup", endDrag);
    addEventListener("pointercancel", endDrag);
    sbThumb.addEventListener("lostpointercapture", endDrag);
    updateScrollbar();

    /* искры при движении мыши над скроллбаром и при перетаскивании ползунка */
    function sbSpark(x, y) {
      if (!fine || !opts.particles) return;
      const now = performance.now();
      if (sparks.length < 24 && now - lastSpark > 18) {
        lastSpark = now;
        sparks.push({
          // сдвигаем влево, чтобы искры не прятались за кольцом курсора
          x: x - 10, y: y,
          vx: (Math.random() - 0.5) * 1.4,
          vy: (Math.random() - 0.5) * 1.4 - 0.35,
          life: 1,
          cyan: Math.random() > 0.5,
        });
      }
    }
    sbWrap.addEventListener("pointermove", (ev) => {
      sbSpark(ev.clientX, ev.clientY);
    }, { passive: true });
    addEventListener("scroll", () => {
      if (!fine || !opts.particles) return;
      const r = sbThumb.getBoundingClientRect();
      sbSpark(r.left + r.width + 2, r.top + r.height / 2);
    }, { passive: true });
  }

  /* ---------- pointer: cursor ring + sparks ---------- */

  addEventListener("pointermove", (ev) => {
    if (!fine) return;
    mx = ev.clientX;
    my = ev.clientY;
    if (cursor && opts.particles) {
      cursor.classList.add("on");
      // обновляем сразу, не дожидаясь цикла — курсор никогда не «зависает»
      cursor.style.transform =
        "translate3d(" + mx + "px," + my + "px,0) translate(-50%,-50%)";
      cx = mx; cy = my;
    }
    if (cursor) {
      const el = ev.target;
      const hot = el && el.closest &&
        el.closest("a, button, input, label, [role='slider'], .pl-progress, .pl-item, .fx-row");
      cursor.classList.toggle("hot", !!hot);
    }
    const now = performance.now();
    if (opts.particles && sparks.length < 28 && now - lastSpark > 26) {
      lastSpark = now;
      sparks.push({
        x: mx, y: my,
        vx: (Math.random() - 0.5) * 1.4,
        vy: (Math.random() - 0.5) * 1.4 - 0.35,
        life: 1,
        cyan: Math.random() > 0.65,
      });
    }
    // Движение мыши не сбрасывает автоскролл — только реальное действие.
  }, { passive: true });

  document.addEventListener("pointerleave", () => {
    if (cursor) cursor.classList.remove("on");
  });

  /* ---------- scroll: inertia + idle auto-scroll ---------- */

  ["pointerdown", "touchstart", "touchmove", "keydown"].forEach((ev) => {
    addEventListener(ev, wake, { passive: true });
  });

  addEventListener("wheel", (ev) => {
    wake();
    if (!opts.inertia || !fine || ev.ctrlKey) return;
    const el = ev.target;
    if (el && el.closest && el.closest(".nav, .pl-list, .fx-panel, [data-native-scroll]")) return;
    ev.preventDefault();
    const d = ev.deltaMode === 1 ? ev.deltaY * 16
      : ev.deltaMode === 2 ? ev.deltaY * innerHeight
      : ev.deltaY;
    vel = Math.max(-55, Math.min(55, vel + d * 0.16));
  }, { passive: false });

  /* easing для разгона/торможения */
  function ease(t) { return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; }

  /* ---------- one animation loop for everything ---------- */

  function drawDots(pulse) {
    if (!pctx || !opts.particles) return;
    pctx.clearRect(0, 0, pw, ph);
    const boost = opts.music ? 1 + pulse * 0.55 : 1;
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      d.x += d.vx;
      d.y += d.vy;
      if (d.x < -10) d.x = pw + 10;
      if (d.x > pw + 10) d.x = -10;
      if (d.y < -10) d.y = ph + 10;
      if (d.y > ph + 10) d.y = -10;

      pctx.beginPath();
      pctx.arc(d.x, d.y, d.r * boost, 0, Math.PI * 2);
      pctx.fillStyle = d.cyan
        ? "rgba(0,229,255," + (0.10 + 0.10 * pulse) + ")"
        : "rgba(57,255,136," + (0.10 + 0.10 * pulse) + ")";
      pctx.fill();

      for (let j = i + 1; j < dots.length; j++) {
        const o = dots[j];
        const dx = d.x - o.x, dy = d.y - o.y;
        if (Math.abs(dx) > 110 || Math.abs(dy) > 110) continue;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 110) continue;
        pctx.beginPath();
        pctx.moveTo(d.x, d.y);
        pctx.lineTo(o.x, o.y);
        pctx.strokeStyle = "rgba(57,255,136," + (0.045 * (1 - dist / 110)) + ")";
        pctx.lineWidth = 0.6;
        pctx.stroke();
      }
    }
  }

  function drawSparks() {
    if (!sctx || !opts.particles) return;
    sctx.clearRect(0, 0, pw, ph);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.012;
      s.life -= 0.028;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      sctx.beginPath();
      sctx.arc(s.x, s.y, 2.6 * s.life + 0.6, 0, Math.PI * 2);
      sctx.fillStyle = s.cyan
        ? "rgba(0,229,255," + (s.life * 0.75) + ")"
        : "rgba(180,255,215," + (s.life * 0.85) + ")";
      sctx.fill();
    }
  }

  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    try {
    /* scroll physics */
    const max = maxScroll();
    const idle = now - idleAt > 4000;

    /* автопрокрутка: плавный разгон → медленный ход → торможение → пауза → разворот */
    const autoSpeed = 1.15;
    const accelMs = 1500;
    const decelMs = 1500;
    const brake = Math.min(90, Math.max(30, max * 0.03));
    if (opts.auto && idle && max > 0) {
      if (autoPhase === "idle") {
        autoPhase = "accel";
        autoPhaseStart = now;
        autoVel = 0;
      }
      if (autoPhase === "accel") {
        const t = Math.min(1, (now - autoPhaseStart) / accelMs);
        autoTargetSpeed = ease(t) * autoSpeed * autoDir;
        if (t >= 1) { autoPhase = "cruise"; autoPhaseStart = now; }
      } else if (autoPhase === "cruise") {
        autoTargetSpeed = autoSpeed * autoDir;
        const left = autoDir > 0 ? max - window.scrollY : window.scrollY;
        if (left <= brake) {
          autoPhase = "decel";
          autoPhaseStart = now;
          autoBrakeFrom = left;
        }
      } else if (autoPhase === "decel") {
        const left = Math.max(0, autoDir > 0 ? max - window.scrollY : window.scrollY);
        const t = Math.min(1, (now - autoPhaseStart) / decelMs);
        autoTargetSpeed = autoDir * (autoBrakeFrom / (decelMs / 16.67));
        if (left <= 2 || t >= 1) {
          autoTargetSpeed = 0;
          autoVel = 0;
          window.scrollTo(0, autoDir > 0 ? max : 0);
          autoPhase = "pause";
          autoPhaseStart = now;
        }
      } else if (autoPhase === "pause") {
        autoTargetSpeed = 0;
        if (now - autoPhaseStart > 1600) {
          autoDir = -autoDir;
          autoPhase = "accel";
          autoPhaseStart = now;
        }
      }
      autoVel += (autoTargetSpeed - autoVel) * 0.07;
    } else {
      autoTargetSpeed = 0;
    }

    /* применить накопленную скорость (и от колеса, и от автопрокрутки) */
    const curVel = vel + autoVel;
    if (Math.abs(curVel) > 0.05) {
      const next = Math.max(0, Math.min(max, window.scrollY + curVel));
      window.scrollTo(0, next);
      vel *= 0.93;
      if (next <= 0 || next >= max - 1) vel = 0;
    }
    updateThumbStretch();

    const pulse = opts.music ? ((window.MUSIC && window.MUSIC.pulse) || 0) : 0;

    /* cursor ring lags slightly behind the pointer */
    if (fine && cursor) {
      cx += (mx - cx) * 0.24;
      cy += (my - cy) * 0.24;
      if (opts.particles) cursor.classList.add("on");
      cursor.style.transform =
        "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0) translate(-50%,-50%)";
    }

    drawDots(pulse);
    drawSparks();
    } catch (err) {
      /* один сбой не должен ронять весь цикл эффектов */
      if (window.console && console.warn) console.warn("[fx] loop:", err);
    }
  }

  requestAnimationFrame(loop);
  wake();
})();
