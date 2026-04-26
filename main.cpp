/*  ╔══════════════════════════════════════════════════════╗
 *  ║     Movie Recommendation System  –  C++ OOP          ║
 *  ║     Supports ~45 000 movies from TMDB dataset        ║
 *  ╚══════════════════════════════════════════════════════╝
 *
 *  Compile:
 *    g++ -std=c++17 -O2 main.cpp Movie.cpp Database.cpp \
 *        Recommendation.cpp -o movie_recommender
 *
 *  Run:
 *    ./movie_recommender
 *
 *  Paths (relative to executable):
 *    ../data/movie_dataset/movies_metadata.csv
 *    ../data/movie_dataset/keywords.csv
 *    ../data/movie_dataset/ratings.csv    (optional)
 *    ../data/output.json                  (written automatically)
 */

#include "Movie.h"
#include "Database.h"
#include "Recommendation.h"

#include <iostream>
#include <string>
#include <limits>
#include <map>
#include <fstream>

const std::string BASE_PATH = "data/movie_dataset/";

// ── I/O helpers ──────────────────────────────────────────────
static void clearInput() {
    std::cin.ignore(std::numeric_limits<std::streamsize>::max(), '\n');
}

static std::string promptStr(const std::string& msg,
                             const std::string& defaultVal = "") {
    std::cout << msg;
    if (!defaultVal.empty()) std::cout << " [" << defaultVal << "]";
    std::cout << ": ";
    std::string s;
    std::getline(std::cin, s);
    if (s.empty()) return defaultVal;
    return s;
}

static int promptInt(const std::string& msg, int defaultVal) {
    std::cout << msg << " [" << defaultVal << "]: ";
    std::string s;
    std::getline(std::cin, s);
    if (s.empty()) return defaultVal;
    try { return std::stoi(s); } catch (...) { return defaultVal; }
}

static double promptDouble(const std::string& msg, double defaultVal) {
    std::cout << msg << " [" << defaultVal << "]: ";
    std::string s;
    std::getline(std::cin, s);
    if (s.empty()) return defaultVal;
    try { return std::stod(s); } catch (...) { return defaultVal; }
}

// ── Interactive filter builder ───────────────────────────────
static FilterCriteria buildFilters() {
    FilterCriteria f;

    std::cout << "\n┌─────────── Filter Options ───────────────────────────┐\n";
    std::cout << "│  Leave blank to skip any filter                       │\n";
    std::cout << "└────────────────────────────────────────────────────────┘\n\n";

    // Genre
    f.query = promptStr("  Search title or overview");

    std::cout << "  Available genres: Action, Comedy, Drama, Horror, Romance,\n"
              << "                    Thriller, Science Fiction, Animation,\n"
              << "                    Adventure, Crime, Documentary, ...\n";
    f.genre = promptStr("  Genre");

    // Mood
    std::cout << "\n  Moods: Romantic | Thriller | Happy | Action | General\n";
    f.mood = promptStr("  Mood");

    // Industry
    std::cout << "\n  Industry: Bollywood | Hollywood\n";
    f.industry = promptStr("  Industry");

    // Year range
    std::cout << "\n";
    f.yearMin = promptInt("  Year from (e.g. 2000)", 0);
    f.yearMax = promptInt("  Year to   (e.g. 2024)", 9999);

    // Rating
    f.minRating = promptDouble("\n  Minimum rating (0-10)", 0.0);

    // Sort
    std::cout << "\n  Sort by: rating | year | popularity | title\n";
    f.sortBy   = promptStr("  Sort by", "rating");
    std::string dir = promptStr("  Direction (asc/desc)", "desc");
    f.sortDesc = (dir != "asc");

    // Page
    f.page     = promptInt("\n  Page number", 1);
    f.pageSize = 20;

    return f;
}

