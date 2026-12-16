import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { formatTime, shiftTime } from './schedule.mjs';
import { formatDay } from '../lib/dates.mjs';
import { colors, fonts } from '../theme';

// The daily reminder setting. Works for any method: pass it what useReminder returns.
export default function ReminderCard({ reminder, change, blocked, failed, supported, next, today }) {
  if (!reminder) return null;
  const { enabled } = reminder;
  const time = formatTime(reminder);
  const nextText = next && (next.day === today ? `Next: today at ${time}` : `Next: ${formatDay(next.day)} at ${time}`);

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text style={styles.title}>Daily reminder</Text>
          <Text style={styles.text}>
            {supported ? 'A discreet nudge that never mentions pills. Skipped once you have marked the day.' : 'Reminders work in the phone app, not in this web preview.'}
          </Text>
        </View>
        <Switch
          value={enabled}
          disabled={!supported}
          onValueChange={(on) => change({ ...reminder, enabled: on })}
          trackColor={{ false: colors.line, true: colors.oxblood }}
          thumbColor={colors.card}
          ios_backgroundColor={colors.line}
          accessibilityLabel="Daily reminder"
        />
      </View>

      {enabled && (
        <View style={styles.row}>
          <Step label="−" a11y="15 minutes earlier" onPress={() => change({ ...reminder, ...shiftTime(reminder, -1) })} />
          <View style={styles.timeBox}>
            <Text style={styles.time} accessibilityLabel={`Reminder time ${time}`} accessibilityLiveRegion="polite">{time}</Text>
            {nextText && <Text style={styles.small}>{nextText}</Text>}
          </View>
          <Step label="+" a11y="15 minutes later" onPress={() => change({ ...reminder, ...shiftTime(reminder, 1) })} />
        </View>
      )}

      {blocked && (
        <Text style={styles.warning}>Notifications are off for Quiet Ritual. You can turn them on in your phone's Settings, then try again.</Text>
      )}
      {failed && <Text style={styles.warning}>Your reminders could not be set. Please try again later.</Text>}
    </View>
  );
}

function Step({ label, a11y, onPress }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={onPress} style={styles.step}>
      <Text style={styles.stepText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 16, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  title: { fontFamily: fonts.sansMedium, fontSize: 15, color: colors.oxblood },
  text: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 20, color: colors.mutedText, marginTop: 2 },
  timeBox: { flex: 1, alignItems: 'center' },
  time: { fontFamily: fonts.serif, fontSize: 30, color: colors.oxblood, fontVariant: ['lining-nums'] },
  small: { fontFamily: fonts.sans, fontSize: 13, color: colors.goldText },
  step: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontFamily: fonts.sansMedium, fontSize: 22, lineHeight: 26, color: colors.oxblood },
  warning: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 20, color: colors.oxblood },
});
