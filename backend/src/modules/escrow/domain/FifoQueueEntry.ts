export interface FifoQueueEntryProps {
  id: string;
  itemId: string;
  buyerId: string;
  requestedQuantity: number;
  queuedAt: string;
  status: "WAITING" | "FULFILLED" | "CANCELLED";
}

export class FifoQueueEntry {
  public readonly id: string;
  public readonly itemId: string;
  public readonly buyerId: string;
  public readonly requestedQuantity: number;
  public readonly queuedAt: string;
  public status: "WAITING" | "FULFILLED" | "CANCELLED";

  constructor(props: FifoQueueEntryProps) {
    this.id = props.id;
    this.itemId = props.itemId;
    this.buyerId = props.buyerId;
    this.requestedQuantity = props.requestedQuantity;
    this.queuedAt = props.queuedAt;
    this.status = props.status;
  }
}
