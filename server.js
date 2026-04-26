import express from 'express';
import fs from 'fs';
import path from 'path';
import cors from 'cors';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors()); // Allows frontend to request data from this server
app.use(express.json()); // Allow parsing JSON POST bodies

// --- Memory Cache for Movie Data ---
let movieData = { movies: [] };
const MOVIE_DATA_PATH = path.join(__dirname, 'data/output.json');
const USERS_FILE_PATH = path.join(__dirname, 'data/users.json');

// Normalize helper for case-insensitive search
const normalize = (str) => String(str || "").toLowerCase();

function loadMoviesIntoMemory() {
    try {
        if (fs.existsSync(MOVIE_DATA_PATH)) {
            const raw = fs.readFileSync(MOVIE_DATA_PATH, 'utf8');
            const sanitized = raw.replace(/[\x00-\x1F]/g, ""); // Strip invalid JSON control chars
            const parsed = JSON.parse(sanitized);
            // Support both { movies: [] } and raw array formats
            movieData = { 
                movies: Array.isArray(parsed) ? parsed : (Array.isArray(parsed.movies) ? parsed.movies : []) 
            };
            console.log(`[INFO] Loaded ${movieData.movies.length} movies into memory.`);
        } else {
            console.error(`[ERROR] Movie data file not found at ${MOVIE_DATA_PATH}`);
        }
    } catch (error) {
        console.error(`[ERROR] Failed to load movie data: ${error.message}`);
    }
}

// Initial load
loadMoviesIntoMemory();

// --- File-based User Persistence ---
function initUsersFile() {
    if (!fs.existsSync(USERS_FILE_PATH)) {
        fs.writeFileSync(USERS_FILE_PATH, JSON.stringify({ users: [] }, null, 2));
    }
}
initUsersFile();

function readUsers() {
    try {
        const data = fs.readFileSync(USERS_FILE_PATH, 'utf8');
        const parsed = JSON.parse(data);
        return Array.isArray(parsed.users) ? parsed.users : [];
    } catch (error) {
        console.error("Error reading users file:", error);
        return [];
    }
}

function writeUsers(users) {
    try {
        fs.writeFileSync(USERS_FILE_PATH, JSON.stringify({ users }, null, 2));
    } catch (error) {
        console.error("Error writing users file:", error);
    }
}

function getUserFromToken(req) {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (!token) return null;
    const users = readUsers();
    return users.find(u => u.email === token);
}

function requireAdmin(req, res) {
    const user = getUserFromToken(req);
    if (!user) {
        res.status(401).json({ error: "Unauthorized" });
        return null;
    }
    if (user.role !== 'admin') {
        res.status(403).json({ error: "Admin access required" });
        return null;
    }
    return user;
}

function calculateMovieStats() {
    const movies = movieData.movies || [];
    const stats = {
        totalMovies: movies.length,
        byIndustry: {},
        byMood: {},
        averageRating: 0
    };

    let totalRating = 0;
    movies.forEach(m => {
        // Industry stats
        const industry = m.industry || 'Unknown';
        stats.byIndustry[industry] = (stats.byIndustry[industry] || 0) + 1;

        // Mood stats
        const mood = m.mood || 'General';
        stats.byMood[mood] = (stats.byMood[mood] || 0) + 1;

        // Rating
        totalRating += Number(m.rating || 0);
    });

    if (movies.length > 0) {
        stats.averageRating = Number((totalRating / movies.length).toFixed(1));
    }

    return { movieStats: stats };
}

function toggleMovieInList(user, listName, movieId, enabled) {
    const users = readUsers();
    const userIndex = users.findIndex(u => u.id === user.id);
    if (userIndex === -1) return;

    const dbUser = users[userIndex];
    if (!dbUser[listName]) dbUser[listName] = [];

    let movie = movieData.movies.find(m => String(m.id) === String(movieId)) || { id: movieId, title: "Saved Movie", industry: "Local" };

    if (enabled) {
        if (!dbUser[listName].find(m => String(m.id) === String(movieId))) {
            dbUser[listName].push(movie);
        }
    } else {
        dbUser[listName] = dbUser[listName].filter(m => String(m.id) !== String(movieId));
    }

    writeUsers(users);
    return dbUser;
}

// --- Auth Routes ---
app.post('/api/auth/signup', (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
        return res.status(400).json({ error: "Name, email, and password are required." });
    }

    const users = readUsers();
    if (users.length >= 15) {
        return res.status(403).json({ error: "User limit reached" });
    }

    if (users.some(u => u.email === email)) {
        return res.status(409).json({ error: "Email already exists" });
    }

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);

    const newUser = {
        id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
        name,
        email,
        passwordHash,
        role: 'user',
        favorites: [],
        watchLater: [],
        createdAt: new Date().toISOString()
    };

    users.push(newUser);
    writeUsers(users);

    const { passwordHash: _, ...userWithoutPassword } = newUser;
    res.json({ success: true, user: userWithoutPassword });
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    const users = readUsers();
    const user = users.find(u => u.email === email);

    if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
        return res.status(401).json({ error: "Invalid credentials" });
    }

    const { passwordHash: _, ...userWithoutPassword } = user;
    res.json({ token: user.email, user: userWithoutPassword });
});

