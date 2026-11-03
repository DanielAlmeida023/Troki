import { z } from "zod";
import { IEscrowRepository } from "../../escrow/repositories/IEscrowRepository.js";
import { IMeetingRepository, ISafePointRepository } from "../../coordination/repositories/IMeetingRepository.js";
import { EscrowStatus } from "../../../shared/contracts/exchange-contracts.js";
import {
  EntityNotFoundException,
  InvalidOperationException,
} from "../../../shared/contracts/error-contracts.js";
import { isWithinGeofence } from "../../../shared/utils/haversine.js";

export const TotemCheckinSchema = z.object({
  escrowId: z.string().uuid(),
  userId: z.string().uuid(),
  userLatitude: z.number().min(-90).max(90),
  userLongitude: z.number().min(-180).max(180),
  totemQrStaticSecret: z.string().min(1),
});
export type TotemCheckinDTO = z.infer<typeof TotemCheckinSchema>;

export class TotemCheckinUseCase {
  constructor(
    private escrowRepo: IEscrowRepository,
    private meetingRepo: IMeetingRepository,
    private safePointRepo: ISafePointRepository
  ) {}

  public async execute(dto: TotemCheckinDTO): Promise<{
    escrowId: string;
    newStatus: EscrowStatus;
    checkedInParties: number;
    message: string;
  }> {
    const escrow = await this.escrowRepo.findById(dto.escrowId);
    if (!escrow) {
      throw new EntityNotFoundException("Contrato de custodia", dto.escrowId);
    }

    if (escrow.buyerId !== dto.userId && escrow.sellerId !== dto.userId) {
      throw new InvalidOperationException(
        "ERR_UNAUTHORIZED_CHECKIN",
        "El usuario que intenta registrarse no pertenece a este intercambio."
      );
    }

    if (!escrow.meetingId) {
      throw new InvalidOperationException(
        "ERR_MEETING_NOT_COORDINATED",
        "No se puede realizar check-in presencial sin un encuentro coordinado."
      );
    }

    const meeting = await this.meetingRepo.findById(escrow.meetingId);
    if (!meeting || !meeting.isConfirmed) {
      throw new InvalidOperationException(
        "ERR_MEETING_NOT_CONFIRMED",
        "El encuentro debe ser confirmado por ambas partes antes del check-in."
      );
    }

    const safePoint = await this.safePointRepo.findById(meeting.safePointId);
    if (!safePoint) {
      throw new EntityNotFoundException("Punto Seguro", meeting.safePointId);
    }

    // 1. Verify Totem Static QR Secret
    if (safePoint.totemQrStaticSecret !== dto.totemQrStaticSecret) {
      throw new InvalidOperationException(
        "ERR_INVALID_TOTEM_SECRET",
        "El código QR del tótem físico escaneado no coincide con el Punto Seguro asignado."
      );
    }

    // 2. Haversine GPS Geofence Check (<= 50 meters)
    const geofenceResult = isWithinGeofence(
      { latitude: dto.userLatitude, longitude: dto.userLongitude },
      { latitude: safePoint.latitude, longitude: safePoint.longitude },
      50
    );

    if (!geofenceResult.isWithin) {
      throw new InvalidOperationException(
        "ERR_OUTSIDE_GEOFENCE",
        `Tu ubicación GPS se encuentra a ${geofenceResult.distanceMeters}m del Punto Seguro (límite: 50m). Acércate al tótem para validar tu presencia.`
      );
    }

    // 3. State transition
    let newStatus = escrow.getStatus();
    let checkedInCount = 1;

    if (newStatus === EscrowStatus.MEETING_SCHEDULED) {
      newStatus = EscrowStatus.CHECKED_IN_ONE;
      escrow.updateStatus(newStatus);
      checkedInCount = 1;
    } else if (newStatus === EscrowStatus.CHECKED_IN_ONE) {
      newStatus = EscrowStatus.CHECKED_IN_BOTH;
      escrow.updateStatus(newStatus);
      checkedInCount = 2;
    } else if (newStatus === EscrowStatus.CHECKED_IN_BOTH) {
      // Already both checked in
      checkedInCount = 2;
    }

    await this.escrowRepo.save(escrow);

    return {
      escrowId: escrow.id,
      newStatus,
      checkedInParties: checkedInCount,
      message:
        checkedInCount === 2
          ? "¡Ambas partes han llegado al Punto Seguro! Ya pueden proceder a la inspección y escaneo del QR dinámico."
          : "Check-in exitoso. Esperando la llegada de la contraparte al Punto Seguro.",
    };
  }
}
