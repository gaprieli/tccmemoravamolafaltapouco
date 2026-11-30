import React, { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FormField, MemoryCover, ScrapbookScreen } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useProfileConnections } from '../../hooks/useProfileConnections';
import { useUserMemories } from '../../hooks/useUserMemories';
import { colors, spacing, typography } from '../../theme/palette';
import type { TravelerStackParamList } from '../../types';
import { formatDate, initials } from '../../utils/format';
import { normalizeSearchText } from '../../utils/search';
import Svg, { Circle, Path } from 'react-native-svg';

export function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<TravelerStackParamList>>(); const { account } = useAuth();
  const [search, setSearch] = useState(''); const [connections, setConnections] = useState<'followers' | 'following' | null>(null);
  const { memories } = useUserMemories(account?.uid);
  const { followers, following, followerCount, followingCount } = useProfileConnections(account?.uid);
  const filtered = memories.filter((memory) => { const term = normalizeSearchText(search); return !term || normalizeSearchText(`${memory.title} ${memory.travelDate} ${formatDate(memory.travelDate)}`).includes(term); });
  if (!account) return null;
  return (
    <ScrapbookScreen normalScroll>
      <View style={styles.topBar}><View><Text style={styles.username}>@{account.username}</Text><Text style={styles.profileLabel}>perfil</Text></View><Pressable onPress={() => navigation.navigate('Settings')} style={styles.iconButton} accessibilityLabel="Abrir configurações"><Svg width={23} height={23} viewBox="0 0 24 24"><Circle cx="12" cy="12" r="3" fill="none" stroke={colors.mossDark} strokeWidth="2" /><Path d="M12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1" fill="none" stroke={colors.mossDark} strokeWidth="2" strokeLinecap="round" /></Svg></Pressable></View>
      <View style={styles.profileHeader}>
        {account.photoUrl ? <Image source={{ uri: account.photoUrl }} style={styles.photo} /> : <View style={styles.fallback}><Text style={styles.initials}>{initials(account.name)}</Text></View>}
        <View style={{ flexDirection: 'row', gap: 20 }}><View style={styles.memoryStat}><Text style={styles.statNumber}>{memories.length}</Text><Text style={styles.statLabel}>memórias</Text></View><Pressable style={styles.memoryStat} onPress={() => setConnections('followers')} accessibilityRole="button"><Text style={styles.statNumber}>{followerCount}</Text><Text style={styles.statLabel}>seguidores</Text></Pressable><Pressable style={styles.memoryStat} onPress={() => setConnections('following')} accessibilityRole="button"><Text style={styles.statNumber}>{followingCount}</Text><Text style={styles.statLabel}>seguindo</Text></Pressable></View>
      </View>
      <View style={styles.about}><Text style={styles.name}>{account.name}</Text><Text style={styles.bio}>{account.bio || 'Sem bio por enquanto.'}</Text></View>
      <View style={styles.actions}><Pressable style={styles.actionButton} onPress={() => navigation.navigate('EditProfile')}><Text style={styles.actionText}>Editar perfil</Text></Pressable><Pressable style={styles.actionButton} onPress={() => navigation.navigate('Settings')}><Text style={styles.actionText}>Configurações</Text></Pressable></View>
      <View style={styles.divider} />
      <FormField label="Pesquisar memórias" value={search} onChangeText={setSearch} placeholder="Nome ou data" />
      <View style={styles.grid}>{filtered.map((memory) => <Pressable key={memory.id} style={styles.gridItem} onPress={() => navigation.navigate('MemoryDetails', { memoryId: memory.id })}><MemoryCover memory={memory} compact /><View style={styles.gridCaption}><Text style={styles.gridTitle} numberOfLines={1}>{memory.title}</Text><Text style={styles.gridDate}>{formatDate(memory.travelDate)}</Text></View></Pressable>)}</View>
      <Modal visible={connections !== null} transparent animationType="slide" onRequestClose={() => setConnections(null)}><View style={styles.modalBackdrop}><View style={styles.modalCard}><View style={styles.modalHeader}><Text style={styles.modalTitle}>{connections === 'followers' ? 'Seguidores' : 'Seguindo'}</Text><Pressable onPress={() => setConnections(null)} accessibilityLabel="Fechar lista"><Text style={styles.closeButton}>Fechar</Text></Pressable></View>{(connections === 'followers' ? followers : following).length ? (connections === 'followers' ? followers : following).map((profile) => <Pressable key={profile.uid} style={styles.connectionItem} onPress={() => { setConnections(null); navigation.navigate('PublicProfile', { userId: profile.uid }); }}><Image source={profile.photoUrl ? { uri: profile.photoUrl } : require('../../../assets/icon.png')} style={styles.connectionPhoto} /><View><Text style={styles.connectionName}>{profile.name}</Text><Text style={styles.connectionUsername}>@{profile.username}</Text></View></Pressable>) : <Text style={styles.emptyText}>{connections === 'followers' ? 'Você ainda não tem seguidores.' : 'Você ainda não segue ninguém.'}</Text>}</View></View></Modal>
    </ScrapbookScreen>
  );
}
const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.line },
  username: { color: colors.ink, fontFamily: typography.editorial, fontSize: 24, fontWeight: '800' },
  profileLabel: { color: colors.inkSoft, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1.4 },
  iconButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 21, backgroundColor: colors.paperLight },
  profileHeader: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 34 },
  photo: { width: 104, height: 104, borderRadius: 52, borderWidth: 3, borderColor: colors.moss },
  fallback: { width: 104, height: 104, borderRadius: 52, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.moss },
  initials: { color: colors.mossDark, fontSize: 30, fontWeight: '800' },
  memoryStat: { alignItems: 'center' },
  statNumber: { color: colors.ink, fontSize: 24, fontWeight: '800' },
  statLabel: { color: colors.inkSoft, fontSize: 13 },
  about: { gap: 4 },
  name: { color: colors.ink, fontWeight: '800', fontSize: 16 },
  bio: { color: colors.ink, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: 8 },
  actionButton: { flex: 1, minHeight: 38, borderRadius: 8, backgroundColor: colors.paperDark, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  actionText: { color: colors.ink, fontWeight: '700', fontSize: 13 },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: 2 },
  followingTitle: { color: colors.ink, fontFamily: typography.editorial, fontSize: 22, fontWeight: '700', marginVertical: spacing.sm },
  followingList: { gap: 8 },
  followingItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, backgroundColor: colors.paperLight, borderWidth: 1, borderColor: colors.line },
  followingPhoto: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.sage },
  followingName: { color: colors.ink, fontWeight: '700', fontSize: 15 },
  followingUsername: { color: colors.inkSoft, marginTop: 2 },
  emptyText: { color: colors.inkSoft, marginBottom: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  gridItem: { width: '48.7%', padding: 5 },
  gridCaption: { padding: 7 },
  gridTitle: { color: colors.ink, fontWeight: '700', fontSize: 13 },
  gridDate: { color: colors.inkSoft, fontSize: 10, marginTop: 2 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(30, 35, 25, 0.45)', justifyContent: 'flex-end' },
  modalCard: { maxHeight: '75%', backgroundColor: colors.paper, borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: spacing.md, gap: 8 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: colors.line },
  modalTitle: { color: colors.ink, fontFamily: typography.editorial, fontSize: 24, fontWeight: '800' },
  closeButton: { color: colors.mossDark, fontWeight: '700' },
  connectionItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, backgroundColor: colors.paperLight, borderWidth: 1, borderColor: colors.line },
  connectionPhoto: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.sage },
  connectionName: { color: colors.ink, fontWeight: '700', fontSize: 15 },
  connectionUsername: { color: colors.inkSoft, marginTop: 2 }
});
