import { MeetingSchedule } from "../domain/MeetingSchedule.js";
import { SafePoint } from "../domain/SafePoint.js";

export interface IMeetingRepository {
  findById(id: string): Promise<MeetingSchedule | null>;
  findByEscrowId(escrowId: string): Promise<MeetingSchedule | null>;
  create(meeting: MeetingSchedule): Promise<void>;
  save(meeting: MeetingSchedule): Promise<void>;
}

export interface ISafePointRepository {
  getAll(): Promise<SafePoint[]>;
  findById(id: string): Promise<SafePoint | null>;
}
