import { TotemCheckinUseCase, TotemCheckinSchema } from "../usecases/TotemCheckinUseCase.js";
import { GenerateDynamicQRUseCase, GenerateDynamicQRSchema } from "../usecases/GenerateDynamicQRUseCase.js";
import { RedeemQRCodeUseCase, RedeemQRCodeSchema } from "../usecases/RedeemQRCodeUseCase.js";
import { RejectPresencialDeliveryUseCase, RejectPresencialDeliverySchema } from "../usecases/RejectPresencialDeliveryUseCase.js";

export class VerificationController {
  constructor(
    private totemCheckinUseCase: TotemCheckinUseCase,
    private generateQRUseCase: GenerateDynamicQRUseCase,
    private redeemQRUseCase: RedeemQRCodeUseCase,
    private rejectDeliveryUseCase: RejectPresencialDeliveryUseCase
  ) {}

  public async totemCheckin(body: unknown) {
    const dto = TotemCheckinSchema.parse(body);
    return await this.totemCheckinUseCase.execute(dto);
  }

  public async generateQR(body: unknown) {
    const dto = GenerateDynamicQRSchema.parse(body);
    return await this.generateQRUseCase.execute(dto);
  }

  public async redeemQR(body: unknown) {
    const dto = RedeemQRCodeSchema.parse(body);
    return await this.redeemQRUseCase.execute(dto);
  }

  public async rejectPhysical(body: unknown) {
    const dto = RejectPresencialDeliverySchema.parse(body);
    return await this.rejectDeliveryUseCase.execute(dto);
  }

  public async rejectDelivery(body: unknown) {
    return await this.rejectPhysical(body);
  }
}
