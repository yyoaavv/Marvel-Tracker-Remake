/* tmdb.js: TMDB: posters, the info pop-up, where-to-watch and the 30-day poster cache. */

const TMDB_API_KEY = "768707eae09a474cb47d2dd0de6d559f";

/* TMDB search results are kept on this device for 30 days, so posters don't re-download on every visit */
const TMDB_CACHE_KEY = 'marvelTrackerTmdb2', TMDB_TTL = 30 * 864e5;      // v2: old cache had wrong show matches (Daredevil -> Born Again)
try { localStorage.removeItem('marvelTrackerTmdb'); } catch (e) {}

let tmdbCache = (() => {
    try {
        const c = JSON.parse(localStorage.getItem(TMDB_CACHE_KEY) || '{}'), now = Date.now(), out = {};
        Object.entries(c).forEach(([k, v]) => { if (v && now - (v._t || 0) < TMDB_TTL) out[k] = v; });
        return out;
    } catch (e) { return {}; }
})();

let _tmdbSaveTimer = 0;

function tmdbRemember(title, r) {
    if (!r) return null;
    const slim = { id: r.id, media_type: r.media_type, title: r.title, name: r.name, poster_path: r.poster_path || null, release_date: r.release_date, first_air_date: r.first_air_date, _t: Date.now() };
    tmdbCache[title] = slim;
    clearTimeout(_tmdbSaveTimer);
    _tmdbSaveTimer = setTimeout(() => { try { localStorage.setItem(TMDB_CACHE_KEY, JSON.stringify(tmdbCache)); } catch (e) {} }, 800);
    return slim;
}

let isDevOffline = false;

// Picks the right TMDB search result for a title. Every candidate gets a score:
//  - movies only match movies and shows only match shows ("X-Men (2000)" must not land on the cartoon X-Men: Evolution)
//  - the name must match ("Marvel's Daredevil" counts as "Daredevil"; "Daredevil: Born Again" does not)
//  - the year must fit: a movie wants its release year; a show must have started on or before the season's year,
//    so "Daredevil - Season 1" (2015) can never pick "Daredevil: Born Again" (2025)
const tmdbNorm = s => String(s || '').toLowerCase().replace(/^marvel(?:'s|’s| studios'?)\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();
function pickTmdbMatch(results, title, exactYear, searchQuery) {
    const dbItem = itemByTitle(title), wanted = dbItem ? (dbItem.episodes ? 'tv' : 'movie') : null;
    let pool = results.filter(r => !r.media_type || r.media_type === 'tv' || r.media_type === 'movie');
    const typed = wanted ? pool.filter(r => (r.media_type || wanted) === wanted) : pool;
    if (typed.length) pool = typed;
    if (!pool.length) return results[0];
    const target = searchQuery === 'Avengers: Endgame' ? 2019 : (+exactYear || +((dbItem && dbItem.rel) || '').slice(0, 4) || 0);
    const q = tmdbNorm(searchQuery), isShow = wanted === 'tv';
    const score = (r, i) => {
        const name = tmdbNorm(r.title || r.name), orig = tmdbNorm(r.original_title || r.original_name);
        const y = +((r.release_date || r.first_air_date || '').slice(0, 4)) || 0;
        let s = -i * 0.5;                                        // TMDB's own order breaks ties
        if (name === q || orig === q) s += 100;
        else if (name && (name.startsWith(q) || q.startsWith(name))) s += 25;
        if (target && y) {
            if (isShow) s += y <= target ? 40 - Math.min(30, (target - y) * 3) : -80;
            else s += y === target ? 60 : -Math.min(50, Math.abs(y - target) * 10);
        }
        return s;
    };
    return pool.map((r, i) => [score(r, i), r]).sort((a, b) => b[0] - a[0])[0][1];
}

function showPoster(imgElement, path, size) {
    if (!path) return;
    imgElement.src = `https://image.tmdb.org/t/p/${size}${path}`;
    imgElement.style.display = 'block';
}

async function fetchPoster(title, imgElement, size = 'w200') {
    if (isDevOffline) return;
    if (tmdbCache[title]) { showPoster(imgElement, tmdbCache[title].poster_path, size); return; }
    
    const yearMatch = title.match(/\((\d{4})\)/);
    const exactYear = yearMatch ? yearMatch[1] : '';
    let cleanTitle = title.replace(/\s\(\d{4}\)/, '').replace(/ - Season \d+/, '');
    
    let searchQuery = cleanTitle.replace(/\*+$/, '');
    if (searchQuery === "Avengers: Endgame Encore") {
        searchQuery = "Avengers: Endgame";
    }
    
    try {
        const response = await fetch(`https://api.themoviedb.org/3/search/multi?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(searchQuery)}`);
        const data = await response.json();
        
        if (data.results && data.results.length > 0) {
            const bestMatch = pickTmdbMatch(data.results, title, exactYear, searchQuery);
            
            const slim = tmdbRemember(title, bestMatch);
            showPoster(imgElement, slim.poster_path, size);
        }
    } catch(e) { console.log("TMDB fetch error", e); }
}

/* ==============================================================
   WHERE TO WATCH (TMDB watch/providers, data by JustWatch)
============================================================== */
const REGION_KEY = 'marvelTrackerRegion';

const PROVIDER_GROUPS = [['flatrate', 'Stream'], ['free', 'Free'], ['ads', 'Free with ads'], ['rent', 'Rent'], ['buy', 'Buy']];

function regionName(code) {
    try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code; } catch (e) { return code; }
}

