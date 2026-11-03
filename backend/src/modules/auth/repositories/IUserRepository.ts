import { StudentUser } from "../domain/StudentUser.js";

export interface IUserRepository {
  findById(id: string): Promise<StudentUser | null>;
  findByEmail(email: string): Promise<StudentUser | null>;
  save(user: StudentUser): Promise<void>;
  create(user: StudentUser): Promise<void>;
}
