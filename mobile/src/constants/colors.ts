export const Colors = {
  // Brand
  primary: '#0C1A3C',
  primaryDark: '#060E22',
  primaryLight: '#1E3A8A',
  accent: '#2563EB',
  accentLight: '#3B82F6',

  // Status
  danger: '#DC2626',
  dangerDark: '#991B1B',
  dangerLight: '#FEF2F2',
  dangerBorder: '#FECACA',

  warning: '#D97706',
  warningDark: '#92400E',
  warningLight: '#FFFBEB',
  warningBorder: '#FDE68A',

  success: '#16A34A',
  successDark: '#14532D',
  successLight: '#F0FDF4',
  successBorder: '#BBF7D0',

  info: '#0284C7',
  infoLight: '#F0F9FF',
  infoBorder: '#BAE6FD',

  // Neutral
  text: '#0F172A',
  textSecondary: '#475569',
  textLight: '#94A3B8',
  textInverse: '#FFFFFF',

  // Backgrounds
  background: '#F1F5F9',
  card: '#FFFFFF',
  cardAlt: '#F8FAFC',
  inputBg: '#F8FAFC',
  overlay: 'rgba(0,0,0,0.55)',

  // Borders
  border: '#E2E8F0',
  borderDark: '#CBD5E1',

  // Tab bar
  tabActive: '#2563EB',
  tabInactive: '#94A3B8',
  tabBar: '#FFFFFF',

  // Transparent
  transparent: 'transparent',
} as const;

export type ColorKey = keyof typeof Colors;
