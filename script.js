// iOS Touch Fix
document.body.addEventListener('touchstart', function() {}, {passive: true});

// ----------------- NAVIGATION ROUTING -----------------
const navHome = document.getElementById('nav-home');
const navCalendar = document.getElementById('nav-calendar');
const navChores = document.getElementById('nav-chores');
const navDinners = document.getElementById('nav-dinners');
const navNotes = document.getElementById('nav-notes');
const navWeather = document.getElementById('nav-weather');
const viewHome = document.getElementById('view-home');
const viewCalendar = document.getElementById('view-calendar');
const viewChores = document.getElementById('view-chores');
const viewDinners = document.getElementById('view-dinners');
const viewNotes = document.getElementById('view-notes');
const viewWeather = document.getElementById('view-weather');

function hideAllViews() {
    [viewHome, viewCalendar, viewChores, viewDinners, viewNotes, viewWeather].forEach(v => {
        if(v) {
            v.classList.add('hidden');
            // Remove dynamic bg class from weather view when hiding so it doesn't bleed if reused
            if (v.id === 'view-weather') {
                v.className = 'view hidden';
            }
        }
    });
    [navHome, navCalendar, navChores, navDinners, navNotes, navWeather].forEach(n => {
        if(n) n.classList.remove('active');
    });
}

navHome.addEventListener('click', () => {
    hideAllViews();
    navHome.classList.add('active');
    viewHome.classList.remove('hidden');
    renderEventsList();
    renderChores();
});

navCalendar.addEventListener('click', () => {
    hideAllViews();
    navCalendar.classList.add('active');
    viewCalendar.classList.remove('hidden');
    renderFullCalendar(displayMonth, displayYear);
});

navChores.addEventListener('click', () => {
    hideAllViews();
    navChores.classList.add('active');
    viewChores.classList.remove('hidden');
    renderChores();
});

navDinners.addEventListener('click', () => {
    hideAllViews();
    navDinners.classList.add('active');
    viewDinners.classList.remove('hidden');
    renderDinners();
    renderCookbook();
});

if(navNotes) {
    navNotes.addEventListener('click', () => {
        hideAllViews();
        navNotes.classList.add('active');
        viewNotes.classList.remove('hidden');
        renderNotes();
    });
}

if(navWeather) {
    navWeather.addEventListener('click', () => {
        hideAllViews();
        navWeather.classList.add('active');
        // fetchDetailedWeather applies the dynamic background and removes 'hidden'
        fetchDetailedWeather(); 
    });
}

