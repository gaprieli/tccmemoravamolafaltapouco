import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LoadingScrapbook, TravelStamp } from '../../components';
import { colors, typography } from '../../theme/palette';

export function SplashScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.book}>
        <Text style={styles.title}>memora</Text>
        <Text style={styles.subtitle}>guarde. reviva. sinta.</Text>
        <TravelStamp label="Diário de viagem" />
      </View>
      <LoadingScrapbook label="Abrindo seu diário..." />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.paper, padding: 30, gap: 28 },
  book: { width: '100%', maxWidth: 340, aspectRatio: 0.8, borderRadius: 12, borderLeftWidth: 12, borderLeftColor: colors.mossDark, backgroundColor: colors.moss, alignItems: 'center', justifyContent: 'center', gap: 10 },
  title: { color: colors.paperLight, fontSize: 52, fontFamily: typography.handwritten, fontWeight: '700' },
  subtitle: { color: colors.paperDark, letterSpacing: 1.2 },
});
