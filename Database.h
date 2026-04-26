#pragma once
#include "Movie.h"
#include <string>
#include <vector>
#include <unordered_map>

// ============================================================
//  MovieDatabase  –  loads & preprocesses the full dataset
// ============================================================
class MovieDatabase {
public:
    std::vector<Movie> movies;

    // ── public API ──────────────────────────────────────────
    bool loadMovies   (const std::string& metadataPath);
    bool mergeKeywords(const std::string& keywordsPath);
    bool mergeRatings (const std::string& ratingsPath);   // optional
    void preprocess   ();

    size_t size() const { return movies.size(); }

private:
    // keyword map: movie_id → list of keyword strings
    std::unordered_map<int, std::vector<std::string>> keywordMap;
    // ratings accumulator: movie_id → {sum, count}
    std::unordered_map<int, std::pair<double,int>>    ratingsMap;

    // ── CSV helpers ─────────────────────────────────────────
    // Parse one CSV line respecting quoted fields
    static std::vector<std::string> parseLine(const std::string& line);

    // Extract a list of "name" values from a JSON-like TMDB array string
    // e.g.  [{'id':28,'name':'Action'},{'id':12,'name':'Adventure'}]
    static std::vector<std::string> extractNames(const std::string& field);

    // Extract keyword strings from TMDB keywords JSON array
    static std::vector<std::string> extractKeywords(const std::string& field);

    // Trim whitespace / surrounding quotes
    static std::string trim(const std::string& s);
    static std::string stripQuotes(const std::string& s);
};
