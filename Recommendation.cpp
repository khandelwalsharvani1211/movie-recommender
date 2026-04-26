#include "Recommendation.h"
#include <fstream>
#include <iostream>
#include <algorithm>
#include <cctype>
#include <iomanip>
#include <map>

// ── helpers ─────────────────────────────────────────────────
std::string RecommendationEngine::toLower(const std::string& s) {
    std::string r = s;
    std::transform(r.begin(), r.end(), r.begin(), ::tolower);
    return r;
}

// ── constructor ─────────────────────────────────────────────
RecommendationEngine::RecommendationEngine(const MovieDatabase& db)
    : db_(db) {}

// ════════════════════════════════════════════════════════════
//  matchesFilter  –  single-movie predicate
// ════════════════════════════════════════════════════════════
bool RecommendationEngine::matchesFilter(const Movie& m,
                                         const FilterCriteria& f) {
    if (!f.query.empty()) {
        const std::string query = toLower(f.query);
        const bool matchesQuery =
            toLower(m.title).find(query) != std::string::npos ||
            toLower(m.overview).find(query) != std::string::npos;
        if (!matchesQuery) return false;
    }

    // Genre
    if (!f.genre.empty() && !m.hasGenre(f.genre)) return false;

    // Mood
    if (!f.mood.empty() &&
        toLower(m.mood) != toLower(f.mood)) return false;

    // Industry
    if (!f.industry.empty() &&
        toLower(m.industry) != toLower(f.industry)) return false;

    // Year range
    if (m.year < f.yearMin || m.year > f.yearMax) return false;

    // Rating
    if (m.rating < f.minRating) return false;

    // Title must be non-empty
    if (m.title.empty()) return false;

    return true;
}

// ════════════════════════════════════════════════════════════
//  getFilteredMovies  –  filter + sort + paginate
// ════════════════════════════════════════════════════════════
PageResult RecommendationEngine::getFilteredMovies(
        const FilterCriteria& criteria) const {

    // 1. Collect matching indices (avoid copying whole Movie objects)
    std::vector<const Movie*> matched;
    matched.reserve(1024);
    for (const auto& m : db_.movies)
        if (matchesFilter(m, criteria))
            matched.push_back(&m);

    // 2. Sort
    auto sortKey = toLower(criteria.sortBy);
    if (sortKey == "rating") {
        std::sort(matched.begin(), matched.end(),
            [&](const Movie* a, const Movie* b) {
                return criteria.sortDesc ? a->rating > b->rating
                                        : a->rating < b->rating;
            });
    } else if (sortKey == "year") {
        std::sort(matched.begin(), matched.end(),
            [&](const Movie* a, const Movie* b) {
                return criteria.sortDesc ? a->year > b->year
                                        : a->year < b->year;
            });
    } else if (sortKey == "popularity") {
        std::sort(matched.begin(), matched.end(),
            [&](const Movie* a, const Movie* b) {
                return criteria.sortDesc ? a->popularity > b->popularity
                                        : a->popularity < b->popularity;
            });
    } else if (sortKey == "title") {
        std::sort(matched.begin(), matched.end(),
            [&](const Movie* a, const Movie* b) {
                return criteria.sortDesc ? a->title > b->title
                                        : a->title < b->title;
            });
    } else {
        // Default: rating desc
        std::sort(matched.begin(), matched.end(),
            [](const Movie* a, const Movie* b) {
                return a->rating > b->rating;
            });
    }

    // 3. Pagination
    int total     = (int)matched.size();
    int ps        = std::max(1, criteria.pageSize);
    int totalPages= std::max(1, (total + ps - 1) / ps);
    int page      = std::max(1, std::min(criteria.page, totalPages));
    int startIdx  = (page - 1) * ps;
    int endIdx    = std::min(startIdx + ps, total);

    PageResult result;
    result.totalMatches = total;
    result.totalPages   = totalPages;
    result.currentPage  = page;
    result.pageSize     = ps;

    for (int i = startIdx; i < endIdx; ++i)
        result.movies.push_back(*matched[i]);

    return result;
}

// ════════════════════════════════════════════════════════════
//  writeJSON  –  output.json
// ════════════════════════════════════════════════════════════
bool RecommendationEngine::writeJSON(const PageResult& result,
                                      const std::string& path) const {
    std::ofstream out(path);
    if (!out.is_open()) {
        std::cerr << "[ERROR] Cannot write JSON to: " << path << "\n";
        return false;
    }

    out << "{\n";
    out << "  \"page\": "         << result.currentPage  << ",\n";
    out << "  \"currentPage\": "  << result.currentPage  << ",\n";
    out << "  \"totalPages\": "   << result.totalPages   << ",\n";
    out << "  \"totalMatches\": " << result.totalMatches << ",\n";
    out << "  \"pageSize\": "     << result.pageSize     << ",\n";
    out << "  \"movies\": [\n";

    for (size_t i = 0; i < result.movies.size(); ++i) {
        out << "    " << result.movies[i].toJSON();
        if (i + 1 < result.movies.size()) out << ",";
        out << "\n";
    }

    out << "  ]\n}\n";
    out.close();
    std::cout << "[INFO] Results written to: " << path << "\n";
    return true;
}

// ════════════════════════════════════════════════════════════
//  printResults  –  console display
// ════════════════════════════════════════════════════════════
void RecommendationEngine::printResults(const PageResult& result) const {
    std::cout << "\n";
    std::cout << "══════════════════════════════════════════════════════\n";
    std::cout << "  Results  –  Page " << result.currentPage
              << " / " << result.totalPages
              << "  (" << result.totalMatches << " total matches)\n";
    std::cout << "══════════════════════════════════════════════════════\n";

    if (result.movies.empty()) {
        std::cout << "  No movies found matching the given filters.\n";
    }

    for (size_t i = 0; i < result.movies.size(); ++i) {
        const auto& m = result.movies[i];
        int no = (result.currentPage - 1) * result.pageSize + (int)i + 1;
        std::cout << "\n  [" << no << "] " << m.title
                  << " (" << m.year << ")\n";
        std::cout << "       Genre    : " << m.genresAsString() << "\n";
        std::cout << "       Mood     : " << m.mood             << "\n";
        std::cout << "       Industry : " << m.industry         << "\n";
        std::cout << "       Rating   : " << std::fixed
                  << std::setprecision(1) << m.rating           << " / 10\n";
        if (!m.overview.empty()) {
            std::string ov = m.overview.substr(
                0, std::min((int)m.overview.size(), 120));
            std::cout << "       Overview : " << ov << "...\n";
        }
    }
    std::cout << "\n══════════════════════════════════════════════════════\n\n";
}

// ════════════════════════════════════════════════════════════
//  printStats  –  quick database summary
// ════════════════════════════════════════════════════════════
void RecommendationEngine::printStats() const {
    int bollywood = 0, hollywood = 0;
    std::map<std::string, int> moodCount, genreCount;

    for (const auto& m : db_.movies) {
        if (m.industry == "Bollywood") ++bollywood; else ++hollywood;
        ++moodCount[m.mood];
        for (const auto& g : m.genres) ++genreCount[g];
    }

    std::cout << "\n╔══════════════ DATABASE STATS ══════════════╗\n";
    std::cout << "  Total Movies : " << db_.movies.size() << "\n";
    std::cout << "  Bollywood    : " << bollywood << "\n";
    std::cout << "  Hollywood    : " << hollywood << "\n";
    std::cout << "  Moods:\n";
    for (const auto& p : moodCount)
        std::cout << "    " << p.first << ": " << p.second << "\n";
    std::cout << "╚════════════════════════════════════════════╝\n\n";
}
