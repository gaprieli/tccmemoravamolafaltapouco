import React, { useEffect, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { FormField, JournalHeader, PaperCard, PrimaryButton, ScrapbookScreen, SecondaryButton } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { selectImages, uploadImage, type SelectedImage } from '../../services/uploadService';
import { updateCompanyProfile, updateTravelerProfile } from '../../services/userService';
import { isUsernameAvailable, normalizeUsername, usernameValidationError } from '../../services/usernameService';
import { colors } from '../../theme/palette';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';

export function EditProfileScreen() {
  const navigation = useNavigation(); const { account, refreshAccount } = useAuth();
  const [name, setName] = useState(''); const [username, setUsername] = useState(''); const [bio, setBio] = useState(''); const [birthDate, setBirthDate] = useState('');
  const [cnpj, setCnpj] = useState(''); const [phone, setPhone] = useState(''); const [address, setAddress] = useState('');
  const [photo, setPhoto] = useState<SelectedImage | null>(null); const [loading, setLoading] = useState(false);
  useEffect(() => { if (!account) return; setName(account.name); setUsername(account.username); setBio(account.bio); setBirthDate(account.birthDate); setCnpj(account.company?.cnpj ?? ''); setPhone(account.company?.phone ?? ''); setAddress(account.company?.address ?? ''); }, [account]);
  if (!account) return null;
  const choosePhoto = async () => { try { setPhoto((await selectImages('gallery', false))[0] ?? null); } catch (error) { Alert.alert('Foto', friendlyFirebaseError(error)); } };
  const usernameError = username ? usernameValidationError(username) : null;
  const save = async () => {
    if (usernameError) return Alert.alert('Nome de usuário inválido', usernameError);
    setLoading(true);
    try {
      const normalizedUsername = normalizeUsername(username);
      if (normalizedUsername !== normalizeUsername(account.username) && !(await isUsernameAvailable(normalizedUsername, account.uid))) return Alert.alert('Nome de usuário indisponível', 'Escolha outro nome de usuário e tente novamente.');
      if (account.role === 'company') { const photoUrl = photo ? await uploadImage(photo.base64) : account.photoUrl; await updateCompanyProfile(account.uid, { name, username: normalizedUsername, cnpj, phone, address, photoUrl }); }
      else {
        const photoUrl = photo ? await uploadImage(photo.base64) : account.photoUrl;
        await updateTravelerProfile(account.uid, { name, username: normalizedUsername, bio, birthDate, photoUrl });
      }
      await refreshAccount(); navigation.goBack();
    } catch (error) { Alert.alert('Não foi possível salvar', friendlyFirebaseError(error)); }
    finally { setLoading(false); }
  };
  return (
    <ScrapbookScreen keyboard>
      <JournalHeader eyebrow="Página de identificação" title="Editar perfil" subtitle="Mantenha os dados do seu diário atualizados." />
      <PaperCard style={styles.form}>
        <Pressable onPress={choosePhoto} style={styles.photoButton}>{photo || account.photoUrl ? <Image source={{ uri: photo?.uri ?? account.photoUrl }} style={styles.photo} /> : <Text style={styles.photoText}>＋ foto</Text>}</Pressable>
        <FormField label={account.role === 'company' ? 'Nome da empresa' : 'Nome'} value={name} onChangeText={setName} />
        <FormField label="Nome de usuário" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} placeholder="@seunome" error={usernameError ?? undefined} helper="Use de 3 a 20 caracteres, sem espaços." />
        {account.role === 'company' ? <><FormField label="CNPJ" value={cnpj} onChangeText={setCnpj} keyboardType="number-pad" /><FormField label="Telefone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" /><FormField label="Endereço" value={address} onChangeText={setAddress} multiline /></> : <><FormField label="Data de nascimento" value={birthDate} onChangeText={setBirthDate} placeholder="AAAA-MM-DD" /><FormField label="Bio" value={bio} onChangeText={setBio} multiline /></>}
        <PrimaryButton label="Salvar alterações" onPress={save} loading={loading} disabled={!name.trim()} />
        <SecondaryButton label="Cancelar" onPress={() => navigation.goBack()} disabled={loading} />
      </PaperCard>
    </ScrapbookScreen>
  );
}
const styles = StyleSheet.create({ form: { gap: 15 }, photoButton: { alignSelf: 'center', width: 100, height: 100, borderRadius: 50, overflow: 'hidden', borderWidth: 2, borderStyle: 'dashed', borderColor: colors.moss, alignItems: 'center', justifyContent: 'center' }, photo: { width: '100%', height: '100%' }, photoText: { color: colors.moss, fontWeight: '700' } });
