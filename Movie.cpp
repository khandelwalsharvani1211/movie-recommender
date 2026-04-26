#include "Movie.h"
#include <algorithm>
#include <sstream>
#include <cctype>

// ── helpers ─────────────────────────────────────────────────
static std::string toLower(const std::string& s) {
    std::string r = s;
    std::transform(r.begin(), r.end(), r.begin(), ::tolower);
    return r;
}

static bool containsToken(const std::vector<std::string>& kws,
                          const std::string& token) {
    for (const auto& k : kws)
        if (toLower(k).find(token) != std::string::npos) return true;
    return false;
}

// ── Movie ────────────────────────────────────────────────────
Movie::Movie()
    : id(0), year(0), rating(0.0), popularity(0.0) {}

std::string Movie::genresAsString() const {
    std::string out;
    for (size_t i = 0; i < genres.size(); ++i) {
        if (i) out += ", ";
        out += genres[i];
    }
    return out;
}

bool Movie::hasGenre(const std::string& g) const {
    std::string gl = toLower(g);
    for (const auto& genre : genres)
        if (toLower(genre) == gl) return true;
    return false;
}

void Movie::assignIndustry() {
    industry = (originalLanguage == "hi") ? "Bollywood" : "Hollywood";
}

void Movie::assignMood(const std::vector<std::string>& keywords) {
    // priority order: Thriller > Romantic > Happy > Action > General
    if (containsToken(keywords, "crime")   ||
        containsToken(keywords, "murder")  ||
        containsToken(keywords, "thriller")||
        containsToken(keywords, "mystery")) { mood = "Thriller"; return; }

    if (containsToken(keywords, "romance") ||
        containsToken(keywords, "love")    ||
        containsToken(keywords, "romantic")) { mood = "Romantic"; return; }

    if (containsToken(keywords, "comedy")  ||
        containsToken(keywords, "funny")   ||
        containsToken(keywords, "humor")   ||
        containsToken(keywords, "laugh"))   { mood = "Happy"; return; }

    if (containsToken(keywords, "war")     ||
        containsToken(keywords, "fight")   ||
        containsToken(keywords, "action")  ||
        containsToken(keywords, "battle")  ||
        containsToken(keywords, "hero"))    { mood = "Action"; return; }

    mood = "General";
}

// ── JSON ─────────────────────────────────────────────────────
static std::string escapeJSON(const std::string& s) {
    std::string out;
    out.reserve(s.size());
    for (char c : s) {
        switch (c) {
            case '"':  out += "\\\""; break;
            case '\\': out += "\\\\"; break;
            case '\n': out += "\\n";  break;
            case '\r': out += "\\r";  break;
            case '\t': out += "\\t";  break;
            default:
                // TMDB dataset overviews often contain invalid ASCII control characters (e.g. backspace)
                // These MUST be stripped out, otherwise JSON.parse() crashes the web server
                if (static_cast<unsigned char>(c) < 0x20) {
                    out += ' '; 
                } else {
                    out += c;
                }
                break;
        }
    }
    return out;
}

std::string Movie::toJSON() const {
    std::string fullPosterUrl = "";
    if (!posterPath.empty()) {
        fullPosterUrl = "https://image.tmdb.org/t/p/w500" + posterPath;
    }

    std::ostringstream oss;
    oss << "{"
        << "\"id\":"         << id                             << ","
        << "\"title\":\""    << escapeJSON(title)              << "\","
        << "\"genres\":\""   << escapeJSON(genresAsString())   << "\","
        << "\"mood\":\""     << escapeJSON(mood)               << "\","
        << "\"industry\":\"" << escapeJSON(industry)           << "\","
        << "\"year\":"       << year                           << ","
        << "\"rating\":"     << rating                         << ","
        << "\"popularity\":" << popularity                     << ","
        << "\"overview\":\"" << escapeJSON(overview.substr(0, std::min((int)overview.size(), 200))) << "\","
        << "\"overview\":\"" << escapeJSON(overview)           << "\","
        << "\"posterUrl\":\""<< escapeJSON(fullPosterUrl)      << "\""
        << "}";
    return oss.str();
}
