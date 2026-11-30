import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Image, PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { type DateTimePickerChangeEvent } from '@react-native-community/datetimepicker';
import EmojiPicker from 'rn-emoji-keyboard';
import { useNavigation, usePreventRemove } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FormField, JournalHeader, LoadingScrapbook, OptionChips, PaperCard, PrimaryButton, ScrapbookScreen, SecondaryButton, StarRating } from '../../components';
import { MOODS, WEATHER_OPTIONS } from '../../constants/options';
import { useAuth } from '../../contexts/AuthContext';
import { useApprovedPlaces } from '../../hooks/useApprovedPlaces';
import { createMemory, getMemory, updateMemory } from '../../services/memoryService';
import { selectImages, uploadImages, type SelectedImage } from '../../services/uploadService';
import { colors, spacing } from '../../theme/palette';
import type { CoverSticker, MemoryInput, TravelerStackParamList } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';
import { normalizeSearchText } from '../../utils/search';
import { isValidDate, localDateString } from '../../utils/validation';

const COVER_COLORS = ['#F4EEE2', '#E9A7A2', '#E6B96B', '#A9B99A', '#86A9BD', '#9B8FBD', '#C88AA2', '#6E7C68', '#9B6B52', '#3E5364', '#22262A', '#F7F5EF'];
const COVER_EMOJIS = ['✈️', '🌿', '🌊', '☀️', '🌙', '🍋', '🌸', '🍓', '📷', '🗺️', '⭐', '🧳', '🏕️', '🎟️', '💌'];
const newStickerId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

function DraggableSticker({ sticker, selected, onSelect, onMove }: { sticker: CoverSticker; selected: boolean; onSelect: () => void; onMove: (x: number, y: number) => void }) {
  const responder = useMemo(() => PanResponder.create({ onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderGrant: onSelect, onPanResponderMove: (_event, gesture) => onMove(Math.max(.08, Math.min(.92, sticker.x + gesture.dx / 208)), Math.max(.08, Math.min(.92, sticker.y + gesture.dy / 250))) }), [sticker.x, sticker.y, onMove, onSelect]);
  return <View {...responder.panHandlers} style={[styles.draggableSticker, { left: sticker.x * 208, top: sticker.y * 250, zIndex: sticker.z }, selected && styles.selectedSticker]}>{sticker.kind === 'emoji' ? <Text style={styles.previewEmoji}>{sticker.url}</Text> : <Image source={{ uri: sticker.url }} style={styles.previewImage} />}</View>;
}

interface EditorProps { memoryId?: string; initialPlaceId?: string; onSaved?: () => void; onDirtyChange?: (dirty: boolean) => void; }

