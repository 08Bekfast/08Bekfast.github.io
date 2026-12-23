/**
 * Paints the live desktop DOM into a canvas so the 3D monitor can show the
 * visitor's real desktop. It only understands what this desktop uses: solid
 * backgrounds, borders, text, <img> and inline SVG icons.
 */
export async function snapshotDesktop(root: HTMLElement, w: number, h: number, scale: number) {
  const c = document.createElement("canvas");
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  const ctx = c.getContext("2d")!;
  ctx.scale(scale, scale);
  const css = getComputedStyle(document.documentElement);
  const v = (n: string) => css.getPropertyValue(n).trim();
  const resolve = (s: string) => s.replace(/var\((--[\w-]+)\)/g, (_, n) => (v(n) || "#000").replace(/"/g, "'"));

  const icons = new Map<Element, HTMLImageElement>();
  await Promise.all(
    [...root.querySelectorAll("svg")].map(async (svg) => {
      const r = svg.getBoundingClientRect();
      const cl = svg.cloneNode(true) as SVGElement;
      cl.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      cl.setAttribute("width", String(r.width));
      cl.setAttribute("height", String(r.height));
      cl.style.color = getComputedStyle(svg).color;
      const img = new Image();
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(resolve(cl.outerHTML));
      try {
        await img.decode();
        icons.set(svg, img);
      } catch {}
    }),
  );

  ctx.fillStyle = v("--desk");
  ctx.fillRect(0, 0, w, h);

  const text = (node: Text, st: CSSStyleDeclaration) => {
    const s = node.data;
    if (!s.trim()) return;
    ctx.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
    ctx.fillStyle = st.color;
    ctx.textBaseline = "alphabetic";
    const range = document.createRange();
    const put = (a: number, b: number) => {
      range.setStart(node, a);
      range.setEnd(node, b);
      const r = range.getClientRects()[0];
      if (!r || r.bottom < 0 || r.top > h) return;
      const m = ctx.measureText("Mg");
      const mid = r.top + r.height / 2;
      ctx.fillText(s.slice(a, b).replace(/\s/g, " "), r.left, mid + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
    };
    range.selectNodeContents(node);
    if (range.getClientRects().length <= 1) return put(0, s.length);
    for (const m of s.matchAll(/[^\s\u200b]+/g)) put(m.index, m.index + m[0].length);
  };

  const walk = (el: Element) => {
    const st = getComputedStyle(el);
    if (st.display === "none" || st.visibility === "hidden") return;
    const r = el.getBoundingClientRect();
    const svg = icons.get(el);
    if (svg) return void ctx.drawImage(svg, r.left, r.top, r.width, r.height);
    if (el instanceof SVGElement) return;
    const clip = el.classList.contains("win") || el.classList.contains("scroll") || el.tagName === "MAIN";
    if (el.classList.contains("win")) {
      ctx.fillStyle = v("--shadow");
      ctx.fillRect(r.left + 2, r.top + 2, r.width, r.height);
    }
    if (clip) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(r.left, r.top, r.width, r.height);
      ctx.clip();
    }
    if (st.backgroundColor !== "rgba(0, 0, 0, 0)") {
      ctx.fillStyle = st.backgroundColor;
      ctx.fillRect(r.left, r.top, r.width, r.height);
    }
    if (el.classList.contains("dither")) {
      ctx.fillStyle = v("--desk2");
      ctx.globalAlpha = 0.5;
      ctx.fillRect(r.left, r.top, r.width, r.height);
      ctx.globalAlpha = 1;
    }
    if (el.classList.contains("pinstripe")) {
      ctx.fillStyle = v("--stripe");
      for (let y = r.top + 3; y < r.bottom - 1; y += 3) ctx.fillRect(r.left, y, r.width, 1);
    }
    if (el instanceof HTMLImageElement && el.complete && el.naturalWidth) ctx.drawImage(el, r.left, r.top, r.width, r.height);
    if (el instanceof HTMLCanvasElement && el.width) ctx.drawImage(el, r.left, r.top, r.width, r.height);
    const edge = (bw: string, col: string, x: number, y: number, ww: number, hh: number) => {
      if (parseFloat(bw) > 0) {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, ww, hh);
      }
    };
    edge(st.borderTopWidth, st.borderTopColor, r.left, r.top, r.width, 1);
    edge(st.borderBottomWidth, st.borderBottomColor, r.left, r.bottom - 1, r.width, 1);
    edge(st.borderLeftWidth, st.borderLeftColor, r.left, r.top, 1, r.height);
    edge(st.borderRightWidth, st.borderRightColor, r.right - 1, r.top, 1, r.height);
    for (const n of el.childNodes) {
      if (n.nodeType === Node.TEXT_NODE) text(n as Text, st);
      else if (n.nodeType === Node.ELEMENT_NODE) walk(n as Element);
    }
    if (clip) ctx.restore();
  };
  walk(root);

  if (document.documentElement.classList.contains("crt")) {
    ctx.fillStyle = "rgba(0,0,0,0.09)";
    for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
    const g = ctx.createRadialGradient(0, 0, 0.62, 0, 0, 1);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.28)");
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(w / Math.SQRT2, h / Math.SQRT2);
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  return c;
}
