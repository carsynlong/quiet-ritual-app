import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_METHODS, METHODS, parseMethods } from '../methods';
import { colors, fonts } from '../theme';

// Which methods the user has chosen. Onboarding will write this; until then it is the pill.
export const METHODS_KEY = 'quiet-ritual/methods';

function greeting(hour = new Date().getHours()) {
  if (hour < 12) return 'Good morning';
  return hour < 17 ? 'Good afternoon' : 'Good evening';
}

// The Today tab: the brand header, then one Today view per method the user uses.
// It knows nothing about pills, patches or rings. Each method draws itself.
export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [methods, setMethods] = useState(null); // null until the saved choice is read

  useEffect(() => {
    AsyncStorage.getItem(METHODS_KEY)
      .then((value) => setMethods(parseMethods(value)))
      .catch(() => setMethods(DEFAULT_METHODS));
  }, []);

  const contentWidth = Math.min(width - 36, 420);

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 18 }]}>
        <Text style={styles.wordmark}>Quiet Ritual</Text>
        <Text style={styles.greeting}>{greeting()}</Text>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <View style={{ width: contentWidth, gap: 32 }}>
          {methods?.map((id) => {
            const { TodayView, name } = METHODS[id];
            return TodayView ? (
              <TodayView key={id} width={contentWidth} />
            ) : (
              <View key={id} style={styles.card}>
                <Text style={styles.soonTitle}>{name}</Text>
                <Text style={styles.soonText}>Your {name.toLowerCase()} view is on its way.</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ivory },
  header: { backgroundColor: colors.oxblood, paddingHorizontal: 20, paddingBottom: 18 },
  wordmark: { fontFamily: fonts.serif, fontSize: 26, letterSpacing: 1.5, color: colors.gold },
  greeting: { fontFamily: fonts.sans, fontSize: 14, color: colors.headerText, marginTop: 2 },
  content: { alignItems: 'center', paddingTop: 18 },
  card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 16 },
  soonTitle: { fontFamily: fonts.serif, fontSize: 28, color: colors.oxblood },
  soonText: { fontFamily: fonts.sans, fontSize: 15, color: colors.mutedText, marginTop: 4 },
});
