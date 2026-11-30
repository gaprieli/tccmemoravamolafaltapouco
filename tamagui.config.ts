import { config as baseConfig } from '@tamagui/config/v3';
import { createTamagui, createTokens } from 'tamagui';

const tokens = createTokens({
  ...baseConfig.tokens,
  color: {
    ...baseConfig.tokens.color,
    paper: '#F4EBD8', paperLight: '#FFF9ED', paperDark: '#E4D2AF', ink: '#3E2F26',
    inkSoft: '#6F5B4E', moss: '#596B45', mossDark: '#3E4D31', sage: '#A8B59A',
    terracotta: '#B8674B', wine: '#7D3D46', mustard: '#C3953E', antiqueGold: '#A77A2E',
    petrol: '#2F6466', danger: '#A4433E', success: '#526F46', line: '#CDBB99',
    overlay: 'rgba(62, 47, 38, 0.45)',
  },
  radius: { ...baseConfig.tokens.radius, paper: 6, card: 12, pill: 999 },
  space: { ...baseConfig.tokens.space, page: 18, section: 24 },
  size: { ...baseConfig.tokens.size, touch: 44 },
});

const tamaguiConfig = createTamagui({
  ...baseConfig,
  tokens,
  themes: {
    ...baseConfig.themes,
    light: {
      ...baseConfig.themes.light,
      background: tokens.color.paper,
      color: tokens.color.ink,
      borderColor: tokens.color.line,
    },
  },
});

export type AppConfig = typeof tamaguiConfig;
declare module 'tamagui' { interface TamaguiCustomConfig extends AppConfig {} }
export default tamaguiConfig;
