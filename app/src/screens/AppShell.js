import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import TodayScreen from './TodayScreen';
import MeScreen from './MeScreen';
import CycleScreen from '../cycle/CycleScreen';
import LogSheet from '../cycle/LogSheet';
import { useCycle } from '../cycle/CycleContext';
import { formatDay } from '../lib/dates.mjs';
import { colors, fonts } from '../theme';

function greeting(hour = new Date().getHours()) {
  if (hour < 12) return 'Good morning';
  return hour < 17 ? 'Good afternoon' : 'Good evening';
}

// Thin-line icons, drawn like fine stationery.
const ICONS = {
  today: (c) => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.4}>
      <Path d="M4 7.5 A3 3 0 0 1 7 4.5 H17 A3 3 0 0 1 20 7.5 V16.5 A3 3 0 0 1 17 19.5 H7 A3 3 0 0 1 4 16.5 Z" />
      <Circle cx={9} cy={10} r={1.6} /><Circle cx={15} cy={10} r={1.6} /><Circle cx={9} cy={15} r={1.6} /><Circle cx={15} cy={15} r={1.6} fill={c} />
    </Svg>
  ),
  cycle: (c) => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.4}>
      <Path d="M12 3.5 A8.5 8.5 0 1 1 3.5 12" strokeLinecap="round" />
      <Path d="M3.5 12 A8.5 8.5 0 0 1 12 3.5" strokeDasharray="1.5 2.5" strokeLinecap="round" />
      <Circle cx={12} cy={3.5} r={1.8} fill={c} />
    </Svg>
  ),
  me: (c) => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.4}>
      <Path d="M4.5 6.5 H19.5 V17.5 H4.5 Z" strokeLinejoin="round" />
      <Path d="M4.5 10 H19.5" />
      <Circle cx={12} cy={10} r={1.3} fill={c} />
    </Svg>
  ),
};
const TABS = [
  { id: 'today', label: 'Today' },
  { id: 'cycle', label: 'Cycle' },
  { id: 'me', label: 'Me' },
];

// The app frame: an oxblood header with the wordmark, one tab's content, and the tab bar.
export default function AppShell() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { today } = useCycle();
  const [tab, setTab] = useState('today');
  const scroll = useRef(null);
  const contentWidth = Math.min(width - 40, 440);
  const go = (id) => { setTab(id); scroll.current?.scrollTo({ y: 0, animated: false }); };

  const title = { today: greeting(), cycle: 'Your cycle', me: 'Your ritual' }[tab];

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <LinearGradient colors={[colors.oxbloodDeep, colors.oxblood]} start={{ x: 0, y: 0 }} end={{ x: 0.3, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={[styles.headerInner, { width: contentWidth }]}>
          <View style={styles.brandRow}>
            <View style={styles.mono}><Text style={styles.monoText}>QR</Text></View>
            <Text style={styles.wordmark}>Quiet Ritual</Text>
            <Text style={styles.date}>{formatDay(today).toUpperCase()}</Text>
          </View>
          <Text style={styles.title} accessibilityRole="header">{title}</Text>
        </View>
        <View style={styles.headerRule} />
      </View>

      <ScrollView ref={scroll} style={styles.flex} contentContainerStyle={[styles.content, { paddingBottom: 40 }]}>
        <View style={{ width: contentWidth }}>
          {tab === 'today' && <TodayScreen width={contentWidth} onOpenCycle={() => go('cycle')} />}
          {tab === 'cycle' && <CycleScreen width={contentWidth} />}
          {tab === 'me' && <MeScreen width={contentWidth} />}
        </View>
      </ScrollView>

      <View style={[styles.tabBar, { paddingBottom: insets.bottom + 8 }]} accessibilityRole="tablist">
        {TABS.map((t) => {
          const on = tab === t.id;
          const c = on ? colors.oxblood : 'rgba(111,97,84,0.75)';
          return (
            <Pressable key={t.id} onPress={() => go(t.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.label} testID={`tab-${t.id}`} style={styles.tab}>
              {ICONS[t.id](c)}
              <Text style={[styles.tabText, { color: c }, on && styles.tabTextOn]}>{t.label}</Text>
              <View style={[styles.tabDot, on && { backgroundColor: colors.gold }]} />
            </Pressable>
          );
        })}
      </View>
      <LogSheet />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ivory },
  flex: { flex: 1 },
  header: { alignItems: 'center', paddingBottom: 22, overflow: 'hidden' },
  headerInner: { gap: 14 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mono: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(201,168,106,0.7)', alignItems: 'center', justifyContent: 'center' },
  monoText: { fontFamily: fonts.serifBold, fontSize: 11, letterSpacing: 1, color: colors.gold },
  wordmark: { flex: 1, fontFamily: fonts.serif, fontSize: 20, letterSpacing: 1.5, color: colors.gold },
  date: { fontFamily: fonts.sansMedium, fontSize: 10, letterSpacing: 2, color: colors.headerText },
  title: { fontFamily: fonts.serifItalic, fontSize: 38, lineHeight: 44, color: colors.ivory },
  headerRule: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 1, backgroundColor: colors.gold, opacity: 0.6 },
  content: { alignItems: 'center', paddingTop: 24 },
  tabBar: {
    flexDirection: 'row', backgroundColor: colors.paper, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.gold,
    paddingTop: 8, boxShadow: '0px -8px 24px rgba(62,18,34,0.06)',
  },
  tab: { flex: 1, alignItems: 'center', gap: 3, minHeight: 52, justifyContent: 'center' },
  tabText: { fontFamily: fonts.sansMedium, fontSize: 10, letterSpacing: 1.8, textTransform: 'uppercase' },
  tabTextOn: { color: colors.oxblood },
  tabDot: { width: 4, height: 4, borderRadius: 2, marginTop: 1 },
});