app.get('/api/auth/session', (req, res) => {
    const user = getUserFromToken(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    const { passwordHash: _, ...userWithoutPassword } = user;
    res.json({ user: userWithoutPassword });
});

app.post('/api/auth/logout', (req, res) => res.json({ success: true }));

// --- User Dashboard Routes ---
app.get('/api/dashboard/summary', (req, res) => {
    const stats = calculateMovieStats();
    res.json(stats);
});

app.get('/api/user/lists', (req, res) => {
    const user = getUserFromToken(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    res.json({
        favorites: user.favorites || [],
        watchLater: user.watchLater || []
    });
});

app.post('/api/user/favorites', (req, res) => {
    const user = getUserFromToken(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    const updatedUser = toggleMovieInList(user, 'favorites', req.body.movieId, req.body.enabled);
    const { passwordHash: _, ...userWithoutPassword } = updatedUser;
    res.json({ 
        user: userWithoutPassword, 
        lists: { 
            favorites: updatedUser.favorites || [], 
            watchLater: updatedUser.watchLater || [] 
        } 
    });
});

app.post('/api/user/watch-later', (req, res) => {
    const user = getUserFromToken(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    const updatedUser = toggleMovieInList(user, 'watchLater', req.body.movieId, req.body.enabled);
    const { passwordHash: _, ...userWithoutPassword } = updatedUser;
    res.json({ 
        user: userWithoutPassword, 
        lists: { 
            favorites: updatedUser.favorites || [], 
            watchLater: updatedUser.watchLater || [] 
        } 
    });
});

// --- Admin Routes ---
app.get('/api/admin/dashboard', (req, res) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;

    const stats = calculateMovieStats();
    const users = readUsers();
    const topRated = [...movieData.movies]
        .sort((a, b) => (b.rating || 0) - (a.rating || 0))
        .slice(0, 6);

    res.json({
        userStats: { 
            totalUsers: users.length, 
            adminUsers: users.filter(u => u.role === 'admin').length, 
            standardUsers: users.filter(u => u.role === 'user').length, 
            activeSessions: 1 
        },
        recentActivity: [{ id: 1, description: `${admin.name} viewed dashboard`, at: new Date().toISOString() }],
        movieStats: stats.movieStats,
        topRated,
        statsError: null,
    });
});

app.get('/api/admin/users', (req, res) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const users = readUsers().map(({ passwordHash: _, ...u }) => u);
    res.json({ users });
});

app.post('/api/admin/users', (req, res) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;

    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
        return res.status(400).json({ error: "Name, email, password, and role are required." });
    }

    const users = readUsers();
    if (users.length >= 15) {
        return res.status(403).json({ error: "User limit reached" });
    }

    if (users.some((user) => user.email === email)) {
        return res.status(409).json({ error: "A user with that email already exists." });
    }

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);

    const newUser = { 
        id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(), 
        name, 
        email, 
        passwordHash, 
        role, 
        favorites: [], 
        watchLater: [], 
        createdAt: new Date().toISOString() 
    };
    
    users.push(newUser);
    writeUsers(users);
    res.json({ success: true });
});

app.get('/api/movies', (req, res) => {
    const { 
        query = '',
        genre = '', 
        mood = '',
        industry = '',
        yearMin = 0,
        yearMax = 9999,
        minRating = 0, 
        sortBy = 'rating',
        sortDesc = 'true',
        page = 1,
        pageSize = 20,
    } = req.query;

    let filtered = [...(movieData.movies || [])];

    // Filtering
    if (query && query.trim()) {
        const q = normalize(query);
        filtered = filtered.filter(m => 
            normalize(m.title).includes(q) || 
            normalize(m.overview).includes(q)
        );
    }
    if (genre && genre !== 'All genres' && genre.trim() !== "") {
        const g = normalize(genre);
        filtered = filtered.filter(m => normalize(m.genres).includes(g));
    }
    if (mood && mood !== 'All moods' && mood.trim() !== "") {
        const m = normalize(mood);
        filtered = filtered.filter(mMovie => normalize(mMovie.mood).includes(m));
    }
    if (industry && industry.trim() !== "") {
        const ind = normalize(industry);
        filtered = filtered.filter(m => normalize(m.industry).includes(ind));
    }
    if (yearMin && parseInt(yearMin) > 0) {
        filtered = filtered.filter(m => (m.year || 0) >= parseInt(yearMin));
    }
    if (yearMax && parseInt(yearMax) < 9999) {
        filtered = filtered.filter(m => (m.year || 0) <= parseInt(yearMax));
    }
    if (minRating && parseFloat(minRating) > 0) {
        filtered = filtered.filter(m => (m.rating || 0) >= parseFloat(minRating));
    }

    // 2. Sorting logic
    filtered.sort((a, b) => {
        let valA = a[sortBy];
        let valB = b[sortBy];

        if (sortBy === 'title') {
            valA = normalize(valA);
            valB = normalize(valB);
            if (valA < valB) return sortDesc === 'true' ? 1 : -1;
            if (valA > valB) return sortDesc === 'true' ? -1 : 1;
            return 0;
        } else {
            valA = Number(valA || 0);
            valB = Number(valB || 0);
            return sortDesc === 'true' ? valB - valA : valA - valB;
        }
    });

    // 3. Pagination logic (applied after filtering)
    const p = parseInt(page) || 1;
    const ps = parseInt(pageSize) || 20;
    const startIndex = (p - 1) * ps;
    const paginated = filtered.slice(startIndex, startIndex + ps);

    // 4. Response format
    res.json({
        movies: paginated,
        total: filtered.length,
        totalMatches: filtered.length,
        totalPages: Math.ceil(filtered.length / ps),
        currentPage: p,
        page: p,
        pageSize: ps
    });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Node Bridge API running on http://localhost:${PORT}`));
