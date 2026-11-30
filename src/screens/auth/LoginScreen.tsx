import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FormField, JournalHeader, PaperCard, PrimaryButton, ScrapbookScreen, SecondaryButton, TapeDecoration } from '../../components';
import { login } from '../../services/authService';
import { colors } from '../../theme/palette';
import type { AuthStackParamList } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation, route }: Props) {
  const [identifier, setIdentifier] = useState(route.params?.email ?? '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const submit = async () => {
    if (!identifier.trim() || !password) return Alert.alert('Confira os dados', 'Informe seu e-mail ou @ e sua senha.');
    setLoading(true);
    try { await login(identifier, password); }
    catch (error) { Alert.alert('Não foi possível entrar', friendlyFirebaseError(error)); }
    finally { setLoading(false); }
  };

  return (
    <ScrapbookScreen keyboard contentStyle={styles.content}>
      <JournalHeader eyebrow="Seu diário de viagem" title="Bem-vindo ao Memora" subtitle="Entre para revisitar lugares, sentimentos e histórias que merecem ficar." />
      {route.params?.emailConfirmed ? <PaperCard style={styles.confirmed}><Text style={styles.confirmedTitle}>Conta criada com sucesso!</Text><Text style={styles.confirmedText}>Seu e-mail foi confirmado. Agora entre com seu e-mail ou @ e sua senha.</Text></PaperCard> : null}
      <PaperCard style={styles.card} rotation={-1}>
        <TapeDecoration color={colors.terracotta} />
        <FormField label="E-mail ou @" value={identifier} onChangeText={setIdentifier} autoCapitalize="none" autoCorrect={false} placeholder="email@exemplo.com ou @usuario" />
        <FormField label="Senha" value={password} onChangeText={setPassword} secureTextEntry={!showPassword} autoComplete="current-password" />
        <Pressable onPress={() => setShowPassword((value) => !value)} accessibilityRole="button"><Text style={styles.registerText}>{showPassword ? 'Ocultar senha' : 'Mostrar senha'}</Text></Pressable>
        <PrimaryButton label="Entrar no meu diário" onPress={submit} loading={loading} />
        <SecondaryButton label="Esqueci minha senha" onPress={() => navigation.navigate('ForgotPassword')} />
      </PaperCard>
      <View style={styles.register}>
        <Text style={styles.registerText}>Ainda não tem um diário?</Text>
        <SecondaryButton label="Criar uma conta" onPress={() => navigation.navigate('RegisterChoice')} />
      </View>
    </ScrapbookScreen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'center', flexGrow: 1 },
  card: { gap: 16 },
  register: { gap: 10 },
  confirmed: { gap: 6, borderColor: '#2F6B45', borderWidth: 1 },
  confirmedTitle: { color: '#174B2C', fontWeight: '900', fontSize: 17, textAlign: 'center' },
  confirmedText: { color: '#174B2C', textAlign: 'center', lineHeight: 21 },
  registerText: { color: colors.inkSoft, textAlign: 'center' },
});
