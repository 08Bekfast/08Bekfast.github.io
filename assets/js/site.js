/* Summit System: small, dependency-free behaviours. */
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };

  /* ---------- Toast ---------- */
  const toastEl = $(".toast");
  let toastTimer;
  function toast(msg, ms = 3200) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), ms);
  }

  /* ---------- Sound (Web Audio, off by default) ---------- */
  const soundBtn = $(".sound");
  let soundOn = store.get("sound") === "on";
  let ctx;
  function setSound(on) {
    soundOn = on;
    soundBtn.setAttribute("aria-pressed", String(on));
    soundBtn.title = on ? "Sound on (click to mute)" : "Sound off (click to turn on)";
    store.set("sound", on ? "on" : "off");
  }
  setSound(soundOn);
  soundBtn.addEventListener("click", () => { setSound(!soundOn); if (soundOn) blip(880, 0.05); });
  function audio() {
    if (!soundOn) return null;
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function blip(freq, dur, vol = 0.05) {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = "square"; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  }
  function shutterSound() {
    const a = audio(); if (!a) return;
    const click = (t, vol) => { // short filtered noise burst
      const len = Math.floor(a.sampleRate * 0.03);
      const buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      src.buffer = buf; f.type = "bandpass"; f.frequency.value = 2400; f.Q.value = 0.8; g.gain.value = vol;
      src.connect(f).connect(g).connect(a.destination); src.start(a.currentTime + t);
    };
    click(0, 0.35); click(0.075, 0.25);
  }

  /* ---------- Altitude readout, elevation profile, active menu ---------- */
  const sections = $$(".camp-section");
  const altVal = $(".alt-val");
  const climber = $(".climber");
  const navLinks = $$("[data-nav], [data-camp]");
  let lastAlt = -1, ticking = false;
  function onScroll() {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    climber.style.setProperty("--p", String(1 - p));
    // piecewise-linear altitude between camp anchors (a camp "starts" when its top is 35% down the screen)
    const anchors = sections.map((s, i) => ({ id: s.id, alt: +s.dataset.alt, y: i === 0 ? 0 : Math.max(0, s.offsetTop - vh * 0.35) }));
    let alt = anchors[0].alt, current = anchors[0].id;
    anchors.forEach((a, i) => {
      if (y < a.y) return;
      current = a.id;
      const n = anchors[i + 1];
      alt = n ? a.alt + (n.alt - a.alt) * Math.min(1, (y - a.y) / Math.max(1, n.y - a.y)) : a.alt;
    });
    if (p > 0.995) { alt = +sections[sections.length - 1].dataset.alt; current = sections[sections.length - 1].id; }
    alt = Math.round(alt / 10) * 10;
    if (alt !== lastAlt) { altVal.textContent = alt.toLocaleString("en-US"); lastAlt = alt; }
    navLinks.forEach(a => {
      const id = a.dataset.nav || a.dataset.camp;
      if (id === current) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  /* ---------- Dithered → colour reveal ---------- */
  function reveal(img) {
    const full = new Image();
    full.decoding = "async";
    full.className = "full";
    full.alt = "";
    full.setAttribute("aria-hidden", "true");
    full.onload = () => {
      img.parentElement.appendChild(full);
      requestAnimationFrame(() => requestAnimationFrame(() => img.parentElement.classList.add("is-revealed")));
    };
    full.src = img.dataset.full;
  }
  const ditherImgs = $$("img[data-full]");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { io.unobserve(e.target); setTimeout(() => reveal(e.target), reduceMotion.matches ? 0 : 250); }
      });
    }, { threshold: 0.4 });
    ditherImgs.forEach(i => io.observe(i));
  } else ditherImgs.forEach(reveal);

  /* ---------- Window-shade (collapse) boxes ---------- */
  $$(".shade").forEach(btn => {
    const body = document.getElementById(btn.getAttribute("aria-controls"));
    const label = $(".sr-only", btn);
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      body.hidden = open;
      label.textContent = open ? "Expand window" : "Collapse window";
      blip(open ? 330 : 520, 0.04);
    });
  });

  /* ---------- "About this site" menu (easter egg #1 lives here) ---------- */
  const peak = $(".peak-menu"), drop = $("#about-site");
  function closeDrop() { drop.hidden = true; peak.setAttribute("aria-expanded", "false"); }
  peak.addEventListener("click", e => {
    e.stopPropagation();
    const open = drop.hidden;
    drop.hidden = !open; peak.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", e => { if (!drop.hidden && !drop.contains(e.target)) closeDrop(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !drop.hidden) { closeDrop(); peak.focus(); } });

  /* ---------- Easter egg: altimeter clicks ---------- */
  const altMsgs = [
    "Altimeter calibrated against the ADBMS. Probably.",
    "SpO₂ 88 %. Pace yourself; the summit isn't going anywhere.",
    "Fun fact: water boils at about 80 °C up here.",
    "Still climbing. Scroll to gain altitude.",
  ];
  let altClicks = 0;
  $(".altimeter").addEventListener("click", () => { toast(altMsgs[altClicks++ % altMsgs.length]); blip(1200, 0.03); });

  /* ---------- Easter egg: ↑↑↓↓←→←→BA or typing "1bit" → pure 1-bit mode ---------- */
  const seqs = [["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"], ["1","b","i","t"]];
  const progress = seqs.map(() => 0);
  document.addEventListener("keydown", e => {
    if (e.target.closest && e.target.closest("input, textarea")) return;
    seqs.forEach((s, i) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      progress[i] = k === s[progress[i]] ? progress[i] + 1 : (k === s[0] ? 1 : 0);
      if (progress[i] === s.length) {
        progress[i] = 0;
        const on = document.documentElement.classList.toggle("onebit");
        toast(on ? "1-bit mode: 512 × 342 of pure joy. Do it again to undo." : "Back to full colour.");
        blip(on ? 660 : 440, 0.08);
      }
    });
  });

  /* ---------- Photos: config → contact sheet + lightbox ---------- */
  // Data lives in data/photos.json. Fill in "flickr" there to switch sources.
  let photos = null, loading = null;
  const sheet = $(".contact-sheet");
  function placeholderPhotos(n) {
    return Array.from({ length: n }, (_, i) => ({ title: `Frame ${i + 1}`, placeholder: true }));
  }
  async function fromFlickr(f) {
    const params = new URLSearchParams({
      method: "flickr.photosets.getPhotos", api_key: f.apiKey, photoset_id: f.albumId,
      extras: "url_q,url_z,url_b,url_k,o_dims", format: "json", nojsoncallback: "1",
    });
    if (f.userId) params.set("user_id", f.userId);
    const r = await fetch(`https://api.flickr.com/services/rest/?${params}`);
    const j = await r.json();
    if (j.stat !== "ok") throw new Error(j.message || "Flickr error");
    const owner = j.photoset.owner;
    return j.photoset.photo.map(p => ({
      thumb: p.url_q || p.url_z, src: p.url_b || p.url_k || p.url_z, title: p.title,
      link: `https://www.flickr.com/photos/${owner}/${p.id}/in/album-${f.albumId}/`,
    }));
  }
  function loadPhotos() {
    if (loading) return loading;
    loading = fetch("data/photos.json")
      .then(r => r.json())
      .then(async cfg => {
        const f = cfg.flickr || {};
        if (f.apiKey && f.albumId) {
          try { return await fromFlickr(f); } catch (err) { console.warn("Flickr failed, using local list", err); }
        }
        const list = (cfg.photos || []).filter(p => p.src);
        return list.length ? list : placeholderPhotos(cfg.placeholderCount || 8);
      })
      .catch(() => placeholderPhotos(8))
      .then(list => { photos = list; renderSheet(); return list; });
    return loading;
  }
  function phNode(p, cls = "ph-photo") {
    const d = document.createElement("div");
    d.className = cls;
    d.innerHTML = `<span>${p.title}<br>Flickr pending</span>`;
    return d;
  }
  function renderSheet() {
    sheet.textContent = "";
    $(".gallery-note").hidden = !photos.some(p => p.placeholder);
    const show = photos.slice(0, matchMedia("(min-width: 700px)").matches ? 8 : 6);
    show.forEach((p, i) => {
      const li = document.createElement("li"), b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", `Open photo ${i + 1}: ${p.title || "untitled"}`);
      if (p.placeholder) b.appendChild(phNode(p));
      else { const img = new Image(); img.src = p.thumb || p.src; img.alt = ""; img.loading = "lazy"; img.decoding = "async"; b.appendChild(img); }
      b.addEventListener("click", () => openGallery(i));
      li.appendChild(b); sheet.appendChild(li);
    });
  }
  if ("IntersectionObserver" in window) {
    const pio = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { pio.disconnect(); loadPhotos(); } }, { rootMargin: "400px" });
    pio.observe($("#photos"));
  } else loadPhotos();

  const dlg = $(".lightbox"), frame = $(".lb-frame"), cap = $(".lb-caption"), count = $(".lb-count");
  let idx = 0;
  function show(i) {
    idx = (i + photos.length) % photos.length;
    const p = photos[idx];
    frame.textContent = "";
    if (p.placeholder) frame.appendChild(phNode(p));
    else {
      const img = new Image(); img.src = p.src; img.alt = p.title || `Photo ${idx + 1}`; img.decoding = "async";
      frame.appendChild(img);
      [1, -1].forEach(d => { const n = photos[(idx + d + photos.length) % photos.length]; if (n && n.src) new Image().src = n.src; });
    }
    cap.innerHTML = "";
    if (p.link) { const a = document.createElement("a"); a.href = p.link; a.textContent = (p.title || "Photo") + " ↗"; a.style.color = "inherit"; a.rel = "noopener"; cap.appendChild(a); }
    else cap.textContent = p.title || "";
    count.textContent = `${idx + 1} / ${photos.length}`;
  }
  async function openGallery(i = 0) {
    await loadPhotos();
    show(i);
    if (!dlg.open) dlg.showModal();
  }
  function shutter(e) {
    if (e) e.preventDefault();
    shutterSound();
    const fl = $(".flash");
    if (!reduceMotion.matches) { fl.classList.remove("go"); void fl.offsetWidth; fl.classList.add("go"); }
    setTimeout(() => openGallery(0), reduceMotion.matches ? 0 : 140);
  }
  $$("[data-shutter]").forEach(el => el.addEventListener("click", shutter));
  $(".lb-close").addEventListener("click", () => dlg.close());
  $(".lb-prev").addEventListener("click", () => { show(idx - 1); blip(300, 0.03); });
  $(".lb-next").addEventListener("click", () => { show(idx + 1); blip(300, 0.03); });
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") show(idx - 1);
    else if (e.key === "ArrowRight") show(idx + 1);
  });
  // swipe
  const stage = $(".lb-stage");
  let sx = null, sy = null;
  stage.addEventListener("pointerdown", e => { if (e.target.closest("button")) return; sx = e.clientX; sy = e.clientY; });
  stage.addEventListener("pointerup", e => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(idx + (dx < 0 ? 1 : -1));
  });
  stage.addEventListener("pointercancel", () => { sx = null; });

  /* ---------- Trek log ---------- */
  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function contours(seed) {
    const r = rng(seed), cx = 120 + r() * 160, cy = 70 + r() * 110, rings = 9, paths = [];
    const ph = [r() * 6, r() * 6, r() * 6];
    for (let k = 1; k <= rings; k++) {
      const base = k * 22, pts = [];
      for (let a = 0; a < 64; a++) {
        const t = (a / 64) * Math.PI * 2;
        const w = 1 + 0.18 * Math.sin(3 * t + ph[0]) + 0.1 * Math.sin(5 * t + ph[1] + k * 0.3) + 0.06 * Math.sin(9 * t + ph[2]);
        pts.push(`${(cx + Math.cos(t) * base * 1.35 * w).toFixed(1)},${(cy + Math.sin(t) * base * w).toFixed(1)}`);
      }
      paths.push(`<path d="M${pts.join("L")}Z" fill="none" stroke="currentColor" stroke-width="${k % 4 === 0 ? 1.6 : 0.8}" opacity="${k % 4 === 0 ? 0.7 : 0.45}"/>`);
    }
    return `<svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${paths.join("")}<path d="M${cx - 5} ${cy + 4}L${cx} ${cy - 5}L${cx + 5} ${cy + 4}Z" fill="#ff5a1f" stroke="#111" stroke-width="1.5"/></svg>`;
  }
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  fetch("data/treks.json").then(r => r.json()).then(cfg => {
    const ol = $(".treks");
    (cfg.treks || []).forEach((t, i) => {
      const li = document.createElement("li");
      li.className = "trek";
      const alt = t.maxAltitude ? Number(t.maxAltitude).toLocaleString("en-US") : "—";
      const img = t.photo ? `<img src="${esc(t.photo)}" alt="${esc(t.photoAlt || t.name)}" loading="lazy" decoding="async">` : contours((t.name || "").length * 131 + i * 977 + 7);
      li.innerHTML = `<div class="trek-map">${img}<p class="trek-alt"><span aria-hidden="true">▲</span> ${alt} m</p></div>
        <div class="trek-text"><h3>${esc(t.name)}</h3><p class="dim">${esc(t.year || "")}${t.region ? " · " + esc(t.region) : ""}</p>${t.note ? `<p>${esc(t.note)}</p>` : ""}${t.placeholder ? `<p class="ph-inline">✎ placeholder: details coming</p>` : ""}</div>`;
      ol.appendChild(li);
    });
    onScroll();
  }).catch(() => {});
})();
