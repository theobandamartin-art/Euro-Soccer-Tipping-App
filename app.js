const LEAGUES = {
  'eng.1': { name: 'Premier League', short: 'Premier League', flag: '🏴' },
  'ita.1': { name: 'Serie A', short: 'Serie A', flag: '🇮🇹' },
  'esp.1': { name: 'La Liga', short: 'La Liga', flag: '🇪🇸' },
  'fra.1': { name: 'Ligue 1', short: 'Ligue 1', flag: '🇫🇷' },
  'ger.1': { name: 'Bundesliga', short: 'Bundesliga', flag: '🇩🇪' }
};
const API_ROOT = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
const STORAGE_KEY = 'touchline-football-tips-v2';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
let tips = loadTips();
let selectedLeague = localStorage.getItem('touchline-selected-league') || 'eng.1';
let selectedFilter = 'all';
let matches = [];
let toastTimer;

function loadTips() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; }
}
function saveTips() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tips)); }
  catch { toast('Could not save your tip. Check browser storage settings.'); }
}
function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
function weekRange() {
  const start = new Date(`${$('#weekStart').value || localDateString(new Date())}T00:00:00`);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const compact = date => `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  return { start, end, query: `${compact(start)}-${compact(end)}` };
}
function formatMatchDate(isoDate) {
  const date = new Date(isoDate);
  return new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date);
}
function eventState(event) {
  return event?.status?.type?.state || 'pre';
}
function adaptEvent(event, leagueCode) {
  const competition = event.competitions?.[0] || {};
  const competitors = competition.competitors || [];
  const home = competitors.find(team => team.homeAway === 'home') || competitors[0] || {};
  const away = competitors.find(team => team.homeAway === 'away') || competitors[1] || {};
  const state = eventState(event);
  return {
    id: String(event.id), leagueCode, leagueName: LEAGUES[leagueCode].name,
    date: event.date, state, status: event.status?.type?.shortDetail || event.status?.type?.description || 'Scheduled',
    homeName: home.team?.displayName || home.team?.name || 'Home team', awayName: away.team?.displayName || away.team?.name || 'Away team',
    homeLogo: home.team?.logo || '', awayLogo: away.team?.logo || '',
    homeScore: home.score == null ? null : Number(home.score), awayScore: away.score == null ? null : Number(away.score),
    venue: competition.venue?.fullName || '',
    href: event.links?.[0]?.href || ''
  };
}
async function fetchLeagueFixtures(leagueCode, range) {
  const url = `${API_ROOT}/${leagueCode}/scoreboard?dates=${range.query}&limit=100`;
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`${LEAGUES[leagueCode].name}: ESPN returned ${response.status}`);
  const data = await response.json();
  return (data.events || []).map(event => adaptEvent(event, leagueCode));
}
function setNotice(message, type = 'info') {
  const notice = $('#notice');
  notice.hidden = !message;
  notice.className = `notice ${type}`;
  notice.textContent = message;
}
function showLoading() {
  $('#matchGrid').innerHTML = '<div class="loading-state"><span class="spinner"></span><strong>Fetching fixtures from ESPN…</strong><small>Loading the selected league and date range</small></div>';
}
async function loadFixtures() {
  selectedLeague = $('#leagueSelect').value;
  localStorage.setItem('touchline-selected-league', selectedLeague);
  $('#sideLeague').textContent = LEAGUES[selectedLeague].name;
  $('#matchSubtitle').textContent = 'Fetching fixtures…';
  $('#matchesHeading').firstChild.textContent = selectedFilter === 'all' ? 'Matches ' : `${filterTitle(selectedFilter)} `;
  setNotice('');
  showLoading();
  const range = weekRange();
  try {
    matches = await fetchLeagueFixtures(selectedLeague, range);
    matches.sort((a, b) => new Date(a.date) - new Date(b.date));
    $('#lastUpdated').textContent = `Updated ${new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(new Date())}`;
    $('#windowLabel').textContent = `${LEAGUES[selectedLeague].name} · 7-day window`;
    setNotice('');
    renderMatches();
  } catch (error) {
    matches = [];
    renderMatches();
    setNotice(`Couldn't load ${LEAGUES[selectedLeague].name} fixtures from ESPN. Check your connection or try refreshing. ESPN's public endpoint is unofficial and can be temporarily unavailable.`, 'error');
    $('#matchSubtitle').textContent = 'Data unavailable';
    console.error(error);
  }
  updateSeasonStats();
}
function filterTitle(filter) {
  return ({ all: 'Matches', upcoming: 'Upcoming', live: 'Live', completed: 'Results' })[filter] || 'Matches';
}
function filteredMatches() {
  if (selectedFilter === 'upcoming') return matches.filter(match => match.state === 'pre');
  if (selectedFilter === 'live') return matches.filter(match => match.state === 'in');
  if (selectedFilter === 'completed') return matches.filter(match => match.state === 'post');
  return matches;
}
function matchTipStatus(match) {
  if (match.state === 'in') return '<span class="status-pill live"><i></i> LIVE</span>';
  if (match.state === 'post') return '<span class="status-pill final">FINAL</span>';
  return `<span class="status-pill upcoming">${escapeHtml(match.status)}</span>`;
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function teamMarkup(name, logo, alignment) {
  const safeName = escapeHtml(name);
  return `<div class="team ${alignment}">${logo ? `<img class="team-logo" src="${escapeHtml(logo)}" alt="" loading="lazy" onerror="this.hidden=true" />` : '<span class="team-placeholder">⚽</span>'}<span class="team-name">${safeName}</span></div>`;
}
function scoreMarkup(score) {
  return score === null || Number.isNaN(score) ? '–' : String(score);
}
function renderMatch(match) {
  const tip = tips[match.id];
  const locked = match.state !== 'pre' || new Date(match.date).getTime() <= Date.now();
  const resultAvailable = match.state === 'post' && match.homeScore !== null && match.awayScore !== null;
  const award = resultAvailable && tip ? scoreTip(tip, match) : null;
  const score = resultAvailable ? `<div class="result-score"><b>${scoreMarkup(match.homeScore)}</b><span>–</span><b>${scoreMarkup(match.awayScore)}</b></div>` : '<span class="vs">VS</span>';
  const scoreInputs = locked
    ? `<div class="score-inputs read-only"><span>${tip ? tip.home : '–'}</span><b>:</b><span>${tip ? tip.away : '–'}</span></div>`
    : `<div class="score-inputs"><input type="number" min="0" max="20" inputmode="numeric" aria-label="${escapeHtml(match.homeName)} goals prediction" value="${tip ? tip.home : ''}" /><span>:</span><input type="number" min="0" max="20" inputmode="numeric" aria-label="${escapeHtml(match.awayName)} goals prediction" value="${tip ? tip.away : ''}" /></div><button class="save-tip ${tip ? 'saved' : ''}" data-save="${escapeHtml(match.id)}">${tip ? 'Update tip' : 'Save tip'}</button>`;
  return `<article class="match-card" data-match="${escapeHtml(match.id)}">
    <div class="match-meta"><span>${formatMatchDate(match.date)}</span>${matchTipStatus(match)}</div>
    <div class="teams-row">${teamMarkup(match.homeName, match.homeLogo, 'home')}<div class="score-center">${score}</div>${teamMarkup(match.awayName, match.awayLogo, 'away')}</div>
    <div class="match-foot"><span class="venue">${escapeHtml(match.venue || LEAGUES[match.leagueCode].name)}</span>${award !== null ? `<span class="earned-points">+${award} pts</span>` : ''}</div>
    <div class="score-row"><span class="score-label">${locked ? 'Your tip' : 'Your prediction'}</span><div class="tip-controls">${scoreInputs}</div></div>
  </article>`;
}
function renderMatches() {
  const visible = filteredMatches();
  $('#matchGrid').innerHTML = visible.length ? visible.map(renderMatch).join('') : `<div class="empty-state"><span>⚽</span><strong>${matches.length ? `No ${filterTitle(selectedFilter).toLowerCase()} matches this week` : 'No fixtures found for this week'}</strong><p>Try another date range or refresh the ESPN fixture feed.</p></div>`;
  const upcoming = matches.filter(match => match.state === 'pre');
  const tipped = upcoming.filter(match => tips[match.id]).length;
  $('#tipsMade').innerHTML = `${tipped}<span>/ ${upcoming.length}</span>`;
  $('#tipsProgress').style.width = `${upcoming.length ? tipped / upcoming.length * 100 : 0}%`;
  $('#pendingCount').textContent = String(Math.max(0, upcoming.length - tipped));
  $('#matchCount').textContent = String(matches.length);
  $('#matchSubtitle').textContent = `· ${visible.length} shown`;
  $('#matchesHeading').firstChild.textContent = `${filterTitle(selectedFilter)} `;
  renderLeaderboard();
}
function resultOutcome(home, away) { return home > away ? 'home' : home < away ? 'away' : 'draw'; }
function scoreTip(tip, match) {
  if (tip.home === match.homeScore && tip.away === match.awayScore) return 3;
  return resultOutcome(tip.home, tip.away) === resultOutcome(match.homeScore, match.awayScore) ? 1 : 0;
}
function allSavedTips() { return Object.entries(tips).map(([id, tip]) => ({ id, tip })); }
function updateSeasonStats() {
  const points = allSavedTips().reduce((sum, item) => {
    const match = matches.find(candidate => candidate.id === item.id);
    return sum + (match?.state === 'post' && match.homeScore !== null && match.awayScore !== null ? scoreTip(item.tip, match) : 0);
  }, 0);
  $('#totalPoints').innerHTML = `${points}<span> pts</span>`;
}
function renderLeaderboard() {
  const scored = matches.filter(match => match.state === 'post' && tips[match.id]);
  const rows = scored.map(match => ({ match, points: scoreTip(tips[match.id], match) }));
  const points = rows.reduce((sum, row) => sum + row.points, 0);
  const exact = rows.filter(row => row.points === 3).length;
  const correct = rows.filter(row => row.points > 0).length;
  $('#leaderboardPreview').innerHTML = `<div class="leader-row"><span class="leader-rank first">01</span><span class="leader-name"><span class="leader-avatar">YOU</span>Your season</span><span class="leader-points">${points} <small>pts</small></span></div><div class="personal-stats"><span>${scored.length} <small>scored tips</small></span><span>${correct} <small>correct results</small></span><span>${exact} <small>exact scores</small></span></div>`;
  updateSeasonStats();
}
function toast(message) {
  const element = $('#toast');
  element.textContent = message;
  element.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove('show'), 2600);
}
$('#matchGrid').addEventListener('click', event => {
  const button = event.target.closest('[data-save]');
  if (!button) return;
  const match = matches.find(item => item.id === button.dataset.save);
  if (!match || match.state !== 'pre' || new Date(match.date).getTime() <= Date.now()) {
    toast('Kick-off has passed — tips are locked for this match.');
    loadFixtures();
    return;
  }
  const inputs = $$('input', button.closest('.match-card'));
  const home = inputs[0].value.trim();
  const away = inputs[1].value.trim();
  if (home === '' || away === '') { toast('Enter a score for both teams first.'); (home === '' ? inputs[0] : inputs[1]).focus(); return; }
  if (!Number.isInteger(Number(home)) || !Number.isInteger(Number(away)) || Number(home) < 0 || Number(away) < 0 || Number(home) > 20 || Number(away) > 20) { toast('Scores must be whole numbers from 0 to 20.'); return; }
  tips[match.id] = { home: Number(home), away: Number(away), league: selectedLeague, savedAt: new Date().toISOString() };
  saveTips();
  renderMatches();
  toast('Tip saved. Good luck!');
});
$('#matchGrid').addEventListener('input', event => {
  if (event.target.matches('input')) {
    const button = $('[data-save]', event.target.closest('.match-card'));
    if (button) { button.textContent = 'Save tip'; button.classList.remove('saved'); }
  }
});
$$('.filter-button').forEach(button => button.addEventListener('click', () => {
  selectedFilter = button.dataset.filter;
  $$('.filter-button').forEach(item => item.classList.toggle('active', item === button));
  renderMatches();
}));
$('#leagueSelect').addEventListener('change', loadFixtures);
$('#weekStart').addEventListener('change', loadFixtures);
$('#prevWeek').addEventListener('click', () => moveWeek(-7));
$('#nextWeek').addEventListener('click', () => moveWeek(7));
$('#thisWeek').addEventListener('click', () => { $('#weekStart').value = localDateString(new Date()); loadFixtures(); });
function moveWeek(days) {
  const date = new Date(`${$('#weekStart').value}T00:00:00`);
  date.setDate(date.getDate() + days);
  $('#weekStart').value = localDateString(date);
  loadFixtures();
}
$('#refreshButton').addEventListener('click', () => { loadFixtures(); toast('Refreshing ESPN fixtures…'); });
function navigate(view) {
  const labels = { overview: 'Overview', fixtures: 'Fixtures', leaderboard: 'Leaderboard' };
  $$('.nav-item').forEach(button => button.classList.toggle('active', button.dataset.view === view));
  $('#breadcrumbView').textContent = labels[view] || 'Overview';
  if (view === 'fixtures') { selectedFilter = 'upcoming'; }
  else if (view === 'leaderboard') { selectedFilter = 'completed'; }
  else { selectedFilter = 'all'; window.scrollTo({ top: 0, behavior: 'smooth' }); }
  $$('.filter-button').forEach(button => button.classList.toggle('active', button.dataset.filter === selectedFilter));
  renderMatches();
  if (view !== 'overview') $('#matchGrid').scrollIntoView({ behavior: 'smooth', block: 'center' });
  $('#sidebar').classList.remove('open');
}
$$('.nav-item').forEach(button => button.addEventListener('click', () => navigate(button.dataset.view)));
$('#menuButton').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
$('#helpButton').addEventListener('click', () => $('#helpDialog').showModal());
$('.close-dialog').addEventListener('click', () => $('#helpDialog').close());
$('#helpDialog').addEventListener('click', event => { if (event.target === $('#helpDialog')) $('#helpDialog').close(); });

$('#leagueSelect').value = LEAGUES[selectedLeague] ? selectedLeague : 'eng.1';
$('#weekStart').value = localDateString(new Date());
loadFixtures();
setInterval(loadFixtures, 5 * 60 * 1000);
