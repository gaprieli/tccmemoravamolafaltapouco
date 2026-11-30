import React, { useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FormField, JournalHeader, PaperCard, PrimaryButton, ScrapbookScreen, SecondaryButton } from '../../components';
import { requestPasswordReset } from '../../services/authService';
import type { AuthStackParamList } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';
import { isValidEmail } from '../../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>;

export function ForgotPasswordScreen({ navigation }: Props) {
  const [email, setEmail] = useState(''); const [loading, setLoading] = useState(false);
  const submit = async () => {
    if (!isValidEmail(email)) return Alert.alert('E-mail inválido', 'Digite o e-mail usado no cadastro.');
    setLoading(true);
    try {
      await requestPasswordReset(email);
      Alert.alert('Carta enviada', 'Confira sua caixa de entrada e o spam para redefinir a senha.', [{ text: 'Voltar', onPress: () => navigation.goBack() }]);
    } catch (error) { Alert.alert('Não foi possível enviar', friendlyFirebaseError(error)); }
    finally { setLoading(false); }
  };
  return (
    <ScrapbookScreen keyboard contentStyle={styles.content}>
      <JournalHeader eyebrow="Recuperar acesso" title="Vamos encontrar a chave do diário" subtitle="Enviaremos um link seguro para o e-mail cadastrado." />
      <PaperCard style={styles.card}>
        <FormField label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <PrimaryButton label="Enviar link" onPress={submit} loading={loading} />
        <SecondaryButton label="Voltar ao login" onPress={() => navigation.goBack()} />
      </PaperCard>
    </ScrapbookScreen>
  );
}
const styles = StyleSheet.create({ content: { justifyContent: 'center', flexGrow: 1 }, card: { gap: 15 } });
