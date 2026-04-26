#include "Database.h"
#include <fstream>
#include <sstream>
#include <iostream>
#include <algorithm>
#include <unordered_set>
#include <cctype>

// ════════════════════════════════════════════════════════════
//  Static helpers
// ════════════════════════════════════════════════════════════

std::string MovieDatabase::trim(const std::string& s) {
    size_t start = s.find_first_not_of(" \t\r\n");
    size_t end   = s.find_last_not_of(" \t\r\n");
    if (start == std::string::npos) return "";
    return s.substr(start, end - start + 1);
}

std::string MovieDatabase::stripQuotes(const std::string& s) {
    std::string t = trim(s);
    if (t.size() >= 2 && t.front() == '"' && t.back() == '"')
        return t.substr(1, t.size() - 2);
    return t;
}

// RFC-4180-style CSV parser (handles quoted fields with embedded commas/newlines)
std::vector<std::string> MovieDatabase::parseLine(const std::string& line) {
    std::vector<std::string> fields;
    std::string cur;
    bool inQuotes = false;
    for (size_t i = 0; i < line.size(); ++i) {
        char c = line[i];
        if (inQuotes) {
            if (c == '"') {
                // doubled quote → literal quote
                if (i + 1 < line.size() && line[i+1] == '"') {
                    cur += '"'; ++i;
                } else {
                    inQuotes = false;
                }
            } else {
                cur += c;
            }
        } else {
            if (c == '"') {
                inQuotes = true;
            } else if (c == ',') {
                fields.push_back(cur);
                cur.clear();
            } else {
                cur += c;
            }
        }
    }
    fields.push_back(cur);
    return fields;
}

// Extract 'name' values from TMDB-style pseudo-JSON array
// e.g. [{'id': 28, 'name': 'Action'}, {'id': 12, 'name': 'Adventure'}]
std::vector<std::string> MovieDatabase::extractNames(const std::string& field) {
    std::vector<std::string> names;
    std::string src = field;
    // Replace single quotes with double so we can search uniformly
    std::replace(src.begin(), src.end(), '\'', '"');

    size_t pos = 0;
    const std::string key = "\"name\": \"";
    while ((pos = src.find(key, pos)) != std::string::npos) {
        pos += key.size();
        size_t end = src.find('"', pos);
        if (end == std::string::npos) break;
        std::string name = src.substr(pos, end - pos);
        if (!name.empty()) names.push_back(trim(name));
        pos = end + 1;
    }
    // Fallback: try without space after colon
    if (names.empty()) {
        const std::string key2 = "\"name\":\"";
        pos = 0;
        while ((pos = src.find(key2, pos)) != std::string::npos) {
            pos += key2.size();
            size_t end = src.find('"', pos);
            if (end == std::string::npos) break;
            std::string name = src.substr(pos, end - pos);
            if (!name.empty()) names.push_back(trim(name));
            pos = end + 1;
        }
    }
    return names;
}

// Extract keyword strings from keywords.csv JSON field
std::vector<std::string> MovieDatabase::extractKeywords(const std::string& field) {
    return extractNames(field);   // same structure
}

// ════════════════════════════════════════════════════════════
//  loadMovies  –  parse movies_metadata.csv
// ════════════════════════════════════════════════════════════
bool MovieDatabase::loadMovies(const std::string& path) {
    std::ifstream file(path);
    if (!file.is_open()) {
        std::cerr << "[ERROR] Cannot open: " << path << "\n";
        return false;
    }

    std::string headerLine;
    std::getline(file, headerLine);
    auto headers = parseLine(headerLine);

    // Map column names → indices
    std::unordered_map<std::string, int> colIdx;
    for (int i = 0; i < (int)headers.size(); ++i)
        colIdx[trim(headers[i])] = i;

    // Required columns
    auto getIdx = [&](const std::string& name) -> int {
        auto it = colIdx.find(name);
        return (it != colIdx.end()) ? it->second : -1;
    };

    int idxId       = getIdx("id");
    int idxTitle    = getIdx("title");
    int idxGenres   = getIdx("genres");
    int idxLang     = getIdx("original_language");
    int idxDate     = getIdx("release_date");
    int idxVote     = getIdx("vote_average");
    int idxPop      = getIdx("popularity");
    int idxOverview = getIdx("overview");
    int idxPoster   = getIdx("poster_path");

    std::unordered_set<int> seenIds;
    std::string line;
    int lineNo = 1;
    int loaded = 0;

    while (std::getline(file, line)) {
        ++lineNo;
        if (line.empty()) continue;

        // Handle multi-line quoted fields by accumulating
        while (std::count(line.begin(), line.end(), '"') % 2 != 0) {
            std::string extra;
            if (!std::getline(file, extra)) break;
            line += "\n" + extra;
        }

        auto fields = parseLine(line);
        int nf = (int)fields.size();

        auto safeGet = [&](int idx) -> std::string {
            return (idx >= 0 && idx < nf) ? fields[idx] : "";
        };

        // Parse id
        std::string idStr = trim(safeGet(idxId));
        if (idStr.empty()) continue;
        int movieId = 0;
        try { movieId = std::stoi(idStr); } catch (...) { continue; }
        if (movieId <= 0) continue;
        if (seenIds.count(movieId)) continue;
        seenIds.insert(movieId);

        Movie m;
        m.id               = movieId;
        m.title            = trim(stripQuotes(safeGet(idxTitle)));
        m.originalLanguage = trim(safeGet(idxLang));
        m.overview         = trim(stripQuotes(safeGet(idxOverview)));
        m.posterPath       = trim(stripQuotes(safeGet(idxPoster)));

        if (m.title.empty()) continue;

        // Genres
        m.genres = extractNames(safeGet(idxGenres));

        // Year from release_date (YYYY-MM-DD)
        std::string dateStr = trim(safeGet(idxDate));
        if (dateStr.size() >= 4) {
            try { m.year = std::stoi(dateStr.substr(0, 4)); } catch (...) {}
        }

        // Rating
        std::string voteStr = trim(safeGet(idxVote));
        if (!voteStr.empty()) {
            try { m.rating = std::stod(voteStr); } catch (...) {}
        }

        // Popularity
        std::string popStr = trim(safeGet(idxPop));
        if (!popStr.empty()) {
            try { m.popularity = std::stod(popStr); } catch (...) {}
        }

        m.assignIndustry();
        m.mood = "General";   // default; overwritten by mergeKeywords

        movies.push_back(std::move(m));
        ++loaded;
    }

    std::cout << "[INFO] Loaded " << loaded << " movies from " << path << "\n";
    return true;
}

