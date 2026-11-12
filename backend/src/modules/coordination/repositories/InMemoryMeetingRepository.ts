import { IMeetingRepository, ISafePointRepository } from "./IMeetingRepository.js";
import { MeetingSchedule } from "../domain/MeetingSchedule.js";
import { SafePoint, PUCP_SAFE_POINTS, SAFE_POINT_ALIASES } from "../domain/SafePoint.js";

export class InMemoryMeetingRepository implements IMeetingRepository {
  private meetings = new Map<string, MeetingSchedule>();
  private escrowIndex = new Map<string, string>(); // escrowId -> meetingId

  public async findById(id: string): Promise<MeetingSchedule | null> {
    return this.meetings.get(id) ?? null;
  }

  public async findByEscrowId(escrowId: string): Promise<MeetingSchedule | null> {
    const id = this.escrowIndex.get(escrowId);
    if (!id) return null;
    return this.meetings.get(id) ?? null;
  }

  public async create(meeting: MeetingSchedule): Promise<void> {
    this.meetings.set(meeting.id, meeting);
    this.escrowIndex.set(meeting.escrowId, meeting.id);
  }

  public async save(meeting: MeetingSchedule): Promise<void> {
    this.meetings.set(meeting.id, meeting);
    this.escrowIndex.set(meeting.escrowId, meeting.id);
  }

  public clear(): void {
    this.meetings.clear();
    this.escrowIndex.clear();
  }
}

export class InMemorySafePointRepository implements ISafePointRepository {
  private safePoints: SafePoint[] = [...PUCP_SAFE_POINTS];

  public async getAll(): Promise<SafePoint[]> {
    return this.safePoints;
  }

  public async findById(id: string): Promise<SafePoint | null> {
    const resolvedId = SAFE_POINT_ALIASES[id] ?? id;
    const found = this.safePoints.find((sp) => sp.id === resolvedId);
    if (!found) return null;
    return resolvedId === id ? found : { ...found, id };
  }
}
