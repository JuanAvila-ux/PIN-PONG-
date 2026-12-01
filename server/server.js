require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const fs = require('node:fs');
const https = require('node:https');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { MongoClient } = require('mongodb');
const { chatParticipantFilter, isChatParticipant, isValidPostImage } = require('./security');

const app = express();
const port = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const host = process.env.HOST || (isProduction ? '0.0.0.0' : '127.0.0.1');
const mongoUri = process.env.MONGODB_URI;
const jwtSecret = process.env.JWT_SECRET;

if (!mongoUri) throw new Error('MONGODB_URI es obligatorio');
if (!jwtSecret) throw new Error('JWT_SECRET es obligatorio');
if (jwtSecret.length < 32) {
  throw new Error('JWT_SECRET debe tener al menos 32 caracteres');
}

const allowedOrigins = (process.env.CORS_ORIGIN || '').split(',').map(v => v.trim()).filter(Boolean);
if (isProduction && (!allowedOrigins.length || allowedOrigins.some(origin => !origin.startsWith('https://')))) {
  throw new Error('En producción, CORS_ORIGIN debe contener únicamente orígenes HTTPS permitidos');
}
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Origen no permitido'));
    }
  }
}));
app.use(express.json({ limit: '1mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false
});

const permissions = {
  Administrador: '*',
  Organizador: { players: ['read', 'write'], tournaments: ['read', 'write'], matches: ['read', 'write'], tables: ['read', 'write'], bracket: ['read', 'write'], reports: ['read'], club: ['read'] },
  Árbitro: { matches: ['read', 'write'], tables: ['read'], bracket: ['read', 'write'], ranking: ['read'], club: ['read'] },
  Jugador: { players: ['read'], posts: ['read', 'write'], friends: ['read', 'write'], chats: ['read', 'write'], tournaments: ['read'], matches: ['read'], ranking: ['read'], club: ['read'] }
};

const collectionResources = new Set(['players', 'tournaments', 'matches', 'tables', 'posts', 'friends', 'chats', 'users', 'settings', 'club']);

function can(user, resource, action) {
  const rolePermissions = permissions[user.role];
  if (rolePermissions === '*') return true;
  return rolePermissions?.[resource]?.includes(action) || false;
}

function requirePermission(resource, action) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Autenticación requerida' });
    if (!can(req.user, resource, action)) return res.status(403).json({ error: 'Permisos insuficientes' });
    next();
  };
}

async function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'Token requerido' });
  try {
    req.user = jwt.verify(token, jwtSecret);
    next();
  } catch (_) {
    res.status(401).json({ error: 'Token inválido o expirado' });
  }
}

let db;

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.post('/api/auth/login', loginLimiter, async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) return res.status(400).json({ error: 'Email y contraseña requeridos' });

  const user = await db.collection('users').findOne({ email });
  if (!user?.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    playerId: user.playerId || null
  };
  const token = jwt.sign(safeUser, jwtSecret, { expiresIn: process.env.JWT_EXPIRES_IN || '8h', issuer: 'pingpong-manager' });
  res.json({ token, user: safeUser });
});

app.use('/api', authenticate);

app.get('/api/me', (req, res) => res.json({ user: req.user }));

app.get('/api/club/snapshot', requirePermission('club', 'read'), async (req, res) => {
  const collections = ['players', 'tournaments', 'matches', 'tables', 'posts', 'friends', 'chats', 'settings'];
  const result = {};
  for (const name of collections) {
    const filter = name === 'chats' ? chatParticipantFilter(req.user) : {};
    let cursor = db.collection(name).find(filter);
    const items = await cursor.toArray();
    if (req.user.role === 'Jugador') {
      if (name === 'players') {
        result[name] = items.filter(item => item.id === req.user.playerId);
      } else if (name === 'posts') {
        result[name] = items.filter(item => item.playerId === req.user.playerId);
      } else if (name === 'friends') {
        result[name] = items.filter(item => item.userPlayerId === req.user.playerId || item.friendPlayerId === req.user.playerId);
      } else if (name === 'chats') {
        result[name] = items;
      } else {
        result[name] = items;
      }
    } else {
      result[name] = items;
    }
  }
  const settings = await db.collection('settings').findOne({ id: 'club-settings' });
  result.settings = settings || {};
  result.users = req.user.role === 'Administrador'
    ? (await db.collection('users').find({}, { projection: { passwordHash: 0 } }).toArray())
    : [];
  res.json(result);
});

