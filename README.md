# Movie Embedding Map

Interactive WebGL visualization of 10k movie embeddings as a zoomable point cloud.

Built with [regl-scatterplot](https://github.com/flekschas/regl-scatterplot) + custom HTML overlay.

## Quick Start

```bash
npm install
```

Place your CSV file as `public/movies.csv` (see format below), then:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

## CSV Format

The CSV must contain at least these columns:

| Column          | Description                        |
| --------------- | ---------------------------------- |
| `Poster`        | URL to the movie poster image      |
| `Title`         | Movie title                        |
| `Year`          | Release year                       |
| `Certificate`   | Age rating (PG-13, R, etc.)        |
| `Duration (min)`| Runtime in minutes                 |
| `Genre`         | Comma-separated genres             |
| `Rating`        | IMDb rating                        |
| `Metascore`     | Metacritic score                   |
| `Director`      | Director name                      |
| `Cast`          | Cast list                          |
| `Votes`         | Number of IMDb votes               |
| `Description`   | Plot summary                       |
| `Review Count`  | Number of reviews                  |
| `Review Title`  | Featured review headline           |
| `Review`        | Featured review text               |
| `a`             | PCA component 1 → **x position**   |
| `b`             | PCA component 2 → **y position**   |
| `c`             | PCA component 3 → **point color**  |
| `d`             | PCA component 4 → **glow strength**|

Columns `e`, `x`, `y` are ignored by the visualization.

## Controls

- **Pan**: click + drag
- **Zoom**: scroll wheel
- **Select**: click a point → opens detail card
- **Deselect**: double-click empty space or press Escape
- **Lasso select**: Shift + click + drag

## Architecture

```
index.html          Entry point
src/
  main.js           Data loading, scatterplot setup, glow canvas, event wiring
  overlay.js        HTML label overlay (lazy: only shows when zoomed in)
  card.js           Movie detail card (slide-in panel)
  style.css         All styles (dark mode)
public/
  movies.csv        Data (not pushed)
```

## How It Works

- **Points** are rendered via regl-scatterplot (WebGL) for 60fps pan/zoom
- **Labels** are plain HTML `<div>`s positioned via D3 scales synced with the camera.
  They only appear when ≤ 50 points are in the viewport (i.e., when zoomed in).
- **Glow** is a second `<canvas>` behind the main one that mirrors its content
  with a CSS `blur()` + `brightness()` filter, creating a neon halo effect.
- **Card** is a fixed-position panel that slides in from the right on point click.

## Build for Production

```bash
npm run build
npm run preview   # test the build locally
```

Output goes to `dist/`. You can host it on any static file server.
