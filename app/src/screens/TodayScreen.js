import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Pill from '../components/Pill';
import { PACK_DAYS, isComplete, parseSaved, pillStatus, pillType, popPill, undoPill } from '../pack.mjs';
import { colors, fonts } from '../theme';

const STORAGE_KEY = 'quiet-ritual/pack-taken';
const WEEKS = [0, 1, 2, 3].map((w) => Array.from({ length: 7 }, (_, d) => w * 7 + d + 1));
const LEGEND = [
  ['active', colors.active, colors.activeEdge],
  ['reminder', colors.reminder, colors.line],
  ['taken', colors.empty, colors.empty],
];

function greeting(hour = new Date().getHours()) {
  if (hour < 12) return 'Good morning';
  return hour < 17 ? 'Good afternoon' : 'Good evening';
}

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [taken, setTaken] = useState(null); // null until the saved pack is read
  const [popping, setPopping] = useState(false); // stays true while a pill pops, so a double tap counts once
  const [reduceMotion, setReduceMotion] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((value) => setTaken(parseSaved(value)))
      .catch(() => {
        setTaken(0);
        setSaveFailed(true);
      });
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub?.remove();
  }, []);

  // Stored on this phone only. Nothing is sent anywhere.
  const update = (next) => {
    setPopping(false);
    setTaken(next);
    AsyncStorage.setItem(STORAGE_KEY, String(next))
      .then(() => setSaveFailed(false))
      .catch(() => setSaveFailed(true));
  };

  if (taken === null) return <View style={styles.screen} />;

  const complete = isComplete(taken);
  const today = taken + 1;
  const isActive = pillType(today) === 'active';
  const contentWidth = Math.min(width - 36, 420);
  const pillSize = (contentWidth - 26) / 7;
  const take = () => setPopping(true);

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 18 }]}>
        <Text style={styles.wordmark}>Quiet Ritual</Text>
        <Text style={styles.greeting}>{greeting()}</Text>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <View style={{ width: contentWidth }}>
          <View style={styles.card} accessibilityLiveRegion="polite">
            <Text style={styles.title} accessibilityRole="header">
              {complete ? 'Pack complete' : `Day ${today}`}
            </Text>
            <Text style={styles.status}>
              {complete ? 'All 28 days taken' : `${isActive ? 'Active' : 'Reminder'} pill, not taken yet`}
            </Text>
          </View>

          <Pressable
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
            accessibilityRole="button"
            onPress={complete ? () => update(0) : take}
          >
            <Text style={styles.buttonText}>{complete ? 'Start a new pack' : "Take today's pill"}</Text>
          </Pressable>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your pack</Text>
            <Text style={styles.count}>{`${taken} of ${PACK_DAYS} taken`}</Text>
          </View>

          <View style={[styles.card, styles.pack]}>
            {WEEKS.map((days) => (
              <View key={days[0]} style={styles.row}>
                {days.map((day) => {
                  const status = pillStatus(day, taken);
                  return (
                    <Pill
                      key={day}
                      day={day}
                      type={pillType(day)}
                      status={status}
                      size={pillSize}
                      reduceMotion={reduceMotion}
                      popping={popping && status === 'today'}
                      onPress={take}
                      onPopped={() => update(popPill(taken))}
                    />
                  );
                })}
              </View>
            ))}
          </View>

          <View style={styles.legend}>
            {LEGEND.map(([label, backgroundColor, borderColor]) => (
              <View key={label} style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor, borderColor }]} />
                <Text style={styles.legendText}>{label}</Text>
              </View>
            ))}
          </View>

          {taken > 0 && !popping && (
            <Pressable style={styles.undo} accessibilityRole="button" onPress={() => update(undoPill(taken))}>
              <Text style={styles.undoText}>{`Undo day ${taken}`}</Text>
            </Pressable>
          )}
          {saveFailed && (
            <Text style={styles.warning}>
              Your pack could not be saved on this phone. Please check it next time you open the app.
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ivory },
  header: { backgroundColor: colors.oxblood, paddingHorizontal: 20, paddingBottom: 18 },
  wordmark: { fontFamily: fonts.serif, fontSize: 26, letterSpacing: 1.5, color: colors.gold },
  greeting: { fontFamily: fonts.sans, fontSize: 14, color: colors.headerText, marginTop: 2 },
  content: { alignItems: 'center', paddingTop: 18 },
  card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 16 },
  title: { fontFamily: fonts.serif, fontSize: 38, lineHeight: 44, color: colors.oxblood, fontVariant: ['lining-nums'] },
  status: { fontFamily: fonts.sans, fontSize: 15, color: colors.mutedText },
  button: {
    minHeight: 50, marginTop: 12, borderRadius: 13, backgroundColor: colors.oxblood,
    alignItems: 'center', justifyContent: 'center',
  },
  pressed: { opacity: 0.85 },
  buttonText: { fontFamily: fonts.sansMedium, fontSize: 16, color: colors.ivory },
  section: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 22, marginBottom: 10, marginHorizontal: 2 },
  sectionTitle: { fontFamily: fonts.sansMedium, fontSize: 15, color: colors.oxblood },
  count: { fontFamily: fonts.sans, fontSize: 14, color: colors.goldText },
  pack: { padding: 12, gap: 4 },
  row: { flexDirection: 'row' },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 18, marginTop: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1 },
  legendText: { fontFamily: fonts.sans, fontSize: 13, color: colors.mutedText },
  undo: { minHeight: 44, alignSelf: 'center', justifyContent: 'center', paddingHorizontal: 20, marginTop: 6 },
  undoText: { fontFamily: fonts.sans, fontSize: 14, color: colors.goldText, textDecorationLine: 'underline' },
  warning: { fontFamily: fonts.sans, fontSize: 14, color: colors.oxblood, textAlign: 'center', marginTop: 8 },
});