// ----------------- WEATHER LOGIC -----------------
async function fetchWeather() {
    if (!CONFIG.OPENWEATHERMAP_API_KEY) {
        document.getElementById('weather-desc').innerHTML = 'Missing API Key<br><span>Fort Worth</span>';
        document.getElementById('weather-temp').textContent = '--°F';
        return;
    }
    
    try {
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${CONFIG.LATITUDE}&lon=${CONFIG.LONGITUDE}&appid=${CONFIG.OPENWEATHERMAP_API_KEY}&units=imperial`;
        const res = await fetch(url);
        const data = await res.json();
        
        if (data.main && data.weather) {
            document.getElementById('weather-temp').textContent = `${Math.round(data.main.temp)}°F`;
            document.getElementById('weather-desc').innerHTML = `${data.weather[0].description}<br><span>Fort Worth</span>`;
            
            const iconCode = data.weather[0].icon;
            let emoji = '☁️';
            if (iconCode.includes('01')) emoji = '☀️';
            else if (iconCode.includes('02')) emoji = '⛅';
            else if (iconCode.includes('03') || iconCode.includes('04')) emoji = '☁️';
            else if (iconCode.includes('09') || iconCode.includes('10')) emoji = '🌧️';
            else if (iconCode.includes('11')) emoji = '⛈️';
            else if (iconCode.includes('13')) emoji = '❄️';
            document.getElementById('weather-icon').textContent = emoji;
        }
    } catch (e) {
        console.error("Failed to fetch weather", e);
    }
}
fetchWeather();
setInterval(fetchWeather, 30 * 60 * 1000); 

async function fetchDetailedWeather() {
    if (!CONFIG.OPENWEATHERMAP_API_KEY) return;
    
    try {
        // 1. Fetch Current Detailed
        const currentUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${CONFIG.LATITUDE}&lon=${CONFIG.LONGITUDE}&appid=${CONFIG.OPENWEATHERMAP_API_KEY}&units=imperial`;
        const currentRes = await fetch(currentUrl);
        const current = await currentRes.json();
        
        if(current.main && current.weather) {
            document.getElementById('hero-weather-temp').textContent = `${Math.round(current.main.temp)}°`;
            document.getElementById('hero-weather-desc').textContent = current.weather[0].description;
            document.getElementById('hero-feels-like').textContent = `${Math.round(current.main.feels_like)}°`;
            document.getElementById('hero-humidity').textContent = `${current.main.humidity}%`;
            document.getElementById('hero-wind').textContent = `${Math.round(current.wind.speed)} mph`;
            document.getElementById('hero-high-low').textContent = `${Math.round(current.main.temp_max)}° / ${Math.round(current.main.temp_min)}°`;
            
            const iconCode = current.weather[0].icon;
            let emoji = '☁️';
            let bgClass = 'bg-cloudy';
            
            if (iconCode.includes('01')) { emoji = '☀️'; bgClass = iconCode.includes('n') ? 'bg-night' : 'bg-sunny'; }
            else if (iconCode.includes('02')) { emoji = '⛅'; bgClass = iconCode.includes('n') ? 'bg-night' : 'bg-sunny'; }
            else if (iconCode.includes('03') || iconCode.includes('04')) { emoji = '☁️'; bgClass = 'bg-cloudy'; }
            else if (iconCode.includes('09') || iconCode.includes('10')) { emoji = '🌧️'; bgClass = 'bg-rainy'; }
            else if (iconCode.includes('11')) { emoji = '⛈️'; bgClass = 'bg-stormy'; }
            else if (iconCode.includes('13')) { emoji = '❄️'; bgClass = 'bg-snowy'; }
            
            document.getElementById('hero-weather-icon').textContent = emoji;
            
            const view = document.getElementById('view-weather');
            view.className = `view ${bgClass}`; // Replace previous bg class, implicitly removes 'hidden'
        }
        
        // 2. Fetch 5-Day Forecast
        const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${CONFIG.LATITUDE}&lon=${CONFIG.LONGITUDE}&appid=${CONFIG.OPENWEATHERMAP_API_KEY}&units=imperial`;
        const forecastRes = await fetch(forecastUrl);
        const forecastData = await forecastRes.json();
        
        if(forecastData.list) {
            const dailyMap = {};
            forecastData.list.forEach(item => {
                const date = item.dt_txt.split(' ')[0];
                if(!dailyMap[date]) dailyMap[date] = [];
                dailyMap[date].push(item);
            });
            
            const todayStr = new Date().toISOString().split('T')[0];
            let days = Object.keys(dailyMap).sort();
            days = days.slice(0, 5); // Next 5 days
            
            const row = document.getElementById('forecast-row');
            row.innerHTML = '';
            
            const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
            
            days.forEach(d => {
                let maxTemp = -999;
                let desc = '';
                let iconCode = '';
                
                dailyMap[d].forEach(reading => {
                    if(reading.main.temp_max > maxTemp) {
                        maxTemp = reading.main.temp_max;
                        desc = reading.weather[0].description;
                        iconCode = reading.weather[0].icon;
                    }
                });
                
                let emoji = '☁️';
                if (iconCode.includes('01')) emoji = '☀️';
                else if (iconCode.includes('02')) emoji = '⛅';
                else if (iconCode.includes('03') || iconCode.includes('04')) emoji = '☁️';
                else if (iconCode.includes('09') || iconCode.includes('10')) emoji = '🌧️';
                else if (iconCode.includes('11')) emoji = '⛈️';
                else if (iconCode.includes('13')) emoji = '❄️';
                
                const [yyyy, mm, dd] = d.split('-');
                const dateObj = new Date(parseInt(yyyy), parseInt(mm)-1, parseInt(dd));
                const dayName = d === todayStr ? 'Today' : dayNames[dateObj.getDay()];
                
                row.innerHTML += `
                    <div class="forecast-item">
                        <span class="f-day">${dayName}</span>
                        <span class="f-icon">${emoji}</span>
                        <span class="f-temp">${Math.round(maxTemp)}°</span>
                        <span class="f-desc">${desc}</span>
                    </div>
                `;
            });
        }
        
    } catch (e) {
        console.error("Failed to fetch detailed weather", e);
    }
}

// ----------------- CLOCK LOGIC -----------------
function updateClock() {
    const now = new Date();
    let hours = now.getHours();
    let minutes = now.getMinutes();
    const ampm = hours >= 12 ? ' PM' : ' AM';
    hours = hours % 12;
    hours = hours ? hours : 12; 
    minutes = minutes < 10 ? '0' + minutes : minutes;
    
    document.getElementById('time-bold').textContent = `${hours}:${minutes}`;
    document.getElementById('time-ampm').textContent = ampm;
    
    const options = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' };
    document.getElementById('current-date').textContent = now.toLocaleDateString('en-US', options);
}
setInterval(updateClock, 1000);
updateClock();

// ----------------- DATA INIT & RESETS -----------------
function saveData(key, data) { localStorage.setItem(key, JSON.stringify(data)); }

let chores = JSON.parse(localStorage.getItem('dashChoresV3')) || [];
if (chores.length === 0) {
    chores = [
        { id: 1, title: 'Water the plants 🪴', assignee: 'MOM', completed: false, type: 'daily' },
        { id: 2, title: 'Take out the trash 🗑️', assignee: 'KIDS', completed: false, type: 'weekly' },
        { id: 3, title: 'Feed the dog 🐕', assignee: 'KIDS', completed: false, type: 'daily' }
    ];
    saveData('dashChoresV3', chores);
}

function checkResets() {
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];
    const lastDailyReset = localStorage.getItem('lastDailyReset');
    
    // Get week string (Year-Week) to reset weekly chores on Sunday night / Monday morning
    const firstDayOfYear = new Date(today.getFullYear(), 0, 1);
    const pastDaysOfYear = (today - firstDayOfYear) / 86400000;
    const weekNum = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
    const weekStr = `${today.getFullYear()}-W${weekNum}`;
    const lastWeeklyReset = localStorage.getItem('lastWeeklyReset');
    
    let updated = false;
    
    if (lastDailyReset !== dateStr) {
        chores.forEach(c => { if(c.type === 'daily') c.completed = false; });
        localStorage.setItem('lastDailyReset', dateStr);
        updated = true;
    }
    
    if (lastWeeklyReset !== weekStr) {
        chores.forEach(c => { if(c.type === 'weekly') c.completed = false; });
        localStorage.setItem('lastWeeklyReset', weekStr);
        updated = true;
    }
    
    if(updated) saveData('dashChoresV3', chores);
}
// Run reset check immediately on load, and check periodically
checkResets();
setInterval(checkResets, 60 * 60 * 1000); // Check every hour in case it runs across midnight

// Upgrades...
let events = JSON.parse(localStorage.getItem('dashEventsV2')) || [];
if (events.length === 0) {
    const todayStr = new Date().toISOString().split('T')[0];
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    events = [
        { id: 1, title: 'Family Dinner Night 🍕', date: todayStr, time: '6:00 PM', color: 'blue' },
        { id: 2, title: 'Football Practice 🏈', date: tomorrowStr, time: '4:30 PM', color: 'purple' }
    ];
    saveData('dashEventsV2', events);
}

let dinners = JSON.parse(localStorage.getItem('dashDinnersV2')) || [];
if(dinners.length === 0) {
    dinners = [
        { id: 1, day: 'Monday', meal: 'Burger & Fries 🍔', url: '', ingredients: [{name:'Buns', have:false}, {name:'Beef', have:false}] },
        { id: 2, day: 'Tuesday', meal: 'Taco Tuesday 🌮', url: 'https://example.com', ingredients: [{name:'Shells', have:false}, {name:'Salsa', have:true}] }
    ];
    saveData('dashDinnersV2', dinners);
}

let cookbook = JSON.parse(localStorage.getItem('dashCookbook')) || [];

let notes = JSON.parse(localStorage.getItem('dashNotes')) || [];
if(notes.length === 0) {
    notes = [
        { id: 1, text: 'Soccer game on Saturday at 10 AM! ⚽ Go team!', time: 'Yesterday, 4:30 PM', style: 'blue-note tilt-left', pin: 'blue-pin' }
    ];
    saveData('dashNotes', notes);
}

// ----------------- HOME VIEW RENDERS -----------------
function updateBanner() {
    const incomplete = chores.filter(c => !c.completed);
    const bannerText = document.getElementById('chores-banner-text');
    if (incomplete.length === 0) {
        bannerText.innerHTML = `<strong>All caught up!</strong> Great job team. 🌟`;
        return;
    }
    
    let textHTML = `<strong>Dashboard chores left:</strong> `;
    incomplete.forEach((c, idx) => {
        textHTML += `<span class="blue-text">${c.title}</span> (${c.assignee})`;
        if (idx < incomplete.length - 1) textHTML += ', ';
    });
    bannerText.innerHTML = textHTML;
}

// Helper to render a specific list of chores into a specific container
function renderChoreListIntoContainer(filteredChores, containerId) {
    const list = document.getElementById(containerId);
    list.innerHTML = '';
    
    filteredChores.forEach((chore) => {
        const li = document.createElement('li');
        li.className = `chore-item ${chore.completed ? 'completed' : ''}`;
        
        // Add a small tag for Weekly chores if they are rendered in the main dashboard list
        const typeTag = chore.type === 'weekly' && containerId === 'chores-list' ? 
            `<span style="background:var(--accent-purple); color:white; font-size:0.6rem; padding:2px 6px; border-radius:4px; margin-left:6px;">WEEKLY</span>` : '';
            
        li.innerHTML = `
            <div class="chore-checkbox"></div>
            <div class="chore-content">
                <div class="chore-title">${chore.title}${typeTag}</div>
                <div class="chore-assignee">${chore.assignee}</div>
            </div>
            <button class="delete-btn">🗑️</button>
        `;
        
        li.querySelector('.chore-checkbox').addEventListener('click', () => {
            const index = chores.findIndex(c => c.id === chore.id);
            if (index > -1) {
                chores[index].completed = !chores[index].completed;
                saveData('dashChoresV3', chores);
                renderChores(); // Re-render everything to keep views synced
            }
        });
        
        li.querySelector('.delete-btn').addEventListener('click', () => {
            if(confirm(`Delete chore "${chore.title}"?`)){
                const index = chores.findIndex(c => c.id === chore.id);
                if (index > -1) {
                    chores.splice(index, 1);
                    saveData('dashChoresV3', chores);
                    renderChores();
                }
            }
        });
        
        list.appendChild(li);
    });
}

function renderChores() {
    // 1. Update Home Dashboard List (Shows ALL chores, both daily and weekly)
    renderChoreListIntoContainer(chores, 'chores-list');
    const completedCount = chores.filter(c => c.completed).length;
    document.getElementById('chores-fraction').textContent = `${completedCount}/${chores.length}`;
    
    // 2. Update Chores Tab Daily List
    const dailyChores = chores.filter(c => c.type === 'daily');
    renderChoreListIntoContainer(dailyChores, 'chores-view-daily');
    
    // 3. Update Chores Tab Weekly List
    const weeklyChores = chores.filter(c => c.type === 'weekly');
    renderChoreListIntoContainer(weeklyChores, 'chores-view-weekly');
    
    // Update Banner
    updateBanner();
    
    // Update Leaderboard Tracker
    if (typeof renderChoreTracker === 'function') {
        renderChoreTracker();
    }
}

function renderChoreTracker() {
    const list = document.getElementById('chore-leaderboard-list');
    if(!list) return;
    
    // Calculate stats
    const stats = {};
    chores.forEach(c => {
        const name = c.assignee.trim().toLowerCase();
        if(!name) return; // Skip chores with no assignee
        
        if(!stats[name]) {
            stats[name] = { name: c.assignee.trim(), total: 0, completed: 0 };
        }
        stats[name].total++;
        if(c.completed) {
            stats[name].completed++;
        }
    });
    
    const leaderboardArr = Object.values(stats);
    leaderboardArr.forEach(p => {
        p.percentage = p.total > 0 ? (p.completed / p.total) * 100 : 0;
    });
    
    // Sort: % descending, then total completed descending
    leaderboardArr.sort((a, b) => {
        if(b.percentage !== a.percentage) return b.percentage - a.percentage;
        return b.completed - a.completed;
    });
    
    list.innerHTML = '';
    
    if(leaderboardArr.length === 0) {
        list.innerHTML = `<p style="color:var(--text-muted); font-size:1rem; text-align:center; margin-top:20px;">No assigned chores yet.</p>`;
        return;
    }
    
    const colors = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EC4899'];
    
    leaderboardArr.forEach((p, idx) => {
        const rank = idx + 1;
        let rankClass = '';
        let rankEmoji = rank;
        if(rank === 1) { rankClass = 'rank-1'; rankEmoji = '🥇'; }
        else if(rank === 2) { rankClass = 'rank-2'; rankEmoji = '🥈'; }
        else if(rank === 3) { rankClass = 'rank-3'; rankEmoji = '🥉'; }
        
        const color = colors[idx % colors.length];
        
        const div = document.createElement('div');
        div.className = 'lb-item';
        div.innerHTML = `
            <div class="lb-header">
                <div class="lb-name-container">
                    <span class="lb-rank ${rankClass}">${rankEmoji}</span>
                    <span class="lb-name">${p.name}</span>
                </div>
                <span class="lb-score">${p.completed} / ${p.total} (${Math.round(p.percentage)}%)</span>
            </div>
            <div class="lb-bar-bg">
                <div class="lb-bar-fill" style="width: ${p.percentage}%; background-color: ${color};"></div>
            </div>
        `;
        list.appendChild(div);
    });
}

function renderEventsList() {
    const list = document.getElementById('events-list');
    list.innerHTML = '';
    
    // Sort events by date ascending
    const sorted = [...events].sort((a,b) => new Date(a.date) - new Date(b.date));
    
    // Only show upcoming events (today onwards) on the home screen
    const todayStr = new Date().toISOString().split('T')[0];
    const upcoming = sorted.filter(e => e.date >= todayStr).slice(0, 5); // limit to 5
    
    if(upcoming.length === 0) {
        list.innerHTML = `<p style="color:var(--text-light); text-align:center; margin-top:20px;">No upcoming events.</p>`;
        return;
    }
    
    upcoming.forEach(evt => {
        const div = document.createElement('div');
        div.className = `event-item border-${evt.color}`;
        
        // Format date string for display (e.g. "Tomorrow • 4:30 PM")
        let dateDisplay = evt.date;
        if(evt.date === todayStr) dateDisplay = "Today";
        else {
            const tmrw = new Date(); tmrw.setDate(tmrw.getDate()+1);
            if(evt.date === tmrw.toISOString().split('T')[0]) dateDisplay = "Tomorrow";
            else dateDisplay = new Date(evt.date+"T00:00:00").toLocaleDateString('en-US', {month:'short', day:'numeric'});
        }
        
        const timeDisplay = evt.time ? ` • ${evt.time}` : '';
        
        div.innerHTML = `
            <div>
                <h4>${evt.title}</h4>
                <p>${dateDisplay}${timeDisplay}</p>
            </div>
            <button class="delete-btn">🗑️</button>
        `;
        div.querySelector('.delete-btn').addEventListener('click', () => {
            events = events.filter(e => e.id !== evt.id);
            saveData('dashEventsV2', events);
            renderEventsList();
        });
        list.appendChild(div);
    });
}

function renderDinners() {
    // 1. Home Page List
    const list = document.getElementById('dinner-list');
    list.innerHTML = '';
    dinners.forEach((d) => {
        const div = document.createElement('div');
        div.className = `dinner-item border-blue`;
        div.innerHTML = `
            <div class="text-content">
                <span class="day-label">${d.day}</span>
                <span class="meal-label">${d.meal}</span>
            </div>
            <button class="delete-btn">🗑️</button>
        `;
        div.querySelector('.delete-btn').addEventListener('click', () => {
            if(confirm(`Delete dinner on ${d.day}?`)){
                dinners = dinners.filter(x => x.id !== d.id);
                saveData('dashDinnersV2', dinners);
                renderDinners();
            }
        });
        list.appendChild(div);
    });
    
    // 2. Full Dinner Tab Grid
    const grid = document.getElementById('dinners-grid');
    if(grid) {
        grid.innerHTML = '';
        dinners.forEach((d) => {
            const card = document.createElement('div');
            card.className = 'card';
            card.style.display = 'flex';
            card.style.flexDirection = 'column';
            
            let btnHtml = d.url ? `<a href="${d.url}" target="_blank" class="btn btn-secondary btn-sm" style="margin-top:12px; display:inline-block; text-align:center;">📖 View Recipe</a>` : '';
            
            let ingHtml = `<ul style="list-style:none; padding:0; margin-top:16px;">`;
            if (d.ingredients && d.ingredients.length > 0) {
                d.ingredients.forEach((ing, iIdx) => {
                    const strike = ing.have ? 'text-decoration:line-through; color:var(--text-muted);' : '';
                    const checked = ing.have ? 'checked' : '';
                    ingHtml += `
                        <li style="display:flex; align-items:center; gap:12px; margin-bottom:12px; font-size:1.1rem; ${strike}">
                            <input type="checkbox" style="width:20px; height:20px; cursor:pointer;" ${checked} data-did="${d.id}" data-idx="${iIdx}">
                            ${ing.name}
                        </li>
                    `;
                });
            } else {
                ingHtml += `<li style="color:var(--text-light); font-size:0.9rem;">No ingredients listed.</li>`;
            }
            ingHtml += `</ul>`;
            
            card.innerHTML = `
                <h3 style="color:var(--accent-blue); font-size:1.1rem;">${d.day}</h3>
                <h2 style="font-size:1.4rem; font-weight:700; margin-top:4px;">${d.meal}</h2>
                ${btnHtml}
                <div class="divider" style="margin:16px 0;"></div>
                <h4 style="font-size:0.9rem; color:var(--text-muted); text-transform:uppercase; letter-spacing:1px;">Ingredients</h4>
                ${ingHtml}
            `;
            
            // Event listeners for checkboxes
            card.querySelectorAll('input[type="checkbox"]').forEach(chk => {
                chk.addEventListener('change', (e) => {
                    const did = parseInt(e.target.getAttribute('data-did'));
                    const idx = parseInt(e.target.getAttribute('data-idx'));
                    const mealObj = dinners.find(x => x.id === did);
                    if(mealObj) {
                        mealObj.ingredients[idx].have = e.target.checked;
                        saveData('dashDinnersV2', dinners);
                        renderDinners();
                    }
                });
            });
            
            grid.appendChild(card);
        });
    }
}

// ----------------- COOKBOOK LOGIC -----------------
const btnWeekly = document.getElementById('toggle-weekly-btn');
const btnCookbook = document.getElementById('toggle-cookbook-btn');
const gridWeekly = document.getElementById('dinners-grid');
const gridCookbook = document.getElementById('cookbook-grid');
const clearWeekBtn = document.getElementById('clear-week-btn');

btnWeekly.addEventListener('click', () => {
    btnWeekly.style.background = 'var(--sidebar-icon-active)';
    btnWeekly.style.color = 'white';
    btnCookbook.style.background = 'transparent';
    btnCookbook.style.color = 'var(--text-muted)';
    gridWeekly.style.display = 'grid';
    gridCookbook.style.display = 'none';
    clearWeekBtn.style.display = 'inline-block';
});

btnCookbook.addEventListener('click', () => {
    btnCookbook.style.background = 'var(--sidebar-icon-active)';
    btnCookbook.style.color = 'white';
    btnWeekly.style.background = 'transparent';
    btnWeekly.style.color = 'var(--text-muted)';
    gridCookbook.style.display = 'grid';
    gridWeekly.style.display = 'none';
    clearWeekBtn.style.display = 'none';
});

clearWeekBtn.addEventListener('click', () => {
    if(confirm('Are you sure you want to clear the entire weekly dinner plan?')) {
        dinners = [];
        saveData('dashDinnersV2', dinners);
        renderDinners();
    }
});

let pendingCookbookMeal = null;

function renderCookbook() {
    const grid = document.getElementById('cookbook-grid');
    if(!grid) return;
    grid.innerHTML = '';
    
    if(cookbook.length === 0) {
        grid.innerHTML = `<p style="color:var(--text-muted); font-size:1.1rem; grid-column:1/-1;">Your cookbook is empty. Add a meal and check 'Save to Cookbook' to see it here!</p>`;
        return;
    }
    
    cookbook.forEach((c, idx) => {
        const card = document.createElement('div');
        card.className = 'card';
        card.style.display = 'flex';
        card.style.flexDirection = 'column';
        
        let btnHtml = c.url ? `<a href="${c.url}" target="_blank" class="btn btn-secondary btn-sm" style="margin-top:12px; display:inline-block; text-align:center;">📖 View Recipe</a>` : '';
        
        card.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                <h2 style="font-size:1.4rem; font-weight:700;">${c.meal}</h2>
                <button class="delete-btn cb-del-btn" style="position:static; margin-left:12px;">🗑️</button>
            </div>
            ${btnHtml}
            <div class="divider" style="margin:16px 0;"></div>
            <h4 style="font-size:0.9rem; color:var(--text-muted); text-transform:uppercase; letter-spacing:1px;">Ingredients (${c.ingredients.length})</h4>
            <p style="color:var(--text-light); font-size:1rem; margin-top:8px;">${c.ingredients.map(i => i.name).join(', ')}</p>
            <div style="flex-grow:1;"></div>
            <button class="btn btn-primary add-plan-btn" style="margin-top:24px; width:100%;">+ Add to Plan</button>
        `;
        
        card.querySelector('.cb-del-btn').addEventListener('click', () => {
            if(confirm(`Delete ${c.meal} from cookbook?`)){
                cookbook.splice(idx, 1);
                saveData('dashCookbook', cookbook);
                renderCookbook();
            }
        });
        
        card.querySelector('.add-plan-btn').addEventListener('click', () => {
            pendingCookbookMeal = c;
            const modal = document.getElementById('modal-add-to-plan');
            modal.classList.remove('hidden');
        });
        
        grid.appendChild(card);
    });
}

