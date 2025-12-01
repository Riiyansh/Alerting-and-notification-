import { DeliveryType } from './domain.js';
import { db } from './store.js';
class InAppChannel {
    type = DeliveryType.InApp;
    send({ userId, alertId, title, message }) {
        // For demo, simply log and record delivery
        // eslint-disable-next-line no-console
        console.log(`[InApp] to ${userId} for alert ${alertId}: ${title} - ${message}`);
        return db.logDelivery(alertId, userId, this.type);
    }
}
export class ChannelRegistry {
    channels = new Map();
    constructor() {
        this.register(new InAppChannel());
    }
    register(channel) {
        this.channels.set(channel.type, channel);
    }
    get(type) {
        return this.channels.get(type);
    }
}
export const channels = new ChannelRegistry();
//# sourceMappingURL=notifications.js.map