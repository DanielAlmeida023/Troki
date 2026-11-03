export type NotificationType =
  | "ESCROW_LOCKED"
  | "MEETING_PROPOSED"
  | "MEETING_CONFIRMED"
  | "STATUS_UPDATED"
  | "EXCHANGE_COMPLETED"
  | "GHOSTING_PENALTY"
  | "FIFO_AVAILABLE";

export interface NotificationProps {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  referenceId?: string;
  isRead: boolean;
  createdAt: string;
}

export class Notification {
  public readonly id: string;
  public readonly userId: string;
  public readonly type: NotificationType;
  public readonly title: string;
  public readonly body: string;
  public readonly referenceId?: string;
  public isRead: boolean;
  public readonly createdAt: string;

  constructor(props: NotificationProps) {
    this.id = props.id;
    this.userId = props.userId;
    this.type = props.type;
    this.title = props.title;
    this.body = props.body;
    this.referenceId = props.referenceId;
    this.isRead = props.isRead;
    this.createdAt = props.createdAt;
  }
}
