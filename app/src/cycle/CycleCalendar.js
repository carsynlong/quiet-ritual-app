import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { daysBetween, formatDay } from '../lib/dates.mjs';
import { labelOf, monthGrid } from './cycle.mjs';
import { colors, fonts } from '../theme';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const HEAD = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DARK = new Set(['medium', 'heavy']);

// A month at a time. Period days are filled in their flow tone, spotting is a small dot,
// estimated period days have a dashed rose ring, other logged days a tiny gold dot.
// Any day up to today can be tapped to open its log.
export default function CycleCalendar({ log, predicted, today, onPick, width }) {
  const [y0, m0] = today.split('-').map(Number);
  const [view, setView] = useState({ y: y0, m: m0 });
  const cell = Math.floor((width - 8) / 7);
  const move = (n) => setView(({ y, m }) => {
    const t = y * 12 + (m - 1) + n;
    return { y: Math.floor(t / 12), m: (t % 12) + 1 };
  });
  const isThisMonth = view.y === y0 && view.m === m0;

  return (
    <View>
      <View style={styles.head}>
        <Arrow label="‹" a11y="Previous month" onPress={() => move(-1)} />
        <Text style={styles.month} accessibilityRole="header" accessibilityLiveRegion="polite">{`${MONTHS[view.m - 1]} ${view.y}`}</Text>
        <Arrow label="›" a11y="Next month" onPress={() => move(1)} />
      </View>
      <View style={styles.row}>
        {HEAD.map((d, i) => <Text key={i} style={[styles.weekday, { width: cell }]}>{d}</Text>)}
      </View>
      {monthGrid(view.y, view.m).map((week, w) => (
        <View key={w} style={styles.row}>
          {week.map((day, i) => {
            if (!day) return <View key={i} style={{ width: cell, height: cell }} />;
            const entry = log[day];
            const flow = entry?.flow;
            const bleed = flow && flow !== 'spotting';
            const future = daysBetween(today, day) > 0;
            const isToday = day === today;
            const isPredicted = predicted.has(day);
            const other = entry && !bleed && Object.keys(entry).some((k) => k !== 'flow');
            const dot = Math.min(cell - 8, 38);
            const words = [formatDay(day), flow && `${labelOf('flow', flow)} flow`, isPredicted && 'period estimated', other && 'notes logged', isToday && 'today'].filter(Boolean).join(', ');
            return (
              <Pressable
                key={day}
                disabled={future}
                onPress={() => onPick(day)}
                accessibilityRole="button"
                accessibilityLabel={future ? words : `${words}. Open log`}
                style={[styles.cell, { width: cell, height: cell }]}
              >
                <View
                  style={[
                    styles.disc,
                    { width: dot, height: dot, borderRadius: dot / 2 },
                    bleed && { backgroundColor: colors.flow[flow] },
                    isPredicted && styles.predicted,
                    isToday && styles.today,
                  ]}
                >
                  <Text style={[styles.num, future && styles.future, bleed && DARK.has(flow) && styles.numLight]}>{Number(day.slice(8))}</Text>
                </View>
                <View style={styles.marks}>
                  {flow === 'spotting' && <View style={[styles.mark, { backgroundColor: colors.flow.medium }]} />}
                  {other && <View style={[styles.mark, { backgroundColor: colors.gold }]} />}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
      <View style={styles.legend}>
        <Key swatch={<View style={[styles.key, { backgroundColor: colors.flow.medium }]} />} label="Period" />
        <Key swatch={<View style={[styles.key, styles.predicted]} />} label="Estimated" />
        <Key swatch={<View style={[styles.keyDot, { backgroundColor: colors.flow.medium }]} />} label="Spotting" />
        <Key swatch={<View style={[styles.keyDot, { backgroundColor: colors.gold }]} />} label="Logged" />
      </View>
      {!isThisMonth && (
        <Pressable onPress={() => setView({ y: y0, m: m0 })} accessibilityRole="button" style={styles.back}>
          <Text style={styles.backText}>Back to this month</Text>
        </Pressable>
      )}
    </View>
  );
}

function Arrow({ label, a11y, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y} style={styles.arrow} hitSlop={6}>
      <Text style={styles.arrowText}>{label}</Text>
    </Pressable>
  );
}

const Key = ({ swatch, label }) => (
  <View style={styles.keyItem}>{swatch}<Text style={styles.keyText}>{label}</Text></View>
);

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  month: { fontFamily: fonts.serif, fontSize: 24, color: colors.oxblood },
  arrow: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.hairline, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontFamily: fonts.sans, fontSize: 22, lineHeight: 26, color: colors.oxblood },
  row: { flexDirection: 'row', justifyContent: 'center' },
  weekday: { textAlign: 'center', fontFamily: fonts.sansMedium, fontSize: 10, letterSpacing: 1.6, color: colors.goldText, marginBottom: 4 },
  cell: { alignItems: 'center', justifyContent: 'center' },
  disc: { alignItems: 'center', justifyContent: 'center' },
  predicted: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.predicted },
  today: { borderWidth: 1.5, borderStyle: 'solid', borderColor: colors.gold },
  num: { fontFamily: fonts.sans, fontSize: 14, color: colors.ink, fontVariant: ['tabular-nums'] },
  numLight: { color: colors.ivory, fontFamily: fonts.sansMedium },
  future: { color: 'rgba(111,97,84,0.55)' },
  marks: { position: 'absolute', bottom: 1, flexDirection: 'row', gap: 3 },
  mark: { width: 4, height: 4, borderRadius: 2 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16, rowGap: 6, marginTop: 12 },
  keyItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  key: { width: 12, height: 12, borderRadius: 6 },
  keyDot: { width: 5, height: 5, borderRadius: 3 },
  keyText: { fontFamily: fonts.sans, fontSize: 12, color: colors.mutedText },
  back: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  backText: { fontFamily: fonts.sans, fontSize: 13, color: colors.goldText, textDecorationLine: 'underline' },
});
