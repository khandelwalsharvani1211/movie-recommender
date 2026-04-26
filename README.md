# 🎬 Movie Recommendation System

C++ OOP backend + React frontend for the TMDB ~45 000-movie dataset.

---

## Project structure

```
/project
  /cpp-backend
    main.cpp              ← entry point, interactive CLI
    Movie.h / Movie.cpp   ← Movie entity
    Database.h / Database.cpp  ← CSV loader & preprocessor
    Recommendation.h / Recommendation.cpp  ← filter + pagination engine
  /frontend
    MovieRecommender.jsx  ← React UI (drop into any React app)
  /data
    /movie_dataset        ← place your CSV files here
      movies_metadata.csv
      keywords.csv
      ratings.csv         (optional)
    output.json           ← written by the C++ app
  CMakeLists.txt
  README.md
```

---

## Dataset setup

Download from Kaggle "The Movies Dataset":
- `movies_metadata.csv`
- `keywords.csv`
- `ratings.csv`  *(optional — large file, ~700 MB)*

Place them in `data/movie_dataset/`.

---

## Compile (g++ / clang++)

```bash
cd cpp-backend

g++ -std=c++17 -O2 \
    main.cpp Movie.cpp Database.cpp Recommendation.cpp \
    -o movie_recommender
```

Or with CMake:

```bash
cmake -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build
```

---

## Run

```bash
# From inside cpp-backend/ (default dataset path: ../data/movie_dataset)
./movie_recommender

# Custom paths
./movie_recommender /path/to/movie_dataset /path/to/output.json
```

### Interactive CLI

```
╔════════════════════════════════════════════════════════╗
║        🎬  Movie Recommendation System  🎬             ║
║             C++ OOP  |  TMDB Dataset                  ║
╚════════════════════════════════════════════════════════╝

[STEP 1] Loading movies_metadata.csv …
[INFO] Loaded 45466 movies from …
[STEP 2] Loading keywords.csv …
[INFO] Keyword map built for 46419 movies
…

  ┌──── MENU ────────────────────────────────┐
  │  1. Search / Filter movies               │
  │  2. Browse by page (same filters)        │
  │  3. Show database stats                  │
  │  0. Exit                                 │
  └──────────────────────────────────────────┘
```

---

## Filter options

| Filter | Values |
|--------|--------|
| Genre | Action, Comedy, Drama, Horror, Romance, Thriller, Science Fiction, … |
| Mood | Romantic, Thriller, Happy, Action, General |
| Industry | Bollywood, Hollywood |
| Year from / to | any integer |
| Min rating | 0.0 – 10.0 |
| Sort by | rating, year, popularity, title |
| Direction | asc / desc |
| Page | 1, 2, 3, … (20 movies per page) |

---

## Output JSON format

`data/output.json`:

```json
{
  "page": 1,
  "totalPages": 127,
  "totalMatches": 2532,
  "pageSize": 20,
  "movies": [
    {
      "id": 238,
      "title": "The Godfather",
      "genres": "Crime, Drama",
      "mood": "Thriller",
      "industry": "Hollywood",
      "year": 1972,
      "rating": 8.7,
      "popularity": 41.1,
      "overview": "Spanning the years 1945 to 1955, a chronicle..."
    }
  ]
}
```

---

## C++ class overview

### `Movie`
| Member | Type | Description |
|--------|------|-------------|
| `id` | `int` | TMDB movie ID |
| `title` | `string` | Movie title |
| `genres` | `vector<string>` | Genre list |
| `mood` | `string` | Derived from keywords |
| `industry` | `string` | Bollywood / Hollywood |
| `year` | `int` | Release year |
| `rating` | `double` | Vote average (blended with user ratings) |

### `MovieDatabase`
| Method | Description |
|--------|-------------|
| `loadMovies(path)` | Parse `movies_metadata.csv` |
| `mergeKeywords(path)` | Parse `keywords.csv`, build keyword map |
| `mergeRatings(path)` | Parse `ratings.csv`, accumulate user ratings |
| `preprocess()` | Assign mood & blend ratings for all movies |

### `RecommendationEngine`
| Method | Description |
|--------|-------------|
| `getFilteredMovies(criteria)` | Filter, sort, paginate → `PageResult` |
| `writeJSON(result, path)` | Write results to JSON file |
| `printResults(result)` | Console display |
| `printStats()` | Database summary |

---

## Mood mapping

| Keywords | Mood |
|----------|------|
| crime, murder, thriller, mystery | Thriller |
| romance, love, romantic | Romantic |
| comedy, funny, humor, laugh | Happy |
| war, fight, action, battle, hero | Action |
| *(anything else)* | General |

---

## Industry mapping

| `original_language` | Industry |
|---------------------|----------|
| `hi` | Bollywood |
| anything else | Hollywood |

---

## React frontend

Drop `frontend/MovieRecommender.jsx` into any React + Tailwind project:

```jsx
import MovieRecommender from "./MovieRecommender";
export default function App() { return <MovieRecommender />; }
```

The UI includes:
- Filter panel (genre, mood, industry, year range, rating slider, sort)
- Paginated movie cards with mood badges and star ratings
- C++ output path configuration
- Integration instructions

To load live C++ results, replace the `MOCK_MOVIES` constant with a `fetch("your-server/output.json")` call.
