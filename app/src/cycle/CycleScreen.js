import { useEffect, useState } from 'react';
import { Platform, Share, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { formatDay } from '../lib/dates.mjs';
import { gentleNote, patterns, predictedDays, report, status, summary } from './cycle.mjs';
import { useCycle } from './CycleContext';
import CycleDial from './CycleDial';
import CycleCalendar from './CycleCalendar';
import ReminderCard from '../reminders/ReminderCard';
import { METHODS_KEY, parseMethods } from '../methods/catalog.mjs';
import { Body, Button, Card, Eyebrow, Heading, Ornament, Section, Stat } from '../ui';
import { colors, fonts } from '../theme';

// The Cycle tab: where you are, the month, what your cycles look like, and reminders.
export default function CycleScreen({ width }) {
  const { log, settings, today, openLog, markPeriod, headsUp, checkIn, saveFailed } = useCycle();
  const [onPill, setOnPill] = useState(false);
  const [shared, setShared] = useState(null); // the report text, shown when sharing is not available

  useEffect(() => {
    AsyncStorage.getItem(METHODS_KEY).then((v) => setOnPill(parseMethods(v).includes('pill'))).catch(() => {});
  }, []);
  if (!log) return null;

  const st = status(log, settings, today);
  const words = summary(st);
  const predicted = predictedDays(log, settings, today);
  const s = st.stats;
  const note = gentleNote(s);
  const pat = patterns(log, today);
  const inner = width - 42;

  const share = async () => {
    const text = report(log, settings, today);
    try {
      if (Platform.OS === 'web' && !navigator.share) throw new Error('no share');
      await Share.share({ message: text, title: 'Cycle summary' });
    } catch {
      setShared(text);
    }
  };

  return (
    <View style={{ gap: 30 }}>
      <Card style={styles.hero}>
        <CycleDial st={st} log={log} size={Math.min(inner, 290)} />
        <Body style={styles.line}>{words.line}</Body>
        {words.basis && <Text style={styles.basis}>{words.basis}</Text>}
        <View style={styles.actions}>
          {st.kind !== 'period' && <Button label="Period started" small onPress={() => markPeriod(today)} style={styles.flex} testID="period-started" />}
          <Button label={log[today] ? 'Edit today' : 'Log today'} small kind={st.kind === 'period' ? 'primary' : 'quiet'} onPress={() => openLog(today)} style={styles.flex} testID="log-today" />
        </View>
        {saveFailed && <Text style={styles.warning}>Your log could not be saved on this phone. Please try again.</Text>}
      </Card>

      {onPill && (
        <Card tone="ivory" style={styles.pillNote}>
          <Eyebrow>On the pill</Eyebrow>
          <Body style={styles.small}>A bleed in your reminder week is a withdrawal bleed rather than a true period. Log it here all the same: it helps you see your own pattern.</Body>
        </Card>
      )}

      <Section eyebrow="Calendar" title="Your month">
        <Card>
          <CycleCalendar log={log} predicted={predicted} today={today} onPick={openLog} width={inner} />
        </Card>
      </Section>

      <Section eyebrow="Insights" title="Your rhythm">
        <Card style={{ gap: 18 }}>
          <View style={styles.stats}>
            <Stat value={s.basedOn ? s.cycleLength : '—'} unit={s.basedOn ? 'days' : null} label="Average cycle" />
            <View style={styles.vrule} />
            <Stat value={s.periods.length ? s.periodLength : '—'} unit={s.periods.length ? 'days' : null} label="Average period" />
          </View>
          {s.basedOn >= 2 && (
            <>
              <Ornament />
              <View style={styles.stats}>
                <Stat value={s.shortest === s.longest ? s.shortest : `${s.shortest}–${s.longest}`} unit="days" label="Cycle range" />
                <View style={styles.vrule} />
                <Stat value={s.cycles.length} label="Cycles logged" />
              </View>
            </>
          )}
          {!s.basedOn && <Body style={styles.small}>Log two periods and your averages appear here. Until then the estimate uses a {settings.cycleLength}-day cycle, which you can change in Me.</Body>}
          {note && <Body style={[styles.small, styles.gentle]}>{note}</Body>}
        </Card>

        {s.cycles.length > 0 && (
          <Card style={{ gap: 12 }}>
            <Eyebrow>Recent cycles</Eyebrow>
            <History cycles={s.cycles.slice(-6).reverse()} width={inner} />
          </Card>
        )}

        {(pat.before.length > 0 || pat.during.length > 0) && (
          <Card style={{ gap: 14 }}>
            <Eyebrow>Your patterns</Eyebrow>
            {pat.before.length > 0 && <Pattern title="In the days before" items={pat.before} />}
            {pat.during.length > 0 && <Pattern title="During your period" items={pat.during} />}
            <Text style={styles.basis}>From your last {pat.cyclesLooked} periods. For your own reflection, not a diagnosis.</Text>
          </Card>
        )}
      </Section>

      <Section eyebrow="Reminders" title="Gentle nudges">
        <ReminderCard
          {...headsUp}
          today={today}
          title="Before your period"
          text={`A discreet heads-up two days before your estimated start. It never mentions periods.`}
        />
        <ReminderCard {...checkIn} today={today} title="Daily check-in" text="A quiet nudge to log how you feel. Skipped on days you have already logged." />
      </Section>

      <Section eyebrow="For appointments" title="Your summary">
        <Card style={{ gap: 14 }}>
          <Body style={styles.small}>A plain summary of your recent cycles to share with a clinician. Nothing leaves your phone unless you choose to share it.</Body>
          <Button label="Share summary" kind="quiet" onPress={share} />
          {shared && <Text selectable style={styles.report}>{shared}</Text>}
        </Card>
      </Section>
    </View>
  );
}

// Each recent cycle as a bar: the period part in rose, the rest in soft gold, its length at the end.
function History({ cycles, width }) {
  const max = Math.max(...cycles.map((c) => c.length), 35);
  const track = width - 120;
  return (
    <View style={{ gap: 10 }}>
      {cycles.map((c) => (
        <View key={c.start} style={styles.histRow} accessible accessibilityLabel={`Cycle from ${formatDay(c.start)}: ${c.length} days, period ${c.periodLength} days`}>
          <Text style={styles.histDate}>{formatDay(c.start).slice(4)}</Text>
          <View style={{ width: track, flexDirection: 'row', gap: 2 }}>
            <View style={[styles.bar, { width: (c.periodLength / max) * track, backgroundColor: colors.flow.medium }]} />
            <View style={[styles.bar, { width: ((c.length - c.periodLength) / max) * track - 2, backgroundColor: colors.gold, opacity: 0.5 }]} />
          </View>
          <Text style={styles.histLen}>{c.length}</Text>
        </View>
      ))}
    </View>
  );
}

function Pattern({ title, items }) {
  return (
    <View style={{ gap: 6 }}>
      <Heading size={20}>{title}</Heading>
      <Body style={styles.small}>{items.map((x) => x.label.toLowerCase()).join(' · ')}</Body>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 6, paddingVertical: 26 },
  line: { textAlign: 'center', marginTop: 6 },
  basis: { fontFamily: fonts.sans, fontSize: 12, color: colors.goldText, textAlign: 'center', letterSpacing: 0.3 },
  actions: { flexDirection: 'row', gap: 10, alignSelf: 'stretch', marginTop: 16 },
  flex: { flex: 1, paddingHorizontal: 12 },
  pillNote: { gap: 6, marginTop: -12 },
  small: { fontSize: 14, lineHeight: 21 },
  gentle: { color: colors.oxblood },
  stats: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  vrule: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch', backgroundColor: colors.gold },
  histRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  histDate: { width: 52, fontFamily: fonts.sans, fontSize: 12, color: colors.mutedText },
  histLen: { width: 30, textAlign: 'right', fontFamily: fonts.serif, fontSize: 18, color: colors.oxblood, fontVariant: ['lining-nums'] },
  bar: { height: 10, borderRadius: 4 },
  report: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 19, color: colors.ink, backgroundColor: colors.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.line },
  warning: { fontFamily: fonts.sans, fontSize: 14, color: colors.oxblood, textAlign: 'center', marginTop: 8 },
});