window.openNoteModal = function() {
    const modal = document.getElementById('modal-note');
    document.getElementById('input-note-title').value = '';
    document.getElementById('input-note-text').value = '';
    document.getElementById('input-note-type').value = 'text';
    document.getElementById('input-note-color').value = 'yellow';
    document.getElementById('input-note-home').checked = true;
    modal.classList.remove('hidden');
    document.getElementById('input-note-title').focus();
};

if (document.getElementById('add-note-btn')) {
    document.getElementById('add-note-btn').addEventListener('click', window.openNoteModal);
}

function renderNotes() {
    const homeList = document.getElementById('board-container');
    const fullList = document.getElementById('notes-grid');
    if(homeList) homeList.innerHTML = '';
    if(fullList) fullList.innerHTML = '';
    
    notes.forEach((n, idx) => {
        // Build internal HTML for the note
        const titleHtml = n.title ? `<h4 style="font-weight:700; margin-bottom:8px; font-size:1.1rem; border-bottom:1px solid rgba(0,0,0,0.1); padding-bottom:4px;">${n.title}</h4>` : '';
        const pinClass = n.pin || 'blue-pin';
        const styleClass = n.style || 'yellow-note tilt-left';
        
        let contentHtml = '';
        if(n.type === 'checklist' && n.items) {
            contentHtml = `<ul style="list-style:none; padding:0; margin:0; text-align:left;">`;
            n.items.forEach((item, iIdx) => {
                const strike = item.checked ? 'text-decoration:line-through; opacity:0.6;' : '';
                const checked = item.checked ? 'checked' : '';
                contentHtml += `
                    <li style="display:flex; align-items:flex-start; gap:8px; margin-bottom:8px; ${strike}">
                        <input type="checkbox" class="note-check" data-nidx="${idx}" data-iidx="${iIdx}" ${checked} style="margin-top:4px; width:16px; height:16px; cursor:pointer;">
                        <span style="flex-grow:1; font-size: 0.95rem;">${item.text}</span>
                    </li>
                `;
            });
            contentHtml += `</ul>`;
        } else {
            // Text type, preserve line breaks
            const formattedText = (n.text || '').replace(/\n/g, '<br>');
            contentHtml = `<p style="text-align:left; font-size:0.95rem; line-height:1.4;">${formattedText}</p>`;
        }
        
        const html = `
            <div class="pushpin ${pinClass}"></div>
            ${titleHtml}
            <div style="flex-grow:1; width:100%; overflow-y:auto; margin-bottom:8px;">
                ${contentHtml}
            </div>
            <span class="note-time" style="position:static; margin-top:12px; align-self:flex-end;">${n.time || ''}</span>
            <button class="delete-btn note-del-btn" style="position:absolute; bottom:8px; left:8px;">🗑️</button>
        `;
        
        // 1. Render on Home Screen (if showOnHome is true, or old legacy note)
        if (homeList && (n.showOnHome !== false)) {
            const div = document.createElement('div');
            div.className = `sticky-note ${styleClass}`;
            div.style.minHeight = '180px';
            div.style.display = 'flex';
            div.style.flexDirection = 'column';
            div.innerHTML = html;
            
            div.querySelector('.note-del-btn').addEventListener('click', () => {
                if(confirm('Delete this note?')) {
                    notes.splice(idx, 1);
                    saveData('dashNotes', notes);
                    renderNotes();
                }
            });
            
            div.querySelectorAll('.note-check').forEach(chk => {
                chk.addEventListener('change', (e) => {
                    const i = parseInt(e.target.getAttribute('data-iidx'));
                    notes[idx].items[i].checked = e.target.checked;
                    saveData('dashNotes', notes);
                    renderNotes();
                });
            });
            
            homeList.appendChild(div);
        }
        
        // 2. Render on Full Notes Grid
        if (fullList) {
            const div = document.createElement('div');
            // Remove tilt class for the full grid to make it cleaner
            div.className = `sticky-note ${styleClass.replace(/tilt-\w+/g, '')}`;
            div.style.width = '100%';
            div.style.height = 'auto';
            div.style.minHeight = '180px';
            div.style.display = 'flex';
            div.style.flexDirection = 'column';
            div.innerHTML = html;
            
            div.querySelector('.note-del-btn').addEventListener('click', () => {
                if(confirm('Delete this note?')) {
                    notes.splice(idx, 1);
                    saveData('dashNotes', notes);
                    renderNotes();
                }
            });
            
            div.querySelectorAll('.note-check').forEach(chk => {
                chk.addEventListener('change', (e) => {
                    const i = parseInt(e.target.getAttribute('data-iidx'));
                    notes[idx].items[i].checked = e.target.checked;
                    saveData('dashNotes', notes);
                    renderNotes();
                });
            });
            
            fullList.appendChild(div);
        }
    });
}

