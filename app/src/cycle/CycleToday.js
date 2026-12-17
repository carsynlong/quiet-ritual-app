import { Pressable, StyleSheet, Text, View } from 'react-native';
import { status, summary } from './cycle.mjs';
import { useCycle } from './CycleContext';
import CycleDial from './CycleDial';
import { Button, Card, Eyebrow, Heading } from '../ui';
import { colors, fonts } from '../theme';

// The cycle at a glance on the Today tab. Tapping it opens the Cycle tab.
export default function CycleToday({ onOpen }) {
  const { log, settings, today, openLog, markPeriod } = useCycle();
  if (!log) return null;
  const st = status(log, settings, today);
  const words = summary(st);
  const title = st.kind === 'empty' ? 'Track your cycle' : `${words.big} ${words.label}`;

  return (
    <Card style={{ gap: 16 }}>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${title}. Open your cycle`} style={styles.row}>
        <CycleDial st={st} log={log} size={92} compact />
        <View style={{ flex: 1, gap: 2 }}>
          <Eyebrow>Your cycle</Eyebrow>
          <Heading size={24}>{title}</Heading>
          <Text style={styles.line} numberOfLines={2}>{words.line}</Text>
        </View>
        <Text style={styles.chev}>›</Text>
      </Pressable>
      <View style={styles.actions}>
        {st.kind !== 'period' && <Button label="Period started" small kind="quiet" onPress={() => markPeriod(today)} style={styles.flex} />}
        <Button label={log[today] ? 'Edit today' : 'Log today'} small kind="quiet" onPress={() => openLog(today)} style={styles.flex} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  line: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 18, color: colors.mutedText },
  chev: { fontFamily: fonts.sans, fontSize: 28, color: colors.gold },
  actions: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1, minHeight: 46, paddingHorizontal: 10 },
});
