import { app } from './app.js';
import { db, runMigrations } from './db/client.js';
import { institute } from './db/schema.js';

const PORT = Number(process.env.PORT || 4000);

await runMigrations();

// First boot on a fresh host: seed the demo data once so the app works
// out of the box (login accounts etc.). No-op when data already exists.
try {
  const first = (await db.select({ id: institute.id }).from(institute).limit(1))[0];
  if (!first) {
    console.log('Empty database — seeding demo data…');
    await import('./db/seed.js');
  }
} catch (err) {
  console.error('Auto-seed skipped:', err);
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`CHILMS API listening on http://0.0.0.0:${PORT}`);
});
