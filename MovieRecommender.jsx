import { useEffect, useState } from "react";

const API_BASE_URL = "https://movie-recommender-5xts.onrender.com";
const TOKEN_KEY = "movie-recommender-token";
const MOODS = ["", "Romantic", "Thriller", "Happy", "Action", "General"];
const INDUSTRIES = ["", "Hollywood", "Bollywood"];
const GENRES = [
  "", "Action", "Adventure", "Animation", "Comedy", "Crime",
  "Documentary", "Drama", "Fantasy", "Horror", "Music",
  "Mystery", "Romance", "Science Fiction", "Thriller", "War", "Western",
];
const SORT_OPTIONS = [
  { value: "rating", label: "Rating" },
  { value: "year", label: "Year" },
  { value: "popularity", label: "Popularity" },
  { value: "title", label: "Title" },
];

const DEFAULT_FILTERS = {
  query: "",
  genre: "",
  mood: "",
  industry: "",
  yearMin: "",
  yearMax: "",
  minRating: 0,
  sortBy: "rating",
  sortDesc: true,
  page: 1,
  pageSize: 12,
};

const MOOD_COLORS = {
  Romantic: {
    bg: "rgba(255, 77, 136, 0.16)",
    text: "#FFD3E1",
    border: "rgba(255, 121, 166, 0.38)",
    poster: "linear-gradient(135deg, rgba(72, 12, 46, 0.95), rgba(208, 41, 112, 0.65))",
  },
  Thriller: {
    bg: "rgba(229, 9, 20, 0.18)",
    text: "#FFD6D8",
    border: "rgba(229, 9, 20, 0.42)",
    poster: "linear-gradient(135deg, rgba(22, 22, 22, 0.98), rgba(126, 9, 18, 0.78))",
  },
  Happy: {
    bg: "rgba(255, 196, 0, 0.16)",
    text: "#FFE7A6",
    border: "rgba(255, 196, 0, 0.34)",
    poster: "linear-gradient(135deg, rgba(66, 39, 0, 0.96), rgba(207, 125, 22, 0.72))",
  },
  Action: {
    bg: "rgba(255, 112, 43, 0.16)",
    text: "#FFDCC9",
    border: "rgba(255, 112, 43, 0.38)",
    poster: "linear-gradient(135deg, rgba(41, 7, 7, 0.96), rgba(214, 77, 38, 0.78))",
  },
  General: {
    bg: "rgba(110, 110, 110, 0.18)",
    text: "#E7E7E7",
    border: "rgba(255, 255, 255, 0.16)",
    poster: "linear-gradient(135deg, rgba(22, 22, 22, 0.95), rgba(79, 79, 79, 0.78))",
  },
};

const INDUSTRY_COLORS = {
  Bollywood: {
    bg: "rgba(255, 173, 59, 0.14)",
    text: "#FFDCA0",
    border: "rgba(255, 173, 59, 0.34)",
  },
  Hollywood: {
    bg: "rgba(113, 189, 255, 0.14)",
    text: "#CBE7FF",
    border: "rgba(113, 189, 255, 0.34)",
  },
};

function escapeSvg(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&apos;");
}

function hashNumber(value) {
  let hash = 0;
  const input = String(value || "");
  for (let index = 0; index < input.length; index += 1) {
    hash = ((hash << 5) - hash) + input.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
}

function splitTitleLines(title) {
  const words = String(title || "Untitled").trim().split(/\s+/).filter(Boolean);
  if (!words.length) {
    return ["Untitled", "Feature"];
  }

  const midpoint = Math.ceil(words.length / 2);
  return [
    words.slice(0, midpoint).join(" "),
    words.slice(midpoint).join(" ") || "Feature",
  ];
}

function buildFallbackPosterUrl(movie) {
  const [lineOne, lineTwo] = splitTitleLines(movie?.title);
  const hash = hashNumber(`${movie?.title}|${movie?.mood}|${movie?.industry}`);
  const hueA = hash % 360;
  const hueB = (hueA + 48) % 360;
  const hueC = (hueA + 300) % 360;
  const genreLabel = String(movie?.genres || "Movie")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(" • ");

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="500" height="750" viewBox="0 0 500 750">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(${hueA} 72% 28%)" />
          <stop offset="55%" stop-color="hsl(${hueB} 78% 16%)" />
          <stop offset="100%" stop-color="hsl(${hueC} 68% 10%)" />
        </linearGradient>
        <radialGradient id="glow" cx="78%" cy="18%" r="60%">
          <stop offset="0%" stop-color="rgba(255,255,255,0.34)" />
          <stop offset="100%" stop-color="rgba(255,255,255,0)" />
        </radialGradient>
      </defs>
      <rect width="500" height="750" fill="url(#bg)" />
      <rect width="500" height="750" fill="url(#glow)" opacity="0.72" />
      <circle cx="402" cy="126" r="118" fill="rgba(229,9,20,0.24)" />
      <circle cx="102" cy="602" r="160" fill="rgba(255,255,255,0.06)" />
      <rect x="34" y="34" width="432" height="682" rx="26" fill="rgba(0,0,0,0.16)" stroke="rgba(255,255,255,0.18)" />
      <text x="54" y="88" fill="rgba(255,255,255,0.74)" font-family="Helvetica, Arial, sans-serif" font-size="20" font-weight="700" letter-spacing="3">${escapeSvg(movie?.industry || "CATALOG")}</text>
      <text x="54" y="132" fill="#ffffff" font-family="Helvetica, Arial, sans-serif" font-size="48" font-weight="800">${escapeSvg(lineOne)}</text>
      <text x="54" y="186" fill="#ffffff" font-family="Helvetica, Arial, sans-serif" font-size="48" font-weight="800">${escapeSvg(lineTwo)}</text>
      <text x="54" y="596" fill="rgba(255,255,255,0.88)" font-family="Helvetica, Arial, sans-serif" font-size="20" font-weight="600">${escapeSvg(movie?.mood || "General")} Mood</text>
      <text x="54" y="628" fill="rgba(255,255,255,0.72)" font-family="Helvetica, Arial, sans-serif" font-size="18">${escapeSvg(genreLabel || "Movie")}</text>
      <text x="54" y="662" fill="rgba(255,255,255,0.58)" font-family="Helvetica, Arial, sans-serif" font-size="16">${escapeSvg(movie?.year || "Unknown Year")} • Local Poster</text>
      <path d="M54 528 C136 438, 214 460, 280 392 C330 340, 372 320, 446 270" fill="none" stroke="rgba(255,255,255,0.24)" stroke-width="8" stroke-linecap="round"/>
      <path d="M54 548 C132 500, 212 520, 298 470 C362 434, 404 408, 446 362" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="4" stroke-linecap="round"/>
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function toQueryString(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value === "" || value === null || value === undefined) {
      return;
    }
    params.set(key, String(value));
  });
  return params.toString();
}

