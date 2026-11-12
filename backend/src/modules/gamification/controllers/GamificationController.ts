import { GetUserImpactUseCase } from "../usecases/GetUserImpactUseCase.js";
import { GetKioskMetricsUseCase } from "../usecases/GetKioskMetricsUseCase.js";
import { GenerateCertificateUseCase } from "../usecases/GenerateCertificateUseCase.js";

export class GamificationController {
  constructor(
    private getUserImpactUseCase: GetUserImpactUseCase,
    private getKioskMetricsUseCase: GetKioskMetricsUseCase,
    private generateCertificateUseCase: GenerateCertificateUseCase
  ) {}

  public async getMyImpact(userId: string) {
    return await this.getUserImpactUseCase.execute(userId);
  }

  public async getKioskMetrics() {
    return await this.getKioskMetricsUseCase.execute();
  }

  public async getCertificate(userId: string, studentName?: string) {
    return await this.generateCertificateUseCase.execute(userId, studentName);
  }

  public async generateCertificate(userId: string, studentName?: string) {
    return await this.getCertificate(userId, studentName);
  }
}
