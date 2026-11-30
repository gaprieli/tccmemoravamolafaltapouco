import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { FormField, GeographicSelector, JournalHeader, LoadingScrapbook, PaperCard, PrimaryButton, ScrapbookScreen, SecondaryButton } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { createPlace, getPlace, updatePlace } from '../../services/placeService';
import { selectImages, uploadImage, type SelectedImage } from '../../services/uploadService';
import { colors, spacing } from '../../theme/palette';
import type { PlaceInput } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';

type PlaceRoute = RouteProp<{ PlaceForm: { placeId?: string } | undefined }, 'PlaceForm'>;

export function PlaceFormScreen() {
  const route = useRoute<PlaceRoute>(); const navigation = useNavigation(); const { account } = useAuth(); const placeId = route.params?.placeId;
  const [name, setName] = useState(''); const [description, setDescription] = useState(''); const [location, setLocation] = useState('');
  const [city, setCity] = useState(''); const [state, setState] = useState(''); const [country, setCountry] = useState(''); const [photoUrl, setPhotoUrl] = useState('');
  const [photo, setPhoto] = useState<SelectedImage | null>(null); const [loading, setLoading] = useState(Boolean(placeId)); const [saving, setSaving] = useState(false);
  useEffect(() => { if (!placeId) return; getPlace(placeId).then((place) => { if (!place) return; setName(place.name); setDescription(place.description); setLocation(place.location); setCity(place.city); setState(place.state); setCountry(place.country ?? ''); setPhotoUrl(place.photoUrl); }).finally(() => setLoading(false)); }, [placeId]);
  const valid = useMemo(() => name.trim().length >= 2 && description.trim().length >= 10 && location.trim().length >= 3 && city.trim().length >= 2 && state.trim().length >= 2 && country.trim().length >= 2 && Boolean(photo || photoUrl), [name, description, location, city, state, country, photo, photoUrl]);
  const choosePhoto = async () => { try { setPhoto((await selectImages('gallery', false))[0] ?? null); } catch (error) { Alert.alert('Foto', friendlyFirebaseError(error)); } };
  const save = async () => {
    if (!account || !valid) return Alert.alert('Revise o lugar', 'Preencha todos os campos e selecione uma foto.');
    setSaving(true);
    try {
      const finalPhotoUrl = photo ? await uploadImage(photo.base64) : photoUrl;
      const input: PlaceInput = { name: name.trim(), description: description.trim(), location: location.trim(), city: city.trim(), state: state.trim(), country: country.trim(), photoUrl: finalPhotoUrl };
      if (placeId) await updatePlace(placeId, input);
      else if (account.company) await createPlace(account.uid, account.company.name, account.company.status, input);
      else throw new Error('Somente contas de empresa podem cadastrar lugares.');
      Alert.alert('Lugar publicado', placeId ? 'As informações foram atualizadas.' : 'O lugar já está disponível para os viajantes.'); navigation.goBack();
    } catch (error) { Alert.alert('Não foi possível salvar', friendlyFirebaseError(error)); }
    finally { setSaving(false); }
  };
  if (loading) return <ScrapbookScreen><LoadingScrapbook /></ScrapbookScreen>;
  return (
    <ScrapbookScreen keyboard>
      <JournalHeader eyebrow={placeId ? 'Editar cartão-postal' : 'Novo destino'} title={placeId ? 'Editar lugar' : 'Cadastrar lugar'} subtitle={account?.role === 'admin' ? 'Edição administrativa com visual mais limpo.' : 'Ao salvar, o lugar ficará disponível para os viajantes.'} />
      <PaperCard style={styles.form}>
        <Pressable onPress={choosePhoto} style={styles.photoButton}>{photo || photoUrl ? <Image source={{ uri: photo?.uri ?? photoUrl }} style={styles.photo} /> : <Text style={styles.photoText}>＋ escolher foto</Text>}</Pressable>
        <FormField label="Nome *" value={name} onChangeText={setName} />
        <FormField label="Descrição *" value={description} onChangeText={setDescription} multiline />
        <FormField label="Localização / endereço *" value={location} onChangeText={setLocation} multiline />
        <GeographicSelector country={country} state={state} city={city} onCountry={setCountry} onState={setState} onCity={setCity} />
        <PrimaryButton label="Salvar lugar" onPress={save} loading={saving} disabled={!valid} />
        <SecondaryButton label="Cancelar" onPress={() => navigation.goBack()} disabled={saving} />
      </PaperCard>
    </ScrapbookScreen>
  );
}
const styles = StyleSheet.create({ form: { gap: spacing.lg }, photoButton: { width: '100%', height: 210, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.moss, backgroundColor: colors.paperDark, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, photo: { width: '100%', height: '100%' }, photoText: { color: colors.mossDark, fontWeight: '800' } });
