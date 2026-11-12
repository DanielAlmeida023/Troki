import { z } from "zod";
import { IEscrowRepository } from "../../escrow/repositories/IEscrowRepository.js";
import { Ed25519QRSigner, SignedQRToken } from "../../../shared/crypto/ed25519-utils.js";
import {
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

  public async execute(dto: GenerateDynamicQRDTO): Promise<SignedQRToken> {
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

    if (escrow.sellerId !== dto.userId && escrow.buyerId !== dto.userId) {
      throw new InvalidOperationException(
        "ERR_UNAUTHORIZED_QR_GENERATION",
        "Solo los participantes del intercambio pueden generar el código QR de entrega."
      );
    }

    const role = dto.userId === escrow.sellerId ? "SELLER" : "BUYER";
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
      expiresAt: Date.now() + 300 * 1000,
    };

    this.activeSessions.set(signedQR.fallbackCode, session);
    escrow.fallbackCode = signedQR.fallbackCode;
    await this.escrowRepo.save(escrow);

    return signedQR;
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