function getPreferredRegion(available) {
    let saved = null;
    try { saved = localStorage.getItem(REGION_KEY); } catch (e) {}
    const langRegion = ((navigator.language || '').split('-')[1] || '').toUpperCase();
    return [saved, langRegion, 'US'].find(c => c && available.includes(c)) || available[0];
}

function setProviderRegion(code) {
    try { localStorage.setItem(REGION_KEY, code); } catch (e) {}
    renderProviders(code);
}

function renderProviders(forcedRegion) {
    const box = document.getElementById('providers-box');
    if (!box) return;
    const data = window.currentProviders || {};
    const regions = Object.keys(data)
        .filter(r => PROVIDER_GROUPS.some(([k]) => data[r][k] && data[r][k].length))
        .sort((a, b) => regionName(a).localeCompare(regionName(b)));

    if (regions.length === 0) {
        box.innerHTML = '<div class="providers"><strong>Where to watch:</strong> <span class="prov-none">No streaming info available for this title yet.</span></div>';
        return;
    }

    const region = (forcedRegion && regions.includes(forcedRegion)) ? forcedRegion : getPreferredRegion(regions);
    const options = regions.map(r => `<option value="${r}" ${r === region ? 'selected' : ''}>${escHtml(regionName(r))}</option>`).join('');

    const groups = PROVIDER_GROUPS.map(([key, label]) => ({ key, label, list: data[region][key] || [] })).filter(g => g.list.length);

    let rows = '';
    groups.forEach(g => {
        const chips = g.list.map(p => p.logo_path
            ? `<img class="prov-logo" src="https://image.tmdb.org/t/p/w92${p.logo_path}" alt="${escHtml(p.provider_name)}" title="${escHtml(p.provider_name)}">`
            : `<span class="prov-chip">${escHtml(p.provider_name)}</span>`).join('');
        rows += `<div class="prov-row"><span class="prov-label">${g.label}</span><div class="prov-logos">${chips}</div></div>`;
    });
    if (!rows) rows = '<span class="prov-none">Not available in this region.</span>';

    const link = data[region].link ? `<a class="prov-link" href="${escHtml(data[region].link)}" target="_blank" rel="noopener noreferrer">All options &rarr;</a>` : '';
    box.innerHTML = `
        <div class="providers">
            <div class="prov-head">
                <strong>Where to watch</strong>
                <select class="prov-select" onchange="setProviderRegion(this.value)" aria-label="Country">${options}</select>
            </div>
            ${rows}
            <div class="prov-foot">${link}<span class="prov-credit">Streaming data by JustWatch</span></div>
        </div>`;
}

