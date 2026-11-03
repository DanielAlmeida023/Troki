import { RegisterStudentUseCase, RegisterStudentSchema } from "../usecases/RegisterStudentUseCase.js";

export class AuthController {
  constructor(private registerStudentUseCase: RegisterStudentUseCase) {}

  public async register(body: unknown) {
    const dto = RegisterStudentSchema.parse(body);
    return await this.registerStudentUseCase.execute(dto);
  }
}
