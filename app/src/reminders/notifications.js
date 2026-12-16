// Talks to the phone's own notification system. Everything is scheduled on the
// phone itself: no server, no account, nothing leaves the device.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

// Web browsers cannot schedule these, so the web preview shows a note instead.
export const remindersSupported = Platform.OS !== 'web';

const CHANNEL = 'reminders';

if (remindersSupported) {
  // If a reminder arrives while the app is open, still show it, quietly.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false,
    }),
  });
}

// Asks once. Returns true if reminders are allowed.
export async function allowReminders() {
  if (!remindersSupported) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

// Replaces this group's reminders (for example 'pill') with `times`.
// Other methods keep theirs, because each uses its own group.
export async function replaceReminders(group, times, message) {
  if (!remindersSupported) return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.identifier.startsWith(`${group}-`))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  for (const { day, at } of times) {
    await Notifications.scheduleNotificationAsync({
      identifier: `${group}-${day}`,
      content: { title: message.title, body: message.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
    });
  }
}
