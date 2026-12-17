import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { addDays, daysBetween, formatDay } from '../lib/dates.mjs';
import { CATEGORIES, FLOWS, NOTE_MAX } from './cycle.mjs';
import { useCycle } from './CycleContext';
import { Button, Chip, Eyebrow, Heading, Ornament } from '../ui';
import { colors, fonts } from '../theme';

// A droplet: an outline for spotting, filled in its flow tone otherwise.
function Drop({ level, color }) {
  const d = 'M7 1.5 C9.6 5.2 12.5 8.4 12.5 11.6 A5.5 5.5 0 0 1 1.5 11.6 C1.5 8.4 4.4 5.2 7 1.5 Z';
  return (
    <Svg width={14} height={18} viewBox="0 0 14 18">
      <Path d={d} fill={level === 0 ? 'none' : color} stroke={color} strokeWidth={1.2} />
    </Svg>
  );
}

// The day's log: flow, what was used, body, mood, energy, sleep, discharge, and (when the
// user has turned them on) sex drive and intimacy, plus a private note. Saved on "Save".
export default function LogSheet() {
  const { logging, closeLog, log, saveDay, settings, today } = useCycle();
  const insets = useSafeAreaInsets();
  const [day, setDay] = useState(logging);
  const [draft, setDraft] = useState({});

  useEffect(() => { if (logging) { setDay(logging); setDraft(log?.[logging] ?? {}); } }, [logging]);
  if (!logging || !log) return null;

  const go = (n) => {
    const next = addDays(day, n);
    if (daysBetween(next, today) < 0) return;
    saveDay(day, draft);
    setDay(next);
    setDraft(log[next] ?? {});
  };
  const pick = (cat, id) => setDraft((d) => {
    if (!cat.many) return { ...d, [cat.id]: d[cat.id] === id ? undefined : id };
    const list = d[cat.id] ?? [];
    return { ...d, [cat.id]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] };
  });
  const bleeding = !!draft.flow;
  const shown = CATEGORIES.filter((c) => (!c.private || settings.showPrivate) && (!c.bleedingOnly || bleeding));

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={closeLog}>
      <KeyboardAvoidingView style={styles.sheet} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.top, { paddingTop: Platform.OS === 'android' ? insets.top + 12 : 18 }]}>
          <Pressable onPress={closeLog} accessibilityRole="button" style={styles.close} hitSlop={8}>
            <Text style={styles.closeText}>Cancel</Text>
          </Pressable>
          <View style={styles.dayNav}>
            <Pressable onPress={() => go(-1)} accessibilityRole="button" accessibilityLabel="Previous day" style={styles.navBtn}><Text style={styles.nav}>‹</Text></Pressable>
            <View style={{ alignItems: 'center' }}>
              <Eyebrow>{day === today ? 'Today' : 'Your log'}</Eyebrow>
              <Heading size={26} accessibilityLiveRegion="polite">{formatDay(day)}</Heading>
            </View>
            <Pressable onPress={() => go(1)} disabled={day === today} accessibilityRole="button" accessibilityLabel="Next day" style={[styles.navBtn, day === today && { opacity: 0.25 }]}><Text style={styles.nav}>›</Text></Pressable>
          </View>
          <View style={styles.close} />
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Group title="Flow">
            <View style={styles.wrap}>
              {FLOWS.map((f, i) => (
                <Chip
                  key={f.id}
                  label={f.label}
                  selected={draft.flow === f.id}
                  onPress={() => setDraft((d) => ({ ...d, flow: d.flow === f.id ? undefined : f.id }))}
                  swatch={<Drop level={i} color={draft.flow === f.id ? colors.ivory : colors.flow[f.id === 'spotting' ? 'medium' : f.id]} />}
                />
              ))}
            </View>
          </Group>

          {shown.map((cat) => (
            <Group key={cat.id} title={cat.title} hint={cat.private ? 'Private' : cat.many ? 'Choose any' : null}>
              <View style={styles.wrap}>
                {cat.options.map(([id, label]) => (
                  <Chip key={id} label={label} selected={cat.many ? (draft[cat.id] ?? []).includes(id) : draft[cat.id] === id} onPress={() => pick(cat, id)} />
                ))}
              </View>
            </Group>
          ))}

          <Group title="Note" hint="Only on this phone">
            <TextInput
              value={draft.note ?? ''}
              onChangeText={(note) => setDraft((d) => ({ ...d, note }))}
              placeholder="Anything you want to remember"
              placeholderTextColor="rgba(111,97,84,0.6)"
              multiline
              maxLength={NOTE_MAX}
              style={styles.note}
              accessibilityLabel="Note"
            />
          </Group>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
          <Button label="Save" testID="save-log" onPress={() => { saveDay(day, draft); closeLog(); }} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Group({ title, hint, children }) {
  return (
    <View style={styles.group}>
      <View style={styles.groupHead}>
        <Text style={styles.groupTitle}>{title}</Text>
        {hint && <Text style={styles.hint}>{hint}</Text>}
      </View>
      {children}
      <Ornament style={{ marginTop: 18, opacity: 0.5 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.paper },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.gold },
  close: { minWidth: 64, minHeight: 44, justifyContent: 'center' },
  closeText: { fontFamily: fonts.sans, fontSize: 15, color: colors.goldText },
  dayNav: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  navBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  nav: { fontFamily: fonts.sans, fontSize: 26, color: colors.oxblood },
  body: { padding: 22, paddingBottom: 40, maxWidth: 560, width: '100%', alignSelf: 'center' },
  group: { marginBottom: 8 },
  groupHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 },
  groupTitle: { fontFamily: fonts.serif, fontSize: 22, color: colors.oxblood },
  hint: { fontFamily: fonts.sansMedium, fontSize: 10, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.goldText },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  note: {
    minHeight: 96, borderWidth: 1, borderColor: colors.line, borderRadius: 18, padding: 14, backgroundColor: colors.card,
    fontFamily: fonts.sans, fontSize: 15, color: colors.ink, textAlignVertical: 'top',
  },
  footer: { paddingHorizontal: 22, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, backgroundColor: colors.paper },
});
