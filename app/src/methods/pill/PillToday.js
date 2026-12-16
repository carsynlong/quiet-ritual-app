import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Pill from './Pill';
import {
  PACK_DAYS, canToggle, changeStart, dateOfDay, fromTapCount, isFinished, isTaken, missedDays, newPack,
  nextPackStart, packDay, parseSaved, pillReminderSkip, pillStatus, pillType, startIsAllowed, takenToday, toggleTaken,
} from './pack.mjs';
import ReminderCard from '../../reminders/ReminderCard';
import useReminder from '../../reminders/useReminder';
import { PILL_MESSAGE } from '../../reminders/schedule.mjs';
import { addDays, formatDay } from '../../lib/dates.mjs';
import useToday from '../../lib/useToday';
import { colors, fonts } from '../../theme';

export const PACK_KEY = 'quiet-ritual/pill-pack';
const OLD_COUNT_KEY = 'quiet-ritual/pack-taken'; // first version saved only a tap count

const WEEKS = [0, 1, 2, 3].map((w) => Array.from({ length: 7 }, (_, d) => w * 7 + d + 1));
const LEGEND = [
  ['active', colors.active, colors.activeEdge],
  ['reminder', colors.reminder, colors.line],
  ['taken', colors.empty, colors.empty],
  ['not marked', 'transparent', colors.oxblood, 'dashed'],
];
const STATUS_WORDS = { taken: 'taken', today: 'today, not taken yet', missed: 'not marked as taken', passed: 'not marked', upcoming: 'coming up' };

// "Day 4 wasn't…", "Days 4 and 6 weren't…", or a count once the list gets long.
function missedTitle(days) {
  if (days.length === 1) return `Day ${days[0]} wasn't marked as taken`;
  if (days.length > 3) return `${days.length} pills weren't marked as taken`;
  return `Days ${days.slice(0, -1).join(', ')} and ${days[days.length - 1]} weren't marked as taken`;
}

