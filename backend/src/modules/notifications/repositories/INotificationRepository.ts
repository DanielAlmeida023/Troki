import { Notification } from "../domain/Notification.js";

export interface INotificationRepository {
  create(notification: Notification): Promise<void>;
  findByUserId(userId: string): Promise<Notification[]>;
  markAsRead(notificationId: string): Promise<void>;
}
