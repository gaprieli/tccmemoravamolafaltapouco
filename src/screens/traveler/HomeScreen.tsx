import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { EmptyScrapbook, JournalHeader, LoadingScrapbook, MemoryCard, PlaceCard, PrimaryButton, ScrapbookScreen, SecondaryButton } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useApprovedPlaces } from '../../hooks/useApprovedPlaces';
import { usePopularMemories } from '../../hooks/useUserMemories';
import { colors, spacing, typography } from '../../theme/palette';
import type { TravelerStackParamList } from '../../types';

type Navigation = NativeStackNavigationProp<TravelerStackParamList>;

export function HomeScreen({ onTab, onCreate }: { onTab: (tab: 'Explore') => void; onCreate: () => void }) {
  const navigation = useNavigation<Navigation>(); const { account } = useAuth();
  const { memories, loading: memoriesLoading } = usePopularMemories();
  const { places, loading: placesLoading } = useApprovedPlaces();
  const firstName = account?.name.split(' ')[0] ?? 'viajante';
  return (
    <ScrapbookScreen>
      <JournalHeader eyebrow="Página de hoje" title={`Olá, ${firstName}`} subtitle="Algumas viagens acabam no mapa. As melhores continuam dentro da gente." />
      <View style={styles.actions}><PrimaryButton label="＋ Nova memória" onPress={onCreate} /><SecondaryButton label="Explorar lugares" onPress={() => onTab('Explore')} /></View>
      <Text style={styles.sectionTitle}>Memórias da comunidade</Text>
      {memoriesLoading ? <LoadingScrapbook /> : memories.length ? memories.map((memory) => <MemoryCard key={memory.id} memory={memory} onPress={() => navigation.navigate('MemoryDetails', { memoryId: memory.id })} />) : (
        <EmptyScrapbook title="O mural está esperando" message="Seja a primeira pessoa a compartilhar uma memória de viagem." actionLabel="Criar primeira memória" onAction={onCreate} />
      )}
      <Text style={styles.sectionTitle}>Cartões-postais em destaque</Text>
      {placesLoading ? <LoadingScrapbook /> : places.length ? places.slice(0, 3).map((place) => <PlaceCard key={place.id} place={place} onPress={() => navigation.navigate('PlaceDetails', { placeId: place.id })} />) : (
        <Text style={styles.muted}>Novos lugares aprovados aparecerão aqui.</Text>
      )}
    </ScrapbookScreen>
  );
}
const styles = StyleSheet.create({ actions: { gap: spacing.md }, sectionTitle: { color: colors.ink, fontFamily: typography.editorial, fontWeight: '700', fontSize: 23, marginTop: spacing.sm }, muted: { color: colors.inkSoft, textAlign: 'center' } });