// ════════════════════════════════════════════════════════════
//  mergeKeywords  –  parse keywords.csv and build keywordMap
// ════════════════════════════════════════════════════════════
bool MovieDatabase::mergeKeywords(const std::string& path) {
    std::ifstream file(path);
    if (!file.is_open()) {
        std::cerr << "[WARN] Cannot open: " << path << " (skipping keywords)\n";
        return false;
    }

    std::string headerLine;
    std::getline(file, headerLine);   // id,keywords

    std::string line;
    while (std::getline(file, line)) {
        if (line.empty()) continue;
        // Multi-line guard
        while (std::count(line.begin(), line.end(), '"') % 2 != 0) {
            std::string extra;
            if (!std::getline(file, extra)) break;
            line += "\n" + extra;
        }

        auto fields = parseLine(line);
        if (fields.size() < 2) continue;

        int kwId = 0;
        try { kwId = std::stoi(trim(fields[0])); } catch (...) { continue; }
        if (kwId <= 0) continue;

        keywordMap[kwId] = extractKeywords(fields[1]);
    }

    std::cout << "[INFO] Keyword map built for " << keywordMap.size() << " movies\n";
    return true;
}

// ════════════════════════════════════════════════════════════
//  mergeRatings  –  parse ratings.csv (userId,movieId,rating,timestamp)
// ════════════════════════════════════════════════════════════
bool MovieDatabase::mergeRatings(const std::string& path) {
    std::ifstream file(path);
    if (!file.is_open()) {
        std::cerr << "[WARN] Cannot open: " << path << " (skipping user ratings)\n";
        return false;
    }

    std::string headerLine;
    std::getline(file, headerLine);

    std::string line;
    while (std::getline(file, line)) {
        if (line.empty()) continue;
        auto fields = parseLine(line);
        if (fields.size() < 3) continue;
        int mid = 0; double r = 0;
        try { mid = std::stoi(trim(fields[1])); r = std::stod(trim(fields[2])); }
        catch (...) { continue; }
        auto& p = ratingsMap[mid];
        p.first  += r;
        p.second += 1;
    }
    std::cout << "[INFO] User ratings loaded for " << ratingsMap.size() << " movies\n";
    return true;
}

// ════════════════════════════════════════════════════════════
//  preprocess  –  apply keywords & optional user ratings
// ════════════════════════════════════════════════════════════
void MovieDatabase::preprocess() {
    for (auto& m : movies) {
        // Mood from keywords
        auto kit = keywordMap.find(m.id);
        if (kit != keywordMap.end()) {
            m.assignMood(kit->second);
        } else {
            // Fallback: derive mood from genre names
            std::vector<std::string> genreKws;
            for (const auto& g : m.genres) genreKws.push_back(g);
            m.assignMood(genreKws);
        }

        // Blend user ratings if available (weight 30% user, 70% TMDB)
        auto rit = ratingsMap.find(m.id);
        if (rit != ratingsMap.end() && rit->second.second > 0) {
            double userAvg = rit->second.first / rit->second.second;
            m.rating = 0.7 * m.rating + 0.3 * userAvg;
        }
    }
    std::cout << "[INFO] Preprocessing complete. Total movies: " << movies.size() << "\n";
}