async function apiRequest(path, { method = "GET", token = "", body } = {}) {
  const response = await fetch(API_BASE_URL + path, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Request failed.");
  }
  return data;
}

function PosterImage({ movie, alt, style }) {
  const [failed, setFailed] = useState(false);
  const fallbackPosterUrl = buildFallbackPosterUrl(movie);
  const src = !failed && movie?.posterUrl ? movie.posterUrl : fallbackPosterUrl;

  useEffect(() => {
    setFailed(false);
  }, [movie?.id, movie?.posterUrl]);

  return (
    <img
      src={src}
      alt={alt}
      style={style}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

function StarRating({ rating }) {
  const stars = Math.round((rating || 0) / 2);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg key={star} width="12" height="12" viewBox="0 0 24 24" fill={star <= stars ? "#E50914" : "none"} stroke={star <= stars ? "#E50914" : "rgba(255,255,255,0.32)"} strokeWidth="2">
          <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" />
        </svg>
      ))}
      <span style={{ fontSize: 12, color: "var(--color-text-secondary)", marginLeft: 2 }}>{Number(rating || 0).toFixed(1)}/10</span>
    </div>
  );
}

function MoodBadge({ mood }) {
  const style = MOOD_COLORS[mood] || MOOD_COLORS.General;
  return (
    <span style={{
      fontSize: 11,
      fontWeight: 600,
      padding: "4px 10px",
      borderRadius: 999,
      background: style.bg,
      color: style.text,
      border: `1px solid ${style.border}`,
      letterSpacing: "0.04em",
      whiteSpace: "nowrap",
    }}>
      {mood}
    </span>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div style={{
      background: "linear-gradient(180deg, rgba(255,255,255,0.09), rgba(255,255,255,0.04))",
      borderRadius: "var(--border-radius-md)",
      padding: "0.95rem 1rem",
      textAlign: "center",
      border: "1px solid rgba(255,255,255,0.08)",
      boxShadow: "0 18px 30px rgba(0,0,0,0.22)",
    }}>
      <p style={{ fontSize: 11, color: "var(--color-text-secondary)", margin: "0 0 6px", textTransform: "uppercase", letterSpacing: "0.14em" }}>{label}</p>
      <p style={{ fontSize: 22, fontWeight: 600, margin: 0, color: color || "var(--color-text-primary)" }}>{value}</p>
    </div>
  );
}

