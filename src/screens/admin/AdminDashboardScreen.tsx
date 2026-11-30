import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { EmptyScrapbook, JournalHeader, LoadingScrapbook, OptionChips, PaperCard, PostageStamp, ScrapbookScreen, SecondaryButton, TravelStamp } from '../../components';
import { setCompanyStatus, setUserBlocked, subscribeCompanies, subscribeUsers } from '../../services/adminService';
import { setMemoryModeration, subscribeAllMemories } from '../../services/memoryService';
import { addBlockedWord, countMemoryReports, removeBlockedWord, subscribeBlockedWords, type BlockedWord } from '../../services/moderationService';
import { logout } from '../../services/authService';
import { removePlace, setPlaceStatus, subscribeAllPlaces } from '../../services/placeService';
import { colors, spacing, typography } from '../../theme/palette';
import type { AdminStackParamList, Company, Memory, Place, UserProfile } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';

type Section = 'Visão geral' | 'Empresas' | 'Lugares' | 'Usuários' | 'Memórias' | 'Denúncias / análise' | 'Palavras bloqueadas';

export function AdminDashboardScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AdminStackParamList>>();
  const [section, setSection] = useState<Section>('Visão geral');
  const [users, setUsers] = useState<UserProfile[]>([]); const [companies, setCompanies] = useState<Company[]>([]);
  const [places, setPlaces] = useState<Place[]>([]); const [memories, setMemories] = useState<Memory[]>([]);
  const [words, setWords] = useState<BlockedWord[]>([]); const [newWord, setNewWord] = useState('');
  const [reportCounts, setReportCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const fail = (subscriptionError: Error) => { setError(friendlyFirebaseError(subscriptionError)); setLoading(false); };
    const done = () => { setLoading(false); setError(null); };
    const unsubscribers = [
      subscribeUsers((items) => { setUsers(items); done(); }, fail),
      subscribeCompanies((items) => { setCompanies(items); done(); }, fail),
      subscribeAllPlaces((items) => { setPlaces(items); done(); }, fail),
      subscribeAllMemories((items) => { setMemories(items); done(); items.forEach((memory) => countMemoryReports(memory.id).then((count) => setReportCounts((old) => ({ ...old, [memory.id]: count }))).catch(() => undefined)); }, fail),
      subscribeBlockedWords((items) => { setWords(items); done(); }, fail),
    ];
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, []);
  const run = async (action: () => Promise<void>) => { try { await action(); } catch (actionError) { Alert.alert('Ação não concluída', friendlyFirebaseError(actionError)); } };
  const activeUsers = users.filter((user) => user.role !== 'admin' && user.status === 'active').length;
  const blockedUsers = users.filter((user) => user.role !== 'admin' && user.status === 'blocked').length;
  const activeCompanies = companies.filter((company) => company.status === 'approved').length;
  const reviewMemories = memories.filter((memory) => memory.moderationStatus === 'pending_review' || (memory.reportCount ?? reportCounts[memory.id] ?? 0) >= 5).length;
  const reportTotal = memories.reduce((sum, memory) => sum + (memory.reportCount ?? reportCounts[memory.id] ?? 0), 0);
  const chartMax = Math.max(users.length, companies.length, places.length, memories.length, 1);
  const overview = <View style={styles.overview}>
    <View style={styles.statsGrid}>
      <PaperCard style={styles.stat}><Text style={styles.statValue}>{users.length}</Text><Text style={styles.statLabel}>Contas cadastradas</Text></PaperCard>
      <PaperCard style={styles.stat}><Text style={styles.statValue}>{activeUsers}</Text><Text style={styles.statLabel}>Usuários ativos</Text></PaperCard>
      <PaperCard style={styles.stat}><Text style={styles.statValue}>{activeCompanies}</Text><Text style={styles.statLabel}>Empresas aprovadas</Text></PaperCard>
      <PaperCard style={styles.stat}><Text style={styles.statValue}>{memories.length}</Text><Text style={styles.statLabel}>Memórias publicadas</Text></PaperCard>
      <PaperCard style={styles.stat}><Text style={styles.statValue}>{reviewMemories}</Text><Text style={styles.statLabel}>Memórias em análise</Text></PaperCard>
      <PaperCard style={styles.stat}><Text style={styles.statValue}>{reportTotal}</Text><Text style={styles.statLabel}>Denúncias recebidas</Text></PaperCard>
    </View>
    <PaperCard style={styles.item}>
      <Text style={styles.title}>Visão geral do Memora</Text>
      <Text style={styles.text}>Comparativo da quantidade de registros por área.</Text>
      {([['Contas', users.length], ['Empresas', companies.length], ['Lugares', places.length], ['Memórias', memories.length]] as [string, number][]).map(([label, value]) => <View key={label} style={styles.chartRow}><Text style={styles.chartLabel}>{label}</Text><View style={styles.barTrack}><View style={[styles.barFill, { width: `${Math.max(value ? 3 : 0, value / chartMax * 100)}%` }]} /></View><Text style={styles.chartValue}>{value}</Text></View>)}
      <Text style={styles.helper}>Contas bloqueadas: {blockedUsers} · Palavras bloqueadas: {words.length} · Lugares cadastrados: {places.length}</Text>
    </PaperCard>
    <PaperCard style={styles.item}><Text style={styles.title}>Atalhos de moderação</Text><SecondaryButton label={`Revisar denúncias (${reviewMemories})`} onPress={() => setSection('Denúncias / análise')} /><SecondaryButton label="Gerenciar palavras bloqueadas" onPress={() => setSection('Palavras bloqueadas')} /></PaperCard>
  </View>;
  const content = section === 'Empresas' ? companies.map((company) => <PaperCard key={company.uid} style={styles.item}><View style={styles.row}><View style={styles.flex}><Text style={styles.title}>{company.name}</Text><Text style={styles.text}>{company.cnpj} · {company.email}</Text></View><TravelStamp label={company.status} color={company.status === 'approved' ? colors.success : company.status === 'pending' ? colors.mustard : colors.danger} /></View><View style={styles.actions}><SecondaryButton label="Aprovar" onPress={() => run(() => setCompanyStatus(company.uid, 'approved'))} /><SecondaryButton label="Bloquear" onPress={() => run(() => setCompanyStatus(company.uid, 'blocked'))} /></View></PaperCard>)
    : section === 'Lugares' ? places.map((place) => <PaperCard key={place.id} style={styles.item}><View style={styles.row}><View style={styles.flex}><Text style={styles.title}>{place.name}</Text><Text style={styles.text}>{place.companyName} · {[place.city, place.state, place.country].filter(Boolean).join(' · ')}</Text></View><TravelStamp label={place.status} /></View><View style={styles.actions}><SecondaryButton label="Aprovar" onPress={() => run(() => setPlaceStatus(place.id, 'approved'))} /><SecondaryButton label="Bloquear" onPress={() => run(() => setPlaceStatus(place.id, 'blocked'))} /><SecondaryButton label="Editar" onPress={() => navigation.navigate('PlaceForm', { placeId: place.id })} /><SecondaryButton label="Remover" onPress={() => run(() => removePlace(place.id))} /></View></PaperCard>)
    : section === 'Usuários' ? users.filter((user) => user.role !== 'admin').map((user) => <PaperCard key={user.uid} style={styles.item}><View style={styles.row}><View style={styles.flex}><Text style={styles.title}>{user.name}</Text><Text style={styles.text}>{user.email} · {user.role}</Text></View><TravelStamp label={user.status} color={user.status === 'blocked' ? colors.danger : colors.success} /></View><SecondaryButton label={user.status === 'blocked' ? 'Desbloquear' : 'Bloquear'} onPress={() => run(() => setUserBlocked(user.uid, user.status !== 'blocked'))} /></PaperCard>)
    : memories.filter((memory) => section === 'Denúncias / análise' ? (memory.moderationStatus === 'pending_review' || (memory.reportCount ?? reportCounts[memory.id] ?? 0) >= 5) : true).map((memory) => <PaperCard key={memory.id} style={styles.item}><View style={styles.row}><View style={styles.flex}><Text style={styles.title}>{memory.title}</Text><Text style={styles.text}>{memory.authorName} · {memory.placeName}</Text><Text style={styles.text}>Denúncias: {memory.reportCount ?? reportCounts[memory.id] ?? 0} / 5</Text></View><PostageStamp label={memory.moderationStatus === 'pending_review' ? 'Em análise' : memory.moderationStatus} /></View><View style={styles.actions}><SecondaryButton label="Ver" onPress={() => navigation.navigate('MemoryDetails', { memoryId: memory.id })} /><SecondaryButton label={memory.moderationStatus === 'removed' ? 'Restaurar' : 'Remover da publicação'} onPress={() => run(() => setMemoryModeration(memory.id, memory.moderationStatus === 'removed' ? 'approved' : 'removed'))} /></View></PaperCard>);
  const wordContent = <PaperCard style={styles.item}><Text style={styles.title}>Palavras ofensivas e termos bloqueados</Text><Text style={styles.text}>Cadastre termos para sinalizar textos. A filtragem é aplicada no envio de novas memórias e comentários.</Text><View style={styles.wordRow}><TextInput value={newWord} onChangeText={setNewWord} placeholder="Adicionar palavra ou expressão" placeholderTextColor={colors.inkSoft} style={styles.wordInput} accessibilityLabel="Palavra para bloquear" /><SecondaryButton label="Adicionar" onPress={() => run(async () => { await addBlockedWord(newWord); setNewWord(''); })} /></View>{words.map((item) => <View key={item.id} style={styles.wordRow}><Text style={styles.text}>{item.word}</Text><SecondaryButton label="Remover" onPress={() => run(() => removeBlockedWord(item.id))} /></View>)}</PaperCard>;
  return <ScrapbookScreen contentStyle={{ paddingBottom: 48 }}>
    <View style={styles.headerRow}><View style={styles.headerFlex}><JournalHeader eyebrow="Moderação e gestão" title="Painel administrativo" subtitle="Indicadores e ferramentas de administração do Memora." /></View><Pressable onPress={() => Alert.alert('Sair da conta?', 'Você será desconectado do painel administrativo.', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Sair', style: 'destructive', onPress: () => run(logout) }])} style={styles.logout} accessibilityRole="button"><Text style={styles.logoutText}>Sair ↗</Text></Pressable></View>
    <OptionChips label="Área" options={['Visão geral', 'Empresas', 'Lugares', 'Usuários', 'Memórias', 'Denúncias / análise', 'Palavras bloqueadas']} value={section} onChange={(value) => setSection(value as Section)} />
    {loading ? <LoadingScrapbook /> : error ? <EmptyScrapbook title="Painel indisponível" message={error} /> : section === 'Visão geral' ? overview : section === 'Palavras bloqueadas' ? wordContent : content.length ? content : <EmptyScrapbook title="Nada por aqui" message="Não há registros nesta área." />}
  </ScrapbookScreen>;
}
const styles = StyleSheet.create({
  overview: { gap: spacing.md }, statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }, stat: { width: '48%', flexGrow: 1, gap: 4, padding: spacing.md }, statValue: { color: colors.ink, fontSize: 28, fontWeight: '900' }, statLabel: { color: colors.inkSoft, fontSize: 12, fontWeight: '700' },
  item: { gap: spacing.md }, row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }, flex: { flex: 1 }, title: { color: colors.ink, fontFamily: typography.editorial, fontSize: 19, fontWeight: '700' }, text: { color: colors.inkSoft, lineHeight: 20 }, actions: { gap: spacing.sm }, wordRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, wordInput: { flex: 1, minHeight: 48, borderWidth: 1, borderColor: colors.line, borderRadius: 8, paddingHorizontal: 10, color: colors.ink, backgroundColor: colors.paperLight },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 }, headerFlex: { flex: 1 }, logout: { marginTop: 12, backgroundColor: '#7A302D', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 8 }, logoutText: { color: '#FFFFFF', fontWeight: '800' }, chartRow: { flexDirection: 'row', alignItems: 'center', gap: 8 }, chartLabel: { width: 72, color: colors.ink, fontWeight: '700' }, barTrack: { flex: 1, height: 13, borderRadius: 8, backgroundColor: '#E0D6C5', overflow: 'hidden' }, barFill: { height: '100%', backgroundColor: '#3F5B36', borderRadius: 8 }, chartValue: { width: 28, color: colors.ink, textAlign: 'right', fontWeight: '800' }, helper: { color: colors.inkSoft, fontSize: 12, marginTop: 6 },
});
