import React from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { JournalHeader, PaperCard, PrimaryButton, ScrapbookScreen } from '../../components';
import { colors } from '../../theme/palette';
import type { AuthStackParamList } from '../../types';
type Props = NativeStackScreenProps<AuthStackParamList, 'EmailSent'>;
export function EmailSentScreen({ route, navigation }: Props) {
  return <ScrapbookScreen contentStyle={styles.content}>
    <JournalHeader eyebrow="Quase lá" title="Confira seu e-mail" subtitle="Enviamos um link de confirmação para o endereço informado." />
    <PaperCard style={styles.card}>
      <Text style={styles.icon}>✉</Text>
      <Text style={styles.message}>Enviamos uma mensagem para:</Text>
      <Text style={styles.email}>{route.params.email}</Text>
      <Text style={styles.message}>Abra o e-mail, toque no link de confirmação e depois volte ao Memora para entrar na sua conta.</Text>
      <PrimaryButton label="Já confirmei — ir para login" onPress={() => navigation.navigate('Login', { email: route.params.email, emailConfirmed: true })} />
    </PaperCard>
  </ScrapbookScreen>;
}
const styles = StyleSheet.create({ content: { flexGrow: 1, justifyContent: 'center' }, card: { gap: 18 }, icon: { fontSize: 48, textAlign: 'center', color: colors.mossDark }, message: { color: colors.ink, fontSize: 16, lineHeight: 24, textAlign: 'center' }, email: { color: colors.mossDark, fontSize: 17, fontWeight: '900', textAlign: 'center' } });
