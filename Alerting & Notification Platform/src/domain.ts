export enum Severity {
  Info = 'Info',
  Warning = 'Warning',
  Critical = 'Critical',
}

export enum DeliveryType {
  InApp = 'InApp',
  Email = 'Email',
  SMS = 'SMS',
}

export type ID = string;

export interface Team {
  id: ID;
  name: string;
}

export interface User {
  id: ID;
  name: string;
  teamId: ID;
}

export interface AlertVisibility {
  orgWide?: boolean;
  teamIds?: ID[];
  userIds?: ID[];
}

export interface Alert {
  id: ID;
  title: string;
  message: string;
  severity: Severity;
  deliveryTypes: DeliveryType[]; // extensible for future
  reminderFrequencyMinutes: number; // default 120
  startAt: Date;
  expiresAt?: Date; // undefined = no expiry
  remindersEnabled: boolean;
  archived: boolean;
  visibility: AlertVisibility;
  createdAt: Date;
  updatedAt: Date;
}

export enum PreferenceState {
  Unread = 'Unread',
  Read = 'Read',
}

export interface UserAlertPreference {
  id: ID;
  userId: ID;
  alertId: ID;
  state: PreferenceState;
  // Snooze until end of this day (local server date). If undefined, not snoozed today.
  snoozedUntilDateISO?: string;
  updatedAt: Date;
  createdAt: Date;
}

export interface NotificationDelivery {
  id: ID;
  alertId: ID;
  userId: ID;
  channel: DeliveryType;
  deliveredAt: Date;
}

export function isAlertActive(now: Date, alert: Alert): boolean {
  if (alert.archived) return false;
  if (now < alert.startAt) return false;
  if (alert.expiresAt && now > alert.expiresAt) return false;
  return true;
}

export function isUserInVisibility(user: User, visibility: AlertVisibility): boolean {
  if (visibility.orgWide) return true;
  if (visibility.userIds && visibility.userIds.includes(user.id)) return true;
  if (visibility.teamIds && visibility.teamIds.includes(user.teamId)) return true;
  return false;
}

export function startOfLocalDayISO(date: Date): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export function endOfLocalDayISO(date: Date): string {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d.toISOString();
}


