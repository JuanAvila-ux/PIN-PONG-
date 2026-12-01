// =========================================================
// DATA & STATE MANAGEMENT · PINGPONG MANAGER
// =========================================================

const today = new Date();
const iso = (d) => {
  const x = new Date(d);
  return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const d = (days) => {
  const x = new Date();
  x.setDate(x.getDate() + days);
  return iso(x);
};

const names = [
  ['Valentina', 'Ríos'],
  ['Mateo', 'Cárdenas'],
  ['Lucía', 'Fernández'],
  ['Tomás', 'Vega'],
  ['Sofía', 'Mendoza'],
  ['Nicolás', 'Pardo'],
  ['Isabella', 'Torres'],
  ['Samuel', 'Castro'],
  ['Martina', 'López'],
  ['Gabriel', 'Reyes'],
  ['Emilia', 'Suárez'],
  ['Daniel', 'Ortiz'],
  ['Camila', 'Herrera'],
  ['Andrés', 'Silva'],
  ['Juliana', 'Morales']
];

const seedPlayers = names.map(([first, last], i) => ({
  id: `PP-${String(1001 + i)}`,
  name: `${first} ${last}`,
  handle: `@${first.toLowerCase()}${last.toLowerCase()}`,
  document: `${10234871 + i * 31471}`,
  age: [19, 24, 21, 28, 18, 31, 23, 26, 20, 29, 22, 34, 25, 27, 19][i],
  gender: i % 2 ? 'Masculino' : 'Femenino',
  email: `${first.toLowerCase()}.${last.toLowerCase()}@clubdemo.com`,
  phone: `+57 310 ${String(4821000 + i * 137).slice(-7)}`,
  level: ['Avanzado', 'Intermedio', 'Élite', 'Principiante'][i % 4],
  joined: d(-(25 + i * 21)),
  status: i === 13 ? 'Inactivo' : 'Activo',
  avatar: `${first[0]}${last[0]}`,
  points: [980, 920, 890, 840, 795, 760, 730, 690, 650, 610, 580, 545, 510, 470, 430][i],
  followers: [1420, 890, 1150, 640, 920, 510, 780, 430, 610, 590, 480, 390, 520, 340, 410][i],
  following: [312, 195, 240, 180, 210, 140, 290, 115, 175, 160, 130, 95, 150, 80, 110][i],
  bio: [
    '🎾 Jugadora ofensiva · Subcampeona Open 2025\n💥 Topspin de revés adherente · Amante de la velocidad\n📍 Bogotá, Colombia',
    '⚡ Todo por el tenis de mesa | Madera Allround de 7 capas\n🎯 Siempre buscando el ángulo perfecto',
    '🏆 Medallista regional | Pasión, técnica y consistencia\n🏓 En constante entrenamiento en Arena Central',
    '🏓 Jugador de control · Maestro del bloqueo y cambio de ritmo\nClub Center Member'
  ][i % 4],
  gearDescription: [
    'Madera ofensiva de 5 capas, ligera y con buen control. Caucho liso rápido en el derecho y caucho adherente en el revés.',
    'Paleta all-round de 7 capas. Cauchos de esponja media para variar velocidad y efecto.',
    'Madera carbono ofensiva. Caucho tensor de alto agarre en ambos lados para topspin.',
    'Madera de control. Caucho liso clásico en el derecho y caucho de picos cortos en el revés.'
  ][i % 4]
}));

// SVG Data URIs for mock Instagram post photos
const createSvgPost = (bg1, bg2, emoji, title) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="600" height="600" fill="url(#bg)"/>
    <circle cx="300" cy="300" r="180" fill="rgba(255,255,255,0.08)"/>
    <text x="300" y="290" font-family="'Space Grotesk',sans-serif" font-size="110" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
    <text x="300" y="440" font-family="'Space Grotesk',sans-serif" font-size="26" font-weight="700" fill="#ffffff" text-anchor="middle">${title}</text>
    <text x="300" y="480" font-family="'DM Sans',sans-serif" font-size="16" fill="rgba(255,255,255,0.7)" text-anchor="middle">Club Center · Oficial</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
};

