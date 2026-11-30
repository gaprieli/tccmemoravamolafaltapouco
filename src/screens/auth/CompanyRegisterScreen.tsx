import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FormField, JournalHeader, PaperCard, PostageStamp, PrimaryButton, ScrapbookScreen, SecondaryButton } from '../../components';
import { isEmailAvailable, registerCompany } from '../../services/authService';
import type { AuthStackParamList } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';
import { isValidCnpj, isValidEmail, onlyDigits } from '../../utils/validation';
import { isUsernameAvailable, normalizeUsername, usernameValidationError } from '../../services/usernameService';

type Props = NativeStackScreenProps<AuthStackParamList, 'CompanyRegister'>;

export function CompanyRegisterScreen({ navigation }: Props) {
  const [name, setName] = useState(''); const [cnpj, setCnpj] = useState('');
  const [username, setUsername] = useState(''); const [step, setStep] = useState<1 | 2>(1); const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [email, setEmail] = useState(''); const [phone, setPhone] = useState('');
  const [address, setAddress] = useState(''); const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState(''); const [showPassword, setShowPassword] = useState(false); const [showConfirm, setShowConfirm] = useState(false); const [loading, setLoading] = useState(false);
  const [emailChecking, setEmailChecking] = useState(false); const [emailAvailable, setEmailAvailable] = useState<boolean | null>(null);
  const credentialsValid = isValidEmail(email) && password.length >= 6 && password === confirm;
  const valid = useMemo(() => name.trim().length >= 2 && usernameAvailable === true && isValidCnpj(cnpj) && phone.trim().length >= 8 && address.trim().length >= 5, [name, usernameAvailable, cnpj, phone, address]);
  const usernameError = username ? usernameValidationError(username) : null;
  useEffect(() => { setUsernameAvailable(null); if (!username || usernameError) return; const timer = setTimeout(() => isUsernameAvailable(username).then(setUsernameAvailable).catch(() => setUsernameAvailable(null)), 350); return () => clearTimeout(timer); }, [username, usernameError]);

  const submit = async () => {
    if (!valid) return Alert.alert('Revise o cadastro', 'Preencha todos os dados, informe 14 dígitos do CNPJ e confirme a senha.');
    setLoading(true);
    try { await registerCompany({ name, username: normalizeUsername(username), cnpj: onlyDigits(cnpj), email, phone, address, password }); navigation.navigate('EmailSent', { email: email.trim().toLowerCase() }); }
    catch (error) { Alert.alert('Não foi possível criar a empresa', friendlyFirebaseError(error)); }
    finally { setLoading(false); }
  };
  const continueRegistration = async () => { if (!credentialsValid || emailChecking) return; setEmailChecking(true); try { const available = await isEmailAvailable(email); setEmailAvailable(available); if (available) setStep(2); } catch { Alert.alert('Não foi possível verificar', 'Confira sua conexão e tente novamente.'); } finally { setEmailChecking(false); } };

  return (
    <ScrapbookScreen keyboard>
      <JournalHeader eyebrow={`Etapa ${step} de 2`} title="Cadastro empresarial" subtitle={step === 1 ? 'Primeiro, defina o acesso da empresa.' : 'Agora crie a identidade pública da empresa.'} />
      <PostageStamp label="Publicação liberada" />
      <PaperCard style={styles.form}>
        {step === 1 ? <>
        <FormField label="E-mail *" value={email} onChangeText={(value) => { setEmail(value); setEmailAvailable(null); }} autoCapitalize="none" keyboardType="email-address" error={emailAvailable === false ? 'Este e-mail já está sendo usado.' : undefined} />
        <FormField label="Senha *" value={password} onChangeText={setPassword} secureTextEntry={!showPassword} />
        <Pressable onPress={() => setShowPassword((value) => !value)} accessibilityRole="button"><Text style={styles.toggle}>{showPassword ? 'Ocultar senha' : 'Mostrar senha'}</Text></Pressable>
        <FormField label="Confirmar senha *" value={confirm} onChangeText={setConfirm} secureTextEntry={!showConfirm} error={confirm && confirm !== password ? 'As senhas não coincidem.' : undefined} />
        <Pressable onPress={() => setShowConfirm((value) => !value)} accessibilityRole="button"><Text style={styles.toggle}>{showConfirm ? 'Ocultar confirmação' : 'Mostrar confirmação'}</Text></Pressable>
        <PrimaryButton label="Continuar" onPress={continueRegistration} loading={emailChecking} disabled={!credentialsValid} />
        <SecondaryButton label="Voltar" onPress={() => navigation.goBack()} />
        </> : <>
        <FormField label="Nome da empresa *" value={name} onChangeText={setName} />
        <FormField label="Nome de usuário *" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} placeholder="@suaempresa" error={usernameError ?? (usernameAvailable === false ? 'Esse nome de usuário já está sendo usado!' : undefined)} success={usernameAvailable === true ? 'Nome de usuário disponível!' : undefined} />
        <FormField label="CNPJ *" value={cnpj} onChangeText={setCnpj} keyboardType="number-pad" />
        <FormField label="Telefone *" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <FormField label="Endereço *" value={address} onChangeText={setAddress} multiline />
        <PrimaryButton label="Enviar cadastro" onPress={submit} loading={loading} disabled={!valid} />
        <SecondaryButton label="Voltar à etapa anterior" onPress={() => setStep(1)} disabled={loading} />
        </>}
      </PaperCard>
    </ScrapbookScreen>
  );
}

const styles = StyleSheet.create({ form: { gap: 15 }, toggle: { color: '#263D2A', textAlign: 'right', fontWeight: '700', paddingVertical: 4 } });
