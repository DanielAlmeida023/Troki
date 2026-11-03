export interface Identity {
  sub: string;
  email: string;
  name: string;
  /** Expiration of the verified provider credential; absent only in explicit test doubles. */
  expiresAt?: Date;
}
export interface IIdentityVerifier {
  verify(token: string, nonce: string): Promise<Identity>;
}
export interface User {
  id: string;
  email: string;
  full_name: string;
  is_freshman: boolean;
  role: string;
}
