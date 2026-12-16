import { useEffect, useId, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';
import { colors } from '../../theme';

const native = Platform.OS !== 'web';

// A torn-foil opening, drawn once: an irregular star of foil flaps around a dark hole.
const TORN = (() => {
  const pts = [];
  const n = 18;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const r = i % 2 ? 31 + ((i * 7) % 3) : 37 + ((i * 11) % 4);
    pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
})();

const TABLET = {
  active: { light: '#F7D6E0', base: colors.active, edge: '#C97B96' },
  reminder: { light: '#FFFFFF', base: colors.reminder, edge: '#D9CDB8' },
};

// One blister on the foil card. Upcoming = tablet under a clear dome, today = tablet with a
// gold halo, taken = torn foil, missed = tablet with a soft dashed oxblood ring.
// Tappable when given onPress. The screen sets `popping`; the tablet drops out, then onPopped runs.
export default function Pill({ type, status, size, label, reduceMotion, popping, onPress, onPopped }) {
  const pop = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(1)).current;
  const finish = useRef(onPopped);
  finish.current = onPopped;
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const isToday = status === 'today';
  const taken = status === 'taken';
  const tone = TABLET[type === 'active' ? 'active' : 'reminder'];

  useEffect(() => {
    glow.setValue(1);
    if (!isToday || reduceMotion) return undefined;
    const step = (toValue) => Animated.timing(glow, { toValue, duration: 1400, easing: Easing.inOut(Easing.ease), useNativeDriver: native });
    const loop = Animated.loop(Animated.sequence([step(0.35), step(1)]));
    loop.start();
    return () => loop.stop();
  }, [isToday, reduceMotion, glow]);

  useEffect(() => {
    pop.setValue(0);
    if (!popping) return undefined;
    if (reduceMotion) {
      finish.current();
      return undefined;
    }
    const animation = Animated.sequence([
      Animated.timing(pop, { toValue: 0.3, duration: 110, useNativeDriver: native }),
      Animated.timing(pop, { toValue: 1, duration: 300, easing: Easing.in(Easing.quad), useNativeDriver: native }),
    ]);
    animation.start(({ finished }) => finished && finish.current());
    return () => animation.stop();
  }, [popping, reduceMotion, pop]);

  // The foil recess, always there.
  const well = (
    <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id={`w${id}`} cx="50%" cy="46%" r="52%">
          <Stop offset="0" stopColor={taken ? '#CDBDA1' : '#F1E7D6'} />
          <Stop offset="0.82" stopColor={taken ? '#E3D6BF' : '#E6D8C1'} />
          <Stop offset="1" stopColor="#FFF9EF" />
        </RadialGradient>
        <RadialGradient id={`h${id}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#7A6448" stopOpacity="0.32" />
          <Stop offset="1" stopColor="#8C7758" stopOpacity="0.08" />
        </RadialGradient>
      </Defs>
      <Circle cx="50" cy="50" r="45" fill={`url(#w${id})`} stroke="rgba(156,122,60,0.35)" strokeWidth="1" />
      {taken && (
        <>
          <Path d={TORN} fill="#F1E8D8" stroke="rgba(156,122,60,0.35)" strokeWidth="0.8" />
          <Circle cx="50" cy="51" r="27" fill={`url(#h${id})`} />
          <Path d="M30 46 A21 21 0 0 1 48 28" stroke="rgba(255,255,255,0.6)" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </>
      )}
      {status === 'missed' && <Circle cx="50" cy="50" r="48" fill="none" stroke={colors.oxblood} strokeWidth="2" strokeDasharray="5 4" />}
    </Svg>
  );

  // The tablet and its clear dome, which can pop.
  const tablet = !taken && (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        isToday && {
          opacity: pop.interpolate({ inputRange: [0, 0.3, 1], outputRange: [1, 1, 0] }),
          transform: [
            { translateY: pop.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0, size * 0.7] }) },
            { scale: pop.interpolate({ inputRange: [0, 0.3, 1], outputRange: [1, 0.88, 0.55] }) },
          ],
        },
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={`t${id}`} cx="38%" cy="32%" r="72%">
            <Stop offset="0" stopColor={tone.light} />
            <Stop offset="0.55" stopColor={tone.base} />
            <Stop offset="1" stopColor={tone.edge} />
          </RadialGradient>
          <RadialGradient id={`s${id}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#3E1222" stopOpacity="0.28" />
            <Stop offset="1" stopColor="#3E1222" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`d${id}`} cx="40%" cy="30%" r="70%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.35" />
            <Stop offset="0.7" stopColor="#FFFFFF" stopOpacity="0.06" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0.22" />
          </RadialGradient>
        </Defs>
        <Ellipse cx="52" cy="58" rx="33" ry="29" fill={`url(#s${id})`} />
        <Circle cx="50" cy="50" r="31" fill={`url(#t${id})`} />
        <Circle cx="50" cy="50" r="25" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
        <Ellipse cx="40" cy="38" rx="11" ry="6" fill="#FFFFFF" opacity="0.55" transform="rotate(-30 40 38)" />
        {/* the clear plastic dome over it */}
        <Circle cx="50" cy="50" r="40" fill={`url(#d${id})`} stroke="rgba(255,255,255,0.75)" strokeWidth="1.2" />
        <Path d="M22 42 A30 30 0 0 1 44 20" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.8" fill="none" />
      </Svg>
    </Animated.View>
  );

  const blister = (
    <>
      {isToday && <Animated.View style={[styles.halo, { width: size, height: size, borderRadius: size / 2, opacity: glow }]} />}
      {well}
      {tablet}
    </>
  );

  const box = [styles.cell, { width: size, height: size }];
  if (onPress) {
    return (
      <Pressable testID={isToday ? 'today-pill' : undefined} style={box} hitSlop={2} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
        {blister}
      </Pressable>
    );
  }
  return (
    <View style={box} accessible accessibilityRole="image" accessibilityLabel={label}>
      {blister}
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', borderWidth: 2, borderColor: colors.gold, boxShadow: `0px 0px 12px 3px ${colors.gold}` },
});
