import { z } from "zod";
import crypto from "node:crypto";
import { IUserRepository } from "../repositories/IUserRepository.js";
import { StudentUser } from "../domain/StudentUser.js";
import { DomainHttpException } from "../../../shared/contracts/error-contracts.js";

export const RegisterStudentSchema = z.object({
  email: z.string().email().refine((e) => e.endsWith("@pucp.edu.pe"), {
    message: "Solo se admiten correos institucionales @pucp.edu.pe",
  }),
  fullName: z.string().min(3),
  phone: z.string().optional(),
});
export type RegisterStudentDTO = z.infer<typeof RegisterStudentSchema>;

export class RegisterStudentUseCase {
  constructor(private userRepo: IUserRepository) {}

  public async execute(dto: RegisterStudentDTO): Promise<StudentUser> {
    const existing = await this.userRepo.findByEmail(dto.email);
    if (existing) {
      throw new DomainHttpException({
        status: 409,
        code: "ERR_USER_ALREADY_EXISTS",
        title: "Usuario ya registrado",
        detail: `El correo ${dto.email} ya se encuentra registrado en Troki.`,
      });
    }

    const { category, admissionYear } = StudentUser.evaluateCategoryFromEmail(dto.email);

    const user = new StudentUser({
      id: crypto.randomUUID(),
      email: dto.email,
      fullName: dto.fullName,
      category,
      admissionYear,
      phone: dto.phone,
      createdAt: new Date().toISOString(),
    });

    await this.userRepo.create(user);
    return user;
  }
}
