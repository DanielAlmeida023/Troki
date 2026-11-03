import crypto from "node:crypto";
import { DomainHttpException } from "../contracts/error-contracts.js";

export interface QRPayload {
  escrowId: string;
  userId: string;
  role: "BUYER" | "SELLER";
  nonce: string;
  issuedAt: number;
  expiresAt: number;
}

export interface SignedQRToken {
  token: string;
  fallbackCode: string;
  expiresInSeconds: number;
  expiresAt: string;
}

export class Ed25519QRSigner {
  private publicKeyPem: string;
  private privateKeyPem: string;

  constructor(keyPair?: { publicKeyPem: string; privateKeyPem: string }) {
    if (keyPair) {
      this.publicKeyPem = keyPair.publicKeyPem;
      this.privateKeyPem = keyPair.privateKeyPem;
    } else {
      const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519", {
        publicKeyEncoding: { type: "spki", format: "pem" },
        privateKeyEncoding: { type: "pkcs8", format: "pem" },
      });
      this.publicKeyPem = publicKey;
      this.privateKeyPem = privateKey;
    }
  }

  public getPublicKeyPem(): string {
    return this.publicKeyPem;
  }

  /**
   * Generates a 6-character human-friendly fallback code (e.g. TRK-7B9 or TRK9X2)
   */
  public generateFallbackCode(): string {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // excludes 0, 1, I, O to prevent confusion
    let result = "TRK-";
    const bytes = crypto.randomBytes(3);
    for (let i = 0; i < 3; i++) {
      result += chars[bytes[i]! % chars.length];
    }
    return result;
  }

  /**
   * Creates an ephemeral signed QR token with 300s TTL (Ed25519)
   */
  public generateEphemeralToken(
    escrowId: string,
    userId: string,
    role: "BUYER" | "SELLER",
    ttlSeconds = 300
  ): SignedQRToken {
    const now = Math.floor(Date.now() / 1000);
    const expiresAtSec = now + ttlSeconds;
    const nonce = crypto.randomBytes(8).toString("hex");

    const payload: QRPayload = {
      escrowId,
      userId,
      role,
      nonce,
      issuedAt: now,
      expiresAt: expiresAtSec,
    };

    const payloadStr = JSON.stringify(payload);
    const payloadBase64 = Buffer.from(payloadStr, "utf-8").toString("base64url");

    const signature = crypto.sign(
      null,
      Buffer.from(payloadBase64, "utf-8"),
      this.privateKeyPem
    );
    const signatureBase64 = signature.toString("base64url");

    const token = `${payloadBase64}.${signatureBase64}`;
    const fallbackCode = this.generateFallbackCode();

    return {
      token,
      fallbackCode,
      expiresInSeconds: ttlSeconds,
      expiresAt: new Date(expiresAtSec * 1000).toISOString(),
    };
  }

  /**
   * Verifies the authenticity and expiration of an ephemeral QR token
   */
  public verifyToken(token: string, maxSkewSeconds = 10): QRPayload {
    const parts = token.split(".");
    if (parts.length !== 2) {
      throw new DomainHttpException({
        status: 400,
        code: "ERR_INVALID_QR_FORMAT",
        title: "Código QR Inválido",
        detail: "El formato del token QR escaneado es inválido o está corrupto.",
      });
    }

    const payloadBase64 = parts[0]!;
    const signatureBase64 = parts[1]!;
    const payloadBuf = Buffer.from(payloadBase64, "utf-8");
    const signature = Buffer.from(signatureBase64, "base64url");

    const isValid = crypto.verify(null, payloadBuf, this.publicKeyPem, signature);
    if (!isValid) {
      throw new DomainHttpException({
        status: 401,
        code: "ERR_QR_SIGNATURE_MISMATCH",
        title: "Firma QR Inválida",
        detail: "La firma criptográfica Ed25519 del código QR no pudo ser verificada.",
      });
    }

    let payload: QRPayload;
    try {
      const decodedJson = Buffer.from(payloadBase64, "base64url").toString("utf-8");
      payload = JSON.parse(decodedJson);
    } catch {
      throw new DomainHttpException({
        status: 400,
        code: "ERR_CORRUPT_QR_PAYLOAD",
        title: "Cuerpo QR Ilegible",
        detail: "El contenido del código QR no contiene una estructura JSON válida.",
      });
    }

    const now = Math.floor(Date.now() / 1000);
    if (now > payload.expiresAt + maxSkewSeconds) {
      throw new DomainHttpException({
        status: 410,
        code: "ERR_QR_EXPIRED",
        title: "Código QR Caducado",
        detail: `El código QR ha expirado (validez máxima de 300 segundos). Por favor, solicita al usuario regenerar el código dinámico.`,
      });
    }

    return payload;
  }
}