// ----------------- CALENDAR VIEW RENDERS -----------------
let currentDate = new Date();
let displayMonth = currentDate.getMonth();
let displayYear = currentDate.getFullYear();
const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function renderFullCalendar(month, year) {
    const calendarDays = document.getElementById('calendar-days');
    const monthYearText = document.getElementById('cal-month-year');
    
    calendarDays.innerHTML = '';
    monthYearText.textContent = `${monthNames[month]} ${year}`;
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    const isCurrentMonth = today.getMonth() === month && today.getFullYear() === year;
    
    // Empty slots before 1st of month
    for (let i = 0; i < firstDay; i++) {
        const cell = document.createElement('div');
        cell.classList.add('calendar-cell', 'empty');
        calendarDays.appendChild(cell);
    }
    
    // Actual days
    for (let i = 1; i <= daysInMonth; i++) {
        const cell = document.createElement('div');
        cell.classList.add('calendar-cell');
        
        const dateString = `${year}-${String(month+1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        
        const dateNum = document.createElement('span');
        dateNum.classList.add('date-num');
        dateNum.textContent = i;
        cell.appendChild(dateNum);
        
        if (isCurrentMonth && i === today.getDate()) {
            cell.classList.add('today');
        }
        
        // Filter events for this specific day
        const dayEvents = events.filter(e => e.date === dateString);
        dayEvents.forEach(evt => {
            const pill = document.createElement('div');
            // use a safe color fallback, e.g. blue -> pill-blue
            const cColor = evt.color || 'blue';
            pill.classList.add('cal-event-pill', `pill-${cColor}`);
            
            // Format time for pill, e.g., 6:00 PM -> 6p
            let shortTime = '';
            if (evt.time) {
                shortTime = evt.time.replace(':00', '').replace(' AM', 'a').replace(' PM', 'p') + ' ';
            }
            
            pill.textContent = `${shortTime}${evt.title}`;
            
            // Prevent pill click from opening add event modal
            pill.addEventListener('click', (e) => {
                e.stopPropagation(); 
                if(confirm(`Delete event "${evt.title}"?`)){
                    events = events.filter(x => x.id !== evt.id);
                    saveData('dashEventsV2', events);
                    renderFullCalendar(displayMonth, displayYear);
                }
            });
            cell.appendChild(pill);
        });
        
        // Click cell to open event modal pre-filled with this date
        cell.addEventListener('click', () => {
            const modal = document.getElementById('modal-event');
            document.getElementById('input-event-date').value = dateString;
            document.getElementById('input-event-title').value = '';
            document.getElementById('input-event-time').value = '';
            modal.classList.remove('hidden');
            document.getElementById('input-event-title').focus();
        });
        
        calendarDays.appendChild(cell);
    }
}

document.getElementById('cal-prev').addEventListener('click', () => {
    displayMonth--; if (displayMonth < 0) { displayMonth = 11; displayYear--; }
    renderFullCalendar(displayMonth, displayYear);
});
document.getElementById('cal-next').addEventListener('click', () => {
    displayMonth++; if (displayMonth > 11) { displayMonth = 0; displayYear++; }
    renderFullCalendar(displayMonth, displayYear);
});

// ----------------- MODAL LOGIC -----------------
function setupModal(btnId, modalId, saveBtnId, saveCallback) {
    const modal = document.getElementById(modalId);
    if(btnId) { 
        document.getElementById(btnId).addEventListener('click', () => {
            modal.classList.remove('hidden');
            const firstInput = modal.querySelector('input, textarea');
            if(firstInput) firstInput.focus();
        });
    }
    modal.querySelectorAll('.cancel-modal-btn').forEach(btn => {
        btn.addEventListener('click', () => modal.classList.add('hidden'));
    });
    document.getElementById(saveBtnId).addEventListener('click', () => saveCallback(modal));
}

// Custom opener for Chore modal to pre-fill the type
window.openChoreModal = function(type) {
    const modal = document.getElementById('modal-chore');
    document.getElementById('input-chore-type').value = type || 'daily';
    modal.classList.remove('hidden');
    document.getElementById('input-chore-title').focus();
};

// Chore Modal
setupModal(null, 'modal-chore', 'save-chore-btn', (modal) => {
    const title = document.getElementById('input-chore-title').value.trim();
    const assignee = document.getElementById('input-chore-assignee').value.trim() || 'ANYONE';
    const type = document.getElementById('input-chore-type').value;
    if(title) {
        chores.push({ id: Date.now(), title, assignee, completed: false, type });
        saveData('dashChoresV3', chores);
        renderChores();
        document.getElementById('input-chore-title').value = '';
        document.getElementById('input-chore-assignee').value = '';
        modal.classList.add('hidden');
    }
});

// Event Modal (opened from Home `+` AND Calendar Cells)
setupModal('add-event-btn', 'modal-event', 'save-event-btn', (modal) => {
    const title = document.getElementById('input-event-title').value.trim();
    let dateStr = document.getElementById('input-event-date').value;
    
    // If opened from Home view `+`, dateStr might be empty, default to today
    if(!dateStr) dateStr = new Date().toISOString().split('T')[0];
    
    // Format Time input
    const timeRaw = document.getElementById('input-event-time').value;
    let timeFormatted = "";
    if(timeRaw) {
        const [h, m] = timeRaw.split(':');
        const ampm = parseInt(h) >= 12 ? 'PM' : 'AM';
        const hours = parseInt(h) % 12 || 12;
        timeFormatted = `${hours}:${m} ${ampm}`;
    }

    if(title) {
        const colors = ['blue', 'purple', 'green', 'yellow', 'red'];
        const color = colors[Math.floor(Math.random() * colors.length)];
        events.push({ id: Date.now(), title, date: dateStr, time: timeFormatted, color });
        saveData('dashEventsV2', events);
        
        // Update both views depending on what's active
        renderEventsList();
        renderFullCalendar(displayMonth, displayYear);
        
        document.getElementById('input-event-title').value = '';
        document.getElementById('input-event-date').value = '';
        document.getElementById('input-event-time').value = '';
        modal.classList.add('hidden');
    }
});

// Ensure Home 'Add Event' button clears the date input so it defaults to today
document.getElementById('add-event-btn').addEventListener('click', () => {
    document.getElementById('input-event-date').value = '';
    document.getElementById('input-event-time').value = '';
});

window.openDinnerModal = function() {
    const modal = document.getElementById('modal-dinner');
    document.getElementById('input-dinner-day').value = 'Monday';
    document.getElementById('input-dinner-meal').value = '';
    document.getElementById('input-dinner-url').value = '';
    document.getElementById('input-dinner-ingredients').value = '';
    modal.classList.remove('hidden');
    document.getElementById('input-dinner-meal').focus();
};

document.getElementById('add-dinner-btn').addEventListener('click', window.openDinnerModal);

setupModal(null, 'modal-dinner', 'save-dinner-btn', (modal) => {
    let day = document.getElementById('input-dinner-day').value;
    const meal = document.getElementById('input-dinner-meal').value.trim();
    const url = document.getElementById('input-dinner-url').value.trim();
    const ingText = document.getElementById('input-dinner-ingredients').value.trim();
    
    if(day && meal) {
        // Parse ingredients textarea into objects
        const ingredients = ingText.split('\n').map(i => i.trim()).filter(i => i).map(i => ({ name: i, have: false }));
        
        // Save to Cookbook if checked
        if (document.getElementById('input-dinner-save-cookbook').checked) {
            cookbook.push({ id: Date.now() + 1, meal, url, ingredients: JSON.parse(JSON.stringify(ingredients)) });
            saveData('dashCookbook', cookbook);
            renderCookbook();
        }
        
        // Remove old meal for this day to keep it 1 meal per day maximum
        dinners = dinners.filter(d => d.day !== day);
        
        dinners.push({ id: Date.now(), day, meal, url, ingredients });
        
        // Sort by day of week
        const daysOrder = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
        dinners.sort((a,b) => daysOrder.indexOf(a.day) - daysOrder.indexOf(b.day));
        
        saveData('dashDinnersV2', dinners);
        renderDinners();
        modal.classList.add('hidden');
    }
});

// Add to Plan Modal
setupModal(null, 'modal-add-to-plan', 'confirm-add-to-plan-btn', (modal) => {
    const day = document.getElementById('input-add-to-plan-day').value;
    if(pendingCookbookMeal && day) {
        // Deep copy ingredients so checkboxes don't carry over states cross-week
        const clonedIngredients = pendingCookbookMeal.ingredients.map(i => ({name: i.name, have: false}));
        
        dinners = dinners.filter(d => d.day !== day);
        dinners.push({
            id: Date.now(),
            day: day,
            meal: pendingCookbookMeal.meal,
            url: pendingCookbookMeal.url,
            ingredients: clonedIngredients
        });
        
        const daysOrder = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
        dinners.sort((a,b) => daysOrder.indexOf(a.day) - daysOrder.indexOf(b.day));
        
        saveData('dashDinnersV2', dinners);
        renderDinners();
        
        // Switch back to weekly view automatically to show it
        btnWeekly.click();
        
        modal.classList.add('hidden');
        pendingCookbookMeal = null;
    }
});

// Note Modal
setupModal(null, 'modal-note', 'save-note-btn', (modal) => {
    const title = document.getElementById('input-note-title').value.trim();
    const type = document.getElementById('input-note-type').value;
    const color = document.getElementById('input-note-color').value;
    const showOnHome = document.getElementById('input-note-home').checked;
    const text = document.getElementById('input-note-text').value.trim();
    
    if(text || title) {
        let style = `${color}-note`;
        let pin = 'red-pin';
        if(color === 'blue' || color === 'green') pin = 'blue-pin';
        
        // Add random tilt for home screen version
        const tilts = ['tilt-left', 'tilt-right', ''];
        style += ' ' + tilts[Math.floor(Math.random() * tilts.length)];
        
        const now = new Date();
        const time = now.toLocaleDateString('en-US', {month:'short', day:'numeric'}) + ', ' + now.toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit'});
        
        let items = null;
        if(type === 'checklist') {
            items = text.split('\n').map(i => i.trim()).filter(i => i).map(i => ({text: i, checked: false}));
        }
        
        notes.push({ id: Date.now(), title, type, text, items, showOnHome, time, style, pin });
        saveData('dashNotes', notes);
        renderNotes();
        modal.classList.add('hidden');
    }
});

// ----------------- QUOTE LOGIC -----------------
const bibleQuotes = [
    '"This is the day that the LORD has made; let us rejoice and be glad in it." — Psalm 118:24',
    '"Be strong and courageous. Do not be frightened, and do not be dismayed, for the LORD your God is with you wherever you go." — Joshua 1:9',
    '"Trust in the LORD with all your heart, and do not lean on your own understanding." — Proverbs 3:5',
    '"Let all that you do be done in love." — 1 Corinthians 16:14',
    '"For I know the plans I have for you, declares the LORD, plans for welfare and not for evil, to give you a future and a hope." — Jeremiah 29:11',
    '"I can do all things through him who strengthens me." — Philippians 4:13',
    '"The steadfast love of the LORD never ceases; his mercies never come to an end; they are new every morning; great is your faithfulness." — Lamentations 3:22-23'
];

function setDailyQuote() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const diff = now - start;
    const oneDay = 1000 * 60 * 60 * 24;
    const dayOfYear = Math.floor(diff / oneDay);
    const quoteEl = document.getElementById('daily-quote');
    if(quoteEl) quoteEl.textContent = bibleQuotes[dayOfYear % bibleQuotes.length];
}
setDailyQuote();

// Init Renders
renderChores();
renderEventsList();
renderDinners();
renderNotes();
renderFullCalendar(displayMonth, displayYear);
