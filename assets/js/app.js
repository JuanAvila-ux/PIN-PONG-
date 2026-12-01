// =========================================================
// APPLICATION CONTROLLER & ROUTER · PINGPONG MANAGER
// =========================================================

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;

let currentUser = data.users[0];
let page = 'dashboard';
let pageNum = 1;
let sortState = { key: 'name', dir: 1 };
let modalSubmit = null;
let bracketTournament = 'TOR-2026-01';
let settingTab = 'institution';
let playerFilter = 'Todos';
let tournamentFilter = 'Todos';
let reportFilterPeriod = 'Últimos 30 días';
let reportFilterTournament = '';
let reportFilterPlayer = '';
let liveMatchState = null;

const roles = {
  'Administrador': ['dashboard', 'notifications', 'players', 'my-profile', 'friends', 'chat', 'tournaments', 'matches', 'bracket', 'ranking', 'tables', 'reports', 'users', 'settings'],
  'Organizador': ['dashboard', 'notifications', 'players', 'my-profile', 'friends', 'chat', 'tournaments', 'matches', 'bracket', 'ranking', 'tables', 'reports'],
  'Árbitro': ['dashboard', 'notifications', 'matches', 'bracket', 'ranking'],
  'Jugador': ['dashboard', 'notifications', 'my-profile', 'friends', 'chat', 'tournaments', 'matches', 'ranking', 'reports']
};

const themes = [
  { id: 'court', name: 'Court Night', desc: 'Negro carbón · lima eléctrica', bg: '#11191d', a: '#c8f169', b: '#6aaaff' },
  { id: 'neon', name: 'Neon Rave', desc: 'Cyberpunk · fucsia y violeta', bg: '#171020', a: '#ff63d1', b: '#a18bff' },
  { id: 'ocean', name: 'Deep Ocean', desc: 'Abisal · aqua y azul', bg: '#0d1b25', a: '#55e2c6', b: '#61adff' },
  { id: 'ember', name: 'Solar Flare', desc: 'Arena cálida · ámbar y coral', bg: '#211512', a: '#ffb454', b: '#ff7966' }
];

const navItems = [
  ['dashboard', 'Dashboard', 'dashboard'],
  ['notifications', 'Notificaciones', 'bell'],
  ['my-profile', 'Mi Perfil ', 'users'],
  ['friends', 'Amigos', 'users'],
  ['chat', 'Chat del Club', 'match'],
  ['players', 'Jugadores', 'users'],
  ['tournaments', 'Torneos', 'trophy'],
  ['matches', 'Partidos', 'match'],
  ['bracket', 'Cuadros', 'bracket'],
  ['ranking', 'Ranking', 'trend'],
  ['tables', 'Mesas', 'table'],
  ['reports', 'Reportes', 'chart'],
  ['users', 'Usuarios y roles', 'users'],
  ['settings', 'Configuración', 'settings']
];

function applyTheme(name = data.settings.theme) {
  const selected = themes.some(t => t.id === name) ? name : 'court';
  document.body.dataset.theme = selected;
  const colors = { court: '#090d12', neon: '#0d0915', ocean: '#071018', ember: '#130b0a' };
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = colors[selected];
}

function esc(v = '') {
  return String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function initials(name = '?') {
  return name.split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase();
}
function player(id) {
  return id ? data.players.find(x => x.id === id) || { name: 'Jugador eliminado', avatar: '??', points: 0 } : { name: 'Por definir', avatar: '—', points: 0 };
}
function tournament(id) {
  return data.tournaments.find(x => x.id === id) || { name: 'Torneo eliminado' };
}
function toast(msg, type = '') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  $('#toasts').append(el);
  setTimeout(() => el.remove(), 3200);
}
function canWrite(section) {
  if (currentUser.role === 'Administrador' || currentUser.role === 'Organizador') return ['players', 'tournaments', 'matches', 'bracket'].includes(section);
  return currentUser.role === 'Árbitro' && section === 'matches';
}
function canScheduleMatches() {
  return ['Administrador', 'Organizador'].includes(currentUser.role);
}
function gearSetupPending(user = currentUser) {
  if (user.role !== 'Jugador') return false;
  const p = data.players.find(x => x.id === user.playerId);
  return !p || !String(p.gearDescription || '').trim();
}
function visibleNav() {
  if (gearSetupPending()) return ['my-profile'];
  return roles[currentUser.role] || roles.Jugador;
}

function updateUser() {
  const role = currentUser.role;
  [['sideName', currentUser.name], ['topName', currentUser.name], ['sideRole', role], ['topRole', role], ['sideAvatar', initials(currentUser.name)], ['topAvatar', initials(currentUser.name)]].forEach(([id, val]) => {
    const el = $('#' + id);
    if (el) el.textContent = val;
  });
  const brand = $('#clubBrandName');
  if (brand) brand.textContent = data.settings.clubName || 'Club Center';
}

function renderNav() {
  const container = $('#navigation');
  if (!container) return;
  const notificationCount = notificationItems().length;
  container.innerHTML = navItems.filter(([key]) => visibleNav().includes(key)).map(([key, label, ico]) => `
    <button data-page="${key}" class="${page === key ? 'active' : ''}">
      ${icon(ico)}<span>${label}</span>
      ${key === 'matches' ? `<span class="badge">${data.matches.filter(m => m.status !== 'Finalizado').length}</span>` : ''}
      ${key === 'chat' ? `<span class="badge green">2</span>` : ''}
      ${key === 'notifications' && notificationCount ? `<span class="badge">${notificationCount > 99 ? '99+' : notificationCount}</span>` : ''}
    </button>
  `).join('');
  $$('#navigation button').forEach(b => b.onclick = () => navigate(b.dataset.page));
  const notificationBadge = $('#notificationCount');
  if (notificationBadge) {
    notificationBadge.textContent = notificationCount > 99 ? '99+' : String(notificationCount);
    notificationBadge.hidden = notificationCount === 0;
  }
}

