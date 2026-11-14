import { z } from "zod";
import { IEscrowRepository } from "../../escrow/repositories/IEscrowRepository.js";
import { Ed25519QRSigner, SignedQRToken } from "../../../shared/crypto/ed25519-utils.js";
import {
  DomainHttpException,
  EntityNotFoundException,
  InvalidOperationException,
} from "../../../shared/contracts/error-contracts.js";
import { EscrowStatus } from "../../../shared/contracts/exchange-contracts.js";

export const GenerateDynamicQRSchema = z.object({
  escrowId: z.string().uuid(),
  userId: z.string().uuid(),
});
export type GenerateDynamicQRDTO = z.infer<typeof GenerateDynamicQRSchema>;

export interface ActiveQRSession {
  escrowId: string;
  userId: string;
  role: "BUYER" | "SELLER";
  token: string;
  fallbackCode: string;
  expiresAt: number;
}

export class GenerateDynamicQRUseCase {
  private activeSessions = new Map<string, ActiveQRSession>(); // fallbackCode -> session

  constructor(
    private escrowRepo: IEscrowRepository,
    private qrSigner: Ed25519QRSigner
  ) {}

  public async execute(
    dto: GenerateDynamicQRDTO
  ): Promise<SignedQRToken & { escrowId: string; qrToken: string; remainingSeconds: number; alphanumericFallback: string }> {
    const escrow = await this.escrowRepo.findById(dto.escrowId);
    if (!escrow) {
      throw new EntityNotFoundException("Contrato de custodia", dto.escrowId);
    }

    const currentStatus = escrow.getStatus();
    const validStates = [
      EscrowStatus.MEETING_SCHEDULED,
      EscrowStatus.CHECKED_IN_ONE,
      EscrowStatus.CHECKED_IN_BOTH,
    ];

    if (!validStates.includes(currentStatus)) {
      throw new InvalidOperationException(
        "ERR_ESCROW_NOT_READY_FOR_QR",
        `No se puede generar código QR en el estado actual: ${currentStatus}.`
      );
    }

    if (escrow.sellerId !== dto.userId) {
      throw new DomainHttpException({
        status: 403,
        code: "ERR_UNAUTHORIZED_QR_GENERATION",
        title: "No autorizado",
        detail: "Solo el usuario vendedor que entrega el bien puede generar el código QR de entrega.",
      });
    }

    if (escrow.getStatus() !== EscrowStatus.CHECKED_IN_BOTH || !escrow.checkedInBuyerAt || !escrow.checkedInSellerAt) {
      throw new InvalidOperationException(
        "ERR_LOCATION_VALIDATION_REQUIRED",
        "Ambas personas deben validar su ubicación en el punto de encuentro antes de generar o validar el QR."
      );
    }

    const now = Date.now();
    for (const [code, existing] of this.activeSessions.entries()) {
      if (existing.expiresAt <= now) {
        this.activeSessions.delete(code);
        continue;
      }
      if (existing.escrowId === escrow.id && existing.userId === dto.userId) {
        const remainingSeconds = Math.max(1, Math.floor((existing.expiresAt - now) / 1000));
        return {
          token: existing.token,
          qrToken: existing.token,
          fallbackCode: existing.fallbackCode,
          alphanumericFallback: existing.fallbackCode,
          expiresInSeconds: remainingSeconds,
          remainingSeconds,
          expiresAt: new Date(existing.expiresAt).toISOString(),
          escrowId: escrow.id,
        };
      }
    }

    const role = "SELLER";
    const signedQR = this.qrSigner.generateEphemeralToken(
      escrow.id,
      dto.userId,
      role,
      300 // 5 minutes TTL
    );

    const session: ActiveQRSession = {
      escrowId: escrow.id,
      userId: dto.userId,
      role,
      token: signedQR.token,
      fallbackCode: signedQR.fallbackCode,
      expiresAt: now + 300 * 1000,
    };

    this.activeSessions.set(signedQR.fallbackCode, session);
    escrow.fallbackCode = signedQR.fallbackCode;
    await this.escrowRepo.save(escrow);

    return {
      ...signedQR,
      escrowId: escrow.id,
      qrToken: signedQR.token,
      fallbackCode: signedQR.fallbackCode,
      alphanumericFallback: signedQR.fallbackCode,
      remainingSeconds: signedQR.expiresInSeconds,
    };
  }

  public getSessionByFallbackCode(code: string): ActiveQRSession | null {
    const session = this.activeSessions.get(code);
    if (!session) return null;
    if (Date.now() > session.expiresAt) {
      this.activeSessions.delete(code);
      return null;
    }
    return session;
  }

  public invalidateFallback(code: string): void {
    this.activeSessions.delete(code);
  }
}
