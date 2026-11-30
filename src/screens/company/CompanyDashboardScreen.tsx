import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ConfirmationModal, EmptyScrapbook, JournalHeader, LoadingScrapbook, PaperCard, PrimaryButton, ScrapbookScreen, SecondaryButton, TravelStamp } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyPlaces } from '../../hooks/useCompanyPlaces';
import { removePlace } from '../../services/placeService';
import { colors, spacing, typography } from '../../theme/palette';
import type { CompanyStackParamList } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';

export function CompanyDashboardScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<CompanyStackParamList>>(); const { account } = useAuth();
  const { places, loading, error } = useCompanyPlaces(account?.uid);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  if (!account?.company) return null;
  const status = account.company.status;
  const confirmRemove = async () => { if (!deleteId) return; try { await removePlace(deleteId); setDeleteId(null); } catch (deleteError) { Alert.alert('Não foi possível excluir', friendlyFirebaseError(deleteError)); } };
  return (
    <ScrapbookScreen>
      <JournalHeader eyebrow={`@${account.username}`} title={account.company.name} subtitle="Gerencie destinos e acompanhe as histórias publicadas neles." />
      <View style={styles.summary}><TravelStamp label={status === 'blocked' ? 'Empresa bloqueada' : 'Publicação liberada'} color={status === 'blocked' ? colors.danger : colors.success} /></View>
      {status === 'blocked' ? <PaperCard style={styles.notice}><Text style={[styles.noticeTitle, { color: colors.danger }]}>Empresa bloqueada</Text><Text style={styles.text}>Novas publicações estão suspensas. Entre em contato com a administração.</Text></PaperCard> : null}
      <PrimaryButton label="Cadastrar lugar turístico" onPress={() => navigation.navigate('PlaceForm')} disabled={status === 'blocked'} />
      <View style={styles.actions}><SecondaryButton label="Notificações" onPress={() => navigation.navigate('Notifications')} /><SecondaryButton label="Editar dados" onPress={() => navigation.navigate('EditProfile')} /><SecondaryButton label="Configurações" onPress={() => navigation.navigate('Settings')} /></View>
      <Text style={styles.section}>Seus lugares</Text>
      {loading ? <LoadingScrapbook /> : error ? <EmptyScrapbook title="Não foi possível carregar" message={error} /> : places.length ? places.map((place) => <PaperCard key={place.id} style={styles.place}>
        <View style={styles.placeHeader}><View style={styles.flex}><Text style={styles.placeName}>{place.name}</Text><Text style={styles.text}>{[place.city, place.state, place.country].filter(Boolean).join(' · ')}</Text></View><TravelStamp label={place.status} color={place.status === 'approved' ? colors.success : place.status === 'pending' ? colors.mustard : colors.danger} /></View>
        <View style={styles.actions}><SecondaryButton label="Ver" onPress={() => navigation.navigate('PlaceDetails', { placeId: place.id })} /><SecondaryButton label="Editar" onPress={() => navigation.navigate('PlaceForm', { placeId: place.id })} /><SecondaryButton label="Excluir" onPress={() => setDeleteId(place.id)} /></View>
      </PaperCard>) : <EmptyScrapbook title="Nenhum destino cadastrado" message="Cadastre seu primeiro lugar turístico para ele aparecer aos viajantes." />}
      <ConfirmationModal visible={Boolean(deleteId)} title="Excluir este lugar?" message="O cartão-postal será removido. Verifique antes se ele possui memórias associadas." confirmLabel="Excluir" destructive onCancel={() => setDeleteId(null)} onConfirm={confirmRemove} />
    </ScrapbookScreen>
  );
}
const styles = StyleSheet.create({ summary: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }, notice: { gap: spacing.sm }, noticeTitle: { color: colors.ink, fontFamily: typography.editorial, fontWeight: '700', fontSize: 20 }, text: { color: colors.inkSoft, lineHeight: 21 }, actions: { gap: spacing.sm }, section: { color: colors.ink, fontFamily: typography.editorial, fontSize: 23, fontWeight: '700' }, place: { gap: spacing.md }, placeHeader: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' }, placeName: { color: colors.ink, fontFamily: typography.editorial, fontWeight: '700', fontSize: 20 }, flex: { flex: 1 } });
