import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, StyleSheet, Text } from 'react-native';
import { ConfirmationModal, JournalHeader, PaperCard, PrimaryButton, ScrapbookScreen, SecondaryButton } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { deleteCurrentAuthAccount, logout } from '../../services/authService';
import { deleteOwnedMemories } from '../../services/userService';
import { colors } from '../../theme/palette';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';

export function SettingsScreen() {
  const { account } = useAuth(); const [confirmDelete, setConfirmDelete] = useState(false); const [loading, setLoading] = useState(false);
  const [largeText, setLargeText] = useState(false); const [highContrast, setHighContrast] = useState(false);
  useEffect(() => { AsyncStorage.multiGet(['memora-large-text', 'memora-high-contrast']).then((items) => { setLargeText(items[0][1] === '1'); setHighContrast(items[1][1] === '1'); }); }, []);
  const setPreference = async (key: string, value: boolean, setter: (value: boolean) => void) => { setter(value); await AsyncStorage.setItem(key, value ? '1' : '0'); };
  const removeAccount = async () => {
    if (!account || account.role === 'admin') return;
    setLoading(true);
    try { if (account.role === 'user') await deleteOwnedMemories(account.uid); await deleteCurrentAuthAccount(account.role); }
    catch (error) { Alert.alert('Não foi possível excluir', friendlyFirebaseError(error)); }
    finally { setLoading(false); setConfirmDelete(false); }
  };
  return (
    <ScrapbookScreen>
      <JournalHeader eyebrow="Preferências" title="Configurações" subtitle="Controle sua sessão e os dados guardados no Memora." />
      <PaperCard style={styles.card}><Text style={styles.title}>Acessibilidade</Text><Text style={styles.text}>Preferências iniciais. O alto contraste e o tamanho de fonte serão aplicados progressivamente às telas do aplicativo.</Text><SecondaryButton label={largeText ? 'Desativar texto ampliado' : 'Aumentar tamanho da letra'} onPress={() => setPreference('memora-large-text', !largeText, setLargeText)} /><SecondaryButton label={highContrast ? 'Desativar alto contraste' : 'Ativar alto contraste'} onPress={() => setPreference('memora-high-contrast', !highContrast, setHighContrast)} /></PaperCard>
      <PaperCard style={styles.card}><Text style={styles.title}>Sessão</Text><Text style={styles.text}>Encerre o acesso neste aparelho sem apagar suas memórias.</Text><PrimaryButton label="Sair da conta" onPress={() => logout().catch(() => Alert.alert('Erro', 'Não foi possível sair.'))} /></PaperCard>
      {account?.role !== 'admin' ? <PaperCard style={styles.card}><Text style={[styles.title, { color: colors.danger }]}>Excluir conta</Text><Text style={styles.text}>Esta ação remove seu perfil e, no caso de viajante, as memórias cadastradas. Ela não pode ser desfeita.</Text><SecondaryButton label="Excluir minha conta" onPress={() => setConfirmDelete(true)} loading={loading} /></PaperCard> : null}
      <ConfirmationModal visible={confirmDelete} title="Excluir a conta definitivamente?" message="Seu perfil e seus dados pessoais serão removidos. Para confirmar, toque em Excluir conta." confirmLabel="Excluir conta" destructive onCancel={() => setConfirmDelete(false)} onConfirm={removeAccount} />
    </ScrapbookScreen>
  );
}
const styles = StyleSheet.create({ card: { gap: 14 }, title: { color: colors.ink, fontSize: 20, fontWeight: '700' }, text: { color: colors.inkSoft, lineHeight: 21 } });
