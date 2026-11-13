import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const frontendDist = path.resolve(__dirname, '../frontend/dist');
const backendPublic = path.resolve(__dirname, '../backend/public');

if (!fs.existsSync(frontendDist)) {
  console.error('Error: frontend/dist does not exist.');
  process.exit(1);
}

console.log('[Sync] Copying frontend/dist to backend/public...');
fs.cpSync(frontendDist, backendPublic, { recursive: true, force: true });
console.log('[Sync] Frontend build successfully synced to backend/public!');
