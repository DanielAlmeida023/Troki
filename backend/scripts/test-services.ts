import 'dotenv/config';
import { createPool } from '../src/shared/db/supabase-admin.js';
import { CloudflareR2ImageStorage } from '../src/modules/catalog/infrastructure/ImageStorage.js';
import { Ed25519QRSigner } from '../src/shared/crypto/ed25519-utils.js';
import crypto from 'node:crypto';

async function main() {
  console.log('=== TEST 1: SUPABASE DB CONNECTION ===');
  const pool = createPool(process.env.DATABASE_URL!);
  const client = await pool.connect();
  try {
    const res = await client.query('SELECT now() as server_time, current_database() as db');
    console.log('✓ Supabase DB Conectado:', res.rows[0]);
  } finally {
    client.release();
    await pool.end();
  }

  console.log('\n=== TEST 2: QR GENERATION & VERIFICATION (Ed25519) ===');
  const signer = new Ed25519QRSigner();
  const testEscrowId = crypto.randomUUID();
  const testSellerId = crypto.randomUUID();

  const qrResult = signer.generateEphemeralToken(testEscrowId, testSellerId, 'SELLER', 300);
  console.log('✓ Token QR generado exitosamente.');
  console.log('  Token:', qrResult.token.slice(0, 45) + '...');
  console.log('  Código alternativo:', qrResult.fallbackCode);
  console.log('  Expira en:', qrResult.expiresInSeconds, 'segundos');

  const verifiedPayload = signer.verifyToken(qrResult.token);
  console.log('✓ Verificación de firma criptográfica Ed25519 EXITOSA:');
  console.log('  Escrow verificado:', verifiedPayload.escrowId === testEscrowId);
  console.log('  Rol verificado:', verifiedPayload.role);

  console.log('\n=== TEST 3: CLOUDFLARE R2 OBJECT STORAGE ===');
  const r2 = new CloudflareR2ImageStorage(
    process.env.R2_ACCOUNT_ID!,
    process.env.R2_ACCESS_KEY_ID!,
    process.env.R2_SECRET_ACCESS_KEY!,
    process.env.R2_BUCKET || 'troki-images'
  );

  const testKey = crypto.randomUUID() + '.webp';
  const sampleData = Buffer.from('RIFF_SAMPLE_WEBP_IMAGE_FOR_TROKI_TEST');

  console.log('1. Subiendo imagen de prueba a R2:', testKey);
  await r2.put(testKey, sampleData);
  console.log('✓ Imagen subida a Cloudflare R2 con éxito');

  console.log('2. Leyendo imagen desde R2...');
  const readBack = await r2.read(testKey);
  console.log('✓ Imagen leída de R2 exitosamente. Bytes leídos:', readBack.length);

  console.log('3. Eliminando imagen de prueba...');
  await r2.delete(testKey);
  console.log('✓ Imagen eliminada de R2 (Bucket limpio)');

  console.log('\n=============================================');
  console.log('🎉 TODOS LOS SERVICIOS OPERAN AL 100%');
  console.log('=============================================');
}

main().catch((err) => {
  console.error('ERROR EN PRUEBAS:', err);
  process.exit(1);
});
