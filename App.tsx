import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TamaguiProvider } from 'tamagui';
import tamaguiConfig from './tamagui.config';
import { AuthProvider } from './src/contexts/AuthContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { colors } from './src/theme/palette';

const navigationTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: colors.moss, background: colors.paper, card: colors.paperLight, text: colors.ink, border: colors.line, notification: colors.terracotta },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
        <NavigationContainer theme={navigationTheme}>
          <AuthProvider><AppNavigator /></AuthProvider>
        </NavigationContainer>
        <StatusBar style="dark" />
      </TamaguiProvider>
    </SafeAreaProvider>
  );
}
