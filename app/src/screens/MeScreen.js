import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useCycle } from '../cycle/CycleContext';
import { CYCLE_LIMITS, PERIOD_LIMITS } from '../cycle/cycle.mjs';
import { Body, Button, Card, Eyebrow, Heading, Ornament, Section } from '../ui';
import { colors, fonts, shadow } from '../theme';

// The Me tab: your sleeve, how the cycle estimate starts, and privacy.
export default function MeScreen() {
  const { settings, changeSettings, clearAll, log } = useCycle();
  const [confirming, setConfirming] = useState(false);
  const [cleared, setCleared] = useState(false);
  const logged = log ? Object.keys(log).length : 0;

  return (
    <View style={{ gap: 30 }}>
      <View style={[styles.sleeve, shadow.lift]} accessible accessibilityLabel="Your Quiet Ritual sleeve, oxblood fluted leather with a gold QR monogram">
        <LinearGradient colors={[colors.oxbloodSoft, colors.oxblood, colors.oxbloodDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={styles.flutes}>{Array.from({ length: 22 }, (_, i) => <View key={i} style={styles.flute} />)}</View>
        <View style={styles.stitch} />
        <View style={styles.snap} />
        <Text style={styles.mono}>QR</Text>
      </View>
      <View style={{ marginTop: -14, gap: 4, paddingHorizontal: 4 }}>
        <Eyebrow>Your sleeve</Eyebrow>
        <Heading size={28}>The Signature</Heading>
        <Body style={styles.small}>Oxblood fluted leather, gold hardware. The tracker card and Find are coming soon.</Body>
      </View>

      <Section eyebrow="Your cycle" title="Starting point">
        <Card style={{ gap: 16 }}>
          <Body style={styles.small}>Until you have logged a few periods, estimates use these. After that, your own history takes over.</Body>
          <Stepper label="Typical cycle" value={settings.cycleLength} limits={CYCLE_LIMITS} onChange={(cycleLength) => changeSettings({ cycleLength })} />
          <Ornament />
          <Stepper label="Typical period" value={settings.periodLength} limits={PERIOD_LIMITS} onChange={(periodLength) => changeSettings({ periodLength })} />
        </Card>
      </Section>

      <Section eyebrow="Privacy" title="Yours alone">
        <Card style={{ gap: 16 }}>
          <Body style={styles.small}>Everything you log stays on this phone. No account, no trackers, nothing sold. Ever.</Body>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Sex drive and intimacy</Text>
              <Body style={styles.small}>Show these private categories in your daily log.</Body>
            </View>
            <Switch
              value={settings.showPrivate}
              onValueChange={(showPrivate) => changeSettings({ showPrivate })}
              trackColor={{ false: colors.line, true: colors.oxblood }}
              thumbColor={colors.card}
              ios_backgroundColor={colors.line}
              accessibilityLabel="Show sex drive and intimacy in my log"
            />
          </View>
          <Ornament />
          {!confirming ? (
            <View style={{ gap: 6 }}>
              <Text style={styles.label}>Delete my cycle data</Text>
              <Body style={styles.small}>{cleared ? 'Done. Your cycle log has been deleted from this phone.' : `Removes your ${logged} logged day${logged === 1 ? '' : 's'} and settings from this phone. Your pill pack is kept.`}</Body>
              {!cleared && logged > 0 && <Button kind="quiet" label="Delete cycle data" onPress={() => setConfirming(true)} style={{ marginTop: 8 }} />}
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              <Text style={styles.label}>Delete everything you have logged?</Text>
              <Body style={styles.small}>This can't be undone.</Body>
              <View style={styles.row}>
                <Button kind="text" label="Keep it" onPress={() => setConfirming(false)} />
                <Pressable onPress={() => { clearAll(); setConfirming(false); setCleared(true); }} accessibilityRole="button" style={styles.danger}>
                  <Text style={styles.dangerText}>Delete</Text>
                </Pressable>
              </View>
            </View>
          )}
        </Card>
      </Section>

      <View style={{ gap: 8, paddingHorizontal: 4 }}>
        <Ornament />
        <Text style={styles.fine}>Quiet Ritual offers general information, not medical advice. Cycle estimates are for planning only and are never a form of contraception.</Text>
      </View>
    </View>
  );
}

function Stepper({ label, value, limits, onChange }) {
  const [lo, hi] = limits;
  return (
    <View style={styles.row}>
      <Text style={[styles.label, { flex: 1 }]}>{label}</Text>
      <Round label="−" a11y={`${label}: one day shorter`} disabled={value <= lo} onPress={() => onChange(value - 1)} />
      <Text style={styles.value} accessibilityLiveRegion="polite">{`${value} days`}</Text>
      <Round label="+" a11y={`${label}: one day longer`} disabled={value >= hi} onPress={() => onChange(value + 1)} />
    </View>
  );
}

const Round = ({ label, a11y, disabled, onPress }) => (
  <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={a11y} accessibilityState={{ disabled }} style={[styles.round, disabled && { opacity: 0.3 }]}>
    <Text style={styles.roundText}>{label}</Text>
  </Pressable>
);

const styles = StyleSheet.create({
  sleeve: { height: 200, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(230,207,156,0.4)' },
  flutes: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 10 },
  flute: { width: 1.5, backgroundColor: 'rgba(0,0,0,0.22)', borderRightWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  stitch: { ...StyleSheet.absoluteFillObject, margin: 10, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(201,168,106,0.7)' },
  snap: { position: 'absolute', top: 30, alignSelf: 'center', width: 18, height: 18, borderRadius: 9, backgroundColor: colors.gold, borderWidth: 1, borderColor: colors.goldLight, boxShadow: '0px 2px 4px rgba(0,0,0,0.35)' },
  mono: { position: 'absolute', right: 26, bottom: 18, fontFamily: fonts.serifBold, fontSize: 30, letterSpacing: 4, color: colors.gold },
  small: { fontSize: 14, lineHeight: 21 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  label: { fontFamily: fonts.sansMedium, fontSize: 15, color: colors.oxblood },
  value: { minWidth: 72, textAlign: 'center', fontFamily: fonts.serif, fontSize: 22, color: colors.oxblood, fontVariant: ['lining-nums'] },
  round: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  roundText: { fontFamily: fonts.sansMedium, fontSize: 20, lineHeight: 24, color: colors.oxblood },
  danger: { minHeight: 44, paddingHorizontal: 22, borderRadius: 999, backgroundColor: colors.oxblood, justifyContent: 'center' },
  dangerText: { fontFamily: fonts.sansMedium, fontSize: 13, letterSpacing: 2, textTransform: 'uppercase', color: colors.ivory },
  fine: { fontFamily: fonts.sans, fontSize: 12, lineHeight: 18, color: colors.mutedText, textAlign: 'center' },
});
