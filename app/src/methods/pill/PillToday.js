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
import { addDays, formatDay, weekday } from '../../lib/dates.mjs';
import useToday from '../../lib/useToday';
import { LinearGradient } from 'expo-linear-gradient';
import { Body, Button, Card, Eyebrow } from '../../ui';
import { colors, fonts, shadow } from '../../theme';

const FOIL_PAD = 12;

export const PACK_KEY = 'quiet-ritual/pill-pack';
const OLD_COUNT_KEY = 'quiet-ritual/pack-taken'; // first version saved only a tap count

const WEEKS = [0, 1, 2, 3].map((w) => Array.from({ length: 7 }, (_, d) => w * 7 + d + 1));
const LEGEND = [
  ['active', colors.active, colors.activeEdge],
  ['reminder', colors.reminder, '#D9CDB8'],
  ['taken', '#CDBDA1', '#B9A68A'],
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
  const pillSize = (width - 2 * (FOIL_PAD + 6) - 2) / 7;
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

  const progress = inPack ? Math.min(pack.taken.length, PACK_DAYS) / PACK_DAYS : finished ? 1 : 0;

  return (
    <View style={{ gap: 18 }}>
      <View style={[styles.hero, shadow.lift]} accessibilityLiveRegion="polite">
        <LinearGradient colors={[colors.oxbloodSoft, colors.oxblood, colors.oxbloodDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={styles.heroInner}>
          <View style={styles.heroTop}>
            <Eyebrow light>{eyebrow}</Eyebrow>
            <Text style={styles.heroCount}>{`${pack.taken.length} / ${PACK_DAYS}`}</Text>
          </View>
          <Text style={styles.title} accessibilityRole="header">{title}</Text>
          <Text style={styles.status}>{status}</Text>
          <View style={styles.track}>
            <View style={[styles.trackFill, { width: `${progress * 100}%` }]} />
          </View>
          {inPack && !doneToday && (
            <Pressable onPress={take} accessibilityRole="button" style={({ pressed }) => [styles.heroButton, pressed && { opacity: 0.85 }]}>
              <Text style={styles.heroButtonText}>Take today's pill</Text>
            </Pressable>
          )}
          {finished && !editingStart && (
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.heroButton, pressed && { opacity: 0.85 }]}
              onPress={() => {
                // Due today: just begin. Due earlier: ask when pill 1 was taken, suggesting the scheduled day.
                const next = nextPackStart(pack, today);
                if (next === today) update(newPack(today));
                else setEditingStart(next);
              }}
            >
              <Text style={styles.heroButtonText}>Start next pack</Text>
            </Pressable>
          )}
        </View>
      </View>

      {missed.length > 0 && (
        <Card style={styles.note}>
          <Text style={styles.noteTitle}>{missedTitle(missed)}</Text>
          <Body style={styles.small}>
            Took it? Tap the pill to mark it. If a pill was missed, your pill's leaflet or a pharmacist can tell you what to do next.
          </Body>
        </Card>
      )}

      {editingStart && (
        <Card style={{ gap: 12 }}>
          <Text style={styles.noteTitle}>When did you take pill 1?</Text>
          <View style={styles.stepper}>
            <StepButton label="‹" a11y="One day earlier" enabled={draftOk(-1)} onPress={() => setEditingStart(addDays(editingStart, -1))} />
            <Text style={styles.stepperDate} accessibilityLiveRegion="polite">{formatDay(editingStart)}</Text>
            <StepButton label="›" a11y="One day later" enabled={draftOk(1)} onPress={() => setEditingStart(addDays(editingStart, 1))} />
          </View>
          <Body style={styles.small}>Days before today will show as taken. Tap any you missed.</Body>
          <View style={styles.editorActions}>
            <Button kind="text" label="Cancel" onPress={() => setEditingStart(null)} />
            <Button label="Save" onPress={finishEditing} style={{ minHeight: 46 }} />
          </View>
        </Card>
      )}

      <View>
        <View style={styles.packHead}>
          <Eyebrow>Your pack</Eyebrow>
          {!editingStart && (
            <Pressable accessibilityRole="button" accessibilityLabel={`Started ${formatDay(pack.start)}. Change start date`} onPress={() => setEditingStart(pack.start)} hitSlop={10}>
              <Text style={styles.count}>
                {`${notStarted ? 'Starts' : 'Started'} ${formatDay(pack.start)} · `}
                <Text style={styles.link}>Change</Text>
              </Text>
            </Pressable>
          )}
        </View>

        <View style={[styles.foil, shadow.card]}>
          <LinearGradient
            colors={['#F7F0E3', '#E7DAC3', '#F8F2E7', '#DFD0B5', '#F3EBDD']}
            locations={[0, 0.3, 0.55, 0.8, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.foilInner}>
            <View style={styles.foilHeader}>
              <Text style={styles.foilMono}>QR</Text>
              <Text style={styles.foilBrand}>Quiet Ritual · 28</Text>
            </View>
            <View style={styles.row}>
              {WEEKS[0].map((day) => (
                <Text key={day} style={[styles.weekday, { width: pillSize }]}>{weekday(dateOfDay(pack, day)).toUpperCase()}</Text>
              ))}
            </View>
            {WEEKS.map((days, w) => (
              <View key={days[0]}>
                {w > 0 && <View style={styles.perforation} />}
                <View style={styles.row}>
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
              </View>
            ))}
          </View>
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
          <Button kind="text" label="Undo last change" style={{ alignSelf: 'center', marginTop: 4 }} onPress={() => { setPack(previous); save(previous); setPrevious(null); }} />
        )}
        {saveFailed && <Text style={styles.warning}>Your pack could not be saved on this phone. Please check it next time you open the app.</Text>}
      </View>

      <ReminderCard {...reminder} today={today} />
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
  hero: { borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(230,207,156,0.35)' },
  heroInner: { padding: 22, gap: 4 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroCount: { fontFamily: fonts.sans, fontSize: 13, color: colors.goldLight, fontVariant: ['tabular-nums'] },
  title: { fontFamily: fonts.serif, fontSize: 48, lineHeight: 54, color: colors.ivory, marginTop: 6, fontVariant: ['lining-nums'] },
  status: { fontFamily: fonts.sansLight, fontSize: 16, color: colors.headerText },
  track: { height: 2, backgroundColor: 'rgba(244,236,221,0.18)', borderRadius: 1, marginTop: 16, overflow: 'hidden' },
  trackFill: { height: 2, backgroundColor: colors.gold },
  heroButton: {
    marginTop: 18, minHeight: 52, borderRadius: 999, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.goldLight,
  },
  heroButtonText: { fontFamily: fonts.sansMedium, fontSize: 13, letterSpacing: 2.2, textTransform: 'uppercase', color: colors.oxbloodDeep },
  note: { borderColor: colors.rose, gap: 6 },
  noteTitle: { fontFamily: fonts.sansMedium, fontSize: 15, color: colors.oxblood },
  small: { fontSize: 14, lineHeight: 20 },
  packHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10, paddingHorizontal: 4 },
  count: { fontFamily: fonts.sans, fontSize: 13, color: colors.goldText },
  link: { fontFamily: fonts.sans, fontSize: 13, color: colors.goldText, textDecorationLine: 'underline' },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepperDate: { fontFamily: fonts.serif, fontSize: 28, color: colors.oxblood },
  step: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  stepOff: { opacity: 0.3 },
  stepText: { fontFamily: fonts.sansMedium, fontSize: 22, lineHeight: 26, color: colors.oxblood },
  editorActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 12 },
  foil: { borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(156,122,60,0.45)' },
  foilInner: { padding: FOIL_PAD, paddingTop: 14, margin: 5, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' },
  foilHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, paddingHorizontal: 2 },
  foilMono: { fontFamily: fonts.serifBold, fontSize: 15, letterSpacing: 2, color: colors.goldDeep },
  foilBrand: { fontFamily: fonts.sansMedium, fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: colors.goldDeep },
  weekday: { fontFamily: fonts.sansMedium, fontSize: 9, letterSpacing: 1.2, color: colors.goldDeep, textAlign: 'center', marginBottom: 2 },
  perforation: { borderTopWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(156,122,60,0.35)', marginVertical: 3, marginHorizontal: 4 },
  row: { flexDirection: 'row' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 18, rowGap: 6, marginTop: 14 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1 },
  legendText: { fontFamily: fonts.sans, fontSize: 12, letterSpacing: 0.4, color: colors.mutedText },
  warning: { fontFamily: fonts.sans, fontSize: 14, color: colors.oxblood, textAlign: 'center', marginTop: 8 },
});