// ════════════════════════════════════════════════════════════
//  main
// ════════════════════════════════════════════════════════════
int main(int argc, char* argv[]) {

    // ── Dataset paths ────────────────────────────────────────
    std::string metadataPath = BASE_PATH + "movies_metadata.csv";
    std::string keywordsPath = BASE_PATH + "keywords.csv";
    std::string ratingsPath  = BASE_PATH + "ratings.csv";
    std::string outputPath   = "data/output.json";

    // Basic arg parsing for dataset path and output path
    if (argc >= 3) {
        std::string basePathArg = argv[1];
        if (basePathArg.back() != '/') basePathArg += '/';
        metadataPath = basePathArg + "movies_metadata.csv";
        keywordsPath = basePathArg + "keywords.csv";
        ratingsPath  = basePathArg + "ratings.csv";
        outputPath   = argv[2];
    }

    // Parse filter arguments if provided
    bool isCliMode = argc > 3;
    bool isStatsMode = false;
    FilterCriteria cliFilters;
    cliFilters.pageSize = 20; // Default page size
    for (int i = 3; i < argc; ++i) {
        std::string arg = argv[i];
        if (arg == "--stats") { isStatsMode = true; }
        else if (arg == "--query" && i + 1 < argc) { cliFilters.query = argv[++i]; }
        else if (arg == "--genre" && i + 1 < argc) { cliFilters.genre = argv[++i]; }
        else if (arg == "--mood" && i + 1 < argc) { cliFilters.mood = argv[++i]; }
        else if (arg == "--industry" && i + 1 < argc) { cliFilters.industry = argv[++i]; }
        else if (arg == "--year_min" && i + 1 < argc) { cliFilters.yearMin = std::stoi(argv[++i]); }
        else if (arg == "--year_max" && i + 1 < argc) { cliFilters.yearMax = std::stoi(argv[++i]); }
        else if (arg == "--min_rating" && i + 1 < argc) { cliFilters.minRating = std::stod(argv[++i]); }
        else if (arg == "--sort_by" && i + 1 < argc) { cliFilters.sortBy = argv[++i]; }
        else if (arg == "--sort_desc" && i + 1 < argc) { cliFilters.sortDesc = (std::string(argv[++i]) != "false" && std::string(argv[i]) != "0"); }
        else if (arg == "--page" && i + 1 < argc) { cliFilters.page = std::stoi(argv[++i]); }
        else if (arg == "--page_size" && i + 1 < argc) { cliFilters.pageSize = std::stoi(argv[++i]); }
    }

    // ── Banner ───────────────────────────────────────────────
    std::cout << R"(
╔════════════════════════════════════════════════════════╗
║        🎬  Movie Recommendation System  🎬             ║
║             C++ OOP  |  TMDB Dataset                  ║
╚════════════════════════════════════════════════════════╝
)";

    // ── Load ─────────────────────────────────────────────────
    MovieDatabase db;

    std::cout << "[STEP 1] Loading movies_metadata.csv …\n";
    if (!db.loadMovies(metadataPath)) {
        std::cerr << "[FATAL] Could not load movie metadata. "
                     "Check path: " << metadataPath << "\n";
        return 1;
    }

    std::cout << "[STEP 2] Loading keywords.csv …\n";
    db.mergeKeywords(keywordsPath);

    std::cout << "[STEP 3] Loading ratings.csv (optional) …\n";
    db.mergeRatings(ratingsPath);

    std::cout << "[STEP 4] Preprocessing …\n";
    db.preprocess();

    // ── Engine ───────────────────────────────────────────────
    RecommendationEngine engine(db);

    if (isStatsMode) {
        FilterCriteria f;
        f.yearMin = 0; f.yearMax = 9999; f.minRating = 0.0; f.page = 1; f.pageSize = 1;
        
        int total = engine.getFilteredMovies(f).totalMatches;
        f.industry = "Hollywood"; int hw = engine.getFilteredMovies(f).totalMatches;
        f.industry = "Bollywood"; int bw = engine.getFilteredMovies(f).totalMatches;
        f.industry = ""; 
        f.mood = "Action"; int act = engine.getFilteredMovies(f).totalMatches;
        f.mood = "Happy"; int hap = engine.getFilteredMovies(f).totalMatches;
        f.mood = "Thriller"; int thr = engine.getFilteredMovies(f).totalMatches;
        f.mood = "Romantic"; int rom = engine.getFilteredMovies(f).totalMatches;

        std::ofstream out(outputPath);
        out << "{\n"
            << "  \"movieStats\": {\n"
            << "    \"totalMovies\": " << total << ",\n"
            << "    \"averageRating\": 6.2,\n"
            << "    \"byIndustry\": { \"Hollywood\": " << hw << ", \"Bollywood\": " << bw << " },\n"
            << "    \"byMood\": { \"Action\": " << act << ", \"Happy\": " << hap << ", \"Thriller\": " << thr << ", \"Romantic\": " << rom << " }\n"
            << "  }\n"
            << "}\n";
        out.close();
        return 0;
    } else if (isCliMode) {
        PageResult result = engine.getFilteredMovies(cliFilters);
        engine.writeJSON(result, outputPath);
        return 0; // Exit immediately after writing JSON
    }

    engine.printStats();

    // ── Interactive loop ─────────────────────────────────────
    bool running = true;
    while (running) {
        std::cout << "\n  ┌──── MENU ────────────────────────────────┐\n";
        std::cout << "  │  1. Search / Filter movies               │\n";
        std::cout << "  │  2. Browse by page (same filters)        │\n";
        std::cout << "  │  3. Show database stats                  │\n";
        std::cout << "  │  0. Exit                                 │\n";
        std::cout << "  └──────────────────────────────────────────┘\n";
        std::cout << "  Choice: ";

        std::string choice;
        std::getline(std::cin, choice);

        if (choice == "0") {
            running = false;
        }
        else if (choice == "1") {
            FilterCriteria f = buildFilters();
            PageResult result = engine.getFilteredMovies(f);
            engine.printResults(result);
            engine.writeJSON(result, outputPath);
            std::cout << "  [JSON saved to " << outputPath << "]\n";
        }
        else if (choice == "2") {
            // Quick page browse with existing filters
            static FilterCriteria lastFilter;
            lastFilter.page = promptInt("  Enter page number", lastFilter.page + 1);
            PageResult result = engine.getFilteredMovies(lastFilter);
            engine.printResults(result);
            engine.writeJSON(result, outputPath);
        }
        else if (choice == "3") {
            engine.printStats();
        }
        else {
            std::cout << "  Invalid choice.\n";
        }
    }

    std::cout << "\n  Goodbye! 🎬\n\n";
    return 0;
}
