require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const bcrypt = require('bcryptjs');
const { MongoClient } = require('mongodb');

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('La carga de datos de demostración está deshabilitada en producción');
  }
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI es obligatorio');
  if (!process.env.SEED_PASSWORD || process.env.SEED_PASSWORD.length < 16) {
    throw new Error('SEED_PASSWORD es obligatorio y debe tener al menos 16 caracteres');
  }
  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  const db = client.db();

  const accounts = [
    ['USR-01', 'Alex Morgan', 'admin@pingpong.demo', 'Administrador', null],
    ['USR-02', 'Camila Ríos', 'organizador@pingpong.demo', 'Organizador', 'PP-1001'],
    ['USR-03', 'Diego Árbitro', 'arbitro@pingpong.demo', 'Árbitro', 'PP-1002'],
    ['USR-04', 'Valentina Ríos', 'jugador@pingpong.demo', 'Jugador', 'PP-1001']
  ];

  for (const [id, name, email, role, playerId] of accounts) {
    await db.collection('users').updateOne(
      { email },
      { $set: { id, name, email, role, playerId, passwordHash: await bcrypt.hash(process.env.SEED_PASSWORD, 12) } },
      { upsert: true }
    );
  }

  await db.collection('settings').updateOne(
    { id: 'club-settings' },
    { $set: { id: 'club-settings', clubName: 'Club Center', pointsToWin: 11, winBy: 2, institution: 'Club Deportivo Center', email: 'contacto@clubcenter.co', theme: 'court' } },
    { upsert: true }
  );

  const playerIds = Array.from({ length: 15 }, (_, i) => `PP-${1001 + i}`);
  await db.collection('players').bulkWrite(playerIds.map((id, i) => ({
    updateOne: {
      filter: { id },
      update: { $setOnInsert: { id, name: `Jugador ${i + 1}`, handle: `@jugador${i + 1}`, level: ['Avanzado', 'Intermedio', 'Élite', 'Principiante'][i % 4], points: 980 - i * 30, status: 'Activo' } },
      upsert: true
    }
  })));

  console.log('MongoDB inicializada con cuentas demo.');
  await client.close();
}

seed().catch(error => {
  console.error(error.message);
  process.exit(1);
});
