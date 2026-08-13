/*
  configuration TMDB */

const API_KEY = "dd38b8f7d42ffdde786a0699e5f61e1a";

const API_BASE_URL = "https://api.themoviedb.org/3";

const IMAGE_BASE_URL = "https://image.tmdb.org/t/p/w500";

const POPULAR_URL = `${API_BASE_URL}/movie/popular?api_key=${API_KEY}&language=fr-FR&page=1`;

const SEARCH_URL = `${API_BASE_URL}/search/movie?api_key=${API_KEY}&language=fr-FR&query=`;

/*
   STATE : L'état de l'application */

let movies = [];

let favorites = JSON.parse(localStorage.getItem("cinematch_favorites")) || [];

let currentSearch = "";

/*
   DOM */

const moviesGrid = document.getElementById("moviesGrid");

const favoritesGrid = document.getElementById("favoritesGrid");

const favoritesCount = document.getElementById("favoritesCount");

const emptyFavorites = document.getElementById("emptyFavorites");

const searchInput = document.getElementById("searchInput");

const searchButton = document.getElementById("searchButton");

const sectionTitle = document.getElementById("sectionTitle");

const moviesCount = document.getElementById("moviesCount");

const loader = document.getElementById("loader");

const errorMessage = document.getElementById("errorMessage");

const retryButton = document.getElementById("retryButton");

const emptyState = document.getElementById("emptyState");

const modalOverlay = document.getElementById("modalOverlay");

const modalContent = document.getElementById("modalContent");

const modalClose = document.getElementById("modalClose");

/*
   INITIALISATION */

document.addEventListener("DOMContentLoaded", () => {
  loadPopularMovies();

  renderFavorites();

  setupEvents();
});

/*
   API - POPULAR */

async function loadPopularMovies() {
  showLoader();

  hideError();

  try {
    const response = await fetch(POPULAR_URL);

    if (!response.ok) {
      throw new Error(`Erreur HTTP ${response.status}`);
    }

    const data = await response.json();

    movies = data.results || [];

    sectionTitle.textContent = "Films populaires";

    renderMovies();
  } catch (error) {
    console.error(error);

    showError();
  } finally {
    hideLoader();
  }
}

/*
   API - SEARCH */