async function openInfo(title) {
    const modal = document.getElementById('info-modal');
    const imgWrapper = document.getElementById('modal-img');
    const textWrapper = document.getElementById('modal-text');
    const modalContent = document.getElementById('modal-content');
    
    let dbItem = itemByTitle(title);
    modalContent.style.setProperty('--info-color', dbItem ? dbItem.sectionColor : 'var(--accent)');
    modal.style.display = "flex";
    
    if (isDevOffline) {
        imgWrapper.innerHTML = "";
        textWrapper.innerHTML = "<strong style='color:var(--danger);'>Developer Offline Mode Active. Cannot fetch TMDB data.</strong>";
        return;
    }

    imgWrapper.innerHTML = ""; textWrapper.innerHTML = "Fetching official database and trailers...";
    
    let cached = tmdbCache[title];
    if (!cached) {
        const yearMatch = title.match(/\((\d{4})\)/);
        const exactYear = yearMatch ? yearMatch[1] : '';
        let cleanTitle = title.replace(/\s\(\d{4}\)/, '').replace(/ - Season \d+/, '');
        let searchQuery = cleanTitle === "Avengers: Endgame Encore" ? "Avengers: Endgame" : cleanTitle;
        
        try {
            const response = await fetch(`https://api.themoviedb.org/3/search/multi?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(searchQuery)}`);
            const data = await response.json();
            if (data.results && data.results.length > 0) {
                cached = tmdbRemember(title, pickTmdbMatch(data.results, title, exactYear, searchQuery));
            }
        } catch(e) { console.log(e); }
    }

    if (!cached) { textWrapper.innerHTML = "No data found for this title yet. Check API key."; return; }

    try {
        const mediaType = cached.media_type || (title.includes("Season") || title.includes("Agents") || title.includes("Daredevil") || title.includes("Inhumans") || title.includes("Spider-Noir") || title.includes("X-Men: The Animated Series") || title.includes("X-Men: Evolution") || title.includes("Wolverine and the X-Men") || title.includes("The Avengers: Earth's Mightiest Heroes") || title.includes("Spectacular Spider-Man") || title.includes("X-Men '97") || title.includes("Anime") || title === "Legion" || title === "The Gifted" || title.includes("Supaidāman") || title.includes("Marvel Disk Wars") || title.includes("Future Avengers") ? 'tv' : 'movie');
        const response = await fetch(`https://api.themoviedb.org/3/${mediaType}/${cached.id}?api_key=${TMDB_API_KEY}&append_to_response=videos,watch/providers`);
        const details = await response.json();

        let titleName = details.title || details.name || cached.title || cached.name;
        if (title.includes("Encore")) titleName = "Avengers: Endgame Encore";
        
        const releaseDate = details.release_date || details.first_air_date || 'Unknown';
        
        let exactRuntime = details.runtime || (details.episode_run_time && details.episode_run_time.length > 0 ? details.episode_run_time[0] : 0);
        if (exactRuntime > 0) {
            if (dbItem && userData[dbItem.id]) userData[dbItem.id].exactRuntime = exactRuntime * (dbItem?.episodes || 1);
            save(); 
        }

        const pcCard = dbItem?.pc ? `<div class="pc-card"><span class="pc-ico">${ic('film')}</span><span class="pc-txt"><b>${dbItem.pc} post-credit scene${dbItem.pc > 1 ? 's' : ''}</b><small>Stay until the end</small></span></div>` : '';
        imgWrapper.innerHTML = (cached.poster_path ? `<img src="https://image.tmdb.org/t/p/w300${cached.poster_path}">` : '') + pcCard;

        let trailerHtml = "";
        if (details.videos && details.videos.results && details.videos.results.length > 0) {
            let trailer = details.videos.results.find(v => v.site === 'YouTube' && v.type === 'Trailer');
            if (!trailer) trailer = details.videos.results.find(v => v.site === 'YouTube');
            
            if (trailer) {
                trailerHtml = `
                <div class="video-container" onclick="window.open('https://www.youtube.com/watch?v=${trailer.key}', '_blank')">
                    <img src="https://img.youtube.com/vi/${trailer.key}/maxresdefault.jpg" onerror="this.src='https://img.youtube.com/vi/${trailer.key}/hqdefault.jpg'" alt="Trailer Thumbnail">
                    <div class="play-btn">
                        <div class="play-icon"></div>
                    </div>
                </div>`;
            }
        }

        window.currentProviders = (details['watch/providers'] && details['watch/providers'].results) || {};
        textWrapper.innerHTML = `
            <h2>${escHtml(titleName || '')}</h2>
            <p><strong>Release Date:</strong> ${title.includes("Encore") && dbItem?.rel ? dbItem.rel : releaseDate}</p>
            <p><strong>Length:</strong> ${exactRuntime > 0 ? exactRuntime + ' mins' : 'N/A'}</p>
            <p class="modal-overview">${escHtml(details.overview || "No overview available.")}</p>
            ${trailerHtml}
            <div id="providers-box"></div>
        `;
        renderProviders();
    } catch (e) { textWrapper.innerHTML = "Error loading detailed information."; }
}

const posterObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const wrapper = entry.target;
            const title = wrapper.getAttribute('data-full-title');
            const img = wrapper.querySelector('.poster-img');
            if (title && img) {
                fetchPoster(title, img);
                observer.unobserve(wrapper);
            }
        }
    });
}, { rootMargin: "150px" });
