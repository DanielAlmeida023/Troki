import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import { z } from 'zod';
import { AppError } from '../../../shared/contracts/error-contracts.js';
import type { Identity, IIdentityVerifier } from '../domain/identity.js';
const claimsSchema = z.object({
  sub: z.string().min(1).max(255),
  email: z.email(),
  email_verified: z.literal(true),
  hd: z.literal('pucp.edu.pe'),
  name: z.string().min(1).max(200),
  nonce: z.string().min(1),
  exp: z.number(),
  iat: z.number(),
});
export class GoogleOIDCAdapter implements IIdentityVerifier {
  constructor(
    private readonly clientId: string,
    private readonly keys: JWTVerifyGetKey = createRemoteJWKSet(
      new URL('https://www.googleapis.com/oauth2/v3/certs'),
    ),
  ) {}
  async verify(token: string, nonce: string): Promise<Identity> {
    try {
      const { payload } = await jwtVerify(token, this.keys, {
        algorithms: ['RS256'],
        audience: this.clientId,
        issuer: ['https://accounts.google.com', 'accounts.google.com'],
        maxTokenAge: '1h',
      });
      const claims = claimsSchema.parse(payload);
      if (claims.nonce !== nonce || claims.email.split('@')[1] !== 'pucp.edu.pe')
        throw new Error('Invalid institutional identity');
      return {
        sub: claims.sub,
        email: claims.email.toLowerCase(),
        name: claims.name,
        expiresAt: new Date(claims.exp * 1000),
      };
    } catch (error) {
      const code = error instanceof Error && 'code' in error ? error.code : undefined;
      if (
        error instanceof TypeError ||
        code === 'ERR_JWKS_TIMEOUT' ||
        code === 'ERR_JOSE_GENERIC'
      ) {
        const failure = new AppError(
          503,
          'IDENTITY_PROVIDER_UNAVAILABLE',
          'El proveedor de identidad no está disponible.',
        );
        failure.cause = error;
        throw failure;
      }
      throw new AppError(401, 'INVALID_ID_TOKEN', 'Token OIDC inválido o identidad fuera de PUCP.');
    }
  }
}