const initialPosts = [
  {
    id: 'post-101',
    playerId: 'PP-1001',
    image: createSvgPost('#1b3a4b', '#0f2027', '🏆', 'Gran Final Open Primavera'),
    caption: '¡Inolvidable jornada en el Open Primavera 2026! 🔥 Muy reñido cada set, gracias a todos por el apoyo. Seguimos firmes en el ranking del club. #TenisDeMesa #PingPong #ClubCenter',
    likes: 184,
    date: d(-2),
    comments: [
      { id: 'c1', playerId: 'PP-1002', text: '¡Tremendo revés en el último set! Felicitaciones 👏', time: 'Hace 2 días' },
      { id: 'c2', playerId: 'PP-1003', text: '¡Partidazo total! A seguir sumando puntos 🚀', time: 'Hace 1 día' }
    ]
  },
  {
    id: 'post-102',
    playerId: 'PP-1001',
    image: createSvgPost('#3a1c28', '#1a0910', '🏓', 'Nuevo ensamble de cauchos'),
    caption: 'Estrenando gomas tensoras de alto efecto para el revés. La sensación de agarre en el topspin es de otro planeta 🤩 #Equipamiento #PingPongTech',
    likes: 142,
    date: d(-5),
    comments: [
      { id: 'c3', playerId: 'PP-1004', text: '¿Qué grosor de esponja le pusiste?', time: 'Hace 4 días' },
      { id: 'c4', playerId: 'PP-1001', text: '2.1mm en revés y MAX en derecho!', time: 'Hace 4 días' }
    ]
  },
  {
    id: 'post-103',
    playerId: 'PP-1001',
    image: createSvgPost('#1c3320', '#0d1a10', '⚡', 'Entrenamiento de velocidad'),
    caption: '2 horas de multibola y desplazamientos laterales con @mateocardenas. El ritmo no perdona. 💥💪 #Training #Focus',
    likes: 215,
    date: d(-9),
    comments: [
      { id: 'c5', playerId: 'PP-1002', text: '¡Mañana nos toca la revancha!', time: 'Hace 8 días' }
    ]
  },
  {
    id: 'post-104',
    playerId: 'PP-1002',
    image: createSvgPost('#332615', '#1a1208', '🥇', 'Copa Interclubes Lista'),
    caption: 'Preparado para representar al club en la Copa Interclubes. ¡Vamos con toda la energía! 🏆⚡ #ClubOS #PingPong',
    likes: 138,
    date: d(-3),
    comments: [
      { id: 'c6', playerId: 'PP-1001', text: '¡A dejar el nombre del club en alto!', time: 'Hace 2 días' }
    ]
  }
];

const initialFriends = [
  { id: 'f-1', userPlayerId: 'PP-1001', friendPlayerId: 'PP-1002', status: 'accepted', since: d(-60) },
  { id: 'f-2', userPlayerId: 'PP-1001', friendPlayerId: 'PP-1003', status: 'accepted', since: d(-45) },
  { id: 'f-3', userPlayerId: 'PP-1001', friendPlayerId: 'PP-1004', status: 'accepted', since: d(-30) },
  { id: 'f-4', userPlayerId: 'PP-1001', friendPlayerId: 'PP-1005', status: 'pending', since: d(-2) }
];

const initialChats = [
  {
    threadId: 'th-PP-1002',
    playerA: 'PP-1001',
    playerB: 'PP-1002',
    messages: [
      { id: 'm1', from: 'PP-1002', text: '¡Hola Valentina! ¿Entrenamos hoy a las 5 en la mesa 2?', time: '14:20', date: d(0) },
      { id: 'm2', from: 'PP-1001', text: '¡Claro que sí Mateo! Llevo las pelotas de 3 estrellas nuevas.', time: '14:25', date: d(0) },
      { id: 'm3', from: 'PP-1002', text: 'Excelente, hacemos un par de sets oficiales para el ranking 💪', time: '14:32', date: d(0) }
    ]
  },
  {
    threadId: 'th-PP-1003',
    playerA: 'PP-1001',
    playerB: 'PP-1003',
    messages: [
      { id: 'm4', from: 'PP-1003', text: '¿Viste el cuadro de semifinales del Open?', time: 'Ayer 18:10', date: d(-1) },
      { id: 'm5', from: 'PP-1001', text: 'Sí, nos cruzamos si ambos ganamos en cuartos! Va a estar épico.', time: 'Ayer 18:40', date: d(-1) }
    ]
  }
];