async function searchMovies(query) {
  if (!query.trim()) {
    loadPopularMovies();

    return;
  }

  showLoader();

  hideError();

  try {
    const url = `${SEARCH_URL}${encodeURIComponent(query)}&page=1`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Erreur HTTP ${response.status}`);
    }

    const data = await response.json();

    movies = data.results || [];

    sectionTitle.textContent = `Résultats pour "${query}"`;

    renderMovies();
  } catch (error) {
    console.error(error);

    showError();
  } finally {
    hideLoader();
  }
}

/*
   Afficher les films */

function renderMovies() {
  moviesGrid.innerHTML = "";

  moviesCount.textContent = `${movies.length} film${movies.length > 1 ? "s" : ""}`;

  if (movies.length === 0) {
    emptyState.hidden = false;

    return;
  }

  emptyState.hidden = true;

  movies.forEach((movie) => {
    const card = createMovieCard(movie);

    moviesGrid.appendChild(card);
  });
}

function createMovieCard(movie) {
  const card = document.createElement("article");

  card.className = "movie-card";

  const poster = movie.poster_path
    ? `${IMAGE_BASE_URL}${movie.poster_path}`
    : "https://via.placeholder.com/500x750?text=No+Poster";

  const ratingClass = getRatingClass(movie.vote_average);

  const isFavorite = favorites.some((favorite) => favorite.id === movie.id);
  const heart = `<i class="fa fa-heart"></i>`;
  const heartO = `<i class="far fa-heart"></i>`;
  const start = `<i class="fa fa-star"></i>`;

  card.innerHTML = `

        <div
            class="movie-poster-container"
            data-movie-id="${movie.id}"
        >

            <img
                src="${poster}"
                alt="${escapeHTML(movie.title)}"
                class="movie-poster"
                loading="lazy"
            >


            <button
                type="button"
                class="favorite-button ${isFavorite ? "active" : ""}"
                data-action="favorite"
                data-movie-id="${movie.id}"
                aria-label="Ajouter aux favoris"
            >
                ${isFavorite ? heart : heartO}
            </button>

        </div>


        <div class="movie-info">

            <h3 class="movie-title">
                ${escapeHTML(movie.title)}
            </h3>


            <div class="movie-meta">

                <span class="movie-date">
                    ${formatDate(movie.release_date)}
                </span>


                <span
                    class="movie-rating ${ratingClass}"
                >
                    <i class="fa fa-star"></i> ${movie.vote_average.toFixed(1)}
                </span>

            </div>

        </div>

    `;

  return card;
}

/** Couleur de la note */
function getRatingClass(rating) {
  if (rating > 7) {
    return "rating-good";
  }

  if (rating >= 5) {
    return "rating-medium";
  }

  return "rating-bad";
}

/** Date de sortie */
function formatDate(date) {
  if (!date) {
    return "Date inconnue";
  }

  const formatted = new Date(date).toLocaleDateString("fr-FR", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return formatted;
}

/** Échapper les textes */
function escapeHTML(value) {
  const div = document.createElement("div");

  div.textContent = value;

  return div.innerHTML;
}

/** Loader */
function showLoader() {
  loader.hidden = false;

  moviesGrid.innerHTML = "";

  emptyState.hidden = true;
}

function hideLoader() {
  loader.hidden = true;
}

/** Gestion des erreurs */
function showError() {
  errorMessage.hidden = false;
}
function hideError() {
  errorMessage.hidden = true;
}

/** Recherche */
searchButton.addEventListener("click", () => {
  const query = searchInput.value.trim();

  searchMovies(query);
});

/** recherche en temps réel */
searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    searchMovies(searchInput.value.trim());
  }
});

/** Modale de détails */
async function openMovieModal(movieId) {
  modalOverlay.hidden = false;

  document.body.classList.add("modal-open");

  modalContent.innerHTML = `

        <div class="loader-container">

            <div class="loader"></div>

            <p>
                Chargement des détails...
            </p>

        </div>

    `;

  try {
    const response = await fetch(
      `${API_BASE_URL}/movie/${movieId}?api_key=${API_KEY}&language=fr-FR`,
    );

    if (!response.ok) {
      throw new Error(`Erreur HTTP ${response.status}`);
    }

    const movie = await response.json();

    renderMovieModal(movie);
  } catch (error) {
    console.error(error);

    modalContent.innerHTML = `

            <div class="error-message">

                <div class="error-icon">
                    <i class="fa fa-exclamation-triangle"></i>
                </div>

                <h3>
                    Impossible de charger les détails.
                </h3>

            </div>

        `;
  }
}

/** Afficher les détails dans la modale */
function renderMovieModal(movie) {
  const poster = movie.poster_path
    ? `${IMAGE_BASE_URL}${movie.poster_path}`
    : "https://via.placeholder.com/500x750?text=No+Poster";

  const genres = movie.genres || [];

  modalContent.innerHTML = `

        <img
            src="${poster}"
            alt="${escapeHTML(movie.title)}"
            class="modal-poster"
        >


        <div class="modal-info">

            <h2 id="modalTitle">
                ${escapeHTML(movie.title)}
            </h2>


            <div class="movie-meta">

                <span>
                    ${formatDate(movie.release_date)}
                </span>


                <span
                    class="movie-rating ${getRatingClass(movie.vote_average)}"
                >
                    <i class="fa fa-star"></i> ${movie.vote_average.toFixed(1)}
                </span>

            </div>


            <div class="modal-details">

                ${genres
                  .map(
                    (genre) => `
                            <span class="genre">
                                ${escapeHTML(genre.name)}
                            </span>
                        `,
                  )
                  .join("")}

            </div>


            <p class="modal-overview">

                ${movie.overview || "Aucun synopsis disponible."}

            </p>

        </div>

    `;
}

/** Fermeture de la modale */
function closeMovieModal() {
  modalOverlay.hidden = true;

  document.body.classList.remove("modal-open");
}

/** Favoris */
function toggleFavorite(movieId) {
  const existingIndex = favorites.findIndex((movie) => movie.id === movieId);

  if (existingIndex !== -1) {
    favorites.splice(existingIndex, 1);
  } else {
    let movie = movies.find((movie) => movie.id === movieId);

    if (!movie) {
      movie = favorites.find((movie) => movie.id === movieId);
    }

    if (movie) {
      favorites.push(movie);
    }
  }

  saveFavorites();

  renderMovies();

  renderFavorites();
}

/** Sauvegarder les favoris */
function saveFavorites() {
  localStorage.setItem("cinematch_favorites", JSON.stringify(favorites));
}

/** Afficher les favoris */
function renderFavorites() {
  favoritesGrid.innerHTML = "";

  favoritesCount.textContent = favorites.length;

  if (favorites.length === 0) {
    emptyFavorites.style.display = "block";

    return;
  }

  emptyFavorites.style.display = "none";

  favorites.forEach((movie) => {
    const card = createMovieCard(movie);

    favoritesGrid.appendChild(card);
  });
}

/** Événements de la modale */
modalClose.addEventListener("click", closeMovieModal);

modalOverlay.addEventListener("click", (event) => {
  if (event.target === modalOverlay) {
    closeMovieModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeMovieModal();
  }
});

/** Centralisation des événements */
function setupEvents() {
  /* ======================================
       SEARCH
    ====================================== */

  searchButton.addEventListener("click", () => {
    searchMovies(searchInput.value.trim());
  });

  searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      searchMovies(searchInput.value.trim());
    }
  });

  /* ======================================
       MOVIES
    ====================================== */

  moviesGrid.addEventListener("click", (event) => {
    const favoriteButton = event.target.closest("[data-action='favorite']");

    if (favoriteButton) {
      const movieId = Number(favoriteButton.dataset.movieId);

      toggleFavorite(movieId);

      return;
    }

    const posterContainer = event.target.closest("[data-movie-id]");

    if (posterContainer) {
      const movieId = Number(posterContainer.dataset.movieId);

      openMovieModal(movieId);
    }
  });

  /* ======================================
       FAVORITES
    ====================================== */

  favoritesGrid.addEventListener("click", (event) => {
    const favoriteButton = event.target.closest("[data-action='favorite']");

    if (favoriteButton) {
      const movieId = Number(favoriteButton.dataset.movieId);

      toggleFavorite(movieId);

      return;
    }

    const posterContainer = event.target.closest("[data-movie-id]");

    if (posterContainer) {
      const movieId = Number(posterContainer.dataset.movieId);

      openMovieModal(movieId);
    }
  });

  /* ======================================
       MODAL
    ====================================== */

  modalClose.addEventListener("click", closeMovieModal);

  modalOverlay.addEventListener("click", (event) => {
    if (event.target === modalOverlay) {
      closeMovieModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMovieModal();
    }
  });

  /* ======================================
       RETRY
    ====================================== */

  retryButton.addEventListener("click", loadPopularMovies);
}