function navigate(next) {
  if (gearSetupPending() && next !== 'my-profile') {
    toast('Completa tu descripción de raqueta para activar la cuenta', 'error');
    next = 'my-profile';
  }
  if (!visibleNav().includes(next)) {
    toast('Este módulo no está disponible para tu rol', 'error');
    return;
  }
  sound.hit();
  page = next;
  pageNum = 1;
  renderNav();
  renderPage();
  const crumb = $('#crumb');
  if (crumb) crumb.textContent = navItems.find(x => x[0] === next)?.[1] || 'Dashboard';
  $('#sidebar')?.classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function pageHead(kicker, title, desc, actions = '') {
  return `<div class="page-head"><div><div class="kicker">${kicker}</div><h1>${title}</h1><p>${desc}</p></div><div class="head-actions">${actions}</div></div>`;
}
function btn(text, action, ico = 'plus', cls = 'primary') {
  return `<button class="btn ${cls}" data-action="${action}">${icon(ico)}${text}</button>`;
}
function stat(label, value, ico, foot, accent = 'var(--lime)') {
  return `<div class="stat-card" style="--accent:${accent};--glow:${accent}"><div class="stat-top"><span>${label}</span><span class="stat-icon">${icon(ico)}</span></div><div class="stat-value" data-count="${value}">${value}</div><div class="stat-foot">${foot}</div></div>`;
}
function animateCounters() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $$('#appContent [data-count]').forEach(el => {
    const target = Number(el.dataset.count);
    if (!Number.isFinite(target) || target === 0) return;
    const start = performance.now(), duration = 680;
    el.textContent = '0';
    const tick = now => {
      const progress = Math.min(1, (now - start) / duration);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
function matchStats() {
  const done = data.matches.filter(m => m.status === 'Finalizado').length;
  return { done, pending: data.matches.length - done, wins: data.matches.reduce((o, m) => (m.winner && (o[m.winner] = (o[m.winner] || 0) + 1), o), {}) };
}
function standings() {
  const s = matchStats();
  return data.players.map(p => {
    const won = s.wins[p.id] || 0;
    const played = data.matches.filter(m => m.status === 'Finalizado' && (m.player1 === p.id || m.player2 === p.id)).length;
    return { ...p, wins: won, played, losses: played - won, pct: played ? Math.round(won / played * 100) : 0, points: p.points + won * 12 };
  }).sort((a, b) => b.points - a.points);
}
function formatDate(str, opt = { day: 'numeric', month: 'short' }) {
  if (!str) return '—';
  return new Intl.DateTimeFormat('es-CO', opt).format(new Date(str + 'T12:00:00'));
}
function matchRow(m, result = false) {
  const p1 = player(m.player1), p2 = player(m.player2);
  return `<div class="match-row"><div class="match-time">${result ? `${m.score1} : ${m.score2}` : esc(m.time)}</div><div><div class="match-title">${esc(p1.name)} <span class="subtle">vs</span> ${esc(p2.name)}</div><div class="match-sub">${esc(tournament(m.tournamentId).name)} · ${esc(m.tableId)} · ${formatDate(m.date)}</div></div><span class="match-state ${m.status === 'Finalizado' ? '' : m.status === 'En juego' ? 'live' : 'scheduled'}">${esc(m.status)}</span></div>`;
}
function emptyBlock(title, desc, ico = 'database') {
  return `<div class="empty"><div class="empty-icon">${icon(ico)}</div><strong>${title}</strong><p>${desc}</p></div>`;
}
function notificationItems() {
  const accessiblePages = new Set(visibleNav());
  const items = [];
  const activeMatches = data.matches.filter(m => m.status === 'En juego');
  const pendingMatches = data.matches.filter(m => m.status === 'Programado' || m.status === 'Pendiente');

  if (accessiblePages.has('matches')) {
    activeMatches.forEach(match => {
      items.push({
        title: 'Partido en juego',
        description: `${player(match.player1).name} vs ${player(match.player2).name} · ${match.tableId}`,
        icon: 'match',
        type: 'live',
        label: 'EN VIVO',
        page: 'matches'
      });
    });
    if (pendingMatches.length) {
      items.push({
        title: 'Partidos pendientes',
        description: `${pendingMatches.length} encuentros programados o por iniciar.`,
        icon: 'clock',
        type: 'scheduled',
        label: 'PARTIDOS',
        page: 'matches'
      });
    }
  }

  if (accessiblePages.has('tournaments')) {
    data.tournaments.filter(t => t.status === 'Inscripciones').forEach(tournamentItem => {
      items.push({
        title: 'Inscripciones abiertas',
        description: `${tournamentItem.name} · ${tournamentItem.players}/${tournamentItem.capacity} cupos ocupados.`,
        icon: 'trophy',
        type: 'tournament',
        label: 'TORNEO',
        page: 'tournaments'
      });
    });
  }

  return items;
}
function notificationsPage() {
  const items = notificationItems();
  return `
    ${pageHead('Centro de actividad', 'Notificaciones', 'Avisos sobre partidos y torneos del club.', `<span class="notification-summary">${items.length} ${items.length === 1 ? 'aviso' : 'avisos'}</span>`)}
    ${items.length ? `
      <div class="notification-list">
        ${items.map(item => `
          <button class="notification-card ${item.type}" data-page="${item.page}">
            <span class="notification-icon">${icon(item.icon)}</span>
            <span class="notification-copy">
              <strong>${esc(item.title)}</strong>
              <small>${esc(item.description)}</small>
            </span>
            <span class="notification-tag">${esc(item.label)}</span>
          </button>
        `).join('')}
      </div>
    ` : emptyBlock('Todo al día', 'No hay avisos disponibles por ahora.', 'bell')}
  `;
}

// --- DASHBOARD WITH PRESENTATION GRAPHIC ---
function dashboard() {
  const s = matchStats();
  const upcoming = data.matches.filter(m => m.status !== 'Finalizado').slice(0, 4);
  const top = standings().slice(0, 5);
  const now = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }).format(today);

  return `
  ${pageHead('Centro de mando', 'Buenos días, ' + esc(currentUser.name.split(' ')[0]) + ' 👋', `${now} · Plataforma de gestión y red del club.`, btn('Nuevo partido', 'new-match', 'plus'))}
  
  <!-- Presentation Cover Banner -->
  <div class="presentation-card">
    <img src="assets/img/presentation-cover.svg" class="presentation-img" alt="Pingpong Manager Presentation">
  </div>

  <div class="grid stats-grid">
    ${stat('Jugadores registrados', data.players.length, 'users', '<em>+12%</em> este mes')}
    ${stat('Torneos activos', data.tournaments.filter(t => t.status === 'En curso' || t.status === 'Inscripciones').length, 'trophy', 'Competencias oficiales', 'var(--blue)')}
    ${stat('Partidos disputados', s.done, 'match', `<em>${s.pending}</em> encuentros pendientes`, 'var(--amber)')}
    ${stat('Mesas disponibles', data.tables.filter(t => t.status === 'Disponible').length, 'table', `de ${data.tables.length} mesas instaladas`, 'var(--blue)')}
  </div>

  <div class="grid dash-grid">
    <div class="panel">
      <div class="panel-head">
        <div><h2>Actividad del club</h2><p>Partidos disputados · últimos 7 días</p></div>
        <div class="legend"><span><i></i>Jugados</span><span><i class="blue"></i>Programados</span></div>
      </div>
      <div class="chart-area"><canvas id="activityChart"></canvas></div>
    </div>
    <div class="panel">
      <div class="panel-head">
        <div><h2>Próximos encuentros</h2><p>Partidos programados en cancha</p></div>
        <button class="text-link" data-page="matches">Ver todos</button>
      </div>
      <div class="match-list">
        ${upcoming.map(m => matchRow(m)).join('') || emptyBlock('No hay partidos próximos', 'Programa un nuevo encuentro en el club.', 'match')}
      </div>
    </div>
  </div>

  <div class="grid columns">
    <div class="panel">
      <div class="panel-head">
        <div><h2>Últimos resultados</h2><p>Partidos finalizados recientemente</p></div>
        <button class="text-link" data-page="matches">Ver resultados</button>
      </div>
      <div class="match-list">
        ${data.matches.filter(m => m.status === 'Finalizado').slice(-4).reverse().map(m => matchRow(m, true)).join('')}
      </div>
    </div>
    <div class="panel">
      <div class="panel-head">
        <div><h2>Top jugadores</h2><p>Clasificación actual del club</p></div>
        <button class="text-link" data-page="ranking">Ranking completo</button>
      </div>
      <div class="mini-ranking">
        ${top.map((p, i) => `
          <div class="rank-row">
            <div class="rank-pos ${i === 0 ? 'gold' : ''}">${String(i + 1).padStart(2, '0')}</div>
            <div class="player-cell">
              <span class="avatar">${esc(p.avatar)}</span>
              <div>
                <div class="rank-name">${esc(p.name)}</div>
                <div class="rank-meta">${p.wins} victorias · ${p.level}</div>
              </div>
            </div>
            <div class="rank-points">${p.points}<small class="subtle"> pts</small></div>
          </div>
        `).join('')}
      </div>
    </div>
  </div>`;
}

// --- PLAYERS LIST VIEW ---
function playersPage() {
  let rows = data.players.slice();
  const q = ($('#globalSearch')?.value || '').toLowerCase();
  if (q) rows = rows.filter(p => Object.values(p).join(' ').toLowerCase().includes(q));
  if (playerFilter !== 'Todos') rows = rows.filter(p => p.level === playerFilter);
  rows.sort((a, b) => String(a[sortState.key] || '').localeCompare(String(b[sortState.key] || ''), 'es', { numeric: true }) * sortState.dir);
  const total = rows.length, pages = Math.max(1, Math.ceil(total / 8));
  pageNum = Math.min(pageNum, pages);
  rows = rows.slice((pageNum - 1) * 8, pageNum * 8);

  return `
  ${pageHead('Comunidad Deportiva', 'Jugadores', 'Perfiles atléticos, nivel de juego y raquetas homologadas.', `${btn('Exportar CSV', 'export-players', 'download', 'ghost')}${canWrite('players') ? btn('Añadir jugador', 'new-player') : ''}`)}
  <div class="grid stats-grid">
    ${stat('Miembros activos', data.players.filter(p => p.status === 'Activo').length, 'users', 'Comunidad registrada')}
    ${stat('Nivel élite', data.players.filter(p => p.level === 'Élite').length, 'trophy', 'Jugadores de alto rendimiento', 'var(--blue)')}
    ${stat('Nuevas inscripciones', data.players.filter(p => new Date(p.joined) > new Date(d(-30))).length, 'trend', 'Últimos 30 días', 'var(--amber)')}
    ${stat('Promedio de edad', Math.round(data.players.reduce((a, p) => a + p.age, 0) / data.players.length) + ' años', 'chart', 'En todas las categorías', 'var(--blue)')}
  </div>
  <div class="toolbar">
    <input class="field-control search-control" id="playerSearch" placeholder="Buscar por nombre, documento o usuario..." value="${esc($('#globalSearch')?.value || '')}">
    <select class="field-control" id="levelFilter">
      ${['Todos', 'Élite', 'Avanzado', 'Intermedio', 'Principiante'].map(v => `<option ${playerFilter === v ? 'selected' : ''}>${v}</option>`).join('')}
    </select>
    <select class="field-control" id="statusFilter">
      <option>Todos</option><option>Activo</option><option>Inactivo</option>
    </select>
  </div>
  <div class="table-wrap">
    <div class="table-scroll">
      <table>
        <thead>
          <tr>
            ${[['name', 'Jugador'], ['document', 'Documento'], ['age', 'Edad'], ['gender', 'Género'], ['email', 'Contacto'], ['level', 'Nivel'], ['status', 'Estado'], ['points', 'Puntos']].map(([key, label]) => `<th><button data-sort="${key}">${label} ↕</button></th>`).join('')}
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(p => `
            <tr data-player-row="${p.id}">
              <td>
                <div class="player-cell">
                  <span class="avatar">${esc(p.avatar)}</span>
                  <div><strong>${esc(p.name)}</strong><small>${esc(p.handle || p.id)}</small></div>
                </div>
              </td>
              <td>${esc(p.document)}</td>
              <td>${p.age}</td>
              <td>${esc(p.gender)}</td>
              <td>${esc(p.email)}</td>
              <td><span class="pill ${p.level === 'Élite' ? 'amber' : ''}">${esc(p.level)}</span></td>
              <td><span class="pill ${p.status === 'Activo' ? '' : 'red'}">${esc(p.status)}</span></td>
              <td><strong>${p.points}</strong></td>
              <td>
                <div class="actions">
                  <button class="action-btn" title="Ver perfil estilo Instagram" data-action="view-ig-profile" data-id="${p.id}">${icon('eye')}</button>
                  <button class="action-btn" title="Chatear" data-action="open-chat" data-id="${p.id}">${icon('match')}</button>
                  ${canWrite('players') ? `
                    <button class="action-btn" title="Editar" data-action="edit-player" data-id="${p.id}">${icon('edit')}</button>
                    <button class="action-btn" title="Eliminar" data-action="delete-player" data-id="${p.id}">${icon('trash')}</button>
                  ` : ''}
                </div>
              </td>
            </tr>
          `).join('') || `<tr><td colspan="9">${emptyBlock('Sin resultados', 'Prueba con otros filtros o agrega un jugador.', 'users')}</td></tr>`}
        </tbody>
      </table>
    </div>
    <div class="pagination">
      <span>Mostrando ${total ? ((pageNum - 1) * 8 + 1) : 0}–${Math.min(pageNum * 8, total)} de ${total} jugadores</span>
      <span>
        <button data-page-number="${pageNum - 1}" ${pageNum <= 1 ? 'disabled' : ''}>←</button>
        <button data-page-number="${pageNum + 1}" ${pageNum >= pages ? 'disabled' : ''}>→</button>
      </span>
    </div>
  </div>`;
}

// --- TOURNAMENTS VIEW ---
function tournamentsPage() {
  let list = data.tournaments;
  if (tournamentFilter !== 'Todos') list = list.filter(t => t.status === tournamentFilter);
  const q = ($('#globalSearch')?.value || '').toLowerCase();
  if (q) list = list.filter(t => `${t.name} ${t.location} ${t.status}`.toLowerCase().includes(q));

  return `
  ${pageHead('Competencias Oficiales', 'Torneos', 'Diseña competencias, administra inscripciones y sigue cada jornada.', `${btn('Exportar CSV', 'export-tournaments', 'download', 'ghost')}${canWrite('tournaments') ? btn('Crear torneo', 'new-tournament') : ''}`)}
  <div class="toolbar">
    <select class="field-control" id="tournamentFilter">
      ${['Todos', 'En curso', 'Inscripciones', 'Finalizado'].map(v => `<option ${tournamentFilter === v ? 'selected' : ''}>${v}</option>`).join('')}
    </select>
    <span class="subtle" style="font-size:11px">${list.length} competencias</span>
  </div>
  <div class="card-grid">
    ${list.map(t => `
      <article class="tournament-card" style="padding:16px;border:1px solid #26343c;border-radius:14px;background:linear-gradient(150deg,#17232a,#11181e)">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="pill ${t.status === 'Finalizado' ? 'blue' : t.status === 'En curso' ? '' : 'amber'}">${esc(t.status)}</span>
          <span class="subtle" style="font-size:10px">${esc(t.id)}</span>
        </div>
        <h3 style="font:600 15px 'Space Grotesk';margin:12px 0 6px;color:#fff">${esc(t.name)}</h3>
        <p style="font-size:10px;color:#86949b;line-height:1.55;margin:0 0 14px">${esc(t.description)}</p>
        <div class="tournament-meta" style="display:flex;gap:12px;flex-wrap:wrap;color:#9aa7ad;font-size:10px;padding-bottom:13px;border-bottom:1px solid rgba(255,255,255,.08)">
          <span>${icon('calendar')} ${formatDate(t.start)} – ${formatDate(t.end)}</span>
          <span>${icon('pin')} ${esc(t.location)}</span>
        </div>
        <div class="progress" style="height:4px;background:#29353b;border-radius:5px;margin-top:9px;overflow:hidden">
          <i style="width:${Math.min(100, t.players / t.capacity * 100)}%;height:100%;display:block;background:linear-gradient(90deg,#94c64c,var(--lime))"></i>
        </div>
        <div class="tournament-foot" style="display:flex;align-items:center;justify-content:space-between;padding-top:12px;font-size:10px;color:#95a2a8">
          <span>${t.players}/${t.capacity} inscritos · ${esc(t.format)}</span>
          <div class="actions">
            ${canWrite('tournaments') ? `
              <button class="action-btn" data-action="add-participant" data-id="${t.id}" title="Inscribir jugador">${icon('plus')}</button>
              <button class="action-btn" data-action="edit-tournament" data-id="${t.id}" title="Editar">${icon('edit')}</button>
              <button class="action-btn" data-action="delete-tournament" data-id="${t.id}" title="Eliminar">${icon('trash')}</button>
            ` : ''}
            <button class="action-btn" data-action="open-bracket" data-id="${t.id}" title="Ver cuadro de juego">${icon('bracket')}</button>
          </div>
        </div>
      </article>
    `).join('') || emptyBlock('No hay torneos', 'Crea una competencia o cambia el filtro.', 'trophy')}
  </div>`;
}

// --- MATCHES VIEW ---
function matchesPage() {
  const q = ($('#globalSearch')?.value || '').toLowerCase();
  let rows = data.matches.filter(m => `${m.id} ${player(m.player1).name} ${player(m.player2).name} ${m.winner ? player(m.winner).name : ''} ${tournament(m.tournamentId).name}`.toLowerCase().includes(q));

  return `
  ${pageHead('En Cancha', 'Partidos', 'Programa encuentros, asigna mesas y controla el marcador en tiempo real.', `${btn('Exportar CSV', 'export-matches', 'download', 'ghost')}${canWrite('matches') ? btn('Programar partido', 'new-match') : ''}`)}
  <div class="toolbar">
    <select id="matchFilter" class="field-control">
      <option>Todos los estados</option><option>Pendiente</option><option>Programado</option><option>En juego</option><option>Finalizado</option>
    </select>
    <select id="matchTournament" class="field-control">
      <option value="">Todos los torneos</option>
      ${data.tournaments.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}
    </select>
    <span class="subtle" style="font-size:11px;margin-left:auto">${rows.length} partidos</span>
  </div>
  <div class="table-wrap">
    <div class="table-scroll matches-scroll">
      <table class="matches-table">
        <thead>
          <tr><th>Código</th><th>Torneo / ronda</th><th>Enfrentamiento</th><th>Fecha y hora</th><th>Mesa</th><th>Marcador</th><th>Ganador</th><th>Estado</th><th>Acciones</th></tr>
        </thead>
        <tbody id="matchRows">${matchRows(rows)}</tbody>
      </table>
    </div>
  </div>`;
}

function matchRows(rows) {
  return rows.map(m => `
    <tr data-match-row="${m.id}" data-state="${m.status}" data-tournament="${m.tournamentId}">
      <td data-label="Código"><strong>${esc(m.id)}</strong></td>
      <td data-label="Torneo / ronda">${esc(tournament(m.tournamentId).name)}<small class="match-sub">${esc(m.round)}</small></td>
      <td data-label="Enfrentamiento">${esc(player(m.player1).name)} <span class="subtle">vs</span> ${esc(player(m.player2).name)}</td>
      <td data-label="Fecha y hora">${formatDate(m.date)} · ${esc(m.time)}</td>
      <td data-label="Mesa">${esc(m.tableId)}</td>
      <td data-label="Marcador">${m.status === 'Finalizado' ? `${m.score1} — ${m.score2}` : '—'}</td>
      <td data-label="Ganador">${m.status === 'Finalizado' && m.winner ? `<strong class="match-winner">${esc(player(m.winner).name)}</strong>` : '—'}</td>
      <td data-label="Estado"><span class="pill ${m.status === 'Finalizado' ? 'blue' : m.status === 'En juego' ? 'red' : ''}">${esc(m.status)}</span></td>
      <td data-label="Acciones">
        <div class="actions">
          ${m.status !== 'Finalizado' && canWrite('matches') ? `
            <button class="action-btn" data-action="live-score" data-id="${m.id}" title="Marcador en vivo">${icon('match')}</button>
            <button class="action-btn" data-action="score-match" data-id="${m.id}" title="Resultado directo">${icon('edit')}</button>
          ` : ''}
          ${canWrite('matches') && currentUser.role === 'Administrador' ? `
            <button class="action-btn" data-action="edit-match" data-id="${m.id}" title="Editar">${icon('edit')}</button>
            <button class="action-btn" data-action="delete-match" data-id="${m.id}" title="Eliminar">${icon('trash')}</button>
          ` : ''}
          <button class="action-btn" data-action="match-detail" data-id="${m.id}" title="Detalle">${icon('eye')}</button>
        </div>
      </td>
    </tr>
  `).join('') || `<tr><td colspan="9">${emptyBlock('No hay partidos', 'Programa un partido para comenzar.', 'match')}</td></tr>`;
}

// --- BRACKETS VIEW ---
function bracketPage() {
  const t = tournament(bracketTournament);
  const participants = (t.participantIds || []).map(player);
  let rounds = ['Cuartos de final', 'Semifinales', 'Final'];
  if (participants.length <= 4) rounds = ['Semifinales', 'Final'];
  else if (participants.length > 8) rounds = ['Octavos de final', 'Cuartos de final', 'Semifinales', 'Final'];

  const matchesFor = data.matches.filter(m => m.tournamentId === bracketTournament);
  const roundColumns = rounds.map(roundName => {
    const roundMatches = matchesFor.filter(m => m.round === roundName).sort((a, b) => (a.bracketIndex ?? 0) - (b.bracketIndex ?? 0));
    return `
      <div class="bracket-round">
        <div class="round-title">${roundName}</div>
        ${roundMatches.length ? roundMatches.map(m => bracketCard(player(m.player1), player(m.player2), m)).join('') : emptyBlock('Sin partidos', 'Genera los enfrentamientos.', 'match')}
      </div>`;
  });

  return `
  ${pageHead('Eliminación Directa', 'Cuadro de Juego (Brackets)', 'El camino a la final. Los ganadores avanzan automáticamente de ronda.', `${canWrite('bracket') ? btn('Generar enfrentamientos', 'generate-bracket', 'bracket') : ''}`)}
  <div class="toolbar">
    <select class="field-control" id="bracketSelect">
      ${data.tournaments.map(x => `<option value="${x.id}" ${x.id === bracketTournament ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}
    </select>
    <span class="role-tag">${esc(t.format || 'Eliminación directa')}</span>
    <span class="subtle" style="font-size:10px">Actualización automática al puntuar partidos</span>
  </div>
  <div class="panel">
    <div class="panel-head">
      <div><h2>${esc(t.name)}</h2><p>${esc(t.location)} · ${participants.length} participantes inscritos</p></div>
      <span class="pill">${esc(t.status)}</span>
    </div>
    <div class="bracket">${roundColumns.join('')}</div>
  </div>`;
}

function bracketCard(a, b, m) {
  const canAct = m && m.status !== 'Finalizado' && m.player1 && m.player2 && canWrite('matches');
  return `
  <div class="bracket-match">
    ${[a, b].map((p, i) => `
      <div class="bracket-player ${m?.winner === p.id ? 'winner' : ''}">
        <span class="avatar">${esc(p.avatar || initials(p.name))}</span>
        <span>${esc(p.name)}</span>
        <span class="score">${m ? (i === 0 ? m.score1 : m.score2) ?? '—' : '—'}</span>
      </div>
    `).join('')}
    ${canAct ? `
      <div style="display:flex;justify-content:flex-end;padding:4px 8px;background:#0d1419;border-top:1px solid rgba(255,255,255,.07)">
        <button class="btn sm ghost" data-action="live-score" data-id="${m.id}" style="font-size:10px;padding:3px 7px">
          ${icon('match')} Árbitro en vivo
        </button>
      </div>
    ` : ''}
  </div>`;
}

// --- RANKING VIEW ---
function rankingPage() {
  const list = standings();
  return `
  ${pageHead('Temporada 2025/26', 'Ranking Oficial', 'Tabla clasificatoria oficial. Cada victoria suma para la clasificación.', btn('Exportar ranking', 'export-ranking', 'download', 'ghost'))}
  <div class="grid stats-grid">
    ${stat('Líder actual', list[0]?.points || 0, 'trophy', 'Puntos acumulados')}
    ${stat('Partidos registrados', matchStats().done, 'match', 'Resultados oficiales', 'var(--blue)')}
    ${stat('Victorias registradas', Object.values(matchStats().wins).reduce((a, b) => a + b, 0), 'trend', 'En todas las categorías', 'var(--amber)')}
    ${stat('Jugadores clasificados', list.length, 'users', 'Ranking del club', 'var(--blue)')}
  </div>
  <div class="table-wrap">
    <div class="table-scroll">
      <table>
        <thead>
          <tr><th>Pos.</th><th>Jugador</th><th>Partidos</th><th>Victorias</th><th>Derrotas</th><th>% victorias</th><th>Puntos</th><th>Nivel</th></tr>
        </thead>
        <tbody>
          ${list.map((p, i) => `
            <tr>
              <td><strong style="font:600 15px 'Space Grotesk';color:${i === 0 ? '#f2ce76' : i < 3 ? '#c5d0d2' : '#77868e'}">${String(i + 1).padStart(2, '0')}</strong></td>
              <td>
                <div class="player-cell">
                  <span class="avatar">${esc(p.avatar)}</span>
                  <div><strong>${esc(p.name)}</strong><small>${esc(p.handle || p.id)}</small></div>
                </div>
              </td>
              <td>${p.played}</td>
              <td style="color:#c8f169">${p.wins}</td>
              <td>${p.losses}</td>
              <td>${p.pct}%</td>
              <td><strong>${p.points}</strong></td>
              <td><span class="pill">${esc(p.level)}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  </div>`;
}

// --- TABLES VIEW ---
function tablesPage() {
  return `
  ${pageHead('Infraestructura', 'Mesas de Juego', 'Monitor en tiempo real de las áreas de competencia.', `${currentUser.role === 'Administrador' ? `${btn('Nueva mesa', 'new-table', 'plus', 'ghost')}${btn('Administrar mesas', 'manage-tables', 'edit', 'ghost')}` : ''}`)}
  <div class="grid stats-grid">
    ${stat('Total de mesas', data.tables.length, 'table', 'Inventario del club')}
    ${stat('Disponibles', data.tables.filter(t => t.status === 'Disponible').length, 'trend', 'Listas para asignar')}
    ${stat('En juego', data.tables.filter(t => t.status === 'Ocupada').length, 'match', 'Partidos en curso', 'var(--blue)')}
    ${stat('Mantenimiento', data.tables.filter(t => t.status === 'Mantenimiento').length, 'settings', 'Fuera de servicio', 'var(--amber)')}
  </div>
  <div class="table-cards">
    ${data.tables.map(t => {
    const m = data.matches.find(x => x.id === t.matchId);
    return `
      <div class="table-card" style="padding:16px;background:linear-gradient(145deg,#162129,#10171d);border:1px solid #29363e;border-radius:14px;position:relative">
        <span class="table-status pill ${t.status === 'Disponible' ? '' : t.status === 'Mantenimiento' ? 'amber' : 'red'}" style="position:absolute;right:13px;top:14px">${esc(t.status)}</span>
        <div class="table-no" style="font:600 24px 'Space Grotesk';margin:12px 0 4px;color:#fff">${esc(t.id)}</div>
        <p style="color:#819099;font-size:10px;margin:0">${esc(t.location)}</p>
        ${m ? `
          <div class="assigned" style="border-top:1px solid rgba(255,255,255,.07);margin-top:12px;padding-top:10px;color:#b9c5c6;font-size:10px">
            ${esc(player(m.player1).name)} vs ${esc(player(m.player2).name)}<br>
            <span class="subtle">${m.time} · ${esc(tournament(m.tournamentId).name)}</span>
          </div>
        ` : `<div class="assigned" style="border-top:1px solid rgba(255,255,255,.07);margin-top:12px;padding-top:10px;color:#8899a2;font-size:10px">${t.status === 'Disponible' ? 'Lista para asignar' : 'Sin asignación activa'}</div>`}
        ${currentUser.role === 'Administrador' ? `
          <div style="display:flex;gap:6px;margin-top:10px">
            <button class="text-link" data-action="toggle-table" data-id="${t.id}">Estado</button>
            <button class="text-link" data-action="delete-table" data-id="${t.id}" style="color:var(--red);margin-left:auto">Eliminar</button>
          </div>
        ` : ''}
      </div>`;
  }).join('')}
  </div>`;
}

// --- REPORTS VIEW ---
function reportsPage() {
  let matches = data.matches.slice();
  if (reportFilterTournament) matches = matches.filter(m => m.tournamentId === reportFilterTournament);
  if (reportFilterPlayer) matches = matches.filter(m => m.player1 === reportFilterPlayer || m.player2 === reportFilterPlayer);
  if (reportFilterPeriod === 'Últimos 30 días') matches = matches.filter(m => new Date(m.date) >= new Date(d(-30)));
  else if (reportFilterPeriod === 'Últimos 90 días') matches = matches.filter(m => new Date(m.date) >= new Date(d(-90)));

  const done = matches.filter(m => m.status === 'Finalizado').length;
  const scheduled = matches.filter(m => m.status === 'Programado').length;
  const pending = matches.length - done - scheduled;
  const donePct = matches.length ? done / matches.length * 100 : 0;
  const scheduledEndPct = matches.length ? (done + scheduled) / matches.length * 100 : 0;
  const finishedTourneys = data.tournaments.filter(t => t.status === 'Finalizado').length;

  return `
  ${pageHead('Inteligencia Deportiva', 'Estadísticas y Reportes', 'Indicadores para el análisis deportivo y toma de decisiones.', btn('Descargar CSV', 'export-matches', 'download', 'ghost'))}
  <div class="toolbar">
    <select class="field-control" id="reportPeriod">
      <option ${reportFilterPeriod === 'Últimos 30 días' ? 'selected' : ''}>Últimos 30 días</option>
      <option ${reportFilterPeriod === 'Últimos 90 días' ? 'selected' : ''}>Últimos 90 días</option>
      <option ${reportFilterPeriod === 'Esta temporada' ? 'selected' : ''}>Esta temporada</option>
    </select>
    <select class="field-control" id="reportTournament">
      <option value="">Todos los torneos</option>
      ${data.tournaments.map(t => `<option value="${t.id}" ${reportFilterTournament === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
    </select>
    <select class="field-control" id="reportPlayer">
      <option value="">Todos los jugadores</option>
      ${data.players.map(p => `<option value="${p.id}" ${reportFilterPlayer === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
    </select>
  </div>
  <div class="grid stats-grid">
    ${stat('Partidos finalizados', done, 'match', 'Resultados confirmados')}
    ${stat('Torneos finalizados', finishedTourneys, 'trophy', 'Competencias cerradas', 'var(--blue)')}
    ${stat('Tasa de finalización', Math.round(done / Math.max(matches.length, 1) * 100) + '%', 'trend', 'Efectividad de juego', 'var(--amber)')}
    ${stat('Participaciones', data.tournaments.reduce((a, t) => a + t.players, 0), 'users', 'En todos los torneos', 'var(--blue)')}
  </div>
  <div class="grid report-grid">
    <div class="panel">
      <div class="panel-head"><div><h2>Rendimiento de jugadores</h2><p>Victorias vs. partidos disputados</p></div></div>
      <div class="chart-area large-chart"><canvas id="reportChart"></canvas></div>
    </div>
    <div class="panel">
      <div class="panel-head"><div><h2>Distribución de encuentros</h2><p>Estado de partidos seleccionados</p></div></div>
      <div class="donut-wrap">
        <div class="donut ${matches.length ? '' : 'empty'}" style="--done:${donePct}%;--scheduled-end:${scheduledEndPct}%"><div class="donut-label">${matches.length}<small>partidos</small></div></div>
        <div style="display:grid;gap:12px;font-size:11px;color:#9aa8ac">
          <span><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--lime);margin-right:8px"></i>Finalizados · ${done}</span>
          <span><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--blue);margin-right:8px"></i>Programados · ${scheduled}</span>
          <span><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--amber);margin-right:8px"></i>Pendientes · ${pending}</span>
        </div>
      </div>
    </div>
  </div>
  <div class="panel" style="margin-top:15px">
    <div class="panel-head"><div><h2>Actividad mensual de la temporada</h2><p>Partidos disputados mes a mes</p></div></div>
    <div class="chart-area"><canvas id="monthlyChart"></canvas></div>
  </div>`;
}

// --- USERS & DEMO ACCOUNTS VIEW ---
function usersPage() {
  return `
  ${pageHead('Administración', 'Usuarios y Permisos', 'Controla los accesos y credenciales del workspace.', btn('Añadir usuario', 'new-user'))}
  <div class="grid stats-grid">
    ${stat('Usuarios activos', data.users.length, 'users', 'Cuentas registradas')}
    ${stat('Roles disponibles', 4, 'settings', 'Permisos configurables', 'var(--blue)')}
    ${stat('Administradores', data.users.filter(u => u.role === 'Administrador').length, 'trophy', 'Acceso total', 'var(--amber)')}
    ${stat('Cuentas demo', data.users.length, 'database', 'Listas para probar', 'var(--blue)')}
  </div>
  <div class="table-wrap">
    <div class="table-scroll">
      <table>
        <thead><tr><th>Usuario</th><th>Correo electrónico</th><th>Rol</th><th>Jugador vinculado</th><th>Acciones</th></tr></thead>
        <tbody>
          ${data.users.map(u => `
            <tr>
              <td><div class="player-cell"><span class="avatar">${initials(u.name)}</span><div><strong>${esc(u.name)}</strong><small>${esc(u.id)}</small></div></div></td>
              <td>${esc(u.email)}</td>
              <td><span class="role-tag">${esc(u.role)}</span></td>
              <td>${u.playerId ? esc(player(u.playerId).name) : '—'}</td>
              <td>
                <div class="actions">
                  <button class="action-btn" data-action="edit-user" data-id="${u.id}" title="Editar usuario">${icon('edit')}</button>
                  ${u.id !== 'USR-01' ? `<button class="action-btn" data-action="delete-user" data-id="${u.id}" title="Eliminar">${icon('trash')}</button>` : ''}
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  </div>
  <div class="panel" style="margin-top:15px">
    <div class="panel-head"><div><h2>Cuentas de demostración</h2><p>Inicia sesión con un rol para comprobar las vistas restringidas y permisos.</p></div></div>
    <div class="login-grid">
      ${data.users.map(u => `
        <button class="login-choice" data-action="login-as" data-id="${u.id}">
          <strong>${esc(u.role)} · ${esc(u.name)}</strong>
          <small>${esc(u.email)} &nbsp; Entrar como este usuario</small>
        </button>
      `).join('')}
    </div>
  </div>`;
}

// --- SETTINGS VIEW ---
function settingsPage() {
  return `
  ${pageHead('Workspace', 'Configuración del Club', 'Ajusta la institución, formatos oficiales y copias de seguridad.', '')}
  <div class="settings-grid">
    <div class="panel settings-nav">
      ${[['institution', 'Institución'], ['appearance', 'Temas visuales'], ['scoring', 'Puntuación'], ['users', 'Usuarios y roles'], ['data', 'Respaldo y base de datos']].map(([id, l]) => `
        <button data-setting="${id}" class="${settingTab === id ? 'active' : ''}">${l}</button>
      `).join('')}
    </div>
    <div class="panel" id="settingsPanel"></div>
  </div>`;
}

function wireSettings() {
  const panel = $('#settingsPanel');
  if (!panel) return;

  if (settingTab === 'institution') {
    panel.innerHTML = `
      <div class="panel-head"><div><h2>Datos de la institución</h2><p>Información visible en cabeceras y reportes.</p></div></div>
      <form id="institutionForm" class="form-grid">
        <div class="form-field"><label>Nombre del club</label><input name="clubName" required value="${esc(data.settings.clubName)}"></div>
        <div class="form-field"><label>Nombre legal</label><input name="institution" value="${esc(data.settings.institution)}"></div>
        <div class="form-field full"><label>Correo de contacto</label><input type="email" name="email" value="${esc(data.settings.email)}"></div>
        <div class="form-field full"><button class="btn primary">Guardar cambios</button></div>
      </form>`;
  } else if (settingTab === 'appearance') {
    panel.innerHTML = `
      <div class="panel-head"><div><h2>Elige tu cancha</h2><p>Temas visuales de alto rendimiento adaptados a tenis de mesa.</p></div><span class="role-tag">4 PALETAS</span></div>
      <div class="theme-grid">
        ${themes.map(t => `
          <button class="theme-card ${data.settings.theme === t.id ? 'selected' : ''}" data-theme-choice="${t.id}">
            <span class="theme-preview" style="--swatch-bg:${t.bg};--swatch-a:${t.a};--swatch-b:${t.b}"><i></i><i></i></span>
            <span><strong>${t.name}</strong><small>${t.desc}</small></span>
            ${data.settings.theme === t.id ? '<span class="theme-check">✓</span>' : ''}
          </button>
        `).join('')}
      </div>`;
  } else if (settingTab === 'scoring') {
    panel.innerHTML = `
      <div class="panel-head"><div><h2>Formato de puntuación oficial ITTF</h2><p>Reglas estándar aplicadas en los partidos y marcadores.</p></div></div>
      <form id="scoringForm" class="form-grid">
        <div class="form-field"><label>Puntos para ganar set</label><input name="pointsToWin" type="number" min="5" max="21" required value="${data.settings.pointsToWin}"></div>
        <div class="form-field"><label>Diferencia mínima requerida</label><select name="winBy"><option value="2" ${data.settings.winBy === 2 ? 'selected' : ''}>2 puntos (Estándar ITTF)</option><option value="1" ${data.settings.winBy === 1 ? 'selected' : ''}>1 punto</option></select></div>
        <div class="form-field full"><button class="btn primary">Guardar puntuación</button></div>
      </form>`;
  } else if (settingTab === 'users') {
    panel.innerHTML = `
      <div class="panel-head"><div><h2>Matriz de roles y permisos</h2><p>Niveles de acceso del club.</p></div></div>
      ${Object.entries(roles).map(([role, items]) => `
        <div style="padding:12px 0;border-bottom:1px solid rgba(255,255,255,.06)">
          <strong style="font-size:12px;color:#fff">${role}</strong>
          <p class="subtle" style="font-size:10px;margin:4px 0">${items.map(k => navItems.find(n => n[0] === k)?.[1]).join(' · ')}</p>
        </div>
      `).join('')}
      <button class="btn" style="margin-top:15px" data-page="users">Gestionar cuentas</button>`;
  } else {
    panel.innerHTML = `
      <div class="panel-head"><div><h2>Respaldo y Base de Datos</h2><p>Descarga copias de seguridad completas o restaura tu información en 1 clic.</p></div></div>
      <div style="display:grid;gap:12px">
        <div style="padding:14px;border:1px solid #283944;border-radius:10px;background:#141f27">
          <strong style="display:block;font-size:12px;margin-bottom:6px;color:#fff">Copia de seguridad completa (JSON)</strong>
          <p class="subtle" style="font-size:10px;margin:0 0 10px">Guarda todo el estado del club (jugadores, torneos, partidos, mesas, fotos de perfil y chats).</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn primary sm" data-action="export-backup">${icon('download')} Descargar respaldo JSON</button>
            <label class="btn sm" style="cursor:pointer">${icon('upload')} Restaurar archivo JSON<input type="file" id="importJsonInput" accept=".json" style="display:none"></label>
          </div>
        </div>
        <div style="padding:14px;border:1px solid #283944;border-radius:10px;background:#141f27">
          <strong style="display:block;font-size:12px;margin-bottom:6px;color:#fff">Exportaciones en hojas de cálculo (CSV)</strong>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn sm" data-action="export-players">Jugadores CSV</button>
            <button class="btn sm" data-action="export-tournaments">Torneos CSV</button>
            <button class="btn sm" data-action="export-matches">Partidos CSV</button>
            <button class="btn sm" data-action="export-ranking">Ranking CSV</button>
          </div>
        </div>
        <button class="btn danger" data-action="reset-data" style="justify-content:flex-start">${icon('trash')} Restaurar datos de fábrica</button>
      </div>`;
  }

  if (settingTab === 'appearance') {
    $$('[data-theme-choice]').forEach(button => {
      button.onclick = () => {
        data.settings.theme = button.dataset.themeChoice;
        applyTheme(data.settings.theme);
        save();
        renderPage();
        toast(`Tema ${themes.find(t => t.id === data.settings.theme).name} aplicado`);
      };
    });
  }

  const importInput = $('#importJsonInput');
  if (importInput) {
    importInput.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const parsed = JSON.parse(evt.target.result);
          if (!parsed.players || !parsed.tournaments || !parsed.matches) {
            throw new Error('Estructura de respaldo no válida');
          }
          data = parsed;
          currentUser = data.users[0] || currentUser;
          save();
          updateUser();
          applyTheme();
          renderNav();
          renderPage();
          toast('Copia de seguridad restaurada correctamente');
        } catch (err) {
          toast('Error al leer el archivo JSON: ' + err.message, 'error');
        }
      };
      reader.readAsText(file);
    };
  }
  wireCommonActions();
}

// --- RENDER PAGE ROUTER ---
function renderPage() {
  const routes = {
    dashboard,
    notifications: notificationsPage,
    players: playersPage,
    'my-profile': () => renderInstagramProfile(currentUser.playerId || 'PP-1001'),
    friends: friendsPage,
    chat: chatPage,
    tournaments: tournamentsPage,
    matches: matchesPage,
    bracket: bracketPage,
    ranking: rankingPage,
    tables: tablesPage,
    reports: reportsPage,
    users: usersPage,
    settings: settingsPage
  };

  const fn = routes[page] || dashboard;
  $('#appContent').innerHTML = `<div class="animate-in">${fn()}</div>`;
  wirePage();
  animateCounters();

  if (!canScheduleMatches()) $$('#appContent [data-action="new-match"]').forEach(b => b.remove());
  if (page === 'dashboard') drawActivity();
  if (page === 'reports') drawReports();
  if (page === 'settings') wireSettings();
  if (page === 'chat') wireChatEvents();

  // Tab wire for Instagram Profile
  $$('[data-ig-tab]').forEach(tabBtn => {
    tabBtn.onclick = () => {
      activeProfileTab = tabBtn.dataset.igTab;
      sound.hit();
      const targetP = data.players.find(x => x.id === viewingPlayerId) || data.players[0];
      $('#igTabContent').innerHTML = renderProfileTabContent(activeProfileTab, targetP, data.posts.filter(p => p.playerId === targetP.id), data.matches.filter(m => m.status === 'Finalizado' && (m.player1 === targetP.id || m.player2 === targetP.id)));
      $$('[data-ig-tab]').forEach(b => b.classList.remove('active'));
      tabBtn.classList.add('active');
      wireCommonActions();
    };
  });
}

function wirePage() {
  wireCommonActions();
  $$('[data-page]').forEach(x => x.onclick = () => navigate(x.dataset.page));
  $$('[data-action]').forEach(el => el.onclick = () => doAction(el.dataset.action, el.dataset.id));
  $$('[data-sort]').forEach(b => b.onclick = () => {
    const key = b.dataset.sort;
    sortState = { key, dir: sortState.key === key ? -sortState.dir : 1 };
    renderPage();
  });

  const ps = $('#playerSearch');
  if (ps) {
    ps.oninput = () => {
      $('#globalSearch').value = ps.value;
      renderPage();
      const n = $('#playerSearch');
      n?.focus();
      n?.setSelectionRange(n.value.length, n.value.length);
    };
  }
  const lf = $('#levelFilter');
  if (lf) lf.onchange = () => { playerFilter = lf.value; renderPage(); };
  const sf = $('#statusFilter');
  if (sf) sf.onchange = () => {
    $$('[data-player-row]').forEach(r => r.classList.toggle('hidden', sf.value !== 'Todos' && data.players.find(p => p.id === r.dataset.playerRow)?.status !== sf.value));
  };
  const tf = $('#tournamentFilter');
  if (tf) tf.onchange = () => { tournamentFilter = tf.value; renderPage(); };
  $$('[data-page-number]').forEach(b => b.onclick = () => { pageNum = Number(b.dataset.pageNumber); renderPage(); });

  const mf = $('#matchFilter'), mt = $('#matchTournament');
  if (mf || mt) {
    const filter = () => $$('[data-match-row]').forEach(r => r.classList.toggle('hidden', (mf?.value !== 'Todos los estados' && mf?.value !== r.dataset.state) || (mt?.value && mt.value !== r.dataset.tournament)));
    mf && (mf.onchange = filter);
    mt && (mt.onchange = filter);
  }

  const bs = $('#bracketSelect');
  if (bs) bs.onchange = () => { bracketTournament = bs.value; renderPage(); };
  $$('[data-setting]').forEach(b => b.onclick = () => { settingTab = b.dataset.setting; renderPage(); });

  const rp = $('#reportPeriod'), rt = $('#reportTournament'), rpl = $('#reportPlayer');
  if (rp) rp.onchange = () => { reportFilterPeriod = rp.value; renderPage(); };
  if (rt) rt.onchange = () => { reportFilterTournament = rt.value; renderPage(); };
  if (rpl) rpl.onchange = () => { reportFilterPlayer = rpl.value; renderPage(); };

  wireSettingsForms();
}

function wireCommonActions() {
  $$('[data-action]').forEach(el => {
    if (!el.dataset.bound) {
      el.dataset.bound = '1';
      el.onclick = () => doAction(el.dataset.action, el.dataset.id);
    }
  });
  $$('[data-page]').forEach(el => {
    if (!el.dataset.bound) {
      el.dataset.bound = '1';
      el.onclick = () => navigate(el.dataset.page);
    }
  });
}

function wireSettingsForms() {
  const inst = $('#institutionForm');
  if (inst) inst.onsubmit = e => {
    e.preventDefault();
    Object.assign(data.settings, Object.fromEntries(new FormData(inst)));
    save();
    updateUser();
    toast('Datos de institución guardados');
    renderPage();
  };
  const score = $('#scoringForm');
  if (score) score.onsubmit = e => {
    e.preventDefault();
    const f = new FormData(score);
    data.settings.pointsToWin = Number(f.get('pointsToWin'));
    data.settings.winBy = Number(f.get('winBy'));
    save();
    toast('Formato de puntuación actualizado');
  };
}

function formField(label, name, value = '', type = 'text', opts = null, required = true) {
  let input;
  if (opts) input = `<select name="${name}" ${required ? 'required' : ''}>${opts.map(o => `<option value="${esc(o)}" ${String(value) === String(o) ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  else input = `<input name="${name}" type="${type}" value="${esc(value)}" ${required ? 'required' : ''}>`;
  return `<div class="form-field"><label>${label}</label>${input}</div>`;
}

function openModal(title, subtitle, body, foot, submit = null, wide = false) {
  $('#modalTitle').textContent = title;
  $('#modalSubtitle').textContent = subtitle;
  $('#modalBody').innerHTML = body;
  $('#modalFoot').innerHTML = foot;
  $('#modal').classList.toggle('wide', wide);
  $('#modalBackdrop').classList.add('open');
  modalSubmit = submit;
  $('#modalFoot').querySelector('[data-submit]')?.addEventListener('click', () => modalSubmit?.());
  $('#modalClose').onclick = closeModal;
  $('#modalBackdrop').onclick = e => { if (e.target === $('#modalBackdrop')) closeModal(); };
}

function closeModal() {
  $('#modalBackdrop').classList.remove('open');
  modalSubmit = null;
  liveMatchState = null;
}

// --- ACTIONS HUB ---
function doAction(action, id) {
  const managerActions = ['new-player', 'edit-player', 'delete-player', 'new-tournament', 'edit-tournament', 'delete-tournament', 'add-participant', 'new-match', 'generate-bracket'];
  if (managerActions.includes(action) && !['Administrador', 'Organizador'].includes(currentUser.role)) {
    toast('Tu rol no tiene permiso para esta acción', 'error');
    return;
  }
  if (['edit-match', 'delete-match', 'manage-tables', 'toggle-table', 'new-table', 'delete-table', 'new-user', 'edit-user', 'delete-user', 'reset-data'].includes(action) && currentUser.role !== 'Administrador') {
    toast('Solo un administrador puede realizar esta acción', 'error');
    return;
  }
  if (action === 'score-match' || action === 'live-score') {
    const m = data.matches.find(x => x.id === id);
    if (!m?.player1 || !m?.player2) {
      toast('Este partido aún no tiene ambos jugadores asignados', 'error');
      return;
    }
  }

  sound.hit();
  switch (action) {
    case 'new-player': playerForm(); break;
    case 'edit-player': playerForm(data.players.find(p => p.id === id)); break;
    case 'delete-player':
      confirmDelete('jugador', id, () => {
        if (data.matches.some(m => m.player1 === id || m.player2 === id)) {
          toast('No se puede eliminar: el jugador tiene partidos asociados', 'error');
          return;
        }
        data.players = data.players.filter(p => p.id !== id);
        data.tournaments.forEach(t => {
          t.participantIds = t.participantIds.filter(pid => pid !== id);
          t.players = t.participantIds.length;
        });
        save();
        renderPage();
        toast('Jugador eliminado');
      });
      break;
    case 'view-ig-profile':
      $('#appContent').innerHTML = `<div class="animate-in">${renderInstagramProfile(id)}</div>`;
      wirePage();
      break;
    case 'new-post': newPostModal(); break;
    case 'view-post': viewPostModal(id); break;
    case 'edit-ig-profile': editProfileModal(); break;
    case 'open-chat':
      activeChatThreadId = `th-${id}`;
      if (!data.chats.some(c => c.threadId === activeChatThreadId)) {
        data.chats.push({
          threadId: activeChatThreadId,
          playerA: currentUser.playerId || 'PP-1001',
          playerB: id,
          messages: [{ id: `m-${Date.now()}`, from: id, text: '¡Hola! ¿Cuándo jugamos?', time: 'Reciente', date: iso(today) }]
        });
        save();
      }
      navigate('chat');
      break;
    case 'challenge-player':
      matchForm({ player1: currentUser.playerId || 'PP-1001', player2: id, round: 'Reto Amistoso' });
      break;
    case 'new-tournament': tournamentForm(); break;
    case 'edit-tournament': tournamentForm(data.tournaments.find(t => t.id === id)); break;
    case 'delete-tournament':
      confirmDelete('torneo', id, () => {
        if (data.matches.some(m => m.tournamentId === id)) {
          toast('No se puede eliminar: el torneo tiene partidos asociados', 'error');
          return;
        }
        data.tournaments = data.tournaments.filter(t => t.id !== id);
        save();
        renderPage();
        toast('Torneo eliminado');
      });
      break;
    case 'add-participant': addParticipant(id); break;
    case 'new-match': matchForm(); break;
    case 'edit-match': matchForm(data.matches.find(m => m.id === id)); break;
    case 'delete-match':
      confirmDelete('partido', id, () => {
        data.matches = data.matches.filter(m => m.id !== id);
        save();
        renderPage();
        toast('Partido eliminado');
      });
      break;
    case 'score-match': scoreMatch(id); break;
    case 'live-score': liveScoreModal(id); break;
    case 'match-detail': matchDetail(id); break;
    case 'open-bracket': bracketTournament = id; navigate('bracket'); break;
    case 'generate-bracket': generateBracket(); break;
    case 'toggle-table': toggleTable(id); break;
    case 'manage-tables': manageTables(); break;
    case 'new-table': newTableForm(); break;
    case 'delete-table': deleteTable(id); break;
    case 'new-user': userForm(); break;
    case 'edit-user': userForm(data.users.find(u => u.id === id)); break;
    case 'delete-user':
      confirmDelete('usuario', id, () => {
        data.users = data.users.filter(u => u.id !== id);
        save();
        renderPage();
        toast('Usuario eliminado');
      });
      break;
    case 'login-as': loginAs(id); break;
    case 'export-players': exportCSV('jugadores', data.players); break;
    case 'export-tournaments': exportCSV('torneos', data.tournaments); break;
    case 'export-matches':
      exportCSV('partidos', data.matches.map(m => ({ ...m, jugador1: player(m.player1).name, jugador2: player(m.player2).name, ganador: m.winner ? player(m.winner).name : '', torneo: tournament(m.tournamentId).name })));
      break;
    case 'export-ranking': exportCSV('ranking', standings()); break;
    case 'export-backup': exportBackupJson(); break;
    case 'goto-tournaments': navigate('tournaments'); break;
    case 'reset-data': resetData(); break;
  }
}

function confirmDelete(type, id, fn) {
  openModal(`Eliminar ${type}`, `Esta acción no se puede deshacer.`, `<p style="font-size:12px;color:#acb8bb">¿Confirmas que deseas eliminar este elemento del sistema?</p>`, `<button class="btn" data-cancel>Cancelar</button><button class="btn danger" data-submit>Eliminar</button>`, () => { closeModal(); fn(); });
  $('#modalFoot [data-cancel]').onclick = closeModal;
}

function playerForm(p = null) {
  const edit = !!p;
  openModal(edit ? 'Editar jugador' : 'Nuevo jugador', edit ? 'Actualiza la información del perfil.' : 'Completa los datos para registrar un miembro en el club.', `
    <form id="entityForm" class="form-grid">
      ${formField('Nombre completo', 'name', p?.name || '')}
      ${formField('Documento de identidad', 'document', p?.document || '')}
      ${formField('Edad', 'age', p?.age || '', 'number')}
      ${formField('Género', 'gender', p?.gender || 'Femenino', null, ['Femenino', 'Masculino', 'No especificado'])}
      ${formField('Correo electrónico', 'email', p?.email || '', 'email')}
      ${formField('Teléfono', 'phone', p?.phone || '', 'tel')}
      ${formField('Nivel de juego', 'level', p?.level || 'Intermedio', null, ['Principiante', 'Intermedio', 'Avanzado', 'Élite'])}
      ${formField('Estado', 'status', p?.status || 'Activo', null, ['Activo', 'Inactivo'])}
      <div class="form-field full">
        <label for="gearDescription">Descripción de paleta y cauchos <span class="role-tag">OBLIGATORIA</span></label>
        <textarea id="gearDescription" name="gearDescription" maxlength="500" required placeholder="Ej.: madera ofensiva de 5 capas; caucho tensor en el derecho y caucho de control en el revés.">${esc(p?.gearDescription || '')}</textarea>
        <small class="subtle">Hasta 500 caracteres. Detalla madera, cauchos y estilo.</small>
      </div>
    </form>
  `, `<button class="btn" data-cancel>Cancelar</button><button class="btn primary" data-submit>${edit ? 'Guardar cambios' : 'Crear jugador'}</button>`, () => {
    const f = $('#entityForm');
    if (!f.reportValidity()) return;
    const o = Object.fromEntries(new FormData(f));
    o.gearDescription = o.gearDescription.trim();
    o.age = Number(o.age);
    if (!edit && data.players.some(x => x.document === o.document)) {
      toast('Ya existe un jugador con ese número de documento', 'error');
      return;
    }
    if (edit) {
      Object.assign(p, o);
    } else {
      data.players.push({
        id: `PP-${1001 + Math.max(0, ...data.players.map(x => Number(x.id.slice(3)) - 1001)) + 1}`,
        ...o,
        handle: `@${o.name.replace(/\s+/g, '').toLowerCase()}`,
        followers: 120,
        following: 80,
        bio: 'Jugador nuevo en Club Center.',
        joined: iso(today),
        points: 400,
        avatar: initials(o.name)
      });
    }
    save();
    closeModal();
    renderPage();
    toast(edit ? 'Perfil actualizado' : 'Jugador creado exitosamente');
  });
  $('#modalFoot [data-cancel]').onclick = closeModal;
}

function tournamentForm(t = null) {
  const edit = !!t;
  openModal(edit ? 'Editar torneo' : 'Crear torneo', 'Configura las fechas, sede y cupos.', `
    <form id="entityForm" class="form-grid">
      ${formField('Nombre del torneo', 'name', t?.name || '')}
      ${formField('Modalidad', 'format', t?.format || 'Eliminación directa', null, ['Eliminación directa', 'Todos contra todos', 'Fase de grupos'])}
      ${formField('Fecha de inicio', 'start', t?.start || d(7), 'date')}
      ${formField('Fecha de finalización', 'end', t?.end || d(8), 'date')}
      ${formField('Ubicación / Sede', 'location', t?.location || '')}
      ${formField('Cupo máximo', 'capacity', t?.capacity || 16, 'number')}
      ${formField('Estado', 'status', t?.status || 'Inscripciones', null, ['Inscripciones', 'En curso', 'Finalizado'])}
      <div class="form-field full"><label>Descripción</label><textarea name="description">${esc(t?.description || '')}</textarea></div>
    </form>
  `, `<button class="btn" data-cancel>Cancelar</button><button class="btn primary" data-submit>${edit ? 'Guardar cambios' : 'Crear torneo'}</button>`, () => {
    const f = $('#entityForm');
    if (!f.reportValidity()) return;
    const o = Object.fromEntries(new FormData(f));
    o.capacity = Number(o.capacity);
    if (new Date(o.end) < new Date(o.start)) {
      toast('La fecha final debe ser posterior al inicio', 'error');
      return;
    }
    if (edit) {
      Object.assign(t, o);
      t.players = t.participantIds.length;
    } else {
      data.tournaments.push({ id: `TOR-${Date.now().toString().slice(-6)}`, ...o, players: 0, participantIds: [] });
    }
    save();
    closeModal();
    renderPage();
    toast(edit ? 'Torneo actualizado' : 'Torneo creado exitosamente');
  });
  $('#modalFoot [data-cancel]').onclick = closeModal;
}

function addParticipant(tid) {
  const t = tournament(tid);
  const available = data.players.filter(p => !t.participantIds.includes(p.id));
  if (!available.length) {
    toast('Todos los jugadores ya están inscritos en este torneo', 'error');
    return;
  }
  openModal('Inscribir jugador', t.name, `
    <form id="entityForm" class="form-grid">
      <div class="form-field full">
        <label>Seleccionar jugador</label>
        <select name="playerId" required>
          ${available.map(p => `<option value="${p.id}">${esc(p.name)} · ${esc(p.id)} (${p.level})</option>`).join('')}
        </select>
      </div>
    </form>
    <p class="subtle" style="font-size:10px">Cupos restantes: ${Math.max(0, t.capacity - t.players)}</p>
  `, `<button class="btn" data-cancel>Cancelar</button><button class="btn primary" data-submit>Inscribir</button>`, () => {
    if (t.players >= t.capacity) {
      toast('El torneo alcanzó su cupo máximo', 'error');
      return;
    }
    const playerId = new FormData($('#entityForm')).get('playerId');
    if (t.participantIds.includes(playerId)) {
      toast('Este jugador ya está inscrito', 'error');
      return;
    }
    t.participantIds.push(playerId);
    t.players = t.participantIds.length;
    save();
    closeModal();
    renderPage();
    toast(`${player(playerId).name} inscrito con éxito`);
  });
  $('#modalFoot [data-cancel]').onclick = closeModal;
}

function matchForm(m = null) {
  const edit = !!m;
  const players = data.players;
  openModal(edit ? 'Editar partido' : 'Programar partido', 'Asigna enfrentamiento, mesa y horario.', `
    <form id="entityForm" class="form-grid">
      ${formField('Torneo', 'tournamentId', m?.tournamentId || data.tournaments[0]?.id, null, data.tournaments.map(t => t.id))}
      ${formField('Ronda', 'round', m?.round || 'Ronda 1', null, ['Ronda 1', 'Octavos de final', 'Cuartos de final', 'Semifinales', 'Final', 'Reto Amistoso'])}
      ${formField('Jugador 1', 'player1', m?.player1 || players[0]?.id, null, players.map(p => p.id))}
      ${formField('Jugador 2', 'player2', m?.player2 || players[1]?.id, null, players.map(p => p.id))}
      ${formField('Fecha', 'date', m?.date || d(1), 'date')}
      ${formField('Hora', 'time', m?.time || '18:00', 'time')}
      ${formField('Mesa', 'tableId', m?.tableId || data.tables[0]?.id, null, data.tables.map(t => t.id))}
      ${formField('Estado', 'status', m?.status || 'Programado', null, ['Programado', 'Pendiente', 'En juego'])}
    </form>
  `, `<button class="btn" data-cancel>Cancelar</button><button class="btn primary" data-submit>${edit ? 'Guardar' : 'Programar partido'}</button>`, () => {
    const f = $('#entityForm');
    if (!f.reportValidity()) return;
    const o = Object.fromEntries(new FormData(f));
    if (o.player1 === o.player2) {
      toast('Un jugador no puede enfrentarse a sí mismo', 'error');
      return;
    }
    if (edit) {
      Object.assign(m, o);
    } else {
      data.matches.push({ id: `PM-${Date.now().toString().slice(-6)}`, ...o, score1: null, score2: null, winner: null });
    }
    const table = data.tables.find(t => t.id === o.tableId);
    if (table && o.status === 'En juego') {
      table.status = 'Ocupada';
      table.matchId = m?.id || data.matches[data.matches.length - 1].id;
    }
    save();
    closeModal();
    renderPage();
    toast(edit ? 'Partido actualizado' : 'Partido programado con éxito');
  });
  $('#modalFoot [data-cancel]').onclick = closeModal;
}

function scoreMatch(id) {
  const m = data.matches.find(x => x.id === id);
  if (!m) return;
  const p1 = player(m.player1), p2 = player(m.player2);
  openModal('Registrar resultado directo', `${m.id} · ${tournament(m.tournamentId).name}`, `
    <div class="match-board">
      <div class="match-side"><span class="avatar">${esc(p1.avatar)}</span><strong>${esc(p1.name)}</strong><small>Jugador 1</small><div class="score-control"><input id="score1" type="number" min="0" value="${m.score1 || 0}"></div></div>
      <div class="vs">VS</div>
      <div class="match-side"><span class="avatar">${esc(p2.avatar)}</span><strong>${esc(p2.name)}</strong><small>Jugador 2</small><div class="score-control"><input id="score2" type="number" min="0" value="${m.score2 || 0}"></div></div>
    </div>
    <p class="subtle" style="font-size:10px;text-align:center;margin:15px 0 0">Regla ITTF: primer jugador en alcanzar ${data.settings.pointsToWin} puntos con diferencia de al menos ${data.settings.winBy}.</p>
  `, `<button class="btn" data-cancel>Cancelar</button><button class="btn primary" data-submit>Confirmar resultado</button>`, () => {
    const a = Number($('#score1').value), b = Number($('#score2').value), to = data.settings.pointsToWin, by = data.settings.winBy;
    if (a < 0 || b < 0 || a === b) {
      toast('Ingresa un marcador válido con un ganador claro', 'error');
      return;
    }
    if (Math.max(a, b) < to || Math.abs(a - b) < by) {
      toast(`El ganador debe alcanzar al menos ${to} puntos con diferencia de ${by}`, 'error');
      return;
    }
    finalizeMatch(m, a, b);
    closeModal();
    renderPage();
  });
  $('#modalFoot [data-cancel]').onclick = closeModal;
}

function liveScoreModal(id) {
  const m = data.matches.find(x => x.id === id);
  if (!m) return;
  const p1 = player(m.player1), p2 = player(m.player2);
  liveMatchState = { matchId: id, score1: m.score1 || 0, score2: m.score2 || 0, server: 1 };

  const renderLiveModal = () => {
    const s = liveMatchState;
    const totalPoints = s.score1 + s.score2;
    const isDeuce = s.score1 >= (data.settings.pointsToWin - 1) && s.score2 >= (data.settings.pointsToWin - 1);
    s.server = isDeuce ? (totalPoints % 2 === 0 ? 1 : 2) : (Math.floor(totalPoints / 2) % 2 === 0 ? 1 : 2);

    const bodyHtml = `
    <div class="live-scoreboard">
      <div class="live-team ${s.server === 1 ? 'serving' : ''}">
        <div style="display:flex;align-items:center;gap:12px">
          <span class="avatar" style="width:42px;height:42px;font-size:14px">${esc(p1.avatar)}</span>
          <div>
            <strong style="font-size:14px">${esc(p1.name)}</strong>
            <small style="display:block;color:#87959c;font-size:10px">${p1.level} ${s.server === 1 ? '<span class="live-serve-pill">AL SERVICIO</span>' : ''}</small>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          <button class="live-btn" id="liveMinus1">-</button>
          <span class="live-score">${s.score1}</span>
          <button class="live-btn" id="livePlus1" style="background:var(--lime);color:#10170a;border-color:var(--lime)">+</button>
        </div>
      </div>

      <div class="live-team ${s.server === 2 ? 'serving' : ''}">
        <div style="display:flex;align-items:center;gap:12px">
          <span class="avatar" style="width:42px;height:42px;font-size:14px">${esc(p2.avatar)}</span>
          <div>
            <strong style="font-size:14px">${esc(p2.name)}</strong>
            <small style="display:block;color:#87959c;font-size:10px">${p2.level} ${s.server === 2 ? '<span class="live-serve-pill">AL SERVICIO</span>' : ''}</small>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          <button class="live-btn" id="liveMinus2">-</button>
          <span class="live-score">${s.score2}</span>
          <button class="live-btn" id="livePlus2" style="background:var(--lime);color:#10170a;border-color:var(--lime)">+</button>
        </div>
      </div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px">
      <span class="subtle" style="font-size:11px">Servicio: ${isDeuce ? 'Cada 1 punto (Deuce)' : 'Cada 2 puntos'} · Mesa ${m.tableId}</span>
      <button class="btn sm ghost" id="resetLiveSet">Reiniciar set a 0-0</button>
    </div>`;

    $('#modalBody').innerHTML = bodyHtml;
    $('#livePlus1').onclick = () => { sound.point(); s.score1++; checkLiveWin(); renderLiveModal(); };
    $('#liveMinus1').onclick = () => { if (s.score1 > 0) s.score1--; sound.hit(); renderLiveModal(); };
    $('#livePlus2').onclick = () => { sound.point(); s.score2++; checkLiveWin(); renderLiveModal(); };
    $('#liveMinus2').onclick = () => { if (s.score2 > 0) s.score2--; sound.hit(); renderLiveModal(); };
    $('#resetLiveSet').onclick = () => { s.score1 = 0; s.score2 = 0; sound.hit(); renderLiveModal(); };
  };

  const checkLiveWin = () => {
    const s = liveMatchState;
    const to = data.settings.pointsToWin, by = data.settings.winBy;
    if (Math.max(s.score1, s.score2) >= to && Math.abs(s.score1 - s.score2) >= by) {
      sound.win();
      const winnerName = s.score1 > s.score2 ? p1.name : p2.name;
      toast(`¡Punto de partido ganado por ${winnerName}!`);
    }
  };

  openModal('Marcador en vivo · Árbitro oficial', `${m.id} — ${p1.name} vs ${p2.name}`, '', `<button class="btn" data-cancel>Pausar / Cerrar</button><button class="btn primary" id="confirmLiveFinish">Confirmar final del partido</button>`, null, true);
  renderLiveModal();

  $('#modalFoot [data-cancel]').onclick = closeModal;
  $('#confirmLiveFinish').onclick = () => {
    const s = liveMatchState;
    const to = data.settings.pointsToWin, by = data.settings.winBy;
    if (Math.max(s.score1, s.score2) < to || Math.abs(s.score1 - s.score2) < by) {
      if (!confirm(`El marcador actual (${s.score1} - ${s.score2}) no cumple la regla de set (${to} pts con ventaja de ${by}). ¿Deseas guardarlo de todos modos?`)) return;
    }
    finalizeMatch(m, s.score1, s.score2);
    closeModal();
    renderPage();
  };
}

function finalizeMatch(m, score1, score2) {
  m.score1 = score1;
  m.score2 = score2;
  m.winner = score1 > score2 ? m.player1 : m.player2;
  m.status = 'Finalizado';
  const table = data.tables.find(t => t.id === m.tableId);
  if (table) { table.status = 'Disponible'; table.matchId = null; }
  const winner = player(m.winner);
  winner.points += 12;
  advanceBracket(m);
  save();
  sound.win();
  toast(`Resultado oficial guardado · Victoria para ${winner.name}`);
}

function advanceBracket(match) {
  const nextRound = { 'Octavos de final': 'Cuartos de final', 'Cuartos de final': 'Semifinales', 'Semifinales': 'Final' }[match.round];
  if (!nextRound) return;
  const prior = data.matches.filter(m => m.tournamentId === match.tournamentId && m.round === match.round).sort((a, b) => (a.bracketIndex ?? 0) - (b.bracketIndex ?? 0));
  const index = match.bracketIndex ?? prior.indexOf(match);
  const nextIndex = Math.floor(index / 2);
  let next = data.matches.find(m => m.tournamentId === match.tournamentId && m.round === nextRound && m.bracketIndex === nextIndex);
  if (!next) {
    next = { id: `PM-${Date.now().toString().slice(-6)}`, tournamentId: match.tournamentId, player1: null, player2: null, date: d(1), time: '18:00', tableId: 'M01', round: nextRound, bracketIndex: nextIndex, score1: null, score2: null, winner: null, status: 'Pendiente' };
    data.matches.push(next);
  }
  const slot = index % 2 === 0 ? 'player1' : 'player2';
  next[slot] = match.winner;
  next.status = next.player1 && next.player2 ? 'Programado' : 'Pendiente';
}

function generateBracket() {
  if (!canWrite('bracket')) return;
  const t = tournament(bracketTournament);
  if (!t) { toast('Selecciona un torneo válido', 'error'); return; }
  const entrants = (t.participantIds || []).map(player);
  if (entrants.length < 2) { toast('Se necesitan al menos dos jugadores inscritos', 'error'); return; }

  let round = 'Cuartos de final';
  let targetCount = 8;
  if (entrants.length <= 4) { round = 'Semifinales'; targetCount = 4; }
  else if (entrants.length > 8) { round = 'Octavos de final'; targetCount = 16; }

  const seeded = entrants.slice(0, targetCount);
  for (let i = 0; i + 1 < seeded.length; i += 2) {
    const index = Math.floor(i / 2);
    const exists = data.matches.some(m => m.tournamentId === t.id && m.round === round && m.bracketIndex === index);
    if (!exists) {
      data.matches.push({
        id: `PM-${Date.now().toString().slice(-5)}${i}`,
        tournamentId: t.id,
        player1: seeded[i].id,
        player2: seeded[i + 1].id,
        date: d(1),
        time: `${10 + index}:00`,
        tableId: data.tables[index % data.tables.length].id,
        round,
        bracketIndex: index,
        score1: null,
        score2: null,
        winner: null,
        status: 'Programado'
      });
    }
  }
  save();
  renderPage();
  toast(`Cuadro generado para ${seeded.length} participantes`);
}

function matchDetail(id) {
  const m = data.matches.find(x => x.id === id);
  openModal(`${m.id} · Detalle del partido`, `${tournament(m.tournamentId).name} · ${m.round}`, `
    <div class="match-board">
      <div class="match-side"><span class="avatar">${esc(player(m.player1).avatar)}</span><strong>${esc(player(m.player1).name)}</strong><small>${m.status === 'Finalizado' && m.winner === m.player1 ? 'Ganador' : ''}</small><div class="score-control"><span style="font-size:32px;color:var(--lime);font-weight:700">${m.score1 ?? '—'}</span></div></div>
      <div class="vs">VS</div>
      <div class="match-side"><span class="avatar">${esc(player(m.player2).avatar)}</span><strong>${esc(player(m.player2).name)}</strong><small>${m.status === 'Finalizado' && m.winner === m.player2 ? 'Ganador' : ''}</small><div class="score-control"><span style="font-size:32px;color:var(--lime);font-weight:700">${m.score2 ?? '—'}</span></div></div>
    </div>
    <p class="subtle" style="text-align:center;font-size:11px">${formatDate(m.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · ${m.time} · Mesa ${m.tableId} · Estado: ${m.status}</p>
  `, `<button class="btn" data-cancel>Cerrar</button>${m.status !== 'Finalizado' && canWrite('matches') ? `<button class="btn primary" data-submit>Registrar resultado</button>` : ''}`, () => { closeModal(); scoreMatch(id); });
  $('#modalFoot [data-cancel]').onclick = closeModal;
}

function toggleTable(id) {
  const t = data.tables.find(x => x.id === id);
  if (!t) return;
  const cycle = ['Disponible', 'Ocupada', 'Mantenimiento'];
  t.status = cycle[(cycle.indexOf(t.status) + 1) % cycle.length];
  if (t.status !== 'Ocupada') t.matchId = null;
  save();
  renderPage();
  toast(`${t.id}: ${t.status}`);
}

function newTableForm() {
  const nextNo = 'M' + String(data.tables.length + 1).padStart(2, '0');
  openModal('Nueva mesa de juego', 'Añade una mesa al club.', `<form id="tableForm" class="form-grid">${formField('Código de mesa', 'id', nextNo)}${formField('Ubicación / Sala', 'location', 'Arena principal')}${formField('Estado inicial', 'status', 'Disponible', null, ['Disponible', 'Mantenimiento'])}</form>`, `<button class="btn" data-cancel>Cancelar</button><button class="btn primary" data-submit>Agregar mesa</button>`, () => {
    const f = $('#tableForm');
    if (!f.reportValidity()) return;
    const o = Object.fromEntries(new FormData(f));
    if (data.tables.some(t => t.id === o.id)) {
      toast('Ya existe una mesa con ese código', 'error');
      return;
    }
    data.tables.push({ ...o, matchId: null });
    save();
    closeModal();
    renderPage();
    toast(`Mesa ${o.id} agregada`);
  });
  $('#modalFoot [data-cancel]').onclick = closeModal;
}

function deleteTable(id) {
  confirmDelete('mesa', id, () => {
    data.tables = data.tables.filter(t => t.id !== id);
    save();
    renderPage();
    toast(`Mesa ${id} eliminada`);
  });
}

function manageTables() {
  const rows = data.tables.map(t => `
    <div class="toolbar" style="margin:0 0 8px">
      <strong style="width:42px">${t.id}</strong>
      <span style="flex:1;color:#85949b;font-size:11px">${t.location}</span>
      <select class="field-control" data-table-status="${t.id}">
        ${['Disponible', 'Ocupada', 'Mantenimiento'].map(s => `<option ${s === t.status ? 'selected' : ''}>${s}</option>`).join('')}
      </select>
    </div>
  `).join('');
  openModal('Administrar disponibilidad de mesas', 'Actualiza el estado de las canchas.', rows, `<button class="btn" data-cancel>Cerrar</button><button class="btn primary" data-submit>Guardar cambios</button>`, () => {
    $$('[data-table-status]').forEach(s => {
      const t = data.tables.find(t => t.id === s.dataset.tableStatus);
      t.status = s.value;
      if (s.value !== 'Ocupada') t.matchId = null;
    });
    save();
    closeModal();
    renderPage();
    toast('Mesas actualizadas');
  });
  $('#modalFoot [data-cancel]').onclick = closeModal;
}

function userForm(u = null) {
  const edit = !!u;
  const linked = data.players.find(p => p.id === u?.playerId);
  openModal(edit ? 'Editar usuario' : 'Crear usuario', 'Asigna roles y vincula un perfil de jugador.', `
    <form id="entityForm" class="form-grid">
      ${formField('Nombre completo', 'name', u?.name || '')}
      ${formField('Correo electrónico', 'email', u?.email || '', 'email')}
      ${formField('Rol en la plataforma', 'role', u?.role || 'Jugador', null, Object.keys(roles))}
      <div class="form-field">
        <label for="userPlayerId">Jugador vinculado</label>
        <select id="userPlayerId" name="playerId">
          <option value="">Selecciona un perfil</option>
          ${data.players.map(p => `<option value="${esc(p.id)}" ${p.id === u?.playerId ? 'selected' : ''}>${esc(p.id)} · ${esc(p.name)}</option>`).join('')}
        </select>
      </div>
      <div class="form-field full">
        <label for="userGearDescription">Descripción de paleta y cauchos <span class="role-tag">OBLIGATORIA PARA JUGADORES</span></label>
        <textarea id="userGearDescription" name="gearDescription" maxlength="500" placeholder="Describe la madera y los cauchos de derecha y revés.">${esc(linked?.gearDescription || '')}</textarea>
      </div>
    </form>
  `, `<button class="btn" data-cancel>Cancelar</button><button class="btn primary" data-submit>${edit ? 'Guardar usuario' : 'Crear usuario'}</button>`, () => {
    const f = $('#entityForm');
    if (!f.reportValidity()) return;
    const o = Object.fromEntries(new FormData(f)), gearDescription = String(o.gearDescription || '').trim();
    delete o.gearDescription;
    if (o.role === 'Jugador') {
      const linkedPlayer = data.players.find(p => p.id === o.playerId);
      if (!linkedPlayer) { toast('Vincula la cuenta a un perfil de jugador', 'error'); return; }
      if (!gearDescription) { toast('La descripción de raqueta es obligatoria para una cuenta de Jugador', 'error'); $('#userGearDescription').focus(); return; }
      linkedPlayer.gearDescription = gearDescription;
    } else o.playerId = o.playerId || null;
    if (edit) Object.assign(u, o);
    else data.users.push({ id: `USR-${Date.now().toString().slice(-5)}`, ...o });
    save();
    closeModal();
    renderPage();
    toast(edit ? 'Usuario actualizado' : 'Usuario creado con éxito');
  });
  $('#modalFoot [data-cancel]').onclick = closeModal;
}

async function loginAs(id) {
  const u = data.users.find(x => x.id === id);
  if (!u) return;

  if (PingpongApi.enabled) {
    toast('El cambio de sesión de demostración está deshabilitado con la API activa. Inicia sesión con credenciales personales.', 'error');
    return;
  }

  currentUser = u;
  updateUser();
  if (gearSetupPending()) page = 'my-profile';
  else if (!visibleNav().includes(page)) page = 'dashboard';
  save();
  renderNav();
  renderPage();
  closeModal();
  toast(gearSetupPending() ? 'Completa tu perfil y describe tu raqueta para continuar' : `Sesión iniciada como ${u.role}`);
}

function exportCSV(name, rows) {
  if (!rows.length) { toast('No hay información para exportar', 'error'); return; }
  const headers = [...new Set(rows.flatMap(r => Object.keys(r)))];
  const csv = [headers.join(','), ...rows.map(r => headers.map(k => `"${String(r[k] ?? '').replace(/"/g, '""')}"`).join(','))].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `pingpong-${name}-${iso(today)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Archivo CSV descargado');
}

function exportBackupJson() {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `pingpong-backup-${iso(today)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Copia de seguridad JSON exportada');
}

function resetData() {
  openModal('Restaurar datos de fábrica', 'Se reemplazará la información guardada en este navegador.', `<p style="font-size:12px;color:#aab6b8">¿Deseas restaurar jugadores, torneos y partidos a su estado inicial? Esta acción no se puede deshacer.</p>`, `<button class="btn" data-cancel>Cancelar</button><button class="btn danger" data-submit>Restaurar</button>`, () => {
    localStorage.removeItem(KEY);
    data = JSON.parse(JSON.stringify(initial));
    currentUser = data.users[0];
    save();
    updateUser();
    closeModal();
    page = 'dashboard';
    renderNav();
    renderPage();
    toast('Datos restaurados correctamente');
  });
  $('#modalFoot [data-cancel]').onclick = closeModal;
}

// Chart Draw Functions
function drawActivity() {
  const c = $('#activityChart');
  if (!c) return;
  const ctx = c.getContext('2d'), rect = c.getBoundingClientRect(), ratio = window.devicePixelRatio || 1;
  c.width = rect.width * ratio; c.height = rect.height * ratio;
  ctx.scale(ratio, ratio);
  const w = rect.width, h = rect.height, pad = { l: 30, r: 8, t: 12, b: 26 };
  const vals = Array.from({ length: 7 }, (_, i) => data.matches.filter(m => m.status === 'Finalizado' && m.date === d(i - 6)).length);
  const max = Math.max(4, ...vals);
  ctx.font = '10px DM Sans';
  for (let j = 0; j <= 4; j++) {
    const y = pad.t + (h - pad.t - pad.b) * j / 4;
    ctx.strokeStyle = '#ffffff10'; ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
    ctx.fillStyle = '#74828b'; ctx.fillText(String(Math.round(max * (1 - j / 4))), 4, y + 3);
  }
  const labels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  vals.forEach((v, i) => {
    const x = pad.l + (w - pad.l - pad.r) * (i + .5) / 7, y = pad.t + (h - pad.t - pad.b) * (1 - v / max);
    const barw = Math.min(25, (w - pad.l - pad.r) / 14);
    ctx.fillStyle = i === 6 ? '#c8f169' : '#4c81a1';
    ctx.beginPath(); ctx.roundRect(x - barw / 2, y, barw, h - pad.b - y, 4); ctx.fill();
    ctx.fillStyle = '#829099'; ctx.textAlign = 'center'; ctx.fillText(labels[(today.getDay() + i + 6) % 7], x, h - 7);
  });
}

function drawReports() {
  const canvas = $('#reportChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d'), rect = canvas.getBoundingClientRect(), ratio = devicePixelRatio || 1;
  canvas.width = rect.width * ratio; canvas.height = rect.height * ratio;
  ctx.scale(ratio, ratio);
  const w = rect.width, h = rect.height, top = 10, left = 108, right = 25, bottom = 20;

  let list = standings();
  if (reportFilterPlayer) list = list.filter(p => p.id === reportFilterPlayer);
  list = list.slice(0, 7);
  const max = Math.max(...list.map(p => p.played), 1);
  const barH = Math.min(18, (h - top - bottom) / Math.max(list.length, 1) - 7);

  list.forEach((p, i) => {
    const y = top + i * (h - top - bottom) / list.length;
    ctx.fillStyle = '#a5b1b3'; ctx.font = '10px DM Sans'; ctx.textAlign = 'right';
    ctx.fillText(p.name.split(' ')[0], left - 10, y + barH);
    ctx.fillStyle = '#25343b'; ctx.fillRect(left, y, w - left - right, barH);
    ctx.fillStyle = '#c8f169'; ctx.fillRect(left, y, (w - left - right) * (p.wins / max), barH);
    ctx.fillStyle = '#5794c1'; ctx.fillRect(left + (w - left - right) * (p.wins / max), y, (w - left - right) * (Math.max(0, p.played - p.wins) / max), barH);
  });

  const m = $('#monthlyChart');
  if (m) {
    const c = m.getContext('2d'), r = m.getBoundingClientRect();
    m.width = r.width * ratio; m.height = r.height * ratio;
    c.scale(ratio, ratio);
    const labels = ['Oct', 'Nov', 'Dic', 'Ene', 'Feb', 'Mar', 'Abr'];
    const values = [4, 7, 5, 11, 8, 14, matchStats().done];
    const maxv = Math.max(15, ...values), base = r.height - 25, available = r.height - 40;
    values.forEach((v, i) => {
      const x = 35 + i * (r.width - 70) / 6, bw = Math.min(34, (r.width - 70) / 12), bh = available * v / maxv;
      c.fillStyle = i === 6 ? '#c8f169' : '#4886a3';
      c.beginPath(); c.roundRect(x - bw / 2, base - bh, bw, bh, 4); c.fill();
      c.fillStyle = '#819099'; c.font = '10px DM Sans'; c.textAlign = 'center';
      c.fillText(labels[i], x, base + 17);
    });
  }
}

// Global Event Handlers
$('#menuToggle')?.addEventListener('click', () => $('#sidebar')?.classList.toggle('open'));
$('#globalSearch')?.addEventListener('input', () => {
  if (['players', 'tournaments', 'matches'].includes(page)) renderPage();
});
$('#globalSearch')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    if (page !== 'players') navigate('players');
    $('#playerSearch')?.focus();
  }
  if (e.key === 'Escape') e.target.value = '';
});
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    $('#globalSearch')?.focus();
  }
  if (e.key === 'Escape') closeModal();
});

$('#accountBtn')?.addEventListener('click', () => {
  openModal('Cambiar sesión activa', 'Prueba Pingpong Manager con cualquiera de los roles y permisos.', `
    <div class="login-grid">
      ${data.users.map(u => `
        <button class="login-choice" data-login="${u.id}">
          <strong>${esc(u.role)} · ${esc(u.name)}</strong>
          <small>${esc(u.email)}</small>
        </button>
      `).join('')}
    </div>
  `, `<button class="btn" data-cancel>Cerrar</button>`, null);
  $$('[data-login]').forEach(b => b.onclick = () => loginAs(b.dataset.login));
  $('#modalFoot [data-cancel]').onclick = closeModal;
});

$('#notifyBtn')?.addEventListener('click', () => navigate('notifications'));

// PWA Install prompt listener
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  const btn = $('#installAppBtn');
  if (btn) {
    btn.classList.remove('hidden');
    btn.onclick = async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        toast('Instalando Pingpong Manager...');
      }
      deferredPrompt = null;
      btn.classList.add('hidden');
    };
  }
});

window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  $('#installAppBtn')?.classList.add('hidden');
  toast('¡Pingpong Manager se instaló correctamente como aplicación!');
});

// Service Worker Registration
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => { });
}

// Splash Screen Simulation
function runSplashScreen() {
  const splash = $('#splashScreen');
  const bar = $('#splashFill');
  const status = $('#splashStatus');
  if (!splash) return;

  const steps = [
    { pct: 25, msg: 'Cargando base de datos del club...' },
    { pct: 55, msg: 'Sincronizando torneos, cuadros y mesas...' },
    { pct: 85, msg: 'Conectando red social y chat entre jugadores...' },
    { pct: 100, msg: '¡Bienvenido al Club OS!' }
  ];

  let current = 0;
  const interval = setInterval(() => {
    if (current < steps.length) {
      if (bar) bar.style.width = steps[current].pct + '%';
      if (status) status.textContent = steps[current].msg;
      current++;
    } else {
      clearInterval(interval);
      setTimeout(() => {
        splash.classList.add('fade-out');
      }, 350);
    }
  }, 220);
}

// App Initialization
async function init() {
  applyTheme();

  if (PingpongApi.enabled) {
    try {
      await PingpongApi.me();
      const snapshot = await PingpongApi.snapshot();
      data = { ...data, ...snapshot };
      const me = await PingpongApi.me();
      currentUser = data.users.find(u => u.id === me.user.sub || u.id === me.user.id) || data.users.find(u => u.role === me.user.role) || currentUser;
    } catch (_) {
      PingpongApi.logout();
    }
  }

  updateUser();
  renderNav();
  renderPage();
  runSplashScreen();

  const obs = new ResizeObserver(() => {
    if (page === 'dashboard') drawActivity();
    if (page === 'reports') drawReports();
  });
  const appContent = $('#appContent');
  if (appContent) obs.observe(appContent);
}

window.addEventListener('DOMContentLoaded', init);
