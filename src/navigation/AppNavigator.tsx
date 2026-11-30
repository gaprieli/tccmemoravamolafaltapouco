import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import { AdminDashboardScreen } from '../screens/admin/AdminDashboardScreen';
import { CompanyRegisterScreen } from '../screens/auth/CompanyRegisterScreen';
import { ForgotPasswordScreen } from '../screens/auth/ForgotPasswordScreen';
import { EmailSentScreen } from '../screens/auth/EmailSentScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterChoiceScreen } from '../screens/auth/RegisterChoiceScreen';
import { SplashScreen } from '../screens/auth/SplashScreen';
import { TravelerRegisterScreen } from '../screens/auth/TravelerRegisterScreen';
import { CompanyDashboardScreen } from '../screens/company/CompanyDashboardScreen';
import { PlaceFormScreen } from '../screens/company/PlaceFormScreen';
import { AccountLoadErrorScreen, AccountStatusScreen } from '../screens/shared/AccountStatusScreen';
import { EditProfileScreen } from '../screens/shared/EditProfileScreen';
import { MemoryDetailsScreen } from '../screens/shared/MemoryDetailsScreen';
import { PlaceDetailsScreen } from '../screens/shared/PlaceDetailsScreen';
import { SettingsScreen } from '../screens/shared/SettingsScreen';
import { PublicProfileScreen } from '../screens/shared/PublicProfileScreen';
import { NotificationsScreen } from '../screens/shared/NotificationsScreen';
import { CreateMemoryScreen, EditMemoryScreen } from '../screens/traveler/MemoryFormScreen';
import { TravelerTabsScreen } from '../screens/traveler/TravelerTabsScreen';
import { colors } from '../theme/palette';
import type { AdminStackParamList, AuthStackParamList, CompanyStackParamList, TravelerStackParamList } from '../types';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const TravelerStack = createNativeStackNavigator<TravelerStackParamList>();
const CompanyStack = createNativeStackNavigator<CompanyStackParamList>();
const AdminStack = createNativeStackNavigator<AdminStackParamList>();
const detailOptions = { headerStyle: { backgroundColor: colors.paperLight }, headerTintColor: colors.ink, headerShadowVisible: false };

function AuthNavigation() {
  return <AuthStack.Navigator screenOptions={{ headerShown: false }}><AuthStack.Screen name="Login" component={LoginScreen} /><AuthStack.Screen name="RegisterChoice" component={RegisterChoiceScreen} /><AuthStack.Screen name="TravelerRegister" component={TravelerRegisterScreen} /><AuthStack.Screen name="CompanyRegister" component={CompanyRegisterScreen} /><AuthStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} /><AuthStack.Screen name="EmailSent" component={EmailSentScreen} options={{ title: 'Confirme seu e-mail' }} /></AuthStack.Navigator>;
}

function TravelerNavigation() {
  return <TravelerStack.Navigator screenOptions={detailOptions}><TravelerStack.Screen name="TravelerTabs" component={TravelerTabsScreen} options={{ headerShown: false }} /><TravelerStack.Screen name="PlaceDetails" component={PlaceDetailsScreen} options={{ title: 'Guia do lugar' }} /><TravelerStack.Screen name="MemoryDetails" component={MemoryDetailsScreen} options={{ title: 'Memória' }} /><TravelerStack.Screen name="CreateMemory" component={CreateMemoryScreen} options={{ title: 'Nova memória' }} /><TravelerStack.Screen name="EditMemory" component={EditMemoryScreen} options={{ title: 'Editar memória' }} /><TravelerStack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: 'Editar perfil' }} /><TravelerStack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Configurações' }} /><TravelerStack.Screen name="PublicProfile" component={PublicProfileScreen} options={{ title: 'Perfil' }} /></TravelerStack.Navigator>;
}

function CompanyNavigation() {
  return <CompanyStack.Navigator screenOptions={detailOptions}><CompanyStack.Screen name="CompanyDashboard" component={CompanyDashboardScreen} options={{ headerShown: false }} /><CompanyStack.Screen name="PlaceForm" component={PlaceFormScreen} options={{ title: 'Lugar turístico' }} /><CompanyStack.Screen name="PlaceDetails" component={PlaceDetailsScreen} options={{ title: 'Detalhes do lugar' }} /><CompanyStack.Screen name="MemoryDetails" component={MemoryDetailsScreen} options={{ title: 'Memória' }} /><CompanyStack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: 'Dados da empresa' }} /><CompanyStack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Configurações' }} /><CompanyStack.Screen name="PublicProfile" component={PublicProfileScreen} options={{ title: 'Perfil' }} /><CompanyStack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notificações' }} /></CompanyStack.Navigator>;
}

function AdminNavigation() {
  return <AdminStack.Navigator screenOptions={detailOptions}><AdminStack.Screen name="AdminDashboard" component={AdminDashboardScreen} options={{ headerShown: false }} /><AdminStack.Screen name="PlaceForm" component={PlaceFormScreen} options={{ title: 'Editar lugar' }} /><AdminStack.Screen name="PlaceDetails" component={PlaceDetailsScreen} options={{ title: 'Detalhes do lugar' }} /><AdminStack.Screen name="MemoryDetails" component={MemoryDetailsScreen} options={{ title: 'Moderar memória' }} /></AdminStack.Navigator>;
}

export function AppNavigator() {
  const { firebaseUser, account, loading, error, refreshAccount } = useAuth();
  if (loading) return <SplashScreen />;
  if (firebaseUser && !account && error) return <AccountLoadErrorScreen message={error} onRetry={refreshAccount} />;
  if (!firebaseUser || !account) return <AuthNavigation />;
  if (account.status === 'blocked' || account.company?.status === 'blocked') return <AccountStatusScreen />;
  if (account.role === 'admin') return <AdminNavigation />;
  if (account.role === 'company') return <CompanyNavigation />;
  return <TravelerNavigation />;
}
