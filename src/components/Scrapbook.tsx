import React from 'react';
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View, type ImageStyle, type StyleProp, type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, shadows, spacing, typography } from '../theme/palette';
import type { Memory, Place } from '../types';
import { formatDate } from '../utils/format';

interface ScreenProps extends React.PropsWithChildren {
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  keyboard?: boolean;
  normalScroll?: boolean;
}

export function ScrapbookScreen({ children, scroll = true, contentStyle, keyboard = false, normalScroll = false }: ScreenProps) {
  const content = scroll ? (
    <ScrollView contentContainerStyle={[styles.screenContent, contentStyle]} keyboardShouldPersistTaps="handled" decelerationRate={normalScroll ? "normal" : undefined} disableIntervalMomentum={false} bounces overScrollMode="auto">
      {children}
    </ScrollView>
  ) : <View style={[styles.screenContent, styles.flex, contentStyle]}>{children}</View>;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View pointerEvents="none" style={styles.paperDots}><Text style={styles.paperDotsText}>· · · · · · ·</Text></View>
      {keyboard ? (
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          {content}
        </KeyboardAvoidingView>
      ) : content}
    </SafeAreaView>
  );
}

export function PaperCard({ children, style, rotation = 0 }: React.PropsWithChildren<{ style?: StyleProp<ViewStyle>; rotation?: number }>) {
  return <View style={[styles.paperCard, { transform: [{ rotate: `${rotation}deg` }] }, style]}>{children}</View>;
}

export function TapeDecoration({ color = colors.mustard }: { color?: string }) {
  return <View pointerEvents="none" accessibilityElementsHidden style={[styles.tape, { backgroundColor: color }]} />;
}

export function PostageStamp({ label }: { label: string }) {
  return <View style={styles.postage}><Text style={styles.postageText}>{label.toUpperCase()}</Text></View>;
}

export function TravelStamp({ label, color = colors.wine }: { label: string; color?: string }) {
  return <View style={[styles.travelStamp, { borderColor: color }]}><Text style={[styles.travelStampText, { color }]}>{label}</Text></View>;
}

export function JournalHeader({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <View style={styles.header}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.headerTitle}>{title}</Text>
      {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
      <View style={styles.dottedLine} />
    </View>
  );
}

export function PolaroidCard({ uri, caption, rotation = -1, imageStyle }: {
  uri?: string; caption: string; rotation?: number; imageStyle?: StyleProp<ImageStyle>;
}) {
  return (
    <View style={[styles.polaroid, { transform: [{ rotate: `${rotation}deg` }] }]}>
      {uri ? <Image source={{ uri }} style={[styles.polaroidImage, imageStyle]} /> : (
        <View style={[styles.polaroidImage, styles.photoPlaceholder]}><Text style={styles.photoPlaceholderText}>✦</Text></View>
      )}
      <Text style={styles.polaroidCaption} numberOfLines={2}>{caption}</Text>
    </View>
  );
}

export function PlaceCard({ place, onPress }: { place: Place; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Ver ${place.name}`} style={({ pressed }) => [styles.cardPress, pressed && styles.pressed]}>
      <PaperCard style={styles.placeCard}>
        <TapeDecoration color={colors.sage} />
        <PolaroidCard uri={place.photoUrl} caption={[place.city, place.state, place.country].filter(Boolean).join(' · ')} rotation={1} />
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle}>{place.name}</Text>
          <Text style={styles.cardText} numberOfLines={3}>{place.description}</Text>
        </View>
      </PaperCard>
    </Pressable>
  );
}

export function MemoryCard({ memory, onPress }: { memory: Memory; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Abrir memória ${memory.title}`} style={({ pressed }) => [styles.cardPress, pressed && styles.pressed]}>
      <PaperCard style={styles.memoryCard} rotation={memory.id.charCodeAt(0) % 2 ? 1 : -1}>
        <View style={styles.memoryPhoto}><PolaroidCard uri={memory.photoUrls[0]} caption={memory.placeName} rotation={0} /></View>
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle}>{memory.title}</Text>
          <Text style={styles.cardMeta}>{formatDate(memory.travelDate)}</Text>
          <Text style={styles.cardText} numberOfLines={3}>{memory.story}</Text>
          <TravelStamp label={memory.mood || 'Memória'} color={colors.terracotta} />
        </View>
      </PaperCard>
    </Pressable>
  );
}

