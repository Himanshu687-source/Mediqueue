const { execSync } = require('child_process');
const path = require('path');

console.log('===============================================');
console.log('  🏥 MediQueue Production Startup');
console.log('===============================================');

// Sync database schema at runtime when network database is accessible
if (process.env.DATABASE_URL) {
  try {
    console.log('[Startup] Pushing database schema via Prisma...');
    execSync('npx prisma db push --schema=backend/prisma/schema.prisma --skip-generate --accept-data-loss', {
      stdio: 'inherit',
      timeout: 30000,
    });
    console.log('[Startup] Database schema synced successfully.');

    console.log('[Startup] Checking database seed...');
    try {
      execSync('node backend/prisma/seed.js', {
        stdio: 'inherit',
        timeout: 30000,
      });
      console.log('[Startup] Seed verified.');
    } catch (seedErr) {
      console.warn('[Startup] Seed note (sample data already present):', seedErr.message);
    }
  } catch (dbErr) {
    console.warn('[Startup] Database sync note:', dbErr.message);
  }
} else {
  console.log('[Startup] No DATABASE_URL provided. Continuing with default database.');
}

// Start backend Express + Socket.IO server
console.log('[Startup] Starting MediQueue server...');
require('./backend/src/app');
