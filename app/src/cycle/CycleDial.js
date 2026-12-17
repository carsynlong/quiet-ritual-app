import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { addDays } from '../lib/dates.mjs';
import { summary } from './cycle.mjs';
import { colors, fonts } from '../theme';

const polar = (c, r, a) => [c + r * Math.cos(a), c + r * Math.sin(a)];
function arc(c, r, a0, a1) {
  const [x0, y0] = polar(c, r, a0);
  const [x1, y1] = polar(c, r, a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

// The current cycle as a ring of days, starting at the top. Logged flow shows in its
// rose-to-oxblood tone, past days in soft gold, days to come as a quiet track, and the
// next estimated period as a dashed rose arc. Today is a gold bead on the ring.
export default function CycleDial({ st, log, size = 260, compact }) {
  const c = size / 2;
  const stroke = compact ? 7 : 12;
  const r = c - stroke - (compact ? 4 : 10);
  const words = summary(st);
  const empty = st.kind === 'empty';
  const length = empty ? 28 : Math.max(st.stats.cycleLength, st.cycleDay ?? 1);
  const gap = compact ? 0.05 : 0.03; // radians between day segments
  const step = (Math.PI * 2) / length;
  const angle = (i) => -Math.PI / 2 + i * step; // day i (0-based) starts here

  const segments = [];
  for (let i = 0; i < length; i += 1) {
    const day = empty ? null : addDays(st.last.start, i);
    const past = !empty && i < st.cycleDay;
    const flow = day && log[day]?.flow;
    let color = colors.line;
    let opacity = 1;
    if (flow) color = colors.flow[flow];
    else if (past) { color = colors.gold; opacity = 0.55; }
    segments.push(<Path key={i} d={arc(c, r, angle(i) + gap / 2, angle(i + 1) - gap / 2)} stroke={color} strokeOpacity={opacity} strokeWidth={stroke} strokeLinecap="butt" fill="none" />);
  }

  // The next period, estimated: the last few days of the ring lead into it.
  const predicted = !empty && st.kind !== 'late' && (
    <Path
      d={arc(c, r + stroke + (compact ? 3 : 6), angle(st.stats.cycleLength) + gap, angle(st.stats.cycleLength) + step * Math.min(st.stats.periodLength, 7) - gap)}
      stroke={colors.predicted} strokeWidth={compact ? 1.5 : 2} strokeDasharray={compact ? '2 3' : '3 4'} fill="none"
    />
  );

  const [bx, by] = empty ? [0, 0] : polar(c, r, angle(Math.min(st.cycleDay, length) - 0.5));

  return (
    <View style={{ width: size, height: size }} accessible accessibilityRole="image" accessibilityLabel={`${words.big} ${words.label}. ${words.line}`}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id="bead" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.goldLight} />
            <Stop offset="1" stopColor={colors.goldDeep} />
          </LinearGradient>
        </Defs>
        {!compact && <Circle cx={c} cy={c} r={r - stroke - 8} fill="none" stroke={colors.hairline} strokeWidth={1} />}
        {segments}
        {predicted}
        {!empty && (
          <>
            <Circle cx={bx} cy={by} r={stroke * 0.95} fill={colors.paper} />
            <Circle cx={bx} cy={by} r={stroke * 0.72} fill="url(#bead)" stroke={colors.paper} strokeWidth={1.5} />
          </>
        )}
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
        {!compact && <Text style={styles.eyebrow}>{empty ? 'Your cycle' : st.kind === 'period' ? 'On your period' : `Cycle day ${st.cycleDay}`}</Text>}
        <Text style={[styles.big, compact && styles.bigCompact]} numberOfLines={1} adjustsFontSizeToFit>{words.big}</Text>
        {!compact && <Text style={styles.label} numberOfLines={2}>{words.label}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: '22%' },
  eyebrow: { fontFamily: fonts.sansMedium, fontSize: 10, letterSpacing: 2.2, textTransform: 'uppercase', color: colors.goldText, marginBottom: 2 },
  big: { fontFamily: fonts.serif, fontSize: 64, lineHeight: 70, color: colors.oxblood, fontVariant: ['lining-nums'] },
  bigCompact: { fontSize: 28, lineHeight: 32 },
  label: { fontFamily: fonts.serifItalic, fontSize: 18, lineHeight: 21, color: colors.mutedText, textAlign: 'center' },
});