function ActionChip({ active, children, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: "8px 12px",
        fontSize: 12,
        fontWeight: 700,
        background: active ? "linear-gradient(135deg, #E50914, #B20710)" : "rgba(255,255,255,0.08)",
        border: "1px solid rgba(255,255,255,0.12)",
        color: "#fff",
        boxShadow: "none",
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}

function MovieShelf({ title, subtitle, movies, emptyText }) {
  return (
    <div style={{
      background: "linear-gradient(180deg, rgba(24,24,24,0.92), rgba(15,15,15,0.92))",
      border: "1px solid var(--color-border-tertiary)",
      borderRadius: "var(--border-radius-md)",
      padding: "1rem 1.1rem",
      boxShadow: "0 18px 34px rgba(0,0,0,0.22)",
    }}>
      <p style={{ margin: "0 0 4px", fontSize: 11, color: "#E50914", textTransform: "uppercase", letterSpacing: "0.16em" }}>{title}</p>
      <p style={{ margin: "0 0 14px", fontSize: 13, color: "var(--color-text-secondary)" }}>{subtitle}</p>
      {movies.length === 0 ? (
        <p style={{ margin: 0, color: "var(--color-text-secondary)", fontSize: 13 }}>{emptyText}</p>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
          {movies.slice(0, 6).map((movie) => (
            <div key={movie.id} style={{ display: "grid", gridTemplateColumns: "56px 1fr", gap: 10, alignItems: "center", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 18, padding: "8px" }}>
              <div style={{ width: 56, aspectRatio: "2 / 3", overflow: "hidden", borderRadius: 12, background: "rgba(255,255,255,0.06)" }}>
                <PosterImage movie={movie} alt={`${movie.title} poster`} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
              </div>
              <div>
                <p style={{ margin: "0 0 4px", fontSize: 13, fontWeight: 600, color: "var(--color-text-primary)", lineHeight: 1.2 }}>{movie.title}</p>
                <p style={{ margin: 0, fontSize: 11, color: "var(--color-text-secondary)" }}>{movie.year || "Unknown year"} • {movie.industry}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MovieCard({ movie, index, isFavorite, isWatchLater, onToggleFavorite, onToggleWatchLater }) {
  const [expanded, setExpanded] = useState(false);
  const moodStyle = MOOD_COLORS[movie.mood] || MOOD_COLORS.General;
  const industryStyle = INDUSTRY_COLORS[movie.industry] || INDUSTRY_COLORS.Hollywood;
  const posterUrl = movie.posterUrl || "";

  return (
    <div
      style={{
        background: "linear-gradient(180deg, rgba(24, 24, 24, 0.98), rgba(15, 15, 15, 0.96))",
        border: "1px solid var(--color-border-tertiary)",
        borderRadius: "var(--border-radius-lg)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        boxShadow: "0 20px 40px var(--color-shadow)",
        transition: "transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease",
      }}
      onMouseEnter={(event) => {
        event.currentTarget.style.borderColor = "rgba(255,255,255,0.24)";
        event.currentTarget.style.transform = "translateY(-4px) scale(1.01)";
        event.currentTarget.style.boxShadow = "0 28px 48px rgba(0,0,0,0.48)";
      }}
      onMouseLeave={(event) => {
        event.currentTarget.style.borderColor = "var(--color-border-tertiary)";
        event.currentTarget.style.transform = "translateY(0) scale(1)";
        event.currentTarget.style.boxShadow = "0 20px 40px var(--color-shadow)";
      }}
    >
      <div style={{ display: "grid", gridTemplateColumns: "132px minmax(0, 1fr)", minHeight: 230 }}>
        <div style={{ position: "relative", background: posterUrl ? "#080808" : moodStyle.poster, overflow: "hidden", minHeight: 230 }}>
          <PosterImage movie={movie} alt={`${movie.title} poster`} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />

          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.04), rgba(0,0,0,0.5))", pointerEvents: "none" }} />
          <span style={{
            position: "absolute",
            top: 10,
            left: 10,
            fontSize: 11,
            fontWeight: 700,
            color: "#fff",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            background: "rgba(0,0,0,0.42)",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 999,
            padding: "5px 10px",
          }}>
            #{String(index + 1).padStart(2, "0")}
          </span>
        </div>

        <div style={{
          padding: "1rem 1.1rem",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: `linear-gradient(180deg, rgba(0,0,0,0.16), rgba(0,0,0,0.3)), ${moodStyle.poster}`,
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
            <div>
              <p style={{ margin: "0 0 8px", fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: "rgba(255,255,255,0.72)" }}>
                {movie.industry} Spotlight
              </p>
              <p style={{ fontWeight: 700, fontSize: 24, margin: 0, color: "#fff", lineHeight: 1.08 }}>{movie.title}</p>
            </div>
            <div style={{
              background: "rgba(10,10,10,0.46)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 999,
              padding: "6px 10px",
              backdropFilter: "blur(8px)",
            }}>
              <StarRating rating={movie.rating} />
            </div>
          </div>
        </div>
      </div>

      <div style={{ padding: "1rem 1.1rem 1.15rem", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span style={{
            fontSize: 11,
            fontWeight: 600,
            color: "var(--color-text-secondary)",
            background: "rgba(255,255,255,0.06)",
            borderRadius: 999,
            padding: "4px 10px",
            border: "1px solid rgba(255,255,255,0.06)",
          }}>
            {movie.year || "Unknown year"}
          </span>
          <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>{movie.genres || "Genre unavailable"}</span>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <MoodBadge mood={movie.mood || "General"} />
          <span style={{
            fontSize: 11,
            padding: "4px 10px",
            borderRadius: 999,
            background: industryStyle.bg,
            color: industryStyle.text,
            border: `1px solid ${industryStyle.border}`,
            fontWeight: 600,
          }}>
            {movie.industry}
          </span>
        </div>

        <div>
          <p style={{ fontSize: 13, color: "var(--color-text-secondary)", margin: 0, lineHeight: 1.6 }}>
            {expanded ? movie.overview : `${(movie.overview || "").substring(0, 140)}${movie.overview && movie.overview.length > 140 ? "..." : ""}`}
          </p>
          {movie.overview && movie.overview.length > 140 && (
            <button
              onClick={() => setExpanded((value) => !value)}
              style={{
                fontSize: 12,
                color: "#fff",
                background: "transparent",
                border: "1px solid rgba(255,255,255,0.14)",
                padding: "8px 12px",
                cursor: "pointer",
                marginTop: 12,
                boxShadow: "none",
              }}
            >
              {expanded ? "Hide Details" : "More Info"}
            </button>
          )}
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <ActionChip active={isFavorite} onClick={() => onToggleFavorite(movie)}>
            {isFavorite ? "In Favorites" : "Add to Favorites"}
          </ActionChip>
          <ActionChip active={isWatchLater} onClick={() => onToggleWatchLater(movie)}>
            {isWatchLater ? "Saved for Later" : "Watch Later"}
          </ActionChip>
        </div>
      </div>
    </div>
  );
}

function FilterPanel({ filters, onChange, onSearch, loading }) {
  return (
    <div style={{
      background: "linear-gradient(180deg, rgba(28,28,28,0.95), rgba(16,16,16,0.95))",
      border: "1px solid var(--color-border-tertiary)",
      borderRadius: "var(--border-radius-lg)",
      padding: "1.25rem",
      display: "flex",
      flexDirection: "column",
      gap: 16,
      boxShadow: "0 20px 40px var(--color-shadow)",
      position: "sticky",
      top: 16,
    }}>
      <div>
        <p style={{ margin: "0 0 6px", fontSize: 11, fontWeight: 700, color: "#E50914", textTransform: "uppercase", letterSpacing: "0.18em" }}>Browse</p>
        <p style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "var(--color-text-primary)" }}>Tune your stream</p>
      </div>

      <div>
        <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 4 }}>Search title or overview</label>
        <input value={filters.query} onChange={(event) => onChange("query", event.target.value)} placeholder="Search any movie..." style={{ fontSize: 13 }} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <div>
          <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 4 }}>Genre</label>
          <select value={filters.genre} onChange={(event) => onChange("genre", event.target.value)} style={{ fontSize: 13 }}>
            {GENRES.map((genre) => <option key={genre} value={genre}>{genre || "All genres"}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 4 }}>Mood</label>
          <select value={filters.mood} onChange={(event) => onChange("mood", event.target.value)} style={{ fontSize: 13 }}>
            {MOODS.map((mood) => <option key={mood} value={mood}>{mood || "All moods"}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 4 }}>Industry</label>
          <select value={filters.industry} onChange={(event) => onChange("industry", event.target.value)} style={{ fontSize: 13 }}>
            {INDUSTRIES.map((industry) => <option key={industry} value={industry}>{industry || "All"}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 4 }}>Sort by</label>
          <select value={filters.sortBy} onChange={(event) => onChange("sortBy", event.target.value)} style={{ fontSize: 13 }}>
            {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <div>
          <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 4 }}>Year from</label>
          <input type="number" value={filters.yearMin} placeholder="1900" onChange={(event) => onChange("yearMin", event.target.value)} style={{ fontSize: 13 }} />
        </div>
        <div>
          <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 4 }}>Year to</label>
          <input type="number" value={filters.yearMax} placeholder="2026" onChange={(event) => onChange("yearMax", event.target.value)} style={{ fontSize: 13 }} />
        </div>
      </div>

      <div>
        <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 6 }}>
          Min rating: <strong>{Number(filters.minRating).toFixed(1)}</strong>
        </label>
        <input type="range" min="0" max="10" step="0.5" value={filters.minRating} onChange={(event) => onChange("minRating", Number.parseFloat(event.target.value))} />
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--color-text-secondary)" }}>
          <span>0</span>
          <span>5</span>
          <span>10</span>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <input type="checkbox" id="sortDesc" checked={filters.sortDesc} onChange={(event) => onChange("sortDesc", event.target.checked)} style={{ width: 14, height: 14 }} />
        <label htmlFor="sortDesc" style={{ fontSize: 13, color: "var(--color-text-primary)", cursor: "pointer" }}>Descending order</label>
      </div>

      <button onClick={onSearch} disabled={loading} style={{ width: "100%", padding: "12px 0", fontSize: 14, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1 }}>
        {loading ? "Searching..." : "Play Recommendations"}
      </button>
    </div>
  );
}

