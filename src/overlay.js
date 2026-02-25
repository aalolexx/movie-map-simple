const MAX_LABELS = 150;
const DEBOUNCE_MS = 20;

export function createLabelOverlay(container, movies, xScale, yScale, scatterplot, getSelected) {
  const canvas = document.createElement("canvas");
  canvas.className = "label-overlay";
  container.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  let timer = null;

  function update() {
    clearTimeout(timer);
    timer = setTimeout(_render, DEBOUNCE_MS);
  }

  function _project(movie, w, h, view, proj) {
    const vx = view[0] * movie._x + view[4] * movie._y + view[12];
    const vy = view[1] * movie._x + view[5] * movie._y + view[13];
    let cx, cy;
    if (proj) {
      cx = proj[0] * vx + proj[4] * vy + proj[12];
      cy = proj[1] * vx + proj[5] * vy + proj[13];
    } else {
      const aspect = w / h;
      cx = aspect >= 1 ? vx / aspect : vx;
      cy = aspect >= 1 ? vy : vy * aspect;
    }
    return [(cx + 1) * 0.5 * w, (1 - cy) * 0.5 * h];
  }

  function _render() {
    const dpr = window.devicePixelRatio || 1;

    // Match the scatter canvas exactly
    const scatterCanvas = container.querySelector("#scatter-canvas");
    const w = scatterCanvas.clientWidth;
    const h = scatterCanvas.clientHeight;

    canvas.style.width = w + "px";
    canvas.style.height = h + "px";

    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    let camera;
    try {
      camera = scatterplot.get("camera");
    } catch {
      return;
    }
    const view = camera.view;
    const proj = camera.projection;

    // ---- Crosshair on selected point ----
    const selIdx = getSelected?.();
    if (selIdx != null && movies[selIdx]) {
      const [sx, sy] = _project(movies[selIdx], w, h, view, proj);

      ctx.save();

      // Horizontal line
      ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(w, sy);
      ctx.stroke();

      // Vertical line
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, h);
      ctx.stroke();

      // Inner ring
      ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 14, 0, Math.PI * 2);
      ctx.stroke();

      // Outer ring
      ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(sx, sy, 28, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    // ---- Labels ----
    let indices;
    try {
      indices = scatterplot.get("pointsInView");
    } catch {
      return;
    }

    if (!indices || indices.length > MAX_LABELS) return;

    for (const idx of indices) {
      const movie = movies[idx];
      if (!movie) continue;

      const [sx, sy] = _project(movie, w, h, view, proj);
      const x = sx + 8;
      const y = sy + 4;

      ctx.font = "600 11px Inter, system-ui, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.shadowColor = "rgba(0,0,0,0.8)";
      ctx.shadowBlur = 4;
      ctx.fillText(movie.Title || "", x, y);

      ctx.font = "9px Inter, system-ui, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.fillText(movie.Director || "", x, y + 13);
      ctx.fillText(movie.Genre || "", x, y + 24);

      ctx.shadowBlur = 0;
    }
  }

  return { update };
}