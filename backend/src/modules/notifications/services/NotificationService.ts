import crypto from "node:crypto";
import { INotificationRepository } from "../repositories/INotificationRepository.js";
import { Notification, NotificationType } from "../domain/Notification.js";

export class NotificationService {
  constructor(private notifRepo: INotificationRepository) {}

  public async sendNotification(params: {
    userId: string;
    type: NotificationType;
    title: string;
    body: string;
    referenceId?: string;
  }): Promise<void> {
    const notification = new Notification({
      id: crypto.randomUUID(),
      userId: params.userId,
      type: params.type,
      title: params.title,
      body: params.body,
      referenceId: params.referenceId,
      isRead: false,
      createdAt: new Date().toISOString(),
    });

    await this.notifRepo.create(notification);
  }

  public async getMyNotifications(userId: string): Promise<Notification[]> {
    return await this.notifRepo.findByUserId(userId);
  }
}