export function MemoryEditor({ memoryId, initialPlaceId, onSaved, onDirtyChange }: EditorProps) {
  const navigation = useNavigation<NativeStackNavigationProp<TravelerStackParamList>>(); const { account } = useAuth();
  const { places, loading: placesLoading, error: placesError } = useApprovedPlaces();
  const [placeId, setPlaceId] = useState(initialPlaceId ?? ''); const [placeName, setPlaceName] = useState(''); const [title, setTitle] = useState('');
  const [travelDate, setTravelDate] = useState(''); const [story, setStory] = useState(''); const [rating, setRating] = useState(0);
  const [mood, setMood] = useState(''); const [weather, setWeather] = useState('');
  const [estimatedCost, setEstimatedCost] = useState(''); const [learnings, setLearnings] = useState('');
  const [existingUrls, setExistingUrls] = useState<string[]>([]); const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
  const [step, setStep] = useState<1 | 2>(1); const [coverColor, setCoverColor] = useState('#A9B99A'); const [emojiPickerVisible, setEmojiPickerVisible] = useState(false);
  const [coverStickers, setCoverStickers] = useState<CoverSticker[]>([]); const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(memoryId)); const [saving, setSaving] = useState(false); const [savingStep, setSavingStep] = useState(''); const [dirty, setDirty] = useState(false);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  useEffect(() => { if (!memoryId) return; getMemory(memoryId).then((memory) => { if (!memory) return; setPlaceId(memory.placeId); setPlaceName(memory.placeName); setTitle(memory.title); setTravelDate(memory.travelDate); setStory(memory.story); setRating(memory.rating); setMood(memory.mood); setWeather(memory.weather); setEstimatedCost(memory.estimatedCost?.toString() ?? ''); setLearnings(memory.learnings); setExistingUrls(memory.photoUrls); setCoverColor(memory.coverColor || '#A9B99A'); setCoverStickers(memory.coverStickers ?? []); }).finally(() => setLoading(false)); }, [memoryId]);
  const selectedPlaceName = places.find((place) => place.id === placeId)?.name ?? placeName;
  const placeSuggestions = useMemo(() => {
    const term = normalizeSearchText(placeName);
    if (!term || placeId) return [];
    return places.filter((place) => normalizeSearchText(`${place.name} ${place.city} ${place.state} ${place.country ?? ''}`).includes(term)).slice(0, 5);
  }, [places, placeName, placeId]);
  const valid = useMemo(() => Boolean(selectedPlaceName.trim().length >= 2 && title.trim().length >= 2 && isValidDate(travelDate) && travelDate <= localDateString() && story.trim().length >= 10 && rating >= 1), [selectedPlaceName, title, travelDate, story, rating]);
  const validationMessage = () => {
    if (selectedPlaceName.trim().length < 2) return 'Selecione um lugar cadastrado ou escreva o nome do lugar.';
    if (title.trim().length < 2) return 'Informe um título com pelo menos 2 caracteres.';
    if (!isValidDate(travelDate) || travelDate > localDateString()) return 'Escolha uma data que já aconteceu.';
    if (story.trim().length < 10) return 'Escreva um relato com pelo menos 10 caracteres.';
    if (rating < 1) return 'Escolha uma avaliação para o lugar.';
    return '';
  };
  usePreventRemove(Boolean(memoryId) && dirty && !saving, ({ data }) => Alert.alert('Descartar alterações?', 'Você possui alterações que ainda não foram salvas.', [{ text: 'Continuar editando', style: 'cancel' }, { text: 'Descartar', style: 'destructive', onPress: () => navigation.dispatch(data.action) }]));
  const markDirty = (value: boolean) => { setDirty(value); onDirtyChange?.(value); };
  const change = <T,>(setter: React.Dispatch<React.SetStateAction<T>>) => (value: T) => { setter(value); markDirty(true); };
  const pickerDate = travelDate ? new Date(travelDate.length === 10 ? `${travelDate}T12:00:00` : travelDate) : new Date();
  const openDatePicker = () => setDatePickerVisible(true);
  const handleDateChange = (_event: DateTimePickerChangeEvent, value: Date) => {
    if (value > new Date()) { Alert.alert('Data inválida', 'A data da viagem não pode ser no futuro.'); setDatePickerVisible(false); return; }
    const year = value.getFullYear(); const month = String(value.getMonth() + 1).padStart(2, '0'); const day = String(value.getDate()).padStart(2, '0');
    setTravelDate(`${year}-${month}-${day}`); markDirty(true); setDatePickerVisible(false);
  };
  const choose = async (source: 'camera' | 'gallery') => {
    try { const picked = await selectImages(source, true); setSelectedImages((current) => [...current, ...picked].slice(0, 6)); markDirty(true); }
    catch (error) { Alert.alert('Fotos', friendlyFirebaseError(error)); }
  };
  const toggleEmoji = (emoji: string) => { const existing = coverStickers.find((item) => item.kind === 'emoji' && item.url === emoji); if (existing) { setCoverStickers((items) => items.filter((item) => item.id !== existing.id)); if (selectedStickerId === existing.id) setSelectedStickerId(null); } else if (coverStickers.length < 10) { const sticker: CoverSticker = { id: newStickerId(), url: emoji, kind: 'emoji', x: .5, y: .42, z: coverStickers.length }; setCoverStickers((items) => [...items, sticker]); setSelectedStickerId(sticker.id); } markDirty(true); };
  const moveSticker = (id: string, x: number, y: number) => { setCoverStickers((items) => items.map((item) => item.id === id ? { ...item, x, y } : item)); markDirty(true); };
  const changeLayer = (direction: 1 | -1) => { if (!selectedStickerId) return; setCoverStickers((items) => items.map((item) => item.id === selectedStickerId ? { ...item, z: item.z + direction } : item)); markDirty(true); };
  const removeSticker = () => { if (!selectedStickerId) return; setCoverStickers((items) => items.filter((item) => item.id !== selectedStickerId)); setSelectedStickerId(null); markDirty(true); };
  const nextStep = () => { if (!valid) return Alert.alert('Revise a página', validationMessage()); setStep(2); };
  const save = async () => {
    if (saving) return;
    if (!account) return Alert.alert('Sessão expirada', 'Entre novamente para guardar a memória.');
    if (!valid) return Alert.alert('Revise a página', validationMessage());
    setSaving(true);
    try {
      setSavingStep(selectedImages.length ? 'Enviando imagens...' : 'Salvando memória...');
      const uploaded = selectedImages.length ? await uploadImages(selectedImages) : [];
      const place = places.find((item) => item.id === placeId);
      const savedStickers = coverStickers;
      const input: MemoryInput = { placeId: place?.id ?? `manual-${selectedPlaceName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, placeName: selectedPlaceName.trim(), title: title.trim(), travelDate, story: story.trim(), rating, photoUrls: [...existingUrls, ...uploaded], mood, weather, estimatedCost: estimatedCost ? Number(estimatedCost.replace(',', '.')) : null, learnings: learnings.trim(), coverColor, coverEmojis: savedStickers.filter((item) => item.kind === 'emoji').map((item) => item.url), coverStickerUrls: savedStickers.filter((item) => item.kind !== 'emoji').map((item) => item.url), coverStickers: savedStickers };
      setSavingStep('Salvando memória...');
      if (memoryId) await updateMemory(memoryId, input); else { const createdId = await createMemory(account, input);  }
      markDirty(false); Alert.alert('Memória guardada', 'A nova página já está no seu álbum.');
      onSaved?.(); if (memoryId) navigation.goBack();
      if (!memoryId) { setTitle(''); setTravelDate(''); setStory(''); setRating(0); setMood(''); setWeather(''); setEstimatedCost(''); setLearnings(''); setSelectedImages([]); setExistingUrls([]); setStep(1); setCoverColor('#A9B99A'); setCoverStickers([]); }
    } catch (error) { Alert.alert('Não foi possível guardar', friendlyFirebaseError(error)); }
    finally { setSaving(false); setSavingStep(''); }
  };
  if (loading || placesLoading) return <ScrapbookScreen><LoadingScrapbook label="Preparando a folha do diário..." /></ScrapbookScreen>;
  if (placesError) return <ScrapbookScreen><LoadingScrapbook label={placesError} /></ScrapbookScreen>;
  return (
    <ScrapbookScreen normalScroll keyboard contentStyle={{ paddingBottom: 64 }}>
      <JournalHeader eyebrow={`Etapa ${step} de 2`} title={step === 1 ? (memoryId ? 'Editar memória' : 'Registrar memória') : 'Personalizar caderno'} subtitle={step === 1 ? 'Primeiro, conte os detalhes da lembrança.' : 'Escolha a capa que vai aparecer no seu perfil.'} />
      <PaperCard style={styles.form}>
        {step === 1 ? <>
        <FormField label="Lugar da viagem *" value={placeName} onChangeText={(value) => { setPlaceName(value); setPlaceId(''); markDirty(true); }} placeholder="Digite o nome do lugar" />
        {placeSuggestions.map((place) => <Pressable key={place.id} onPress={() => { setPlaceId(place.id); setPlaceName(place.name); markDirty(true); }} style={styles.suggestion}><Text style={styles.suggestionText}>{place.name} · {[place.city, place.state, place.country].filter(Boolean).join(' / ')}</Text></Pressable>)}
        <FormField label="Título da memória *" value={title} onChangeText={change(setTitle)} placeholder="Uma lembrança especial" />
        <View style={styles.fieldWrap}><Text style={styles.label}>Data da viagem *</Text><Pressable onPress={openDatePicker} style={styles.dateButton} accessibilityRole="button"><Text style={styles.dateButtonText}>{travelDate || 'Selecionar data'}</Text></Pressable>{datePickerVisible ? <DateTimePicker value={pickerDate} mode="date" maximumDate={new Date()} onChange={handleDateChange} /> : null}</View>
        <FormField label="Relato da viagem *" value={story} onChangeText={change(setStory)} multiline placeholder="Conte o que aconteceu, o que viu e o que sentiu..." />
        <View style={styles.fieldWrap}><Text style={styles.label}>Avaliação do lugar *</Text><StarRating value={rating} onChange={(value) => change(setRating)(value)} /></View>
        <OptionChips label="Como você se sentiu?" options={MOODS} value={mood} onChange={change(setMood)} />
        <OptionChips label="Como estava o tempo?" options={WEATHER_OPTIONS} value={weather} onChange={change(setWeather)} />
        <FormField label="Gastos aproximados" value={estimatedCost} onChangeText={change(setEstimatedCost)} keyboardType="decimal-pad" placeholder="0,00" />
        <FormField label="Aprendizados" value={learnings} onChangeText={change(setLearnings)} multiline placeholder="O que esta viagem deixou com você?" />
        <Text style={styles.label}>Fotos (até 6)</Text>
        <ScrollView horizontal contentContainerStyle={styles.photos}>{existingUrls.map((url) => <Pressable key={url} onPress={() => { setExistingUrls((urls) => urls.filter((item) => item !== url)); markDirty(true); }}><Image source={{ uri: url }} style={styles.photo} /><Text style={styles.remove}>remover</Text></Pressable>)}{selectedImages.map((image) => <Pressable key={image.uri} onPress={() => { setSelectedImages((images) => images.filter((item) => item.uri !== image.uri)); markDirty(true); }}><Image source={{ uri: image.uri }} style={styles.photo} /><Text style={styles.remove}>remover</Text></Pressable>)}</ScrollView>
        <View style={styles.photoActions}><SecondaryButton label="Abrir galeria" onPress={() => choose('gallery')} disabled={selectedImages.length + existingUrls.length >= 6} /><SecondaryButton label="Usar câmera" onPress={() => choose('camera')} disabled={selectedImages.length + existingUrls.length >= 6} /></View>
        <PrimaryButton label="Próximo" onPress={nextStep} />
        </> : <>
          <View style={styles.coverPreviewWrap}><View style={[styles.coverPreviewBack, { backgroundColor: coverColor }]} /><View style={[styles.coverPreview, { backgroundColor: coverColor }]}><View style={styles.previewSpine} /><View style={styles.previewTab} />{[...coverStickers].sort((a, b) => a.z - b.z).map((sticker) => <DraggableSticker key={sticker.id} sticker={sticker} selected={selectedStickerId === sticker.id} onSelect={() => setSelectedStickerId(sticker.id)} onMove={(x, y) => moveSticker(sticker.id, x, y)} />)}</View><Text style={styles.previewTitle}>{title || 'Minha memória'}</Text><Text style={styles.dragHint}>Arraste os PNGs e emojis para organizar a capa.</Text></View>
          {selectedStickerId ? <View style={styles.layerActions}><SecondaryButton label="Para trás" onPress={() => changeLayer(-1)} /><SecondaryButton label="Para frente" onPress={() => changeLayer(1)} /><SecondaryButton label="Remover PNG" onPress={removeSticker} /></View> : null}
          <View><Text style={styles.label}>Cor da capa</Text><View style={styles.colorWheel}>{COVER_COLORS.map((color) => <Pressable key={color} onPress={() => { setCoverColor(color); markDirty(true); }} style={[styles.colorChoice, { backgroundColor: color }, coverColor === color && styles.colorSelected]} accessibilityLabel={`Escolher cor ${color}`} />)}</View></View>
          <View><Text style={styles.label}>Emojis adesivos</Text><Text style={styles.customHint}>Toque para adicionar ou remover. Depois arraste na capa.</Text><View style={styles.emojiChoices}>{COVER_EMOJIS.map((emoji) => { const selected = coverStickers.some((item) => item.kind === 'emoji' && item.url === emoji); return <Pressable key={emoji} disabled={!selected && coverStickers.length >= 10} onPress={() => toggleEmoji(emoji)} style={[styles.emojiChoice, selected && styles.emojiSelected]}><Text style={styles.emojiChoiceText}>{emoji}</Text></Pressable>; })}<Pressable disabled={coverStickers.length >= 10} onPress={() => setEmojiPickerVisible(true)} style={styles.emojiChoice} accessibilityLabel="Escolher mais emojis"><Text style={styles.emojiChoiceText}>+</Text></Pressable></View></View>
          <Text style={styles.emojiCount}>{coverStickers.length}/10 adesivos usados.</Text>
          <EmojiPicker open={emojiPickerVisible} onClose={() => setEmojiPickerVisible(false)} allowMultipleSelections onEmojiSelected={({ emoji }) => toggleEmoji(emoji)} />
          <View style={styles.finalActions}><SecondaryButton label="Voltar aos detalhes" onPress={() => setStep(1)} /><PrimaryButton label={memoryId ? 'Salvar alterações' : 'Postar memória'} onPress={save} loading={saving} /></View>
        </>}
        {savingStep ? <Text style={styles.savingStep}>{savingStep}</Text> : null}
        {dirty ? <Text style={styles.unsaved}>Há alterações ainda não salvas.</Text> : null}
      </PaperCard>
    </ScrapbookScreen>
  );
}

export function CreateMemoryScreen({ route }: { route: { params?: { placeId?: string } } }) { return <MemoryEditor initialPlaceId={route.params?.placeId} />; }
export function EditMemoryScreen({ route }: { route: { params: { memoryId: string } } }) { return <MemoryEditor memoryId={route.params.memoryId} />; }

const styles = StyleSheet.create({ form: { gap: spacing.lg }, fieldWrap: { gap: 6 }, label: { color: colors.ink, fontSize: 14, fontWeight: '700', marginBottom: 6 }, dateButton: { minHeight: 48, borderWidth: 1, borderColor: colors.line, borderRadius: 8, backgroundColor: colors.paperLight, justifyContent: 'center', paddingHorizontal: 14 }, dateButtonText: { color: colors.ink, fontSize: 16 }, suggestion: { padding: 10, backgroundColor: '#E4EAD9', borderRadius: 7 }, suggestionText: { color: '#263D2A', fontWeight: '700' }, photos: { gap: spacing.md }, photo: { width: 116, height: 100, borderWidth: 5, borderColor: colors.white }, remove: { color: colors.danger, fontSize: 11, textAlign: 'center', marginTop: 4 }, photoActions: { gap: spacing.sm }, savingStep: { color: colors.moss, fontSize: 12, textAlign: 'center' }, unsaved: { color: colors.terracotta, fontSize: 12, textAlign: 'center' }, coverPreviewWrap: { alignItems: 'center', gap: 8 }, coverPreviewBack: { position: 'absolute', top: 4, width: 208, height: 250, borderRadius: 13, opacity: .45, transform: [{ rotate: '4deg' }] }, coverPreview: { width: 208, height: 250, borderRadius: 13, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(40,40,35,.16)' }, previewSpine: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 16, backgroundColor: 'rgba(255,255,255,.2)' }, previewTab: { position: 'absolute', top: 0, right: 24, width: 80, height: 20, backgroundColor: 'rgba(255,255,255,.24)', borderBottomLeftRadius: 10, borderBottomRightRadius: 10 }, draggableSticker: { position: 'absolute', width: 54, height: 54, alignItems: 'center', justifyContent: 'center', transform: [{ translateX: -27 }, { translateY: -27 }] }, selectedSticker: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.ink, borderRadius: 8 }, previewEmoji: { fontSize: 32 }, previewImage: { width: 52, height: 52, resizeMode: 'contain' }, previewTitle: { color: colors.ink, fontWeight: '800', fontSize: 17 }, dragHint: { color: colors.inkSoft, fontSize: 11 }, layerActions: { gap: 6 }, colorWheel: { width: 210, alignSelf: 'center', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, padding: 12, borderRadius: 105, backgroundColor: colors.paperDark }, colorChoice: { width: 42, height: 42, borderRadius: 21, borderWidth: 2, borderColor: colors.white }, colorSelected: { borderWidth: 4, borderColor: colors.ink }, emojiChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, emojiChoice: { width: 46, height: 46, borderRadius: 12, backgroundColor: colors.paperDark, alignItems: 'center', justifyContent: 'center' }, emojiSelected: { borderWidth: 2, borderColor: colors.moss, backgroundColor: colors.sage }, emojiChoiceText: { fontSize: 25 }, emojiCount: { color: colors.inkSoft, fontSize: 12 }, modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,.35)' }, emojiModal: { maxHeight: '70%', gap: spacing.md, padding: spacing.lg, borderTopLeftRadius: 18, borderTopRightRadius: 18, backgroundColor: colors.paper }, modalTitle: { color: colors.ink, fontSize: 20, fontWeight: '800' }, customHint: { color: colors.inkSoft, fontSize: 12, marginBottom: 8 }, finalActions: { gap: spacing.sm } });
