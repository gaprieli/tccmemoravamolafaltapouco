import React, { useEffect, useState } from 'react';
import { Alert, Image, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import { EmptyScrapbook, JournalHeader, LoadingScrapbook, MemoryCard, NotebookSection, PrimaryButton, ScrapbookScreen } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { subscribePlaceMemories } from '../../services/memoryService';
import { getPlace } from '../../services/placeService';
import { colors } from '../../theme/palette';
import type { Memory, Place } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';

type DetailsRoute = RouteProp<{ PlaceDetails: { placeId: string } }, 'PlaceDetails'>;

export function PlaceDetailsScreen() {
  const { params } = useRoute<DetailsRoute>();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { account } = useAuth();
  const [place, setPlace] = useState<Place | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getPlace(params.placeId).then(setPlace).catch((error) => Alert.alert('Lugar', friendlyFirebaseError(error))).finally(() => setLoading(false));
    return subscribePlaceMemories(params.placeId, setMemories, () => undefined);
  }, [params.placeId]);

  if (loading) return <ScrapbookScreen><LoadingScrapbook label="Abrindo o guia de viagem..." /></ScrapbookScreen>;
  if (!place) return <ScrapbookScreen><EmptyScrapbook title="Lugar não encontrado" message="Este cartão-postal não está mais disponível." /></ScrapbookScreen>;

  return (
    <ScrapbookScreen>
      <JournalHeader eyebrow={[place.city, place.state, place.country].filter(Boolean).join(' · ')} title={place.name} subtitle={place.location} />
      {place.photoUrl ? <Image source={{ uri: place.photoUrl }} style={styles.cover} accessibilityLabel={`Foto de ${place.name}`} /> : null}
      <NotebookSection title="Sobre este lugar"><Text style={styles.text}>{place.description}</Text></NotebookSection>
      <NotebookSection title="Responsável"><Text style={styles.text}>{place.companyName || 'Empresa não informada'}</Text></NotebookSection>
      {account?.role === 'user' ? <PrimaryButton label="Criar memória neste lugar" onPress={() => navigation.navigate('CreateMemory', { placeId: place.id })} /> : null}
      <JournalHeader title="Memórias publicadas" subtitle="Relatos de viajantes que passaram por aqui." />
      {memories.length ? memories.map((memory) => <MemoryCard key={memory.id} memory={memory} onPress={() => navigation.navigate('MemoryDetails', { memoryId: memory.id })} />) : (
        <EmptyScrapbook title="Primeira página em branco" message="Ainda não há memórias publicadas para este lugar." />
      )}
    </ScrapbookScreen>
  );
}

const styles = StyleSheet.create({
  cover: { width: '100%', height: 240, borderRadius: 8, borderWidth: 8, borderColor: colors.paperLight },
  text: { color: colors.inkSoft, lineHeight: 22 },
});
