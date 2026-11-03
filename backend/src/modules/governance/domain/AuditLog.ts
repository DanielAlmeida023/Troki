export interface AuditLogProps {
  id: string;
  action: string;
  targetId: string;
  performedBy: string;
  details: Record<string, unknown>;
  timestamp: string;
}

export class AuditLog {
  public readonly id: string;
  public readonly action: string;
  public readonly targetId: string;
  public readonly performedBy: string;
  public readonly details: Record<string, unknown>;
  public readonly timestamp: string;

  constructor(props: AuditLogProps) {
    this.id = props.id;
    this.action = props.action;
    this.targetId = props.targetId;
    this.performedBy = props.performedBy;
    this.details = props.details;
    this.timestamp = props.timestamp;
  }
}
