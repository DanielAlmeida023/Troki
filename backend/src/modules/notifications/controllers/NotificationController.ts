import { NotificationService } from "../services/NotificationService.js";

export class NotificationController {
  constructor(private notifService: NotificationService) {}

  public async getMyNotifications(userId: string) {
    return await this.notifService.getMyNotifications(userId);
  }
}