export function MemoryCover({ memory, compact = false }: { memory: Memory; compact?: boolean }) {
  const stickers = [...(memory.coverStickers ?? [])].sort((a, b) => a.z - b.z);
  return <View style={[styles.coverWrap, compact && styles.coverWrapCompact]}>
    <View style={[styles.coverPages, { backgroundColor: memory.coverColor || colors.sage }]} />
    <View style={[styles.memoryCover, { backgroundColor: memory.coverColor || colors.sage }]}>
      <View style={styles.coverSpine} /><View style={styles.coverTab} />
      {stickers.slice(0, 10).map((item) => <View key={item.id} style={[styles.coverSticker, { left: `${item.x * 100}%`, top: `${item.y * 100}%`, zIndex: item.z, backgroundColor: 'transparent', borderWidth: 0, transform: [{ translateX: -21 }, { translateY: -21 }] } as ViewStyle]}>{item.kind === 'emoji' ? <Text style={styles.coverEmoji}>{item.url}</Text> : <Image source={{ uri: item.url }} style={styles.coverStickerImage} />}</View>)}
    </View>
  </View>;
}

export function NotebookSection({ title, children }: React.PropsWithChildren<{ title: string }>) {
  return (
    <View style={styles.notebook}>
      <Text style={styles.notebookTitle}>{title}</Text>
      <View style={styles.notebookLine} />
      {children}
    </View>
  );
}

