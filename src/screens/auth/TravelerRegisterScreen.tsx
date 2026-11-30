import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FormField, JournalHeader, PaperCard, PrimaryButton, ScrapbookScreen, SecondaryButton } from '../../components';
import { isEmailAvailable, registerTraveler } from '../../services/authService';
import { selectImages, uploadImage, type SelectedImage } from '../../services/uploadService';
import { colors } from '../../theme/palette';
import type { AuthStackParamList } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';
import { isValidDate, isValidEmail } from '../../utils/validation';
import { isUsernameAvailable, normalizeUsername, usernameValidationError } from '../../services/usernameService';

type Props = NativeStackScreenProps<AuthStackParamList, 'TravelerRegister'>;

export function TravelerRegisterScreen({ navigation }: Props) {
  const [name, setName] = useState(''); const [email, setEmail] = useState('');
  const [username, setUsername] = useState(''); const [step, setStep] = useState<1 | 2>(1); const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const [showPassword, setShowPassword] = useState(false);
  const [bio, setBio] = useState(''); const [birthDate, setBirthDate] = useState('');
  const [photo, setPhoto] = useState<SelectedImage | null>(null); const [loading, setLoading] = useState(false);
  const [emailChecking, setEmailChecking] = useState(false); const [emailAvailable, setEmailAvailable] = useState<boolean | null>(null);
  const credentialsValid = isValidEmail(email) && password.length >= 6 && password === confirm;
  const valid = useMemo(() => name.trim().length >= 2 && usernameAvailable === true && isValidDate(birthDate), [name, usernameAvailable, birthDate]);
  const usernameError = username ? usernameValidationError(username) : null;
  useEffect(() => { setUsernameAvailable(null); if (!username || usernameError) return; const timer = setTimeout(() => isUsernameAvailable(username).then(setUsernameAvailable).catch(() => setUsernameAvailable(null)), 350); return () => clearTimeout(timer); }, [username, usernameError]);

  const choosePhoto = async () => {
    try { setPhoto((await selectImages('gallery', false))[0] ?? null); }
    catch (error) { Alert.alert('Foto de perfil', friendlyFirebaseError(error)); }
  };
  const continueRegistration = async () => { if (!credentialsValid || emailChecking) return; setEmailChecking(true); try { const available = await isEmailAvailable(email); setEmailAvailable(available); if (available) setStep(2); } catch { Alert.alert('Não foi possível verificar', 'Confira sua conexão e tente novamente.'); } finally { setEmailChecking(false); } };

  const submit = async () => {
    if (!valid) return Alert.alert('Revise o cadastro', 'Preencha os campos obrigatórios, use a data AAAA-MM-DD e confirme uma senha de ao menos 6 caracteres.');
    setLoading(true);
    try {
      const photoUrl = photo ? await uploadImage(photo.base64) : '';
      await registerTraveler({ name, username: normalizeUsername(username), email, password, bio, birthDate, photoUrl });
      navigation.navigate('EmailSent', { email: email.trim().toLowerCase() });
    } catch (error) { Alert.alert('Não foi possível criar a conta', friendlyFirebaseError(error)); }
    finally { setLoading(false); }
  };

  return (
    <ScrapbookScreen keyboard>
      <JournalHeader eyebrow={`Etapa ${step} de 2`} title="Seu diário começa aqui" subtitle={step === 1 ? 'Primeiro, escolha como você entrará na conta.' : 'Agora crie sua identidade no Memora.'} />
      <PaperCard style={styles.form}>
        {step === 1 ? <>
        <FormField label="E-mail *" value={email} onChangeText={(value) => { setEmail(value); setEmailAvailable(null); }} autoCapitalize="none" keyboardType="email-address" error={emailAvailable === false ? 'Este e-mail já está sendo usado.' : undefined} />
        <FormField label="Senha *" value={password} onChangeText={setPassword} secureTextEntry={!showPassword} />
        <FormField label="Confirmar senha *" value={confirm} onChangeText={setConfirm} secureTextEntry error={confirm && confirm !== password ? 'As senhas não coincidem.' : undefined} />
        <PrimaryButton label="Continuar" onPress={continueRegistration} loading={emailChecking} disabled={!credentialsValid} />
        <SecondaryButton label="Voltar" onPress={() => navigation.goBack()} />
        </> : <>
        <Pressable onPress={choosePhoto} style={styles.photoButton} accessibilityRole="button" accessibilityLabel="Escolher foto de perfil">
          {photo ? <Image source={{ uri: photo.uri }} style={styles.photo} /> : <Text style={styles.photoIcon}>＋ foto</Text>}
        </Pressable>
        <FormField label="Nome *" value={name} onChangeText={setName} autoCapitalize="words" />
        <FormField label="Nome de usuário *" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} placeholder="@seuusuario" error={usernameError ?? (usernameAvailable === false ? 'Esse nome de usuário já está sendo usado!' : undefined)} success={usernameAvailable === true ? 'Nome de usuário disponível!' : undefined} />
        <FormField label="Data de nascimento *" value={birthDate} onChangeText={setBirthDate} placeholder="AAAA-MM-DD" keyboardType="numbers-and-punctuation" />
        <FormField label="Bio" value={bio} onChangeText={setBio} multiline placeholder="Conte um pouco sobre o seu jeito de viajar..." />
        <PrimaryButton label="Criar meu diário" onPress={submit} loading={loading} disabled={!valid} />
        <SecondaryButton label="Voltar à etapa anterior" onPress={() => setStep(1)} disabled={loading} />
        </>}
      </PaperCard>
    </ScrapbookScreen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 15 }, photoButton: { alignSelf: 'center', width: 104, height: 104, borderRadius: 52, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.moss, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photo: { width: '100%', height: '100%' }, photoIcon: { color: colors.moss, fontWeight: '700' },
});