function AuthScreen({ form, onChange, onLogin, onSignup, isSignup, onToggleMode, loading, error }) {
  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "3rem 0 5rem" }}>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.2fr) minmax(320px, 0.8fr)", gap: "1.5rem", alignItems: "stretch" }}>
        <div style={{
          borderRadius: 34,
          padding: "2rem",
          minHeight: 520,
          background: "linear-gradient(90deg, rgba(6,6,6,0.96) 0%, rgba(6,6,6,0.68) 46%, rgba(6,6,6,0.24) 100%), radial-gradient(circle at 78% 28%, rgba(229,9,20,0.42), transparent 18%), linear-gradient(135deg, rgba(22,22,22,0.98), rgba(126,9,18,0.78))",
          border: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "0 28px 56px rgba(0,0,0,0.32)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18 }}>
              <div style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                background: "linear-gradient(180deg, #FF2A36, #A40610)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontWeight: 800,
                fontSize: 22,
                boxShadow: "0 14px 24px rgba(229,9,20,0.28)",
              }}>
                N
              </div>
              <div>
                <p style={{ margin: "0 0 2px", color: "#E50914", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.22em" }}>Full Stack Demo</p>
                <h1 style={{ margin: 0, fontSize: 24, color: "#fff" }}>Movie Recommender Platform</h1>
              </div>
            </div>
            <h2 style={{ margin: "0 0 12px", fontSize: "clamp(2.4rem, 5vw, 4.2rem)", lineHeight: 0.95, color: "#fff", maxWidth: 560 }}>
              {isSignup ? "Create your account to get started." : "Login, explore, and manage the catalog in one place."}
            </h2>
            <p style={{ margin: 0, maxWidth: 540, color: "rgba(255,255,255,0.76)", fontSize: 15, lineHeight: 1.7 }}>
              The frontend is now connected to a real local API, complete with authenticated user browsing and an admin workspace for user management and catalog insights.
            </p>
          </div>

          <div style={{ display: "grid", gap: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
              <div style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 22, padding: "1rem" }}>
                <p style={{ margin: "0 0 6px", fontSize: 11, color: "#E50914", textTransform: "uppercase", letterSpacing: "0.14em" }}>Demo User</p>
                <p style={{ margin: "0 0 6px", fontSize: 15, color: "#fff", fontWeight: 600 }}>user@movie.local</p>
                <p style={{ margin: 0, fontSize: 12, color: "var(--color-text-secondary)" }}>Password: `user123`</p>
              </div>
              <div style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 22, padding: "1rem" }}>
                <p style={{ margin: "0 0 6px", fontSize: 11, color: "#E50914", textTransform: "uppercase", letterSpacing: "0.14em" }}>Demo Admin</p>
                <p style={{ margin: "0 0 6px", fontSize: 15, color: "#fff", fontWeight: 600 }}>admin@movie.local</p>
                <p style={{ margin: 0, fontSize: 12, color: "var(--color-text-secondary)" }}>Password: `admin123`</p>
              </div>
            </div>
          </div>
        </div>

        <div style={{
          background: "linear-gradient(180deg, rgba(28,28,28,0.95), rgba(16,16,16,0.95))",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 28,
          padding: "1.5rem",
          boxShadow: "0 22px 42px rgba(0,0,0,0.26)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}>
          <p style={{ margin: "0 0 8px", fontSize: 11, color: "#E50914", textTransform: "uppercase", letterSpacing: "0.18em" }}>{isSignup ? "Sign Up" : "Sign In"}</p>
          <h3 style={{ margin: "0 0 10px", fontSize: 28, color: "var(--color-text-primary)" }}>{isSignup ? "Create Account" : "Welcome back"}</h3>
          <p style={{ margin: "0 0 20px", color: "var(--color-text-secondary)", lineHeight: 1.6 }}>
            {isSignup ? "Fill in your details to create a new account." : "Choose either the user flow or the admin dashboard with the demo accounts."}
          </p>

          <div style={{ display: "grid", gap: 12 }}>
            {isSignup && (
              <div>
                <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 4 }}>Full Name</label>
                <input value={form.name} onChange={(event) => onChange("name", event.target.value)} placeholder="Enter your name" />
              </div>
            )}
            <div>
              <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 4 }}>Email</label>
              <input value={form.email} onChange={(event) => onChange("email", event.target.value)} placeholder="you@example.com" />
            </div>
            <div>
              <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 4 }}>Password</label>
              <input type="password" value={form.password} onChange={(event) => onChange("password", event.target.value)} placeholder="Enter password" />
            </div>
            {error && (
              <div style={{ padding: "10px 12px", borderRadius: 14, background: "rgba(229,9,20,0.12)", border: "1px solid rgba(229,9,20,0.25)", color: "#FFD6D8", fontSize: 13 }}>
                {error}
              </div>
            )}
            <button onClick={isSignup ? onSignup : onLogin} disabled={loading} style={{ padding: "12px 0", fontSize: 14, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1 }}>
              {loading ? (isSignup ? "Creating..." : "Signing in...") : (isSignup ? "Create Account" : "Enter Platform")}
            </button>
            
            <p onClick={onToggleMode} style={{ cursor: "pointer", textAlign: "center", fontSize: 13, color: "var(--color-text-secondary)", marginTop: 8 }}>
              {isSignup ? "Already have an account? Login" : "New user? Sign up"}
            </p>

            {!isSignup && (
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button onClick={() => { onChange("email", "user@movie.local"); onChange("password", "user123"); }} style={{ flex: 1, background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.12)", boxShadow: "none", fontSize: 12, padding: "10px 12px" }}>
                  Use Demo User
                </button>
                <button onClick={() => { onChange("email", "admin@movie.local"); onChange("password", "admin123"); }} style={{ flex: 1, background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.12)", boxShadow: "none", fontSize: 12, padding: "10px 12px" }}>
                  Use Demo Admin
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function AppShell({ user, subtitle, onLogout, children }) {
  return (
    <div style={{ padding: "1.5rem 0 3rem", maxWidth: 1280, margin: "0 auto" }}>
      <div style={{ marginBottom: "1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            background: "linear-gradient(180deg, #FF2A36, #A40610)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
            fontWeight: 800,
            fontSize: 20,
            boxShadow: "0 14px 24px rgba(229,9,20,0.28)",
          }}>
            N
          </div>
          <div>
            <p style={{ margin: "0 0 2px", color: "#E50914", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.22em" }}>{subtitle}</p>
            <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: "var(--color-text-primary)" }}>Movie Recommender</h1>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", padding: "10px 14px", borderRadius: 999 }}>
            <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>{user.name} · {user.role}</span>
          </div>
          <button onClick={onLogout} style={{ padding: "10px 14px", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
            Sign Out
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}

function FeaturedHero({ movie, stats, title, subtitle, rightPanel }) {
  const moodStyle = MOOD_COLORS[movie?.mood] || MOOD_COLORS.General;
  return (
    <div style={{
      marginBottom: "1.5rem",
      borderRadius: 34,
      overflow: "hidden",
      border: "1px solid rgba(255,255,255,0.08)",
      boxShadow: "0 30px 60px rgba(0,0,0,0.36)",
      background: `linear-gradient(90deg, rgba(6,6,6,0.96) 0%, rgba(6,6,6,0.7) 45%, rgba(6,6,6,0.28) 100%), radial-gradient(circle at 76% 34%, rgba(229,9,20,0.34), transparent 18%), ${moodStyle.poster}`,
    }}>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.2fr) minmax(280px, 0.8fr)", gap: "1.5rem", padding: "2rem", alignItems: "stretch" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 18 }}>
          <div>
            <p style={{ margin: "0 0 10px", fontSize: 12, fontWeight: 700, color: "#fff", letterSpacing: "0.18em", textTransform: "uppercase" }}>{title}</p>
            <h2 style={{ margin: "0 0 10px", fontSize: "clamp(2rem, 4vw, 4rem)", lineHeight: 0.95, color: "#fff", maxWidth: 520 }}>{movie?.title || "No featured title yet"}</h2>
            <p style={{ margin: "0 0 16px", fontSize: 15, color: "rgba(255,255,255,0.76)", maxWidth: 560, lineHeight: 1.6 }}>{subtitle}</p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <span style={{ padding: "7px 12px", borderRadius: 999, background: "rgba(255,255,255,0.12)", color: "#fff", border: "1px solid rgba(255,255,255,0.12)", fontSize: 12, fontWeight: 600 }}>
                {movie?.genres || "Catalog connected"}
              </span>
              <span style={{ padding: "7px 12px", borderRadius: 999, background: "rgba(229,9,20,0.18)", color: "#fff", border: "1px solid rgba(229,9,20,0.35)", fontSize: 12, fontWeight: 600 }}>
                {movie?.mood || "General"} energy
              </span>
            </div>
          </div>

          {stats && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 10 }}>
              <StatCard label="Total movies" value={`${stats.totalMovies ?? 0}`} color="#FFFFFF" />
              <StatCard label="Hollywood" value={`${stats.byIndustry?.Hollywood ?? 0}`} color="#8FC7FF" />
              <StatCard label="Bollywood" value={`${stats.byIndustry?.Bollywood ?? 0}`} color="#FFBD59" />
              <StatCard label="Avg rating" value={stats.averageRating ?? 0} color="#E50914" />
            </div>
          )}
        </div>
        {rightPanel}
      </div>
    </div>
  );
}

function UserDashboard({
  user,
  summary,
  filters,
  results,
  loadingMovies,
  error,
  userLists,
  onFilterChange,
  onSearch,
  onPageChange,
  onToggleFavorite,
  onToggleWatchLater,
  onLogout,
}) {
  const featuredMovie = results?.movies?.[0] || summary?.featuredMovie || null;
  const featuredPoster = featuredMovie?.posterUrl || "";
  const moodEntries = Object.entries(summary?.byMood || {}).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const favoriteIds = new Set((user?.favorites || []).map(Number));
  const watchLaterIds = new Set((user?.watchLater || []).map(Number));

  return (
    <AppShell user={user} subtitle="User Dashboard" onLogout={onLogout}>
      <FeaturedHero
        movie={featuredMovie}
        stats={summary}
        title="Now Streaming"
        subtitle="Your frontend is now using a real API instead of mock data. Search the full local movie catalog, filter by mood or industry, and browse the same dataset through an authenticated user flow."
        rightPanel={
          <div style={{ justifySelf: "end", width: "min(100%, 360px)", display: "grid", gap: 12 }}>
            <div style={{
              background: "linear-gradient(180deg, rgba(15,15,15,0.74), rgba(15,15,15,0.88))",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 26,
              padding: "1rem",
              backdropFilter: "blur(8px)",
              boxShadow: "0 22px 40px rgba(0,0,0,0.28)",
            }}>
            <div style={{ borderRadius: 20, overflow: "hidden", aspectRatio: "2 / 3", background: featuredPoster ? "#080808" : (MOOD_COLORS[featuredMovie?.mood] || MOOD_COLORS.General).poster, border: "1px solid rgba(255,255,255,0.08)", marginBottom: 12 }}>
              <PosterImage movie={featuredMovie || { title: "Movie Recommender", mood: "General", industry: "Hollywood", genres: "Movie", year: new Date().getFullYear() }} alt={`${featuredMovie?.title || "Featured"} poster`} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            </div>
              <p style={{ margin: "0 0 4px", fontSize: 12, color: "var(--color-text-secondary)", textTransform: "uppercase", letterSpacing: "0.14em" }}>Featured Poster</p>
              <p style={{ margin: 0, fontSize: 14, color: "var(--color-text-primary)", fontWeight: 600 }}>{featuredMovie?.title || "Top recommendation"}</p>
            </div>

            <div style={{
              background: "linear-gradient(180deg, rgba(15,15,15,0.74), rgba(15,15,15,0.88))",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 26,
              padding: "1.1rem",
              backdropFilter: "blur(8px)",
            }}>
              <p style={{ margin: "0 0 12px", fontSize: 12, color: "var(--color-text-secondary)", textTransform: "uppercase", letterSpacing: "0.14em" }}>Mood Mix</p>
              <div style={{ display: "grid", gap: 10 }}>
                {moodEntries.map(([mood, count]) => (
                  <div key={mood} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 10, alignItems: "center", background: "rgba(255,255,255,0.04)", borderRadius: 18, padding: "10px 12px", border: "1px solid rgba(255,255,255,0.06)" }}>
                    <div>
                      <p style={{ margin: "0 0 3px", fontSize: 13, fontWeight: 600, color: "var(--color-text-primary)" }}>{mood}</p>
                      <p style={{ margin: 0, fontSize: 11, color: "var(--color-text-secondary)" }}>{count} titles in catalog</p>
                    </div>
                    <MoodBadge mood={mood} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        }
      />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
        <MovieShelf
          title="Favorites"
          subtitle="Quick access to the titles you love most."
          movies={userLists.favorites}
          emptyText="Nothing in favorites yet. Tap Add to Favorites on any movie card."
        />
        <MovieShelf
          title="Watch Later"
          subtitle="A personal queue for your next movie night."
          movies={userLists.watchLater}
          emptyText="Your watch later list is empty. Save a title to come back to it."
        />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(220px, 280px) minmax(0, 1fr)", gap: "1rem", alignItems: "start" }}>
        <FilterPanel filters={filters} onChange={onFilterChange} onSearch={onSearch} loading={loadingMovies} />

        <div>
          <div style={{
            background: "linear-gradient(180deg, rgba(24,24,24,0.92), rgba(15,15,15,0.92))",
            border: "1px solid var(--color-border-tertiary)",
            borderRadius: "var(--border-radius-md)",
            padding: "0.9rem 1rem",
            marginBottom: "1rem",
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
            boxShadow: "0 18px 34px rgba(0,0,0,0.22)",
          }}>
            <span style={{ fontSize: 12, color: "var(--color-text-secondary)", letterSpacing: "0.08em", textTransform: "uppercase" }}>Connected API</span>
            <span style={{ fontSize: 12, color: "var(--color-text-primary)" }}>/api/movies</span>
            <span style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>Results are now coming from the backend catalog and auth session.</span>
          </div>

          {results && (
            <div style={{ marginBottom: "0.95rem", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <div>
                <p style={{ margin: "0 0 4px", fontSize: 11, color: "#E50914", textTransform: "uppercase", letterSpacing: "0.16em" }}>Curated Row</p>
                <p style={{ margin: 0, fontSize: 15, color: "var(--color-text-primary)", fontWeight: 600 }}>
                  {results.totalMatches} title{results.totalMatches !== 1 ? "s" : ""} ready to stream
                </p>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => onPageChange(Math.max(1, results.currentPage - 1))} disabled={results.currentPage <= 1} style={{ fontSize: 12, padding: "10px 14px", opacity: results.currentPage <= 1 ? 0.4 : 1, background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.12)", boxShadow: "none" }}>
                  ← Prev
                </button>
                <button onClick={() => onPageChange(Math.min(results.totalPages, results.currentPage + 1))} disabled={results.currentPage >= results.totalPages} style={{ fontSize: 12, padding: "10px 14px", opacity: results.currentPage >= results.totalPages ? 0.4 : 1, background: "linear-gradient(135deg, #E50914, #B20710)", border: "1px solid rgba(255,255,255,0.1)", boxShadow: "none" }}>
                  Next →
                </button>
              </div>
            </div>
          )}

          {error && (
            <div style={{ padding: "10px 12px", borderRadius: 14, background: "rgba(229,9,20,0.12)", border: "1px solid rgba(229,9,20,0.25)", color: "#FFD6D8", fontSize: 13, marginBottom: 14 }}>
              {error}
            </div>
          )}

          {loadingMovies ? (
            <div style={{ textAlign: "center", padding: "3rem 0", color: "var(--color-text-secondary)", fontSize: 14 }}>Loading your next row...</div>
          ) : results && results.movies.length === 0 ? (
            <div style={{ textAlign: "center", padding: "3rem 1rem", background: "linear-gradient(180deg, rgba(25,25,25,0.92), rgba(14,14,14,0.94))", borderRadius: "var(--border-radius-lg)", border: "1px solid var(--color-border-tertiary)" }}>
              <p style={{ margin: "0 0 8px", fontSize: 15, color: "var(--color-text-primary)" }}>No movies found</p>
              <p style={{ margin: 0, fontSize: 13, color: "var(--color-text-secondary)" }}>Try adjusting your filters or lowering the minimum rating.</p>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "1rem" }}>
              {(results?.movies || []).map((movie, index) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  index={((results.currentPage - 1) * results.pageSize) + index}
                  isFavorite={favoriteIds.has(Number(movie.id))}
                  isWatchLater={watchLaterIds.has(Number(movie.id))}
                  onToggleFavorite={onToggleFavorite}
                  onToggleWatchLater={onToggleWatchLater}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

function AdminDashboard({ user, data, users, creatingUser, createForm, onCreateFormChange, onCreateUser, onLogout, error }) {
  const topMovie = data?.topRated?.[0] || null;

  return (
    <AppShell user={user} subtitle="Admin Dashboard" onLogout={onLogout}>
      <FeaturedHero
        movie={topMovie}
        stats={data?.movieStats}
        title="Admin Control Room"
        subtitle="Manage demo users, review platform activity, and monitor how the movie catalog is being served through the new backend API."
        rightPanel={
          <div style={{ justifySelf: "end", width: "min(100%, 360px)", display: "grid", gap: 12 }}>
            <StatCard label="Total users" value={data?.userStats?.totalUsers ?? 0} color="#FFFFFF" />
            <StatCard label="Admins" value={data?.userStats?.adminUsers ?? 0} color="#E50914" />
            <StatCard label="Standard users" value={data?.userStats?.standardUsers ?? 0} color="#8FC7FF" />
            <StatCard label="Active sessions" value={data?.userStats?.activeSessions ?? 0} color="#FFBD59" />
          </div>
        }
      />

      <div style={{ display: "grid", gridTemplateColumns: "minmax(320px, 360px) minmax(0, 1fr)", gap: "1rem", alignItems: "start" }}>
        <div style={{ display: "grid", gap: "1rem" }}>
          <div style={{
            background: "linear-gradient(180deg, rgba(28,28,28,0.95), rgba(16,16,16,0.95))",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 26,
            padding: "1.25rem",
            boxShadow: "0 22px 42px rgba(0,0,0,0.26)",
          }}>
            <p style={{ margin: "0 0 8px", fontSize: 11, color: "#E50914", textTransform: "uppercase", letterSpacing: "0.18em" }}>Create User</p>
            <h3 style={{ margin: "0 0 12px", fontSize: 24, color: "var(--color-text-primary)" }}>Provision a new account</h3>
            <div style={{ display: "grid", gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 4 }}>Name</label>
                <input value={createForm.name} onChange={(event) => onCreateFormChange("name", event.target.value)} placeholder="Taylor Admin" />
              </div>
              <div>
                <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 4 }}>Email</label>
                <input value={createForm.email} onChange={(event) => onCreateFormChange("email", event.target.value)} placeholder="taylor@movie.local" />
              </div>
              <div>
                <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 4 }}>Password</label>
                <input type="password" value={createForm.password} onChange={(event) => onCreateFormChange("password", event.target.value)} placeholder="Choose a password" />
              </div>
              <div>
                <label style={{ fontSize: 12, color: "var(--color-text-secondary)", display: "block", marginBottom: 4 }}>Role</label>
                <select value={createForm.role} onChange={(event) => onCreateFormChange("role", event.target.value)}>
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <button onClick={onCreateUser} disabled={creatingUser} style={{ padding: "12px 0", fontSize: 14, fontWeight: 700, cursor: creatingUser ? "not-allowed" : "pointer", opacity: creatingUser ? 0.7 : 1 }}>
                {creatingUser ? "Creating..." : "Create Account"}
              </button>
            </div>
          </div>

          <div style={{
            background: "linear-gradient(180deg, rgba(28,28,28,0.95), rgba(16,16,16,0.95))",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 26,
            padding: "1.25rem",
          }}>
            <p style={{ margin: "0 0 12px", fontSize: 11, color: "#E50914", textTransform: "uppercase", letterSpacing: "0.18em" }}>Recent Activity</p>
            <div style={{ display: "grid", gap: 10 }}>
              {(data?.recentActivity || []).map((activity) => (
                <div key={activity.id} style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 18, padding: "10px 12px" }}>
                  <p style={{ margin: "0 0 4px", fontSize: 13, color: "var(--color-text-primary)", fontWeight: 600 }}>{activity.description}</p>
                  <p style={{ margin: 0, fontSize: 11, color: "var(--color-text-secondary)" }}>{new Date(activity.at).toLocaleString()}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gap: "1rem" }}>
          {error && (
            <div style={{ padding: "10px 12px", borderRadius: 14, background: "rgba(229,9,20,0.12)", border: "1px solid rgba(229,9,20,0.25)", color: "#FFD6D8", fontSize: 13 }}>
              {error}
            </div>
          )}

          <div style={{
            background: "linear-gradient(180deg, rgba(24,24,24,0.92), rgba(15,15,15,0.92))",
            border: "1px solid var(--color-border-tertiary)",
            borderRadius: "var(--border-radius-md)",
            padding: "1rem 1.1rem",
            boxShadow: "0 18px 34px rgba(0,0,0,0.22)",
          }}>
            <p style={{ margin: "0 0 10px", fontSize: 11, color: "#E50914", textTransform: "uppercase", letterSpacing: "0.16em" }}>Accounts</p>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    {["Name", "Email", "Role", "Created", "Last Login"].map((heading) => (
                      <th key={heading} style={{ textAlign: "left", fontSize: 12, color: "var(--color-text-secondary)", fontWeight: 600, padding: "0 0 10px" }}>{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map((account) => (
                    <tr key={account.id} style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                      <td style={{ padding: "12px 0", fontSize: 13, color: "var(--color-text-primary)", fontWeight: 600 }}>{account.name}</td>
                      <td style={{ padding: "12px 0", fontSize: 13, color: "var(--color-text-secondary)" }}>{account.email}</td>
                      <td style={{ padding: "12px 0", fontSize: 13, color: account.role === "admin" ? "#E50914" : "#8FC7FF", fontWeight: 600 }}>{account.role}</td>
                      <td style={{ padding: "12px 0", fontSize: 12, color: "var(--color-text-secondary)" }}>{new Date(account.createdAt).toLocaleDateString()}</td>
                      <td style={{ padding: "12px 0", fontSize: 12, color: "var(--color-text-secondary)" }}>{account.lastLoginAt ? new Date(account.lastLoginAt).toLocaleString() : "Never"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <p style={{ margin: "0 0 12px", fontSize: 11, color: "#E50914", textTransform: "uppercase", letterSpacing: "0.16em" }}>Top Rated Catalog Picks</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "1rem" }}>
              {(data?.topRated || []).map((movie, index) => (
                <MovieCard key={movie.id} movie={movie} index={index} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default function MovieRecommender() {
  const [token, setToken] = useState(() => window.localStorage.getItem(TOKEN_KEY) || "");
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [isSignup, setIsSignup] = useState(false);

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [summary, setSummary] = useState(null);
  const [results, setResults] = useState(null);
  const [loadingMovies, setLoadingMovies] = useState(false);
  const [dashboardError, setDashboardError] = useState("");
  const [userLists, setUserLists] = useState({ favorites: [], watchLater: [] });

  const [adminData, setAdminData] = useState(null);
  const [adminUsers, setAdminUsers] = useState([]);
  const [createForm, setCreateForm] = useState({ name: "", email: "", password: "", role: "user" });
  const [creatingUser, setCreatingUser] = useState(false);

  async function restoreSession(activeToken) {
    if (!activeToken) {
      setAuthLoading(false);
      setUser(null);
      return;
    }

    try {
      const data = await apiRequest("/api/auth/session", { token: activeToken });
      setUser(data.user);
      setAuthError("");
    } catch (error) {
      window.localStorage.removeItem(TOKEN_KEY);
      setToken("");
      setUser(null);
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
    }
  }

  async function loadUserData(activeToken, activeFilters = DEFAULT_FILTERS) {
    setLoadingMovies(true);
    setDashboardError("");
    try {
      const [summaryData, moviesData, listsData] = await Promise.all([
        apiRequest("/api/dashboard/summary", { token: activeToken }),
        apiRequest(`/api/movies?${toQueryString(activeFilters)}`, { token: activeToken }),
        apiRequest("/api/user/lists", { token: activeToken }),
      ]);
      setSummary(summaryData.movieStats);
      setResults(moviesData);
      setUserLists(listsData);
    } catch (error) {
      setDashboardError(error.message);
    } finally {
      setLoadingMovies(false);
    }
  }

  async function loadAdminData(activeToken) {
    setDashboardError("");
    try {
      const [dashboardData, usersData] = await Promise.all([
        apiRequest("/api/admin/dashboard", { token: activeToken }),
        apiRequest("/api/admin/users", { token: activeToken }),
      ]);
      setAdminData(dashboardData);
      setAdminUsers(usersData.users);
    } catch (error) {
      setDashboardError(error.message);
    }
  }

  useEffect(() => {
    restoreSession(token);
  }, [token]);

  useEffect(() => {
    if (!user || !token) {
      return;
    }

    if (user.role === "admin") {
      loadAdminData(token);
      return;
    }

    loadUserData(token, filters);
  }, [user, token]);

  async function handleSignup() {
    setAuthLoading(true);
    setAuthError("");
    try {
      await apiRequest("/api/auth/signup", {
        method: "POST",
        body: authForm,
      });
      // After signup, switch to login mode and pre-fill email
      setIsSignup(false);
      setAuthError("Account created! Please log in.");
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogin() {
    setAuthLoading(true);
    setAuthError("");
    try {
      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: { email: authForm.email, password: authForm.password },
      });
      window.localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setUser(data.user);
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    try {
      if (token) {
        await apiRequest("/api/auth/logout", {
          method: "POST",
          token,
        });
      }
    } catch {
      // Ignore logout network failures and clear local session anyway.
    }

    window.localStorage.removeItem(TOKEN_KEY);
    setToken("");
    setUser(null);
    setSummary(null);
    setResults(null);
    setAdminData(null);
    setAdminUsers([]);
    setUserLists({ favorites: [], watchLater: [] });
    setDashboardError("");
    setFilters(DEFAULT_FILTERS);
    setAuthLoading(false);
  }

  function handleAuthFormChange(key, value) {
    setAuthForm((current) => ({ ...current, [key]: value }));
  }

  function handleToggleMode() {
    setIsSignup((prev) => !prev);
    setAuthError("");
  }

  function handleFilterChange(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  async function searchMovies(nextFilters = filters) {
    if (!token) {
      return;
    }

    setLoadingMovies(true);
    setDashboardError("");
    try {
      const result = await apiRequest(`/api/movies?${toQueryString(nextFilters)}`, { token });
      setResults(result);
      setFilters(nextFilters);
    } catch (error) {
      setDashboardError(error.message);
    } finally {
      setLoadingMovies(false);
    }
  }

  async function handleSearch() {
    await searchMovies({ ...filters, page: 1 });
  }

  async function handlePageChange(nextPage) {
    await searchMovies({ ...filters, page: nextPage });
  }

  async function toggleUserList(endpoint, movie, currentlyEnabled) {
    if (!token) {
      return;
    }

    setDashboardError("");
    try {
      const data = await apiRequest(endpoint, {
        method: "POST",
        token,
        body: {
          movieId: movie.id,
          enabled: !currentlyEnabled,
        },
      });
      setUser(data.user);
      setUserLists(data.lists);
    } catch (error) {
      setDashboardError(error.message);
    }
  }

  async function handleToggleFavorite(movie) {
    const currentlyEnabled = (user?.favorites || []).includes(movie.id);
    await toggleUserList("/api/user/favorites", movie, currentlyEnabled);
  }

  async function handleToggleWatchLater(movie) {
    const currentlyEnabled = (user?.watchLater || []).includes(movie.id);
    await toggleUserList("/api/user/watch-later", movie, currentlyEnabled);
  }

  function handleCreateFormChange(key, value) {
    setCreateForm((current) => ({ ...current, [key]: value }));
  }

  async function handleCreateUser() {
    setCreatingUser(true);
    setDashboardError("");
    try {
      await apiRequest("/api/admin/users", {
        method: "POST",
        token,
        body: createForm,
      });
      setCreateForm({ name: "", email: "", password: "", role: "user" });
      await loadAdminData(token);
    } catch (error) {
      setDashboardError(error.message);
    } finally {
      setCreatingUser(false);
    }
  }

  if (authLoading && !user) {
    return (
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "5rem 0", textAlign: "center", color: "var(--color-text-secondary)" }}>
        Loading platform...
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        form={authForm}
        onChange={handleAuthFormChange}
        onLogin={handleLogin}
        onSignup={handleSignup}
        isSignup={isSignup}
        onToggleMode={handleToggleMode}
        loading={authLoading}
        error={authError}
      />
    );
  }

  if (user.role === "admin") {
    return (
      <AdminDashboard
        user={user}
        data={adminData}
        users={adminUsers}
        creatingUser={creatingUser}
        createForm={createForm}
        onCreateFormChange={handleCreateFormChange}
        onCreateUser={handleCreateUser}
        onLogout={handleLogout}
        error={dashboardError}
      />
    );
  }

  return (
    <UserDashboard
      user={user}
      summary={summary}
      filters={filters}
      results={results}
      loadingMovies={loadingMovies}
      error={dashboardError}
      userLists={userLists}
      onFilterChange={handleFilterChange}
      onSearch={handleSearch}
      onPageChange={handlePageChange}
      onToggleFavorite={handleToggleFavorite}
      onToggleWatchLater={handleToggleWatchLater}
      onLogout={handleLogout}
    />
  );
}
