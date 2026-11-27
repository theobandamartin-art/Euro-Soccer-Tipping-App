const matches = [
  { id: 'm1', date: 'JUN 11 · 20:00', group: 'GROUP A', home: 'Germany', homeFlag: '🇩🇪', away: 'Scotland', awayFlag: '🏴', venue: 'Munich' },
  { id: 'm2', date: 'JUN 12 · 17:00', group: 'GROUP A', home: 'Hungary', homeFlag: '🇭🇺', away: 'Switzerland', awayFlag: '🇨🇭', venue: 'Cologne' },
  { id: 'm3', date: 'JUN 12 · 20:00', group: 'GROUP B', home: 'Spain', homeFlag: '🇪🇸', away: 'Croatia', awayFlag: '🇭🇷', venue: 'Berlin' },
  { id: 'm4', date: 'JUN 13 · 17:00', group: 'GROUP B', home: 'Italy', homeFlag: '🇮🇹', away: 'Albania', awayFlag: '🇦🇱', venue: 'Dortmund' },
  { id: 'm5', date: 'JUN 13 · 20:00', group: 'GROUP C', home: 'Slovenia', homeFlag: '🇸🇮', away: 'Denmark', awayFlag: '🇩🇰', venue: 'Stuttgart' },
  { id: 'm6', date: 'JUN 14 · 20:00', group: 'GROUP C', home: 'Serbia', homeFlag: '🇷🇸', away: 'England', awayFlag: '🏴', venue: 'Gelsenkirchen' }
];
const players = [
  { name: 'Alex King', initials: 'AK', points: 18 },
  { name: 'Sophie Reed', initials: 'SR', points: 15 },
  { name: 'Chris Taylor', initials: 'CT', points: 12 },
  { name: 'Jamie Morgan', initials: 'JM', points: 9 },
  { name: 'Taylor Brooks', initials: 'TB', points: 7 }
];
const storageKey = 'touchline-euro-tips-v1';
let tips = loadTips();
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function loadTips() {
  try { return JSON.parse(localStorage.getItem(storageKey) || '{}'); } catch { return {}; }
}
function saveTips() { localStorage.setItem(storageKey, JSON.stringify(tips)); }
function renderMatches() {
  const grid = $('#matchGrid');
  grid.innerHTML = matches.map(match => {
    const tip = tips[match.id] || {};
    return `<article class="match-card" data-match="${match.id}">
      <div class="match-meta"><span>${match.date}</span><span class="group-tag">${match.group}</span></div>
      <div class="teams"><div class="team"><span class="flag">${match.homeFlag}</span><span class="team-name">${match.home}</span></div><span class="vs">VS</span><div class="team away"><span class="flag">${match.awayFlag}</span><span class="team-name">${match.away}</span></div></div>
      <div class="score-row"><span class="score-label">Your tip</span><div class="score-inputs"><input type="number" min="0" max="20" inputmode="numeric" aria-label="${match.home} goals" value="${tip.home ?? ''}" /><span>:</span><input type="number" min="0" max="20" inputmode="numeric" aria-label="${match.away} goals" value="${tip.away ?? ''}" /></div><button class="save-tip ${tip.home !== undefined && tip.away !== undefined ? 'saved' : ''}" data-save="${match.id}">${tip.home !== undefined && tip.away !== undefined ? 'Saved ✓' : 'Save tip'}</button></div>
    </article>`;
  }).join('');
  updateTipStats();
}
function updateTipStats() {
  const count = matches.filter(m => tips[m.id] && tips[m.id].home !== undefined && tips[m.id].away !== undefined).length;
  $('#tipsMade').innerHTML = `${count}<span>/ 6</span>`;
  $('#tipsProgress').style.width = `${count / matches.length * 100}%`;
  $('#pendingCount').textContent = matches.length - count;
}
function renderLeaderboard() {
  const sorted = [...players].sort((a, b) => b.points - a.points);
  $('#leaderboardPreview').innerHTML = sorted.slice(0, 4).map((player, index) => `<div class="leader-row"><span class="leader-rank ${index === 0 ? 'first' : ''}">${String(index + 1).padStart(2, '0')}</span><span class="leader-name"><span class="leader-avatar">${player.initials}</span>${player.name}${player.initials === 'JM' ? ' <small style="color:#9aa5af;font-weight:400">(you)</small>' : ''}</span><span class="leader-points">${player.points} <small>pts</small></span></div>`).join('');
}
let toastTimer;
function toast(message) {
  const el = $('#toast'); el.textContent = message; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}
