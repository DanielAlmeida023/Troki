export type DisputeCategory =
  | "GHOSTING"
  | "DEFECTIVE_ITEM"
  | "INAPPROPRIATE_BEHAVIOR"
  | "SAFE_POINT_BREACH";

export type DisputeStatus = "PENDING" | "RESOLVED_REFUND" | "RESOLVED_DISMISSED" | "RESOLVED_SANCTIONED";

export interface DisputeReportProps {
  id: string;
  escrowId: string;
  reporterUserId: string;
  reportedUserId: string;
  category: DisputeCategory;
  description: string;
  status: DisputeStatus;
  resolutionNotes?: string;
  resolvedAt?: string;
  createdAt: string;
}

export class DisputeReport {
  public readonly id: string;
  public readonly escrowId: string;
  public readonly reporterUserId: string;
  public readonly reportedUserId: string;
  public readonly category: DisputeCategory;
  public readonly description: string;
  public status: DisputeStatus;
  public resolutionNotes?: string;
  public resolvedAt?: string;
  public readonly createdAt: string;

  constructor(props: DisputeReportProps) {
    this.id = props.id;
    this.escrowId = props.escrowId;
    this.reporterUserId = props.reporterUserId;
    this.reportedUserId = props.reportedUserId;
    this.category = props.category;
    this.description = props.description;
    this.status = props.status;
    this.resolutionNotes = props.resolutionNotes;
    this.resolvedAt = props.resolvedAt;
    this.createdAt = props.createdAt;
  }

  public resolve(status: DisputeStatus, notes: string): void {
    this.status = status;
    this.resolutionNotes = notes;
    this.resolvedAt = new Date().toISOString();
  }

  public toJSON(): DisputeReportProps {
    return {
      id: this.id,
      escrowId: this.escrowId,
      reporterUserId: this.reporterUserId,
      reportedUserId: this.reportedUserId,
      category: this.category,
      description: this.description,
      status: this.status,
      resolutionNotes: this.resolutionNotes,
      resolvedAt: this.resolvedAt,
      createdAt: this.createdAt,
    };
  }
}
