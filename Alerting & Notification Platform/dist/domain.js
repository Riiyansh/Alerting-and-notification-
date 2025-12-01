export var Severity;
(function (Severity) {
    Severity["Info"] = "Info";
    Severity["Warning"] = "Warning";
    Severity["Critical"] = "Critical";
})(Severity || (Severity = {}));
export var DeliveryType;
(function (DeliveryType) {
    DeliveryType["InApp"] = "InApp";
    DeliveryType["Email"] = "Email";
    DeliveryType["SMS"] = "SMS";
})(DeliveryType || (DeliveryType = {}));
export var PreferenceState;
(function (PreferenceState) {
    PreferenceState["Unread"] = "Unread";
    PreferenceState["Read"] = "Read";
})(PreferenceState || (PreferenceState = {}));
export function isAlertActive(now, alert) {
    if (alert.archived)
        return false;
    if (now < alert.startAt)
        return false;
    if (alert.expiresAt && now > alert.expiresAt)
        return false;
    return true;
}
export function isUserInVisibility(user, visibility) {
    if (visibility.orgWide)
        return true;
    if (visibility.userIds && visibility.userIds.includes(user.id))
        return true;
    if (visibility.teamIds && visibility.teamIds.includes(user.teamId))
        return true;
    return false;
}
export function startOfLocalDayISO(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
}
export function endOfLocalDayISO(date) {
    const d = new Date(date);
    d.setHours(23, 59, 59, 999);
    return d.toISOString();
}
//# sourceMappingURL=domain.js.map