$('#matchGrid').addEventListener('click', event => {
  const button = event.target.closest('[data-save]');
  if (!button) return;
  const card = button.closest('.match-card');
  const inputs = $$('input', card);
  const home = inputs[0].value.trim(), away = inputs[1].value.trim();
  if (home === '' || away === '') { toast('Add a score for both teams first.'); (home === '' ? inputs[0] : inputs[1]).focus(); return; }
  if (+home > 20 || +away > 20 || +home < 0 || +away < 0) { toast('Scores must be between 0 and 20.'); return; }
  tips[button.dataset.save] = { home: Number(home), away: Number(away) };
  saveTips(); button.textContent = 'Saved ✓'; button.classList.add('saved');
  updateTipStats(); toast('Tip saved. Good luck!');
});
$('#matchGrid').addEventListener('input', event => {
  if (event.target.matches('input')) {
    const button = $('[data-save]', event.target.closest('.match-card'));
    button.textContent = 'Save tip'; button.classList.remove('saved');
  }
});
function navigate(view) {
  const labels = { overview: 'Overview', fixtures: 'Fixtures', leaderboard: 'Leaderboard' };
  $$('.nav-item').forEach(button => button.classList.toggle('active', button.dataset.view === view));
  $('#breadcrumbView').textContent = labels[view];
  if (view === 'fixtures') { $('#pageTitle').innerHTML = 'All the action <span>starts here.</span>'; $('#pageSubtitle').textContent = 'Choose your scorelines before the whistle. Your picks stay on this device.'; $('#matchGrid').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  else if (view === 'leaderboard') { $('#pageTitle').innerHTML = 'The race is <span>wide open.</span>'; $('#pageSubtitle').textContent = 'A little friendly competition makes every match better.'; $('#leaderboardPreview').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  else { $('#pageTitle').innerHTML = 'The road to glory <span>starts here.</span>'; $('#pageSubtitle').textContent = 'Every match is a chance to climb. Get your tips in before kick-off.'; window.scrollTo({ top: 0, behavior: 'smooth' }); }
  $('#sidebar').classList.remove('open');
}
$$('.nav-item').forEach(button => button.addEventListener('click', () => navigate(button.dataset.view)));
$$('[data-go]').forEach(button => button.addEventListener('click', () => navigate(button.dataset.go)));
$('#jumpToPicks').addEventListener('click', () => { $('#matchGrid').scrollIntoView({ behavior: 'smooth', block: 'center' }); toast('Pick a score for each match.'); });
$('#menuButton').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
$('#helpButton').addEventListener('click', () => $('#helpDialog').showModal());
$('.close-dialog').addEventListener('click', () => $('#helpDialog').close());
$('#helpDialog').addEventListener('click', event => { if (event.target === $('#helpDialog')) $('#helpDialog').close(); });
$('#inviteButton').addEventListener('click', async () => {
  const inviteUrl = location.href.split('#')[0];
  try { await navigator.clipboard.writeText(inviteUrl); toast('Pool link copied — send it to your friends!'); }
  catch { toast('Share this page link with your friends to invite them.'); }
});
function countdown() {
  const target = new Date('2028-06-11T18:00:00Z').getTime();
  const diff = Math.max(0, target - Date.now());
  $('#days').textContent = String(Math.floor(diff / 86400000)).padStart(3, '0');
  $('#hours').textContent = String(Math.floor(diff / 3600000) % 24).padStart(2, '0');
  $('#minutes').textContent = String(Math.floor(diff / 60000) % 60).padStart(2, '0');
  $('#seconds').textContent = String(Math.floor(diff / 1000) % 60).padStart(2, '0');
}
renderMatches(); renderLeaderboard(); countdown(); setInterval(countdown, 1000);
