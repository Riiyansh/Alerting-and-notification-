import { DeliveryType, ID, NotificationDelivery } from './domain.js';
import { db } from './store.js';

export interface NotificationChannel {
  type: DeliveryType;
  send(params: { userId: ID; alertId: ID; title: string; message: string }): NotificationDelivery;
}

class InAppChannel implements NotificationChannel {
  type = DeliveryType.InApp as const;
  send({ userId, alertId, title, message }: { userId: ID; alertId: ID; title: string; message: string }) {
    // For demo, simply log and record delivery
    // eslint-disable-next-line no-console
    console.log(`[InApp] to ${userId} for alert ${alertId}: ${title} - ${message}`);
    return db.logDelivery(alertId, userId, this.type);
  }
}

export class ChannelRegistry {
  private channels: Map<DeliveryType, NotificationChannel> = new Map();

  constructor() {
    this.register(new InAppChannel());
  }

  register(channel: NotificationChannel) {
    this.channels.set(channel.type, channel);
  }

  get(type: DeliveryType): NotificationChannel | undefined {
    return this.channels.get(type);
  }
}

export const channels = new ChannelRegistry();


