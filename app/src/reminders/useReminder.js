import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_REMINDER, parseReminder, reminderTimes } from './schedule.mjs';
import { allowReminders, remindersSupported, replaceReminders } from './notifications';

// One method's daily reminder: its saved setting, and the reminders booked on
// the phone. `skip(day)` says which calendar days need none. Bookings are
// refreshed whenever the setting, today's date or the skipped days change.
// Pass `skip` as null while the method's own data is still loading.
export default function useReminder({ group, today, skip, message }) {
  const key = `quiet-ritual/${group}-reminder`;
  const [reminder, setReminder] = useState(null); // null until read
  const [blocked, setBlocked] = useState(false); // notifications turned off in phone settings
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(key)
      .then((value) => setReminder(parseReminder(value)))
      .catch(() => setReminder(DEFAULT_REMINDER));
  }, [key]);

  const times = reminder && skip ? reminderTimes(reminder, new Date(), today, skip) : null;
  const signature = times && times.map((t) => t.at.getTime()).join(',');

  useEffect(() => {
    if (signature === null || !remindersSupported) return;
    replaceReminders(group, times, message)
      .then(() => setFailed(false))
      .catch(() => setFailed(true));
    // Only re-book when the actual times change (`signature`), not on every screen refresh.
  }, [group, signature]);

  const change = async (next) => {
    if (next.enabled && !reminder.enabled) {
      const allowed = await allowReminders().catch(() => false);
      setBlocked(!allowed);
      if (!allowed) return;
    }
    setReminder(next);
    AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => setFailed(true));
  };

  return { reminder, change, blocked, failed, supported: remindersSupported, next: times?.[0] ?? null };
}
