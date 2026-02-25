// ---------------------------------------------------------------------------
// Movie detail card
//
// A slide-in panel on the right edge of the screen that shows the poster and
// all metadata when the user clicks a point.
// ---------------------------------------------------------------------------

export function createMovieCard() {
  const card = document.createElement("div");
  card.className = "movie-card";
  card.innerHTML = `<div class="movie-card-scroll"><div class="movie-card-inner"></div></div>`;
  document.body.appendChild(card);

  const inner = card.querySelector(".movie-card-inner");
  let _onClose = null;

  // Close button
  const closeBtn = document.createElement("button");
  closeBtn.className = "movie-card-close";
  closeBtn.textContent = "×";
  closeBtn.addEventListener("click", () => hide());

  // ESC key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && card.classList.contains("visible")) hide();
  });

  // Prevent clicks on the card from propagating to the scatterplot canvas
  card.addEventListener("mousedown", (e) => e.stopPropagation());
  card.addEventListener("wheel", (e) => e.stopPropagation());

  // ------------------------------------------------------------------

  function show(movie) {
    inner.innerHTML = "";
    inner.appendChild(closeBtn);

    // Poster
    const posterUrl =
      movie.Poster && movie.Poster !== "N/A" ? movie.Poster : null;
    if (posterUrl) {
      const img = document.createElement("img");
      img.className = "card-poster";
      img.src = posterUrl;
      img.alt = movie.Title || "";
      img.loading = "lazy";
      img.onerror = () => (img.style.display = "none");
      inner.appendChild(img);
    }

    // Title
    _append("card-title", movie.Title);

    // Subtitle line: year · certificate · duration
    const parts = [
      movie.Year != null ? String(Math.round(movie.Year)) : null,
      movie.Certificate,
      movie["Duration (min)"] != null
        ? `${Math.round(movie["Duration (min)"])} min`
        : null,
    ].filter(Boolean);
    if (parts.length) _append("card-subtitle", parts.join(" · "));

    // Genre pills
    if (movie.Genre) {
      const row = document.createElement("div");
      row.className = "card-genre-row";
      movie.Genre.split(",").forEach((g) => {
        const pill = document.createElement("span");
        pill.className = "card-genre-pill";
        pill.textContent = g.trim();
        row.appendChild(pill);
      });
      inner.appendChild(row);
    }

    // Rating + Metascore bar
    if (movie.Rating || movie.Metascore) {
      const row = document.createElement("div");
      row.className = "card-scores";
      if (movie.Rating) {
        row.innerHTML += `<div class="card-score"><span class="score-value">${movie.Rating}</span><span class="score-label">IMDb</span></div>`;
      }
      if (movie.Metascore) {
        row.innerHTML += `<div class="card-score"><span class="score-value">${Math.round(movie.Metascore)}</span><span class="score-label">Metascore</span></div>`;
      }
      if (movie.Votes) {
        row.innerHTML += `<div class="card-score"><span class="score-value">${_formatNum(movie.Votes)}</span><span class="score-label">Votes</span></div>`;
      }
      inner.appendChild(row);
    }

    // Metadata fields
    _field("Director", movie.Director);
    _field("Cast", movie.Cast);

    // Description
    if (movie.Description) {
      const desc = document.createElement("p");
      desc.className = "card-description";
      desc.textContent = movie.Description;
      inner.appendChild(desc);
    }

    // Review
    if (movie.Review) {
      const rev = document.createElement("div");
      rev.className = "card-review";
      if (movie["Review Title"]) {
        const h = document.createElement("div");
        h.className = "review-title";
        h.textContent = `"${movie["Review Title"]}"`;
        rev.appendChild(h);
      }
      const p = document.createElement("p");
      p.className = "review-body";
      p.textContent = movie.Review;
      rev.appendChild(p);
      inner.appendChild(rev);
    }

    card.classList.add("visible");
  }

  function showIntro() {
    inner.innerHTML = "";
    inner.appendChild(closeBtn);

    _append("card-title", "Welcome to the Movie Map");

    const desc = document.createElement("p");
    desc.className = "card-description";
    desc.style.borderTop = "none";
    desc.style.marginTop = "0";
    desc.innerHTML =
      "This map visualizes the top 10k IMDB movies as points in a 2D space derived from PCA on how AI embedding models interpret their metadata.<br><br>" +
      "Points that are close together are movies the model \"understands\" as similar.<br><br>" +
      "<span style='color:rgba(255,255,255,0.25)'>Use the search bar to find movies.</span><br>" + 
      "<span style='color:rgba(255,255,255,0.25)'>Zoom in to reveal movie titles.<br>Click a point to see its details.</span>";
    inner.appendChild(desc);

    card.classList.add("visible");
  }

  // ------------------------------------------------------------------

  function hide() {
    card.classList.remove("visible");
    if (_onClose) _onClose();
  }

  // ------------------------------------------------------------------

  function onClose(fn) {
    _onClose = fn;
  }

  // ------------------------------------------------------------------
  // Helpers
  // ------------------------------------------------------------------

  function _append(cls, text) {
    if (!text) return;
    const el = document.createElement("div");
    el.className = cls;
    el.textContent = text;
    inner.appendChild(el);
  }

  function _field(label, value) {
    if (!value) return;
    const row = document.createElement("div");
    row.className = "card-field";
    row.innerHTML = `<span class="card-field-label">${label}</span><span class="card-field-value">${value}</span>`;
    inner.appendChild(row);
  }

  function _formatNum(n) {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
    if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
    return String(Math.round(n));
  }

  return { show, showIntro, hide, onClose, el: card };
}
