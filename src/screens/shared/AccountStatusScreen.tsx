import React from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { JournalHeader, PaperCard, PrimaryButton, ScrapbookScreen, TravelStamp } from '../../components';
import { logout } from '../../services/authService';
import { colors } from '../../theme/palette';

export function AccountStatusScreen() {
  const leave = async () => {
    try { await logout(); } catch { Alert.alert('Erro', 'Não foi possível encerrar a sessão.'); }
  };
  return (
    <ScrapbookScreen contentStyle={styles.content}>
      <JournalHeader eyebrow="Acesso interrompido" title="Esta conta está bloqueada" subtitle="O conteúdo fica preservado, mas a conta não pode usar o aplicativo enquanto estiver bloqueada." />
      <PaperCard style={styles.card}>
        <TravelStamp label="Conta bloqueada" color={colors.danger} />
        <Text style={styles.text}>Entre em contato com a administração do Memora para solicitar uma revisão.</Text>
        <PrimaryButton label="Sair" onPress={leave} />
      </PaperCard>
    </ScrapbookScreen>
  );
}

export function AccountLoadErrorScreen({ message, onRetry }: { message: string; onRetry: () => Promise<void> }) {
  const leave = async () => {
    try { await logout(); } catch { Alert.alert('Erro', 'Não foi possível encerrar a sessão.'); }
  };
  return (
    <ScrapbookScreen contentStyle={styles.content}>
      <JournalHeader eyebrow="Perfil" title="Não foi possível abrir seu diário" subtitle={message} />
      <PaperCard style={styles.card}>
        <Text style={styles.text}>Confira se as regras do Firestore foram publicadas no projeto memora-28a28.</Text>
        <PrimaryButton label="Tentar novamente" onPress={onRetry} />
        <PrimaryButton label="Sair" onPress={leave} />
      </PaperCard>
    </ScrapbookScreen>
  );
}

const styles = StyleSheet.create({ content: { justifyContent: 'center', flexGrow: 1 }, card: { gap: 18 }, text: { color: colors.inkSoft, lineHeight: 21 } });