export function StarRating({ value, onChange, readonly = false }: { value: number; onChange?: (value: number) => void; readonly?: boolean }) {
  return (
    <View style={styles.stars} accessibilityRole="adjustable" accessibilityLabel={`Avaliação: ${value} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Pressable key={star} disabled={readonly} hitSlop={8} onPress={() => onChange?.(star)} accessibilityLabel={`${star} estrelas`}>
          <Text style={[styles.star, star <= value ? styles.starActive : null]}>{star <= value ? '★' : '☆'}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function EmptyScrapbook({ title, message, actionLabel, onAction }: {
  title: string; message: string; actionLabel?: string; onAction?: () => void;
}) {
  return (
    <PaperCard style={styles.emptyCard} rotation={-1}>
      <TapeDecoration />
      <Text style={styles.emptyIcon}>✈︎</Text>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
      {actionLabel && onAction ? <PrimaryButton label={actionLabel} onPress={onAction} /> : null}
    </PaperCard>
  );
}

export function LoadingScrapbook({ label = 'Organizando o álbum...' }: { label?: string }) {
  return <View style={styles.loading}><ActivityIndicator color={colors.moss} /><Text style={styles.loadingText}>{label}</Text></View>;
}

interface ButtonProps { label: string; onPress: () => void; loading?: boolean; disabled?: boolean; accessibilityLabel?: string; }

export function PrimaryButton({ label, onPress, loading = false, disabled = false, accessibilityLabel }: ButtonProps) {
  return (
    <Pressable onPress={onPress} disabled={disabled || loading} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed, (disabled || loading) && styles.disabled]}>
      {loading ? <ActivityIndicator color={colors.paperLight} /> : <Text style={styles.primaryButtonText}>{label}</Text>}
    </Pressable>
  );
}

export function SecondaryButton({ label, onPress, loading = false, disabled = false, accessibilityLabel }: ButtonProps) {
  return (
    <Pressable onPress={onPress} disabled={disabled || loading} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed, (disabled || loading) && styles.disabled]}>
      {loading ? <ActivityIndicator color={colors.moss} /> : <Text style={styles.secondaryButtonText}>{label}</Text>}
    </Pressable>
  );
}

interface FormFieldProps extends TextInputProps { label: string; error?: string; helper?: string; success?: string; }

export function FormField({ label, error, helper, success, multiline, style, ...props }: FormFieldProps) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput {...props} multiline={multiline} placeholderTextColor={colors.inkSoft}
        style={[styles.input, multiline && styles.textArea, error && styles.inputError, style]}
        accessibilityLabel={label} />
      {error ? <Text style={styles.errorText}>{error}</Text> : success ? <Text style={styles.successText}>{success}</Text> : helper ? <Text style={styles.helperText}>{helper}</Text> : null}
    </View>
  );
}

export function OptionChips({ label, options, value, onChange }: { label: string; options: readonly string[]; value: string; onChange: (value: string) => void }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.chips}>
        {options.map((option) => <Pressable key={option} onPress={() => onChange(option)} style={[styles.chip, value === option && styles.chipActive]}>
          <Text style={[styles.chipText, value === option && styles.chipTextActive]}>{option}</Text>
        </Pressable>)}
      </View>
    </View>
  );
}

export function ConfirmationModal({ visible, title, message, confirmLabel = 'Confirmar', destructive = false, onConfirm, onCancel }: {
  visible: boolean; title: string; message: string; confirmLabel?: string; destructive?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.modalOverlay}>
        <PaperCard style={styles.modalCard}>
          <Text style={styles.modalTitle}>{title}</Text>
          <Text style={styles.modalMessage}>{message}</Text>
          <View style={styles.modalActions}>
            <SecondaryButton label="Cancelar" onPress={onCancel} />
            <Pressable onPress={onConfirm} style={[styles.primaryButton, destructive && { backgroundColor: colors.danger }]}>
              <Text style={styles.primaryButtonText}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </PaperCard>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: colors.paper },
  screenContent: { padding: spacing.lg, paddingBottom: 110, gap: spacing.lg },
  paperDots: { position: 'absolute', top: 4, right: 12, opacity: 0.28 },
  paperDotsText: { color: colors.terracotta, fontSize: 22, letterSpacing: 5 },
  paperCard: { backgroundColor: colors.paperLight, borderColor: colors.line, borderWidth: 1, borderRadius: 6, padding: spacing.lg, ...shadows.paper },
  tape: { position: 'absolute', width: 74, height: 20, top: -10, left: '50%', marginLeft: -37, opacity: 0.62, transform: [{ rotate: '-2deg' }] },
  postage: { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.antiqueGold, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 4 },
  postageText: { color: colors.antiqueGold, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  travelStamp: { alignSelf: 'flex-start', borderWidth: 2, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, transform: [{ rotate: '-1deg' }] },
  travelStampText: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8 },
  header: { gap: spacing.sm, paddingTop: spacing.sm },
  eyebrow: { color: colors.terracotta, fontSize: 11, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1.8 },
  headerTitle: { color: colors.ink, fontSize: 32, lineHeight: 38, fontWeight: '700', fontFamily: typography.editorial },
  headerSubtitle: { color: colors.inkSoft, fontSize: 15, lineHeight: 22, maxWidth: 520 },
  dottedLine: { borderBottomWidth: 1, borderStyle: 'dashed', borderColor: colors.terracotta, marginTop: spacing.sm, opacity: 0.55 },
  polaroid: { backgroundColor: colors.white, padding: 8, paddingBottom: 12, borderWidth: 1, borderColor: '#E7DDCA', ...shadows.paper },
  polaroidImage: { width: '100%', height: 150, backgroundColor: colors.paperDark },
  polaroidCaption: { color: colors.ink, marginTop: 8, fontSize: 13, fontFamily: typography.handwritten, textAlign: 'center' },
  photoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  photoPlaceholderText: { color: colors.moss, fontSize: 36 },
  cardPress: { marginBottom: spacing.md },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
  placeCard: { gap: spacing.md },
  memoryCard: { gap: spacing.md },
  memoryPhoto: { width: '100%', alignSelf: 'center' },
  coverWrap: { width: '100%', aspectRatio: 0.82, paddingTop: 5, paddingRight: 5 }, coverWrapCompact: { aspectRatio: 0.9 }, coverPages: { position: 'absolute', top: 0, left: 9, right: 0, bottom: 9, borderRadius: 10, opacity: 0.38, transform: [{ rotate: '3deg' }] }, memoryCover: { flex: 1, borderRadius: 9, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(70,60,45,.18)', ...shadows.paper }, coverSpine: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 12, backgroundColor: 'rgba(255,255,255,.18)', borderRightWidth: 1, borderRightColor: 'rgba(70,60,45,.12)' }, coverTab: { position: 'absolute', top: 0, right: 18, width: '38%', height: 16, borderBottomLeftRadius: 8, borderBottomRightRadius: 8, backgroundColor: 'rgba(255,255,255,.25)' }, coverSticker: { position: 'absolute', width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 8 }, coverEmoji: { fontSize: 27 }, coverStickerImage: { width: 44, height: 44, resizeMode: 'contain' },
  cardBody: { gap: spacing.sm },
  cardTitle: { color: colors.ink, fontSize: 22, fontFamily: typography.editorial, fontWeight: '700' },
  cardText: { color: colors.inkSoft, lineHeight: 20 },
  cardMeta: { color: colors.inkSoft, fontSize: 12, fontWeight: '600' },
  cardMetaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  notebook: { backgroundColor: colors.paperLight, padding: spacing.lg, borderLeftWidth: 4, borderLeftColor: colors.terracotta, gap: spacing.md, ...shadows.paper },
  notebookTitle: { color: colors.ink, fontSize: 19, fontFamily: typography.editorial, fontWeight: '700' },
  notebookLine: { height: 1, backgroundColor: colors.line },
  stars: { flexDirection: 'row', gap: spacing.sm, minHeight: 44, alignItems: 'center' },
  star: { fontSize: 31, color: colors.line },
  starActive: { color: colors.mustard },
  emptyCard: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl },
  emptyIcon: { fontSize: 44, color: colors.moss },
  emptyTitle: { color: colors.ink, fontSize: 22, fontFamily: typography.editorial, fontWeight: '700', textAlign: 'center' },
  emptyMessage: { color: colors.inkSoft, lineHeight: 21, textAlign: 'center' },
  loading: { padding: spacing.xl, alignItems: 'center', gap: spacing.md },
  loadingText: { color: colors.inkSoft },
  primaryButton: { minHeight: 50, borderRadius: 6, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, backgroundColor: colors.moss, alignItems: 'center', justifyContent: 'center', ...shadows.paper },
  primaryButtonText: { color: colors.paperLight, fontSize: 15, fontWeight: '800', letterSpacing: 0.3 },
  secondaryButton: { minHeight: 50, borderRadius: 6, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderWidth: 1, borderColor: colors.moss, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paperLight },
  secondaryButtonText: { color: colors.mossDark, fontSize: 15, fontWeight: '800' },
  disabled: { opacity: 0.5 },
  fieldWrap: { gap: 7 },
  fieldLabel: { color: colors.ink, fontSize: 13, fontWeight: '900', letterSpacing: 0.3 },
  input: { minHeight: 50, borderWidth: 1, borderColor: colors.line, borderRadius: 6, paddingHorizontal: 13, paddingVertical: 11, backgroundColor: colors.paperLight, color: colors.ink, fontSize: 15 },
  textArea: { minHeight: 120, textAlignVertical: 'top' },
  inputError: { borderColor: colors.danger },
  errorText: { color: colors.danger, fontSize: 12 },
  successText: { color: colors.success, fontSize: 12, fontWeight: '700' },
  helperText: { color: colors.inkSoft, fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: 40, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paperLight, borderRadius: 999, paddingHorizontal: 13, alignItems: 'center', justifyContent: 'center' },
  chipActive: { backgroundColor: colors.moss, borderColor: colors.moss },
  chipText: { color: colors.inkSoft, fontWeight: '600' },
  chipTextActive: { color: colors.paperLight },
  modalOverlay: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  modalCard: { width: '100%', maxWidth: 440, gap: spacing.lg },
  modalTitle: { color: colors.ink, fontSize: 22, fontFamily: typography.editorial, fontWeight: '700' },
  modalMessage: { color: colors.inkSoft, lineHeight: 21 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.md },
  geoField: { minHeight: 52, borderWidth: 1, borderColor: colors.line, borderRadius: 7, padding: 11, backgroundColor: colors.paperLight, gap: 3 }, geoDisabled: { opacity: .45 }, geoLabel: { color: colors.inkSoft, fontSize: 12, fontWeight: '800' }, geoValue: { color: colors.ink, fontSize: 15 }, geoModal: { flex: 1, padding: 18, backgroundColor: colors.paper }, geoHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }, geoTitle: { color: colors.ink, fontSize: 20, fontWeight: '800' }, geoClose: { color: colors.mossDark, fontWeight: '800' }, geoSearch: { minHeight: 48, borderWidth: 1, borderColor: colors.line, borderRadius: 8, paddingHorizontal: 12, marginBottom: 12, color: colors.ink }, geoOption: { minHeight: 48, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 8 }, geoOptionText: { color: colors.ink, fontSize: 15 }, geoError: { color: colors.danger, padding: 12 },
});

// Seletor geográfico em cascata. O catálogo é carregado da API CountriesNow para cobrir países, subdivisões e cidades.
export function GeographicSelector({ country, state, city, onCountry, onState, onCity }: {
  country: string; state: string; city: string;
  onCountry: (value: string) => void; onState: (value: string) => void; onCity: (value: string) => void;
}) {
  const [field, setField] = React.useState<'country' | 'state' | 'city' | null>(null);
  const [options, setOptions] = React.useState<string[]>([]); const [search, setSearch] = React.useState(''); const [busy, setBusy] = React.useState(false); const [error, setError] = React.useState('');
  const load = async (target: 'country' | 'state' | 'city') => {
    setField(target); setSearch(''); setError(''); setBusy(true); setOptions([]);
    try {
      let response: Response;
      if (target === 'country') response = await fetch('https://countriesnow.space/api/v0.1/countries');
      else if (target === 'state') response = await fetch('https://countriesnow.space/api/v0.1/countries/states', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ country }) });
      else response = await fetch(state ? 'https://countriesnow.space/api/v0.1/countries/state/cities' : 'https://countriesnow.space/api/v0.1/countries/cities', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(state ? { country, state } : { country }) });
      if (!response.ok) throw new Error('Não foi possível carregar as opções. Verifique sua conexão.');
      const payload = await response.json(); const data = payload.data;
      const values = target === 'country' ? (data ?? []).map((item: any) => item.country) : target === 'state' ? (data?.states ?? []).map((item: any) => item.name) : (data ?? []);
      setOptions(values.filter((item: unknown): item is string => typeof item === 'string').sort((a: string, b: string) => a.localeCompare(b)));
      if (!values.length) setError('Nenhuma opção encontrada para esta seleção.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Erro ao carregar opções.'); }
    finally { setBusy(false); }
  };
  const choose = (value: string) => { if (field === 'country') { onCountry(value); onState(''); onCity(''); } else if (field === 'state') { onState(value); onCity(''); } else onCity(value); setField(null); };
  const selected = (label: string, value: string, disabled: boolean, target: 'country' | 'state' | 'city') => <Pressable disabled={disabled} onPress={() => load(target)} accessibilityRole="button" style={[styles.geoField, disabled && styles.geoDisabled]}><Text style={styles.geoLabel}>{label}</Text><Text style={styles.geoValue}>{value || (disabled ? 'Selecione a opção anterior' : 'Selecionar')}</Text></Pressable>;
  return <View style={{ gap: 10 }}>{selected('País *', country, false, 'country')}{selected('Estado / província *', state, !country, 'state')}{selected('Cidade *', city, !country, 'city')}<Modal visible={Boolean(field)} animationType="slide" onRequestClose={() => setField(null)}><SafeAreaView style={styles.geoModal}><View style={styles.geoHeader}><Text style={styles.geoTitle}>{field === 'country' ? 'Escolha o país' : field === 'state' ? 'Escolha o estado / província' : 'Escolha a cidade'}</Text><Pressable onPress={() => setField(null)}><Text style={styles.geoClose}>Fechar</Text></Pressable></View><TextInput value={search} onChangeText={setSearch} placeholder="Buscar..." style={styles.geoSearch} />{busy ? <ActivityIndicator size="large" color={colors.moss} /> : error ? <Text style={styles.geoError}>{error}</Text> : <ScrollView keyboardShouldPersistTaps="handled">{options.filter((item) => item.toLocaleLowerCase().includes(search.toLocaleLowerCase())).map((item) => <Pressable key={item} onPress={() => choose(item)} style={styles.geoOption}><Text style={styles.geoOptionText}>{item}</Text></Pressable>)}</ScrollView>}</SafeAreaView></Modal></View>;
}
