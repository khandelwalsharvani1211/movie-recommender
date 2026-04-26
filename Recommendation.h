#pragma once
#include "Movie.h"
#include "Database.h"
#include <string>
#include <vector>

// ============================================================
//  FilterCriteria  –  all optional filter parameters
// ============================================================
struct FilterCriteria {
    std::string query;      // title / overview text search
    std::string genre;      // e.g. "Action"    (empty = any)
    std::string mood;       // e.g. "Romantic"  (empty = any)
    std::string industry;   // "Bollywood" | "Hollywood" | "" = any
    int         yearMin  = 0;
    int         yearMax  = 9999;
    double      minRating = 0.0;
    int         page      = 1;          // 1-based
    int         pageSize  = 20;
    std::string sortBy;    // "rating" | "year" | "popularity" | "title"
    bool        sortDesc  = true;
};

// ============================================================
//  PageResult  –  paginated output
// ============================================================
struct PageResult {
    std::vector<Movie> movies;
    int currentPage;
    int pageSize;
    int totalPages;
    int totalMatches;
};

// ============================================================
//  RecommendationEngine
// ============================================================
class RecommendationEngine {
public:
    explicit RecommendationEngine(const MovieDatabase& db);

    // Main filter + paginate function
    PageResult getFilteredMovies(const FilterCriteria& criteria) const;

    // Write results to a JSON file
    bool writeJSON(const PageResult& result, const std::string& outputPath) const;

    // Print results to console
    void printResults(const PageResult& result) const;

    // Summary stats
    void printStats() const;

private:
    const MovieDatabase& db_;

    static bool matchesFilter(const Movie& m, const FilterCriteria& f);
    static std::string toLower(const std::string& s);
};
