import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Clock } from '../../shared/clock.js';
import { invariant } from '../../shared/contracts/error-contracts.js';
import type { IUnitOfWork, SqlClient } from '../../shared/db/unit-of-work.js';
import type { IIdentityVerifier, User } from './domain/identity.js';
import { isFreshman } from './domain/services/FreshmanDetector.js';
import { LedgerEntry } from '../wallet/domain/LedgerEntry.js';
export const hashSecret = (value: string): string =>
  createHash('sha256').update(value).digest('hex');
export class IdentityAuthService {
  constructor(
    private readonly db: IUnitOfWork,
    private readonly identity: IIdentityVerifier,
    private readonly clock: Clock,
  ) {}
  async challenge() {
    const secret = randomBytes(32).toString('base64url');
    const nonce = randomBytes(32).toString('base64url');
    const expiresAt = new Date(this.clock.now().getTime() + 600000);
    await this.db.run({ system: true }, async (tx) => {
      await tx.query('DELETE FROM auth_challenges WHERE expires_at <= $1', [this.clock.now()]);
      await tx.query('INSERT INTO auth_challenges(secret_hash,nonce,expires_at) VALUES($1,$2,$3)', [
        hashSecret(secret),
        nonce,
        expiresAt,
      ]);
    });
    return { secret, nonce, expiresAt };
  }
  async callback(idToken: string, secret: string) {
    const challenge = await this.db.run(
      { system: true },
      async (tx) =>
        (
          await tx.query<{ nonce: string }>(
            'SELECT nonce FROM auth_challenges WHERE secret_hash=$1 AND expires_at>$2',
            [hashSecret(secret), this.clock.now()],
          )
        ).rows[0],
    );
    invariant(
      challenge,
      401,
      'INVALID_AUTH_CHALLENGE',
      'El desafío de autenticación no existe o caducó.',
    );
    const profile = await this.identity.verify(idToken, challenge.nonce);
    const token = randomBytes(32).toString('base64url');
    const now = this.clock.now();
    invariant(
      profile.expiresAt === undefined ||
        (Number.isFinite(profile.expiresAt.getTime()) && profile.expiresAt > now),
      401,
      'INVALID_ID_TOKEN',
      'La credencial del proveedor ha caducado.',
    );
    const expiresAt = new Date(
      Math.min(now.getTime() + 7 * 86400000, profile.expiresAt?.getTime() ?? Infinity),
    );
    const user = await this.db.run({ system: true }, async (tx) => {
      const consumed = await tx.query(
        'DELETE FROM auth_challenges WHERE secret_hash=$1 AND expires_at>$2 RETURNING id',
        [hashSecret(secret), this.clock.now()],
      );
      invariant(
        consumed.rowCount === 1,
        401,
        'REPLAYED_AUTH_CHALLENGE',
        'Desafío de autenticación ya utilizado.',
      );
      // Only a verified Google identity may claim the matching legacy placeholder.
      // Preserve the user ID so wallets, publications and existing sessions stay attached.
      await tx.query(
        `UPDATE users SET google_sub=$1
         WHERE email=$2 AND google_sub=$3`,
        [profile.sub, profile.email, `pucp-oidc-${profile.email.split('@')[0]}`],
      );
      const result = await tx.query<User>(
        `INSERT INTO users(google_sub,email,full_name,is_freshman) VALUES($1,$2,$3,$4)
        ON CONFLICT(google_sub) DO UPDATE SET email=excluded.email,full_name=excluded.full_name,is_freshman=excluded.is_freshman,updated_at=$5
        RETURNING id,email,full_name,is_freshman,role`,
        [
          profile.sub,
          profile.email,
          profile.name,
          isFreshman(profile.email, this.clock.now()),
          this.clock.now(),
        ],
      );
      const found = result.rows[0]!;
      // RF-WAL-001 / RF-WAL-002 / RN-03: Automatic 50 TL seed bonus provisioning on first login
      const hasWalletsTable = await tx.query<{ reg: string | null }>(
        "SELECT to_regclass('public.wallets') AS reg",
      );
      if (hasWalletsTable.rows[0]?.reg) {
        const walletId = randomUUID();
        const nowIso = this.clock.now().toISOString();
        const insertedWallet = await tx.query<{ id: string }>(
          `INSERT INTO wallets (id, user_id, balance_available, balance_locked, seed_claimed, created_at, updated_at)
           VALUES ($1, $2, 50, 0, true, $3, $3)
           ON CONFLICT (user_id) DO NOTHING
           RETURNING id`,
          [walletId, found.id, nowIso],
        );
        if (insertedWallet.rowCount === 1) {
          const genesisEntry = new LedgerEntry({
            id: randomUUID(),
            walletId,
            transactionType: 'SEED_BONUS',
            amount: 50,
            balanceAfter: 50,
            referenceId: 'INITIAL_REGISTRATION_SEED',
            previousHash: 'GENESIS',
            timestamp: nowIso,
          });
          await tx.query(
            `INSERT INTO ledger_entries (id, wallet_id, transaction_type, amount, balance_after, reference_id, previous_hash, current_hash, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [
              genesisEntry.id,
              genesisEntry.walletId,
              genesisEntry.transactionType,
              genesisEntry.amount,
              genesisEntry.balanceAfter,
              genesisEntry.referenceId ?? null,
              genesisEntry.previousHash,
              genesisEntry.currentHash,
              genesisEntry.timestamp,
            ],
          );
        }
      }
      await tx.query(
        'INSERT INTO sessions(token_hash,user_id,expires_at,oidc_token_hash,oidc_expires_at) VALUES($1,$2,$3,$4,$5)',
        [
          hashSecret(token),
          found.id,
          expiresAt,
          profile.expiresAt ? hashSecret(idToken) : null,
          profile.expiresAt ?? null,
        ],
      );
      return found;
    });
    return { token, user, expiresAt };
  }
  async authenticate(token: string): Promise<User> {
    const user = await this.db.run(
      { system: true },
      async (tx) =>
        (
          await tx.query<User>(
            `SELECT u.id,u.email,u.full_name,u.is_freshman,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE (s.token_hash=$1 OR (s.oidc_token_hash=$1 AND s.oidc_expires_at>$2)) AND s.expires_at>$2`,
            [hashSecret(token), this.clock.now()],
          )
        ).rows[0],
    );
    invariant(user, 401, 'UNAUTHENTICATED', 'La sesión no es válida.');
    // Eligibility follows the current Lima academic year even for an existing session.
    return { ...user, is_freshman: isFreshman(user.email, this.clock.now()) };
  }
  async logout(token: string): Promise<void> {
    await this.db.run({ system: true }, async (tx) => {
      await tx.query('DELETE FROM sessions WHERE token_hash=$1 OR oidc_token_hash=$1', [
        hashSecret(token),
      ]);
    });
  }
  async isFreshmanInTransaction(tx: SqlClient, userId: string): Promise<boolean> {
    const user = (
      await tx.query<{ email: string }>('SELECT email FROM users WHERE id=$1', [userId])
    ).rows[0];
    invariant(user, 401, 'UNAUTHENTICATED', 'La identidad no existe.');
    return isFreshman(user.email, this.clock.now());
  }
  async loginInstitutional(params: { email: string; fullName: string; isFreshman?: boolean }) {
    const email = params.email.trim().toLowerCase();
    invariant(
      /^[^@]+@pucp\.edu\.pe$/.test(email),
      422,
      'INVALID_INSTITUTIONAL_EMAIL',
      'Debes ingresar un correo institucional @pucp.edu.pe.',
    );
    const localPart = email.split('@')[0]!;
    const fullName = (params.fullName.trim() || localPart).toUpperCase();
    // RN-02: Freshman status is strictly derived from the Lima academic year and student code email format.
    // Manual overrides are not permitted; personalized aliases (e.g. usuario.ejemplo@pucp.edu.pe) return false.
    const freshmanFlag = isFreshman(email, this.clock.now());
    const googleSub = `pucp-oidc-${localPart}`;
    const token = randomBytes(32).toString('base64url');
    const now = this.clock.now();
    const expiresAt = new Date(now.getTime() + 7 * 86400000);

    const user = await this.db.run({ system: true }, async (tx) => {
      const result = await tx.query<User>(
        `INSERT INTO users(google_sub,email,full_name,is_freshman,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$5)
         ON CONFLICT(email) DO UPDATE SET full_name=excluded.full_name,updated_at=$5
         RETURNING id,email,full_name,is_freshman,role`,
        [googleSub, email, fullName, freshmanFlag, now],
      );
      const found = result.rows[0]!;
      const hasWalletsTable = await tx.query<{ reg: string | null }>(
        "SELECT to_regclass('public.wallets') AS reg",
      );
      if (hasWalletsTable.rows[0]?.reg) {
        const walletId = randomUUID();
        const nowIso = now.toISOString();
        const insertedWallet = await tx.query<{ id: string }>(
          `INSERT INTO wallets (id, user_id, balance_available, balance_locked, seed_claimed, created_at, updated_at)
           VALUES ($1, $2, 50, 0, true, $3, $3)
           ON CONFLICT (user_id) DO NOTHING
           RETURNING id`,
          [walletId, found.id, nowIso],
        );
        if (insertedWallet.rowCount === 1) {
          const genesisEntry = new LedgerEntry({
            id: randomUUID(),
            walletId,
            transactionType: 'SEED_BONUS',
            amount: 50,
            balanceAfter: 50,
            referenceId: 'INITIAL_REGISTRATION_SEED',
            previousHash: 'GENESIS',
            timestamp: nowIso,
          });
          await tx.query(
            `INSERT INTO ledger_entries (id, wallet_id, transaction_type, amount, balance_after, reference_id, previous_hash, current_hash, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [
              genesisEntry.id,
              genesisEntry.walletId,
              genesisEntry.transactionType,
              genesisEntry.amount,
              genesisEntry.balanceAfter,
              genesisEntry.referenceId ?? null,
              genesisEntry.previousHash,
              genesisEntry.currentHash,
              genesisEntry.timestamp,
            ],
          );
        }
      }
      await tx.query(
        'INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES($1,$2,$3,$4)',
        [hashSecret(token), found.id, expiresAt, now],
      );
      return found;
    });
    return { token, user, expiresAt };
  }
  async resolveUserNames(ids: string[]) {
    const valid = ids.filter((s) => /^[0-9a-f-]{36}$/i.test(s));
    if (valid.length === 0) return {};
    return this.db.run({ system: true }, async (tx) => {
      const res = await tx.query<{ id: string; full_name: string; email: string }>(
        'SELECT id, full_name, email FROM users WHERE id = ANY($1::uuid[])',
        [valid],
      );
      const map: Record<string, { fullName: string; email: string }> = {};
      for (const row of res.rows) {
        map[row.id] = { fullName: row.full_name, email: row.email };
      }
      return map;
    });
  }
}
