import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { EmptyScrapbook, FormField, JournalHeader, LoadingScrapbook, MemoryCard, PaperCard, PlaceCard, ScrapbookScreen } from '../../components';
import { useApprovedPlaces } from '../../hooks/useApprovedPlaces';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useFeedMemories } from '../../hooks/useUserMemories';
import type { TravelerStackParamList } from '../../types';
import { colors, typography } from '../../theme/palette';
import { normalizeSearchText } from '../../utils/search';

type Navigation = NativeStackNavigationProp<TravelerStackParamList>;

export function ExploreScreen() {
  const navigation = useNavigation<Navigation>(); const { places, loading: placesLoading, error: placesError } = useApprovedPlaces();
  const { memories, loading: memoriesLoading, error: memoriesError } = useFeedMemories();
  const { profiles, loading: profilesLoading, error: profilesError } = usePublicProfiles();
  const [search, setSearch] = useState('');
  const term = normalizeSearchText(search).replace(/^@+/, '');
  const filtered = useMemo(() => {
    const matchingPlaces = places.filter((place) => !term || normalizeSearchText(`${place.name} ${place.city} ${place.state} ${place.country ?? ''} ${place.location}`).includes(term));
    const matchingMemories = memories.filter((memory) => !term || normalizeSearchText(`${memory.title} ${memory.authorName} ${memory.authorUsername} ${memory.placeName} ${memory.story} ${memory.travelDate}`).includes(term));
    const matchingProfiles = profiles.filter((profile) => !term || normalizeSearchText(`${profile.name} ${profile.username} ${profile.bio}`).includes(term));
    return { matchingPlaces, matchingMemories, matchingProfiles };
  }, [memories, places, profiles, term]);
  const loading = placesLoading || memoriesLoading || profilesLoading;
  const error = placesError || memoriesError || profilesError;
  return (
    <ScrapbookScreen keyboard>
      <JournalHeader eyebrow="Busca da comunidade" title="Explorar" subtitle="Pesquise lugares, memórias, nomes ou @usuários." />
      <FormField label="Pesquisar no Memora" value={search} onChangeText={setSearch} placeholder="Ex.: @ana, praia, primeira viagem..." returnKeyType="search" />
      {loading ? <LoadingScrapbook label="Reunindo resultados..." /> : error ? <EmptyScrapbook title="Não foi possível carregar" message={error} /> : filtered.matchingPlaces.length || (term && (filtered.matchingMemories.length || filtered.matchingProfiles.length)) ? <>
        {term ? filtered.matchingProfiles.map((profile) => <Pressable key={profile.uid} onPress={() => navigation.navigate('PublicProfile', { userId: profile.uid })} accessibilityRole="button"><PaperCard style={styles.profileCard}><Text style={styles.resultType}>PERFIL</Text><Text style={styles.profileName}>{profile.name}</Text><Text style={styles.profileUsername}>@{profile.username}</Text></PaperCard></Pressable>) : null}
        {term ? filtered.matchingMemories.map((memory) => <MemoryCard key={memory.id} memory={memory} onPress={() => navigation.navigate('MemoryDetails', { memoryId: memory.id })} />) : null}
        {filtered.matchingPlaces.map((place) => <PlaceCard key={place.id} place={place} onPress={() => navigation.navigate('PlaceDetails', { placeId: place.id })} />)}
      </> : <EmptyScrapbook title="Nenhum resultado encontrado" message="Tente pesquisar por um lugar, memória, nome ou @usuário diferente." />}
    </ScrapbookScreen>
  );
}
const styles = StyleSheet.create({ profileCard: { padding: 16 }, resultType: { color: colors.terracotta, fontSize: 11, fontWeight: '800', letterSpacing: 1 }, profileName: { color: colors.ink, fontFamily: typography.editorial, fontSize: 22, fontWeight: '700', marginTop: 4 }, profileUsername: { color: colors.inkSoft, marginTop: 2 } });
