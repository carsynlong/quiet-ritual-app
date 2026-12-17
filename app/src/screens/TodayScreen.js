import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_METHODS, METHODS, METHODS_KEY, parseMethods } from '../methods';
import CycleToday from '../cycle/CycleToday';
import { Card, Eyebrow, Heading } from '../ui';
import { colors, fonts } from '../theme';

export { METHODS_KEY };

// The Today tab: one Today view per method the user uses, then their cycle at a glance.
// It knows nothing about pills, patches or rings. Each method draws itself.
export default function TodayScreen({ width, onOpenCycle }) {
  const [methods, setMethods] = useState(null); // null until the saved choice is read

  useEffect(() => {
    AsyncStorage.getItem(METHODS_KEY)
      .then((value) => setMethods(parseMethods(value)))
      .catch(() => setMethods(DEFAULT_METHODS));
  }, []);

  return (
    <View style={{ gap: 30 }}>
      {methods?.map((id) => {
        const { TodayView, name } = METHODS[id];
        return TodayView ? (
          <TodayView key={id} width={width} />
        ) : (
          <Card key={id} style={{ gap: 4 }}>
            <Eyebrow>Coming soon</Eyebrow>
            <Heading size={28}>{name}</Heading>
            <Text style={styles.soonText}>Your {name.toLowerCase()} view is on its way.</Text>
          </Card>
        );
      })}
      <CycleToday onOpen={onOpenCycle} />
    </View>
  );
}

const styles = StyleSheet.create({
  soonText: { fontFamily: fonts.sans, fontSize: 15, color: colors.mutedText },
});