app.post('/api/users', requirePermission('users', 'write'), async (req, res) => {
  const { id, name, email, role, playerId, password } = req.body;
  if (!id || !name || !email || !password || !permissions[role]) {
    return res.status(400).json({ error: 'Datos de cuenta inválidos' });
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await db.collection('users').updateOne(
    { id },
    { $set: { id, name, email: String(email).trim().toLowerCase(), role, playerId: playerId || null, passwordHash } },
    { upsert: true }
  );
  res.status(201).json({ id, name, email: String(email).trim().toLowerCase(), role, playerId: playerId || null });
});

app.put('/api/users/:id', requirePermission('users', 'write'), async (req, res) => {
  const { id } = req.params;
  if (req.body.role && !permissions[req.body.role]) return res.status(400).json({ error: 'Rol inválido' });
  const update = { ...req.body };
  delete update.passwordHash;
  delete update._id;
  if (update.password) {
    update.passwordHash = await bcrypt.hash(String(update.password), 12);
  }
  delete update.password;
  await db.collection('users').updateOne({ id }, { $set: update });
  res.json({ id, ...update, passwordHash: undefined });
});

app.delete('/api/users/:id', requirePermission('users', 'write'), async (req, res) => {
  await db.collection('users').deleteOne({ id: req.params.id });
  res.status(204).end();
});

app.put('/api/settings/:id', requirePermission('users', 'write'), async (req, res) => {
  await db.collection('settings').updateOne(
    { id: req.params.id },
    { $set: { ...req.body, id: req.params.id } },
    { upsert: true }
  );
  res.json({ id: req.params.id, ...req.body });
});

app.get('/api/:collection', async (req, res) => {
  const { collection } = req.params;
  if (!collectionResources.has(collection) || collection === 'club') return res.status(404).json({ error: 'Colección no encontrada' });
  if (!can(req.user, collection === 'users' ? 'users' : collection, 'read')) return res.status(403).json({ error: 'Permisos insuficientes' });

  const filter = collection === 'chats' ? chatParticipantFilter(req.user) : {};
  const items = await db.collection(collection).find(filter, { projection: collection === 'users' ? { passwordHash: 0 } : undefined }).toArray();
  res.json({ items });
});

app.post('/api/:collection', async (req, res) => {
  const { collection } = req.params;
  if (!collectionResources.has(collection) || ['club', 'users', 'settings'].includes(collection)) {
    return res.status(404).json({ error: 'Operación no disponible' });
  }
  if (!can(req.user, collection, 'write')) return res.status(403).json({ error: 'Permisos insuficientes' });
  if (!req.body?.id) return res.status(400).json({ error: 'El campo id es obligatorio' });
  if (collection === 'posts' && !isValidPostImage(req.body.image)) {
    return res.status(400).json({ error: 'La imagen de la publicación debe ser una imagen SVG segura válida' });
  }
  if (req.user.role === 'Jugador') {
    if (collection === 'chats') {
      if (!req.user.playerId || !isChatParticipant(req.body, req.user)) {
        return res.status(403).json({ error: 'Solo puedes crear conversaciones donde participes' });
      }

      const chats = db.collection('chats');
      const existing = await chats.findOne({ id: req.body.id });
      if (existing) {
        if (!isChatParticipant(existing, req.user)) return res.status(404).json({ error: 'Conversación no encontrada' });
        const update = { ...req.body, id: req.body.id };
        delete update._id;
        delete update.playerA;
        delete update.playerB;
        const result = await chats.updateOne(
          { id: req.body.id, ...chatParticipantFilter(req.user) },
          { $set: update }
        );
        if (result.matchedCount !== 1) return res.status(404).json({ error: 'Conversación no encontrada' });
        return res.json({ ...update, playerA: existing.playerA, playerB: existing.playerB });
      }

      await chats.insertOne({ ...req.body, createdAt: new Date() });
      return res.status(201).json(req.body);
    }
    if (collection === 'posts' && req.body.playerId !== req.user.playerId) return res.status(403).json({ error: 'Solo puedes crear tus propias publicaciones' });
    if (collection === 'friends' && req.body.userPlayerId !== req.user.playerId) return res.status(403).json({ error: 'Solo puedes modificar tus propias amistades' });
    if (collection === 'posts' || collection === 'friends') {
      try {
        await db.collection(collection).insertOne({ ...req.body, createdAt: new Date() });
      } catch (error) {
        if (error.code === 11000) return res.status(409).json({ error: 'Ya existe un registro con ese ID' });
        throw error;
      }
      return res.status(201).json(req.body);
    }
  }
  await db.collection(collection).updateOne({ id: req.body.id }, { $set: req.body, $setOnInsert: { createdAt: new Date() } }, { upsert: true });
  res.status(201).json(req.body);
});

app.put('/api/:collection/:id', async (req, res) => {
  const { collection, id } = req.params;
  if (!collectionResources.has(collection) || ['club', 'users', 'settings'].includes(collection)) {
    return res.status(404).json({ error: 'Operación no disponible' });
  }
  if (!can(req.user, collection, 'write')) return res.status(403).json({ error: 'Permisos insuficientes' });
  if (collection === 'posts' && req.body.image !== undefined && !isValidPostImage(req.body.image)) {
    return res.status(400).json({ error: 'La imagen de la publicación debe ser una imagen SVG segura válida' });
  }
  if (req.user.role === 'Jugador') {
    const existing = await db.collection(collection).findOne({ id });
    if (!existing) return res.status(404).json({ error: 'Registro no encontrado' });
    if (collection === 'chats' && !isChatParticipant(existing, req.user)) return res.status(404).json({ error: 'Conversación no encontrada' });
    if (collection === 'posts' && existing.playerId !== req.user.playerId) return res.status(403).json({ error: 'Solo puedes editar tus propias publicaciones' });
    if (collection === 'friends' && existing.userPlayerId !== req.user.playerId && existing.friendPlayerId !== req.user.playerId) return res.status(403).json({ error: 'Solo puedes modificar tus propias amistades' });
  }
  const update = { ...req.body, id };
  delete update._id;
  if (req.user.role === 'Jugador' && collection === 'chats') {
    delete update.playerA;
    delete update.playerB;
  }
  const filter = req.user.role === 'Jugador' && collection === 'chats'
    ? { id, ...chatParticipantFilter(req.user) }
    : { id };
  const result = await db.collection(collection).updateOne(filter, { $set: update, $setOnInsert: { createdAt: new Date() } }, { upsert: req.user.role !== 'Jugador' });
  if (req.user.role === 'Jugador' && collection === 'chats' && result.matchedCount !== 1) {
    return res.status(404).json({ error: 'Conversación no encontrada' });
  }
  res.json({ id, ...update });
});

app.delete('/api/:collection/:id', async (req, res) => {
  const { collection, id } = req.params;
  if (!collectionResources.has(collection) || ['club', 'users', 'settings'].includes(collection)) {
    return res.status(404).json({ error: 'Operación no disponible' });
  }
  if (!can(req.user, collection, 'write')) return res.status(403).json({ error: 'Permisos insuficientes' });
  if (req.user.role === 'Jugador') {
    const existing = await db.collection(collection).findOne({ id });
    if (!existing) return res.status(404).json({ error: 'Registro no encontrado' });
    if (collection === 'chats' && !isChatParticipant(existing, req.user)) return res.status(404).json({ error: 'Conversación no encontrada' });
    if (collection === 'posts' && existing?.playerId !== req.user.playerId) return res.status(403).json({ error: 'Solo puedes eliminar tus propias publicaciones' });
    if (collection === 'friends' && existing?.userPlayerId !== req.user.playerId && existing?.friendPlayerId !== req.user.playerId) return res.status(403).json({ error: 'Solo puedes eliminar tus propias amistades' });
  }
  await db.collection(collection).deleteOne({ id });
  res.status(204).end();
});

app.use((err, _req, res, _next) => {
  res.status(403).json({ error: err.message || 'Error de servidor' });
});

async function start() {
  const client = new MongoClient(mongoUri);
  await client.connect();
  db = client.db();
  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('players').createIndex({ id: 1 }, { unique: true });
  await db.collection('tournaments').createIndex({ id: 1 }, { unique: true });
  await db.collection('matches').createIndex({ id: 1 }, { unique: true });
  await db.collection('tables').createIndex({ id: 1 }, { unique: true });
  await db.collection('posts').createIndex({ id: 1 }, { unique: true });
  await db.collection('friends').createIndex({ id: 1 }, { unique: true });
  await db.collection('chats').createIndex({ id: 1 }, { unique: true, sparse: true });
  let server;
  if (isProduction) {
    const certPath = process.env.TLS_CERT_FILE;
    const keyPath = process.env.TLS_KEY_FILE;
    if (!certPath || !keyPath) {
      throw new Error('TLS_CERT_FILE y TLS_KEY_FILE son obligatorios en producción');
    }
    server = https.createServer({
      cert: fs.readFileSync(certPath),
      key: fs.readFileSync(keyPath)
    }, app).listen(port, host, () => console.log(`Pingpong Manager API HTTPS escuchando en ${host}:${port}`));
  } else {
    server = app.listen(port, host, () => console.log(`Pingpong Manager API local escuchando en http://${host}:${port}`));
  }
  process.on('SIGINT', async () => {
    await new Promise(resolve => server.close(resolve));
    await client.close();
    process.exit(0);
  });
}

start().catch(error => {
  console.error('No se pudo iniciar la API:', error.message);
  process.exit(1);
});
