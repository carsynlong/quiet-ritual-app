// The shared building blocks, so every screen feels like the same luxury object.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, radius, shadow } from '../theme';

export function Card({ style, children, tone = 'paper', ...rest }) {
  return (
    <View style={[styles.card, tone === 'ivory' && styles.ivoryCard, style]} {...rest}>
      {children}
    </View>
  );
}

// Small spaced capitals in gold: the "label on the box".
export function Eyebrow({ children, style, light }) {
  return <Text style={[styles.eyebrow, light && { color: colors.goldLight }, style]}>{children}</Text>;
}

export function Heading({ children, style, italic, size = 30, ...rest }) {
  return (
    <Text accessibilityRole="header" style={[styles.heading, { fontSize: size, lineHeight: size * 1.12 }, italic && styles.italic, style]} {...rest}>
      {children}
    </Text>
  );
}

export function Body({ children, style, ...rest }) {
  return <Text style={[styles.body, style]} {...rest}>{children}</Text>;
}

// A thin gold rule with a small diamond in the middle.
export function Ornament({ style }) {
  return (
    <View style={[styles.ornament, style]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View style={styles.rule} />
      <View style={styles.diamond} />
      <View style={styles.rule} />
    </View>
  );
}

// Section title with an optional action link on the right.
export function Section({ eyebrow, title, action, onAction, children, style }) {
  return (
    <View style={[styles.section, style]}>
      <View style={styles.sectionHead}>
        <View style={{ flex: 1 }}>
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          {title && <Heading size={26} style={{ marginTop: 2 }}>{title}</Heading>}
        </View>
        {action && (
          <Pressable onPress={onAction} accessibilityRole="button" hitSlop={10} style={styles.actionHit}>
            <Text style={styles.action}>{action}</Text>
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

// Primary: deep oxblood with a gold hairline. Quiet: gold outline. Text: underlined link.
export function Button({ label, onPress, kind = 'primary', style, disabled, testID, a11y, small }) {
  if (kind === 'text') {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y} disabled={disabled} testID={testID} style={[styles.textButton, style]} hitSlop={6}>
        <Text style={styles.link}>{label}</Text>
      </Pressable>
    );
  }
  const primary = kind === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [styles.button, primary ? styles.primary : styles.quiet, primary && shadow.lift, pressed && { opacity: 0.88, transform: [{ scale: 0.99 }] }, disabled && { opacity: 0.4 }, style]}
    >
      {primary && (
        <LinearGradient colors={[colors.oxbloodSoft, colors.oxblood, colors.oxbloodDeep]} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }} style={StyleSheet.absoluteFill} />
      )}
      <Text numberOfLines={1} style={[styles.buttonText, !primary && { color: colors.oxblood }, small && styles.buttonSmall]}>{label}</Text>
    </Pressable>
  );
}

// A selectable option. `swatch` draws a small colour dot before the label.
export function Chip({ label, selected, onPress, swatch, a11y }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: !!selected }}
      accessibilityLabel={a11y ?? label}
      style={({ pressed }) => [styles.chip, selected && styles.chipOn, pressed && { opacity: 0.85 }]}
    >
      {swatch}
      <Text style={[styles.chipText, selected && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

// Two-value stat: a big serif number with a small label.
export function Stat({ value, unit, label, style }) {
  return (
    <View style={[styles.stat, style]}>
      <Text style={styles.statValue}>
        {value}
        {unit ? <Text style={styles.statUnit}>{` ${unit}`}</Text> : null}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.paper, borderRadius: radius.card, borderWidth: 1, borderColor: 'rgba(201,168,106,0.28)',
    padding: 20, ...shadow.card,
  },
  ivoryCard: { backgroundColor: colors.ivory },
  eyebrow: { fontFamily: fonts.sansMedium, fontSize: 11, letterSpacing: 2.4, textTransform: 'uppercase', color: colors.goldText },
  heading: { fontFamily: fonts.serif, color: colors.oxblood, fontVariant: ['lining-nums'] },
  italic: { fontFamily: fonts.serifItalic },
  body: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 22, color: colors.mutedText },
  ornament: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 6 },
  rule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.gold, opacity: 0.6 },
  diamond: { width: 6, height: 6, backgroundColor: colors.gold, transform: [{ rotate: '45deg' }] },
  section: { gap: 14 },
  sectionHead: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, paddingHorizontal: 4 },
  actionHit: { minHeight: 44, justifyContent: 'flex-end', paddingBottom: 4 },
  action: { fontFamily: fonts.sansMedium, fontSize: 12, letterSpacing: 1.6, textTransform: 'uppercase', color: colors.goldText },
  button: { minHeight: 54, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 26, overflow: 'hidden' },
  primary: { borderWidth: 1, borderColor: 'rgba(230,207,156,0.55)' },
  quiet: { borderWidth: 1, borderColor: colors.gold, backgroundColor: 'transparent' },
  buttonText: { fontFamily: fonts.sansMedium, fontSize: 13, letterSpacing: 2.2, textTransform: 'uppercase', color: colors.ivory },
  buttonSmall: { fontSize: 12, letterSpacing: 1.4 },
  textButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  link: { fontFamily: fonts.sans, fontSize: 14, color: colors.goldText, textDecorationLine: 'underline' },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 15, borderRadius: radius.control,
    borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card,
  },
  chipOn: { backgroundColor: colors.oxblood, borderColor: colors.oxblood },
  chipText: { fontFamily: fonts.sans, fontSize: 14, color: colors.ink },
  chipTextOn: { color: colors.ivory },
  stat: { flex: 1, gap: 2 },
  statValue: { fontFamily: fonts.serif, fontSize: 34, lineHeight: 38, color: colors.oxblood, fontVariant: ['lining-nums'] },
  statUnit: { fontFamily: fonts.sans, fontSize: 13, color: colors.mutedText },
  statLabel: { fontFamily: fonts.sansMedium, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: colors.goldText },
});
