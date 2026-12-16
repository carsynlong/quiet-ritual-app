import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../../theme';

const native = Platform.OS !== 'web';

// One blister. Upcoming = pill, today = glowing pill, taken = empty well,
// missed = the pill is still there, with a soft ring. Tappable when given onPress.
// The screen sets `popping`; the pill animates out, then calls onPopped.
export default function Pill({ type, status, size, label, reduceMotion, popping, onPress, onPopped }) {
  const pop = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(1)).current;
  const finish = useRef(onPopped);
  finish.current = onPopped;
  const isToday = status === 'today';

  useEffect(() => {
    glow.setValue(1);
    if (!isToday || reduceMotion) return undefined;
    const step = (toValue) =>
      Animated.timing(glow, { toValue, duration: 1300, easing: Easing.inOut(Easing.ease), useNativeDriver: native });
    const loop = Animated.loop(Animated.sequence([step(0.5), step(1)]));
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
      Animated.timing(pop, { toValue: 0.3, duration: 100, useNativeDriver: native }),
      Animated.timing(pop, { toValue: 1, duration: 260, easing: Easing.in(Easing.quad), useNativeDriver: native }),
    ]);
    animation.start(({ finished }) => finished && finish.current());
    return () => animation.stop();
  }, [popping, reduceMotion, pop]);

  const well = size * 0.84;
  const round = { width: well, height: well, borderRadius: well / 2 };

  const blister = (
    <>
      {isToday && <Animated.View style={[styles.glow, round, { opacity: glow }]} />}
      {status === 'missed' && <View style={[styles.missedRing, { width: size, height: size, borderRadius: size / 2 }]} />}
      <View style={[styles.well, round]} />
      {status !== 'taken' && (
        <Animated.View
          style={[
            styles.pill,
            round,
            type === 'active' ? styles.active : styles.reminder,
            isToday && styles.today,
            isToday && {
              opacity: pop.interpolate({ inputRange: [0, 0.3, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateY: pop.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0, size * 0.7] }) },
                { scale: pop.interpolate({ inputRange: [0, 0.3, 1], outputRange: [1, 0.86, 0.5] }) },
              ],
            },
          ]}
        />
      )}
    </>
  );

  const box = [styles.cell, { width: size, height: size }];
  if (onPress) {
    return (
      <Pressable
        testID={isToday ? 'today-pill' : undefined}
        style={box}
        hitSlop={2}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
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
  well: { position: 'absolute', backgroundColor: colors.empty, boxShadow: 'inset 0px 1px 3px rgba(0,0,0,0.18)' },
  glow: { position: 'absolute', backgroundColor: colors.gold, boxShadow: `0px 0px 10px 4px ${colors.gold}` },
  pill: { borderWidth: 1 },
  active: { backgroundColor: colors.active, borderColor: colors.activeEdge },
  reminder: { backgroundColor: colors.reminder, borderColor: colors.line },
  today: { borderWidth: 2, borderColor: colors.gold },
  missedRing: { position: 'absolute', borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.oxblood },
});