// The pill's Today view: the 28-day blister pack, tied to real dates.
// The Today screen places it; it looks after its own saved pack.
export default function PillToday({ width }) {
  const today = useToday();
  const [pack, setPack] = useState(null); // null until the saved pack is read
  const [previous, setPrevious] = useState(null); // for Undo
  const [popping, setPopping] = useState(false); // stays true while a pill pops, so a double tap counts once
  const [editingStart, setEditingStart] = useState(null); // a draft start date while changing it
  const [reduceMotion, setReduceMotion] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const reminder = useReminder({ group: 'pill', today, skip: pack && pillReminderSkip(pack), message: PILL_MESSAGE });

  // Stored on this phone only. Nothing is sent anywhere.
  const save = (next) =>
    AsyncStorage.setItem(PACK_KEY, JSON.stringify(next))
      .then(() => setSaveFailed(false))
      .catch(() => setSaveFailed(true));

  useEffect(() => {
    AsyncStorage.multiGet([PACK_KEY, OLD_COUNT_KEY])
      .then(([[, saved], [, oldCount]]) => {
        const loaded = parseSaved(saved) ?? fromTapCount(oldCount, today) ?? newPack(today);
        setPack(loaded);
        if (!saved) save(loaded).then(() => oldCount != null && AsyncStorage.removeItem(OLD_COUNT_KEY));
      })
      .catch(() => {
        setPack(newPack(today));
        setSaveFailed(true);
      });
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub?.remove();
    // Read once when the view opens.
  }, []);

  if (pack === null) return null;

  const update = (next) => {
    setPopping(false);
    setPrevious(pack);
    setPack(next);
    save(next);
  };

  const current = packDay(pack, today);
  const notStarted = current < 1;
  const finished = isFinished(pack, today);
  const inPack = !notStarted && !finished;
  const doneToday = inPack && takenToday(pack, today);
  const missed = missedDays(pack, today);
  const pillSize = (width - 26) / 7;
  const take = () => setPopping(true);

  let eyebrow = formatDay(today);
  let title = `Day ${current}`;
  let status = doneToday ? 'Taken today. See you tomorrow.' : `${pillType(current) === 'active' ? 'Active' : 'Reminder'} pill, not taken yet`;
  if (notStarted) {
    title = 'Not started yet';
    status = `Your pack begins ${formatDay(pack.start)}`;
  } else if (finished) {
    title = 'Pack finished';
    status = 'Time to begin your next pack';
    eyebrow = `${pack.taken.length} of ${PACK_DAYS} marked as taken`;
  }

  const draftOk = (offset) => editingStart && startIsAllowed(addDays(editingStart, offset), today);
  const finishEditing = () => {
    if (editingStart !== pack.start) update(changeStart(editingStart, today));
    setEditingStart(null);
  };

  return (
    <View>
      <View style={styles.card} accessibilityLiveRegion="polite">
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.title} accessibilityRole="header">{title}</Text>
        <Text style={styles.status}>{status}</Text>
      </View>

      {inPack && !doneToday && (
        <Pressable style={({ pressed }) => [styles.button, pressed && styles.pressed]} accessibilityRole="button" onPress={take}>
          <Text style={styles.buttonText}>Take today's pill</Text>
        </Pressable>
      )}
      {finished && !editingStart && (
        <Pressable
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          accessibilityRole="button"
          onPress={() => {
            // Due today: just begin. Due earlier: ask when pill 1 was taken, suggesting the scheduled day.
            const next = nextPackStart(pack, today);
            if (next === today) update(newPack(today));
            else setEditingStart(next);
          }}
        >
          <Text style={styles.buttonText}>Start next pack</Text>
        </Pressable>
      )}

      {missed.length > 0 && (
        <View style={[styles.card, styles.note]}>
          <Text style={styles.noteTitle}>{missedTitle(missed)}</Text>
          <Text style={styles.noteText}>
            Took it? Tap the pill to mark it. If a pill was missed, your pill's leaflet or a pharmacist can tell you what to do next.
          </Text>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Your pack</Text>
        {!editingStart && (
          <Pressable accessibilityRole="button" accessibilityLabel={`Started ${formatDay(pack.start)}. Change start date`} onPress={() => setEditingStart(pack.start)} hitSlop={10}>
            <Text style={styles.count}>
              {`${notStarted ? 'Starts' : 'Started'} ${formatDay(pack.start)} · `}
              <Text style={styles.link}>Change</Text>
            </Text>
          </Pressable>
        )}
      </View>

      {editingStart && (
        <View style={[styles.card, styles.editor]}>
          <Text style={styles.noteTitle}>When did you take pill 1?</Text>
          <View style={styles.stepper}>
            <StepButton label="‹" a11y="One day earlier" enabled={draftOk(-1)} onPress={() => setEditingStart(addDays(editingStart, -1))} />
            <Text style={styles.stepperDate} accessibilityLiveRegion="polite">{formatDay(editingStart)}</Text>
            <StepButton label="›" a11y="One day later" enabled={draftOk(1)} onPress={() => setEditingStart(addDays(editingStart, 1))} />
          </View>
          <Text style={styles.noteText}>Days before today will show as taken. Tap any you missed.</Text>
          <View style={styles.editorActions}>
            <Pressable accessibilityRole="button" onPress={() => setEditingStart(null)} style={styles.textButton}>
              <Text style={styles.link}>Cancel</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={finishEditing} style={[styles.button, styles.smallButton]}>
              <Text style={styles.buttonText}>Save</Text>
            </Pressable>
          </View>
        </View>
      )}

      <View style={[styles.card, styles.pack]}>
        {WEEKS.map((days) => (
          <View key={days[0]} style={styles.row}>
            {days.map((day) => {
              const state = pillStatus(pack, day, today);
              const tappable = !popping && canToggle(pack, day, today);
              const isTodayPill = state === 'today';
              const kind = pillType(day) === 'active' ? 'active pill' : 'reminder pill';
              const action = isTaken(pack, day) ? 'Tap to mark as not taken' : 'Tap to mark as taken';
              return (
                <Pill
                  key={day}
                  type={pillType(day)}
                  status={state}
                  size={pillSize}
                  label={`Day ${day}, ${formatDay(dateOfDay(pack, day))}, ${kind}, ${STATUS_WORDS[state]}${tappable ? `. ${action}` : ''}`}
                  reduceMotion={reduceMotion}
                  popping={popping && isTodayPill}
                  onPress={tappable ? (isTodayPill ? take : () => update(toggleTaken(pack, day, today))) : undefined}
                  onPopped={() => update(toggleTaken(pack, day, today))}
                />
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.legend}>
        {LEGEND.map(([label, backgroundColor, borderColor, borderStyle = 'solid']) => (
          <View key={label} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor, borderColor, borderStyle }]} />
            <Text style={styles.legendText}>{label}</Text>
          </View>
        ))}
      </View>

      {previous && !popping && (
        <Pressable style={styles.undo} accessibilityRole="button" onPress={() => { setPack(previous); save(previous); setPrevious(null); }}>
          <Text style={styles.link}>Undo last change</Text>
        </Pressable>
      )}
      {saveFailed && (
        <Text style={styles.warning}>Your pack could not be saved on this phone. Please check it next time you open the app.</Text>
      )}

      <View style={styles.reminder}>
        <ReminderCard {...reminder} today={today} />
      </View>
    </View>
  );
}

function StepButton({ label, a11y, enabled, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled: !enabled }}
      disabled={!enabled}
      onPress={onPress}
      style={[styles.step, !enabled && styles.stepOff]}
    >
      <Text style={styles.stepText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 16 },
  eyebrow: { fontFamily: fonts.sans, fontSize: 13, letterSpacing: 0.6, color: colors.goldText, textTransform: 'uppercase' },
  title: { fontFamily: fonts.serif, fontSize: 38, lineHeight: 44, color: colors.oxblood, fontVariant: ['lining-nums'] },
  status: { fontFamily: fonts.sans, fontSize: 15, color: colors.mutedText },
  button: {
    minHeight: 50, marginTop: 12, borderRadius: 13, backgroundColor: colors.oxblood,
    alignItems: 'center', justifyContent: 'center',
  },
  smallButton: { marginTop: 0, minHeight: 44, paddingHorizontal: 26 },
  pressed: { opacity: 0.85 },
  buttonText: { fontFamily: fonts.sansMedium, fontSize: 16, color: colors.ivory },
  note: { marginTop: 12, borderColor: colors.rose, gap: 4 },
  noteTitle: { fontFamily: fonts.sansMedium, fontSize: 15, color: colors.oxblood },
  noteText: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 20, color: colors.mutedText },
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 22, marginBottom: 10, marginHorizontal: 2 },
  sectionTitle: { fontFamily: fonts.sansMedium, fontSize: 15, color: colors.oxblood },
  count: { fontFamily: fonts.sans, fontSize: 14, color: colors.goldText },
  link: { fontFamily: fonts.sans, fontSize: 14, color: colors.goldText, textDecorationLine: 'underline' },
  editor: { marginBottom: 12, gap: 10 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepperDate: { fontFamily: fonts.serif, fontSize: 26, color: colors.oxblood },
  step: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  stepOff: { opacity: 0.3 },
  stepText: { fontFamily: fonts.sansMedium, fontSize: 22, lineHeight: 26, color: colors.oxblood },
  editorActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 16 },
  textButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  pack: { padding: 12, gap: 4 },
  row: { flexDirection: 'row' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 18, rowGap: 6, marginTop: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1 },
  legendText: { fontFamily: fonts.sans, fontSize: 13, color: colors.mutedText },
  undo: { minHeight: 44, alignSelf: 'center', justifyContent: 'center', paddingHorizontal: 20, marginTop: 6 },
  reminder: { marginTop: 20 },
  warning: { fontFamily: fonts.sans, fontSize: 14, color: colors.oxblood, textAlign: 'center', marginTop: 8 },
});
