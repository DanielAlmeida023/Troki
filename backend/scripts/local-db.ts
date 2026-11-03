import EmbeddedPostgres from 'embedded-postgres';
import { access, mkdir } from 'node:fs/promises';
await mkdir('.local', { recursive: true });
const db = new EmbeddedPostgres({
  databaseDir: '.local/postgres',
  user: 'troki',
  password: 'troki',
  port: 54329,
  persistent: true,
  authMethod: 'scram-sha-256',
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
  postgresFlags: ['-h', '127.0.0.1'],
});
try {
  await access('.local/postgres/PG_VERSION');
} catch {
  await db.initialise();
}
await db.start();
const client = db.getPgClient('postgres', '127.0.0.1');
await client.connect();
if (!(await client.query("SELECT 1 FROM pg_database WHERE datname='troki'")).rowCount)
  await client.query('CREATE DATABASE troki');
await client.end();
console.log('DATABASE_URL=postgres://troki:troki@127.0.0.1:54329/troki');
const stop = async () => {
  await db.stop();
  process.exit(0);
};
process.once('SIGINT', () => {
  void stop();
});
process.once('SIGTERM', () => {
  void stop();
});