const initial = {
  players: seedPlayers,
  tournaments: [
    { id: 'TOR-2026-01', name: 'Open Primavera 2026', description: 'Competencia abierta individual · Categorías A y B.', start: d(-4), end: d(2), location: 'Arena Central · Bogotá', format: 'Eliminación directa', capacity: 32, status: 'En curso', players: 16 },
    { id: 'TOR-2026-02', name: 'Copa Interclubes', description: 'Encuentro por equipos entre clubes de la región.', start: d(8), end: d(11), location: 'Club Ping Pong Norte', format: 'Fase de grupos', capacity: 24, status: 'Inscripciones', players: 18 },
    { id: 'TOR-2026-03', name: 'Liga Nocturna · Ronda 4', description: 'La liga semanal para jugadores de todos los niveles.', start: d(-12), end: d(-2), location: 'Arena Central · Bogotá', format: 'Todos contra todos', capacity: 16, status: 'Finalizado', players: 12 },
    { id: 'TOR-2026-04', name: 'Junior Smash', description: 'Torneo juvenil sub-18. Formato rápido, grandes partidos.', start: d(21), end: d(22), location: 'Polideportivo Chapinero', format: 'Eliminación directa', capacity: 16, status: 'Inscripciones', players: 9 }
  ],
  tables: Array.from({ length: 8 }, (_, i) => ({
    id: `M${String(i + 1).padStart(2, '0')}`,
    location: i < 4 ? 'Arena principal' : i < 6 ? 'Sala norte' : 'Sala entrenamiento',
    status: i < 2 ? 'Ocupada' : i === 6 ? 'Mantenimiento' : 'Disponible',
    matchId: i === 0 ? 'PM-2418' : i === 1 ? 'PM-2419' : null
  })),
  matches: [],
  users: [
    { id: 'USR-01', name: 'Alex Morgan', email: 'admin@pingpong.demo', role: 'Administrador', playerId: null },
    { id: 'USR-02', name: 'Camila Ríos', email: 'organizador@pingpong.demo', role: 'Organizador', playerId: 'PP-1001' },
    { id: 'USR-03', name: 'Diego Árbitro', email: 'arbitro@pingpong.demo', role: 'Árbitro', playerId: 'PP-1002' },
    { id: 'USR-04', name: 'Valentina Ríos', email: 'jugador@pingpong.demo', role: 'Jugador', playerId: 'PP-1001' }
  ],
  posts: initialPosts,
  friends: initialFriends,
  chats: initialChats,
  settings: { clubName: 'Club Center', pointsToWin: 11, winBy: 2, institution: 'Club Deportivo Center', email: 'contacto@clubcenter.co', theme: 'court' }
};

initial.tournaments.forEach((t, i) => {
  t.participantIds = seedPlayers.slice(i, i + t.players).map(p => p.id);
  t.players = t.participantIds.length;
});

const pairings = [
  [0, 1], [2, 3], [4, 5], [6, 7], [8, 9], [10, 11], [12, 13], [14, 0],
  [1, 2], [3, 4], [5, 6], [7, 8], [9, 10], [11, 12], [13, 14], [0, 2], [4, 6], [8, 10], [12, 14], [1, 3]
];

initial.matches = pairings.map(([a, b], i) => {
  const completed = i < 12;
  const p1 = initial.players[a], p2 = initial.players[b];
  const s1 = completed ? [11, 8, 11, 7, 11, 9, 11, 6, 9, 11, 11, 8][i] : null;
  const s2 = completed ? [7, 11, 6, 11, 9, 11, 8, 11, 11, 7, 5, 11][i] : null;
  return {
    id: `PM-${2401 + i}`,
    tournamentId: i < 12 ? 'TOR-2026-01' : 'TOR-2026-02',
    player1: p1.id,
    player2: p2.id,
    date: i < 8 ? d(-1) : i < 12 ? d(-3) : d(i - 9),
    time: `${String(10 + (i % 7) * 1).padStart(2, '0')}:${i % 2 ? '30' : '00'}`,
    tableId: initial.tables[i % 8].id,
    round: i < 8 ? 'Cuartos de final' : i < 12 ? 'Octavos de final' : 'Ronda 1',
    bracketIndex: i < 8 ? i % 4 : null,
    score1: s1,
    score2: s2,
    winner: completed ? (s1 > s2 ? p1.id : p2.id) : null,
    status: completed ? 'Finalizado' : i < 14 ? 'Programado' : 'Pendiente'
  };
});

const KEY = 'pingpong-manager-v2';
let data;
try {
  const saved = localStorage.getItem(KEY);
  data = saved ? { ...initial, ...JSON.parse(saved) } : structuredClone(initial);
} catch (_) {
  data = JSON.parse(JSON.stringify(initial));
}

// Data integrity assurance
if (!Array.isArray(data.posts)) data.posts = initialPosts;
if (!Array.isArray(data.friends)) data.friends = initialFriends;
if (!Array.isArray(data.chats)) data.chats = initialChats;
data.players.forEach(p => {
  if (!p.handle) p.handle = `@${p.name.replace(/\s+/g, '').toLowerCase()}`;
  if (!p.followers) p.followers = Math.floor(Math.random() * 800 + 200);
  if (!p.following) p.following = Math.floor(Math.random() * 300 + 50);
  if (!p.bio) p.bio = `Jugador federado en ${data.settings.clubName}. Pasión por el tenis de mesa.`;
});

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Error al guardar en almacenamiento local:', e);
  }
}
