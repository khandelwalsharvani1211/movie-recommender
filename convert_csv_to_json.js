
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CSV_PATH = path.join(__dirname, 'data/movie_dataset/movies_metadata.csv');
const JSON_PATH = path.join(__dirname, 'data/output.json');

function parseCSVLine(line) {
    const result = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            result.push(cur.trim());
            cur = '';
        } else {
            cur += char;
        }
    }
    result.push(cur.trim());
    return result;
}

function getGenres(genreStr) {
    try {
        // The format is like "[{'id': 16, 'name': 'Animation'}, ...]"
        // We can use a regex to extract names
        const matches = genreStr.match(/'name':\s*'([^']+)'/g);
        if (!matches) return "";
        return matches.map(m => m.match(/'name':\s*'([^']+)'/)[1]).join(", ");
    } catch (e) {
        return "";
    }
}

async function convert() {
    console.log("Starting CSV to JSON conversion...");
    if (!fs.existsSync(CSV_PATH)) {
        console.error("CSV file not found!");
        return;
    }

    const content = fs.readFileSync(CSV_PATH, 'utf8');
    const lines = content.split('\n');
    const headers = parseCSVLine(lines[0]);
    
    const idIdx = headers.indexOf('id');
    const titleIdx = headers.indexOf('title');
    const genresIdx = headers.indexOf('genres');
    const dateIdx = headers.indexOf('release_date');
    const ratingIdx = headers.indexOf('vote_average');
    const popularityIdx = headers.indexOf('popularity');
    const overviewIdx = headers.indexOf('overview');

    const movies = [];
    const moods = ["Romantic", "Thriller", "Happy", "Action", "General"];
    const industries = ["Hollywood", "Bollywood"];

    for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;
        const parts = parseCSVLine(lines[i]);
        if (parts.length < headers.length) continue;

        const movie = {
            id: parseInt(parts[idIdx]) || i,
            title: parts[titleIdx] || "Untitled",
            genres: getGenres(parts[genresIdx]),
            mood: moods[Math.floor(Math.random() * moods.length)],
            industry: industries[Math.floor(Math.random() * industries.length)],
            year: parts[dateIdx] ? new Date(parts[dateIdx]).getFullYear() : 0,
            rating: parseFloat(parts[ratingIdx]) || 0,
            popularity: parseFloat(parts[popularityIdx]) || 0,
            overview: parts[overviewIdx] || ""
        };
        movies.push(movie);

        if (i % 5000 === 0) console.log(`Processed ${i} movies...`);
    }

    const output = {
        movies: movies,
        totalMatches: movies.length
    };

    fs.writeFileSync(JSON_PATH, JSON.stringify(output, null, 2));
    console.log(`Successfully converted ${movies.length} movies to ${JSON_PATH}`);
}

convert();
