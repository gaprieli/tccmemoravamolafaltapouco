import React from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { JournalHeader, PaperCard, PrimaryButton, ScrapbookScreen, SecondaryButton, TapeDecoration } from '../../components';
import { colors, typography } from '../../theme/palette';
import type { AuthStackParamList } from '../../types';

type Props = NativeStackScreenProps<AuthStackParamList, 'RegisterChoice'>;

export function RegisterChoiceScreen({ navigation }: Props) {
  return (
    <ScrapbookScreen>
      <JournalHeader eyebrow="Primeiro carimbo" title="Como você vai usar o Memora?" subtitle="Escolha o tipo de conta. Administradores são definidos somente pelo Firebase." />
      <PaperCard style={styles.card} rotation={-1}>
        <TapeDecoration color={colors.sage} />
        <Text style={styles.icon}>🧳</Text><Text style={styles.title}>Sou viajante</Text>
        <Text style={styles.text}>Quero registrar memórias, fotos, sentimentos e descobertas.</Text>
        <PrimaryButton label="Criar conta de viajante" onPress={() => navigation.navigate('TravelerRegister')} />
      </PaperCard>
      <PaperCard style={styles.card} rotation={1}>
        <Text style={styles.icon}>🏛️</Text><Text style={styles.title}>Represento uma empresa</Text>
        <Text style={styles.text}>Quero cadastrar lugares turísticos e acompanhar as memórias publicadas.</Text>
        <SecondaryButton label="Criar conta empresarial" onPress={() => navigation.navigate('CompanyRegister')} />
      </PaperCard>
    </ScrapbookScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 }, icon: { fontSize: 35 }, title: { color: colors.ink, fontFamily: typography.editorial, fontSize: 22, fontWeight: '700' }, text: { color: colors.inkSoft, lineHeight: 21 },
});
