import express from 'express';
import { z } from 'zod';
import { db } from './store.js';
import { DeliveryType, PreferenceState, Severity, isAlertActive, isUserInVisibility } from './domain.js';
import { reminderService } from './reminders.js';
export const router = express.Router();
// Debug: list users
router.get('/api/debug/users', (_req, res) => {
    return res.json(Array.from(db.users.values()));
});
// Admin: create alert
const CreateAlertSchema = z.object({
    title: z.string().min(1),
    message: z.string().min(1),
    severity: z.nativeEnum(Severity),
    deliveryTypes: z.array(z.nativeEnum(DeliveryType)).default([DeliveryType.InApp]),
    reminderFrequencyMinutes: z.number().int().positive().default(120),
    startAt: z.coerce.date(),
    expiresAt: z.coerce.date().optional(),
    remindersEnabled: z.boolean().default(true),
    archived: z.boolean().default(false),
    visibility: z.object({
        orgWide: z.boolean().optional(),
        teamIds: z.array(z.string()).optional(),
        userIds: z.array(z.string()).optional(),
    }),
});
router.post('/api/admin/alerts', (req, res) => {
    const parsed = CreateAlertSchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json(parsed.error);
    const alert = db.createAlert({ ...parsed.data });
    // initialize preferences for all users with Unread
    for (const user of db.users.values()) {
        db.upsertPreference(user.id, alert.id, (prev) => prev ?? {
            id: '',
            userId: user.id,
            alertId: alert.id,
            state: PreferenceState.Unread,
            createdAt: new Date(),
            updatedAt: new Date(),
        });
    }
    return res.json(alert);
});
// Admin: update alert
router.put('/api/admin/alerts/:id', (req, res) => {
    const id = req.params.id;
    const update = { ...req.body, updatedAt: new Date() };
    const next = db.updateAlert(id, update);
    if (!next)
        return res.status(404).json({ error: 'Alert not found' });
    return res.json(next);
});
// Admin: list/filter alerts
router.get('/api/admin/alerts', (req, res) => {
    const { severity, status, audience } = req.query;
    const now = new Date();
    let list = Array.from(db.alerts.values());
    if (severity)
        list = list.filter((a) => a.severity === severity);
    if (status === 'active')
        list = list.filter((a) => isAlertActive(now, a));
    if (status === 'expired')
        list = list.filter((a) => !isAlertActive(now, a));
    if (audience) {
        if (audience === 'org') {
            list = list.filter((a) => a.visibility.orgWide === true);
        }
        else if (audience.startsWith('team:')) {
            const teamId = audience.split(':')[1];
            list = list.filter((a) => (a.visibility.teamIds ?? []).includes(teamId));
        }
        else if (audience.startsWith('user:')) {
            const userId = audience.split(':')[1];
            list = list.filter((a) => (a.visibility.userIds ?? []).includes(userId));
        }
    }
    return res.json(list);
});
// User: fetch alerts for a user
router.get('/api/user/:userId/alerts', (req, res) => {
    const user = db.users.get(req.params.userId);
    if (!user)
        return res.status(404).json({ error: 'User not found' });
    const now = new Date();
    const alerts = Array.from(db.alerts.values()).filter((a) => isAlertActive(now, a) && isUserInVisibility(user, a.visibility));
    const withState = alerts.map((a) => {
        const pref = Array.from(db.preferences.values()).find((p) => p.userId === user.id && p.alertId === a.id);
        return { ...a, preference: pref };
    });
    return res.json(withState);
});
// User: mark read
router.post('/api/user/:userId/alerts/:alertId/read', (req, res) => {
    const { userId, alertId } = req.params;
    const user = db.users.get(userId);
    if (!user)
        return res.status(404).json({ error: 'User not found' });
    if (!db.alerts.get(alertId))
        return res.status(404).json({ error: 'Alert not found' });
    const pref = db.upsertPreference(userId, alertId, (prev) => ({
        ...(prev ?? { id: '', userId, alertId, createdAt: new Date() }),
        state: PreferenceState.Read,
        updatedAt: new Date(),
    }));
    return res.json(pref);
});
// User: mark unread
router.post('/api/user/:userId/alerts/:alertId/unread', (req, res) => {
    const { userId, alertId } = req.params;
    const user = db.users.get(userId);
    if (!user)
        return res.status(404).json({ error: 'User not found' });
    if (!db.alerts.get(alertId))
        return res.status(404).json({ error: 'Alert not found' });
    const pref = db.upsertPreference(userId, alertId, (prev) => ({
        ...(prev ?? { id: '', userId, alertId, createdAt: new Date() }),
        state: PreferenceState.Unread,
        updatedAt: new Date(),
    }));
    return res.json(pref);
});
// User: snooze for the day
router.post('/api/user/:userId/alerts/:alertId/snooze', (req, res) => {
    const { userId, alertId } = req.params;
    const user = db.users.get(userId);
    if (!user)
        return res.status(404).json({ error: 'User not found' });
    if (!db.alerts.get(alertId))
        return res.status(404).json({ error: 'Alert not found' });
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);
    const pref = db.upsertPreference(userId, alertId, (prev) => ({
        ...(prev ?? { id: '', userId, alertId, createdAt: new Date(), state: PreferenceState.Unread }),
        snoozedUntilDateISO: endOfDay.toISOString(),
        updatedAt: new Date(),
    }));
    return res.json(pref);
});
// Reminders: trigger (simulation)
router.post('/api/reminders/trigger', (_req, res) => {
    const result = reminderService.triggerOnce();
    return res.json(result);
});
// Analytics
router.get('/api/analytics', (_req, res) => {
    const totalAlerts = db.alerts.size;
    const deliveries = Array.from(db.deliveries.values());
    const preferences = Array.from(db.preferences.values());
    const readCount = preferences.filter((p) => p.state === PreferenceState.Read).length;
    const unreadCount = preferences.filter((p) => p.state === PreferenceState.Unread).length;
    const snoozedCounts = {};
    const perAlert = [];
    for (const alert of db.alerts.values()) {
        const targeted = Array.from(db.users.values()).filter((u) => isUserInVisibility(u, alert.visibility));
        const sCount = preferences.filter((p) => p.alertId === alert.id && p.snoozedUntilDateISO && targeted.find((u) => u.id === p.userId)).length;
        const percent = targeted.length > 0 ? sCount / targeted.length : 0;
        snoozedCounts[alert.id] = sCount;
        perAlert.push({
            alertId: alert.id,
            title: alert.title,
            targetedUsers: targeted.length,
            snoozedCount: sCount,
            snoozedPercent: percent,
            snoozedByMostUsers: percent >= 0.5,
        });
    }
    const severityBreakdown = {
        [Severity.Info]: 0,
        [Severity.Warning]: 0,
        [Severity.Critical]: 0,
    };
    for (const alert of db.alerts.values())
        severityBreakdown[alert.severity] += 1;
    res.json({
        totalAlerts,
        deliveries: deliveries.length,
        readCount,
        unreadCount,
        snoozedCounts,
        perAlert,
        severityBreakdown,
    });
});
//# sourceMappingURL=routes.js.map