import { DeliveryType, PreferenceState, Severity } from './domain.js';
function generateId(prefix = 'id') {
    return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}
export class InMemoryDB {
    users = new Map();
    teams = new Map();
    alerts = new Map();
    preferences = new Map();
    deliveries = new Map();
    createTeam(name) {
        const team = { id: generateId('team'), name };
        this.teams.set(team.id, team);
        return team;
    }
    createUser(name, teamId) {
        const user = { id: generateId('user'), name, teamId };
        this.users.set(user.id, user);
        return user;
    }
    createAlert(input) {
        const alert = {
            ...input,
            id: generateId('alert'),
            createdAt: new Date(),
            updatedAt: new Date(),
        };
        this.alerts.set(alert.id, alert);
        return alert;
    }
    updateAlert(id, update) {
        const existing = this.alerts.get(id);
        if (!existing)
            return undefined;
        const next = { ...existing, ...update, id: existing.id, updatedAt: new Date() };
        this.alerts.set(id, next);
        return next;
    }
    upsertPreference(userId, alertId, updater) {
        let pref = Array.from(this.preferences.values()).find(p => p.userId === userId && p.alertId === alertId);
        const next = updater(pref);
        const ensured = pref
            ? { ...pref, ...next, id: pref.id, updatedAt: new Date() }
            : { ...next, id: generateId('pref'), createdAt: new Date(), updatedAt: new Date() };
        this.preferences.set(ensured.id, ensured);
        return ensured;
    }
    logDelivery(alertId, userId, channel) {
        const delivery = {
            id: generateId('ndeliv'),
            alertId,
            userId,
            channel,
            deliveredAt: new Date(),
        };
        this.deliveries.set(delivery.id, delivery);
        return delivery;
    }
}
export const db = new InMemoryDB();
// Seed data
const eng = db.createTeam('Engineering');
const mkt = db.createTeam('Marketing');
const ops = db.createTeam('Operations');
const alice = db.createUser('Alice', eng.id);
const bob = db.createUser('Bob', eng.id);
const carol = db.createUser('Carol', mkt.id);
const dave = db.createUser('Dave', ops.id);
db.createAlert({
    title: 'Policy Update',
    message: 'Please review the new security policy.',
    severity: Severity.Info,
    deliveryTypes: [DeliveryType.InApp],
    reminderFrequencyMinutes: 120,
    startAt: new Date(Date.now() - 60 * 60 * 1000),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    remindersEnabled: true,
    archived: false,
    visibility: { orgWide: true },
});
db.createAlert({
    title: 'Deploy Window',
    message: 'Production deploy window starts at 5 PM.',
    severity: Severity.Warning,
    deliveryTypes: [DeliveryType.InApp],
    reminderFrequencyMinutes: 120,
    startAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    remindersEnabled: true,
    archived: false,
    visibility: { teamIds: [eng.id] },
});
db.createAlert({
    title: 'Outage',
    message: 'Major outage in EU region.',
    severity: Severity.Critical,
    deliveryTypes: [DeliveryType.InApp],
    reminderFrequencyMinutes: 120,
    startAt: new Date(Date.now() - 30 * 60 * 1000),
    expiresAt: new Date(Date.now() + 6 * 60 * 60 * 1000),
    remindersEnabled: true,
    archived: false,
    visibility: { userIds: [alice.id, dave.id] },
});
// Initialize preferences as Unread for seeded alerts
for (const alert of db.alerts.values()) {
    for (const user of db.users.values()) {
        db.upsertPreference(user.id, alert.id, (prev) => prev ?? {
            id: '', // will be set in upsert
            userId: user.id,
            alertId: alert.id,
            state: PreferenceState.Unread,
            createdAt: new Date(),
            updatedAt: new Date(),
        });
    }
}
//# sourceMappingURL=store.js.map