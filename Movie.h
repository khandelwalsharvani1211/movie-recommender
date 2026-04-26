#pragma once
#include <string>
#include <vector>

// ============================================================
//  Movie  –  single movie entity
// ============================================================
class Movie {
public:
    int         id;
    std::string title;
    std::vector<std::string> genres;
    std::string mood;
    std::string industry;   // "Bollywood" | "Hollywood"
    int         year;
    double      rating;
    double      popularity;
    std::string overview;
    std::string posterPath;
    std::string originalLanguage;

    Movie();

    // Helpers
    std::string genresAsString()  const;
    bool        hasGenre(const std::string& g) const;
    void        assignIndustry();          // uses originalLanguage
    void        assignMood(const std::vector<std::string>& keywords);

    // JSON serialisation (one object, no trailing comma)
    std::string toJSON() const;
};
