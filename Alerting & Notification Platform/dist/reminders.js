import { db } from './store.js';
import { PreferenceState, isAlertActive, isUserInVisibility } from './domain.js';
import { channels } from './notifications.js';
function isSnoozedToday(pref) {
    if (!pref.snoozedUntilDateISO)
        return false;
    const now = new Date();
    const until = new Date(pref.snoozedUntilDateISO);
    return now <= until;
}
export class ReminderService {
    triggerOnce(now = new Date()) {
        let sent = 0;
        for (const alert of db.alerts.values()) {
            if (!isAlertActive(now, alert))
                continue;
            if (!alert.remindersEnabled)
                continue;
            for (const user of db.users.values()) {
                if (!isUserInVisibility(user, alert.visibility))
                    continue;
                const pref = Array.from(db.preferences.values()).find(p => p.userId === user.id && p.alertId === alert.id);
                if (!pref)
                    continue; // should not happen for seeded data
                if (isSnoozedToday(pref))
                    continue;
                // Reminder policy: deliver if Unread; if Read, we can skip additional reminders
                if (pref.state === PreferenceState.Unread) {
                    for (const type of alert.deliveryTypes) {
                        const ch = channels.get(type);
                        if (!ch)
                            continue;
                        ch.send({ userId: user.id, alertId: alert.id, title: alert.title, message: alert.message });
                        sent += 1;
                    }
                }
            }
        }
        return { sent };
    }
}
export const reminderService = new ReminderService();
//# sourceMappingURL=reminders.js.map