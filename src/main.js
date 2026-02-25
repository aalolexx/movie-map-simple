import createScatterplot from "regl-scatterplot";
import { scaleLinear } from "d3-scale";
import Papa from "papaparse";
import { createLabelOverlay } from "./overlay.js";
import { createMovieCard } from "./card.js";
import "./style.css";

// ---------------------------------------------------------------------------
// Data loading & normalization
// ---------------------------------------------------------------------------

async function loadMovies() {
  const res = await fetch("./imdb_10k_v1.csv");
  const text = await res.text();
  const { data } = Papa.parse(text, {
    header: true,
    dynamicTyping: true,
    skipEmptyLines: true,
  });
  return data.filter(
    (d) => d.a != null && d.b != null && !isNaN(+d.a) && !isNaN(+d.b)
  );
}

function minMax(arr) {
  let lo = Infinity,
    hi = -Infinity;
  for (const v of arr) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return [lo, hi];
}

function normalize(values, outMin, outMax) {
  const [lo, hi] = minMax(values);
  const range = hi - lo || 1;
  return values.map((v) => outMin + ((v - lo) / range) * (outMax - outMin));
}

// ---------------------------------------------------------------------------
// Color helpers
// ---------------------------------------------------------------------------

function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * c)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function buildColorMap(steps = 180) {
  const colors = [];
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    // purple 280 → blue 220 → cyan 180 → green 140 → yellow 55 → orange 25
    const h = 140 + t * 280;
    const s = 96;
    const l = 55 + Math.sin(t * Math.PI) * 13;
    colors.push(hslToHex(((h % 360) + 360) % 360, s, l));
  }
  return colors;
}

function buildOpacityMap(steps = 64) {
  return Array.from(
    { length: steps },
    (_, i) => 0.2 + (i / (steps - 1)) * 0.8
  );
}

// ---------------------------------------------------------------------------
// Bootstrap
// ---------------------------------------------------------------------------

async function init() {
  if (window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768) {
    document.body.innerHTML = `
      <div style="
        display: flex;
        align-items: center;
        justify-content: center;
        height: 100vh;
        padding: 32px;
        text-align: center;
        color: rgba(255,255,255,0.5);
        font-family: Inter, system-ui, sans-serif;
        font-size: 14px;
        line-height: 1.6;
        background: #000;
      ">
        <div>
          <img src="./preview.jpg" style="width: 40%">
          <div style="color: #fff; font-weight: 600; font-size: 16px; margin-bottom: 8px;">
            Desktop only (for now)
          </div>
          This interactive map requires a mouse and a larger screen.<br>
          Please visit on a desktop or laptop.
        </div>
      </div>
    `;
    return;
  }

  const movies = await loadMovies();
  let selectedIdx = null;

  // Normalize PCA columns
  const normX = normalize(movies.map((d) => +d.a), -1, 1);
  const normY = normalize(movies.map((d) => +d.b), -1, 1);
  const normC = normalize(movies.map((d) => +d.c), 0, 1);
   const normD = normalize(
    movies.map((d) => (d.Rating != null ? +(d.Rating)/3 : 1)),
    0,
    1
  );

  movies.forEach((m, i) => {
    m._x = normX[i];
    m._y = normY[i];
    m._c = normC[i];
    m._d = normD[i];
  });

  // DOM setup
  const container = document.getElementById("map");
  container.querySelector("#loading")?.remove();

  const canvas = document.createElement("canvas");
  canvas.id = "scatter-canvas";
  container.appendChild(canvas);

  const { width, height } = container.getBoundingClientRect();

  // D3 scales – regl-scatterplot keeps their domains in sync with the camera
  const xScale = scaleLinear().domain([-1.15, 1.15]);
  const yScale = scaleLinear().domain([-1.15, 1.15]);

  // Scatterplot instance
  const scatterplot = createScatterplot({
    canvas,
    width,
    height,
    xScale,
    yScale,
    pointSize: 5,
    pointColor: buildColorMap(),
    pointColorActive: [1, 1, 1, 1],
    opacity: 0.65,// buildOpacityMap(),
    colorBy: "valueA",
    sizeBy: "valueB",
    pointSize: Array.from({ length: 64 }, (_, i) => 2 + (i / 63) * 10),
    backgroundColor: [0, 0, 0, 0],
    pointOutlineWidth: 0,
    deselectOnDblClick: true,
    deselectOnEscape: true,
    showPointConnections: false,
    lassoColor: [1, 1, 1, 0.1],
    pointSizeSelected: 5,
    pointOutlineWidth: 3,
  });

  // Draw all points  [x, y, valueA, valueB]
  const points = movies.map((m) => [m._x, m._y, m._c, m._d]);
  await scatterplot.draw(points);


  // ---- Label overlay ----
  const overlay = createLabelOverlay(
    container, movies, xScale, yScale, scatterplot,
    () => selectedIdx
  );

  // ---- Movie card ----
  const card = createMovieCard(container);
  card.showIntro();

  // ---- Events ----
  scatterplot.subscribe("view", () => overlay.update());
  overlay.update();

  scatterplot.subscribe("select", ({ points: sel }) => {
    if (!sel || sel.length === 0) return;
    selectedIdx = sel[0];
    const movie = movies[selectedIdx];
    if (!movie) return;

    card.show(movie);
    overlay.update();

    try {
      const dist = scatterplot.get("cameraDistance");
      scatterplot.zoomToLocation([movie._x, movie._y], Math.min(dist, 0.05), {
        transition: true,
        transitionDuration: 400,
      });
    } catch {}
  });

  scatterplot.subscribe("deselect", () => {
    selectedIdx = null;
    overlay.update();
  });

  // Card close should also deselect
  card.onClose(() => {
    scatterplot.deselect();
  });

  // ---- Resize ----
  window.addEventListener("resize", () => {
    const { width: w, height: h } = container.getBoundingClientRect();
    scatterplot.set({ width: w, height: h });
    overlay.update();
  });

  // ---- Search ----
  const searchInput = document.getElementById("search-input");
  const searchResults = document.getElementById("search-results");

  searchInput.addEventListener("input", () => {
    const q = searchInput.value.trim().toLowerCase();
    searchResults.innerHTML = "";

    if (q.length < 2) {
      searchResults.classList.remove("open");
      return;
    }

    const matches = [];
    for (let i = 0; i < movies.length && matches.length < 8; i++) {
      const m = movies[i];
      const hay = `${m.Title} ${m.Director} ${m.Cast} ${m.Genre}`.toLowerCase();
      if (hay.includes(q)) matches.push(i);
    }

    if (!matches.length) {
      searchResults.classList.remove("open");
      return;
    }

    for (const idx of matches) {
      const m = movies[idx];
      const item = document.createElement("div");
      item.className = "search-item";
      item.innerHTML = `
        <div class="search-item-title">${m.Title || ""}</div>
        <div class="search-item-meta">${m.Director || ""} · ${m.Genre || ""}</div>
      `;
      item.addEventListener("click", () => {
        scatterplot.select([idx]);
        card.show(m);
        try {
          const dist = scatterplot.get("cameraDistance");
          scatterplot.zoomToLocation([m._x, m._y], dist * 0.5, {
            transition: true,
            transitionDuration: 400,
          });
        } catch {}
        searchInput.value = "";
        searchResults.classList.remove("open");
      });
      searchResults.appendChild(item);
    }

    searchResults.classList.add("open");
  });

  // Close results on outside click
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#search-bar")) {
      searchResults.classList.remove("open");
    }
  });
}


init().catch(console.error);
