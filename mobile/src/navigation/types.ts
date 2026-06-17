import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';

// ─── Auth Stack ───────────────────────────────────────────────────────────────

export type AuthStackParamList = {
  Login: undefined;
};

// ─── Bottom Tabs ──────────────────────────────────────────────────────────────

export type TabParamList = {
  Dashboard: undefined;
  Search: { scannedFaydaId?: string } | undefined;
  Alerts: undefined;
  Cases: undefined;
  Profile: undefined;
};

// ─── Main Stack (wraps tabs + pushed screens) ─────────────────────────────────

export type MainStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList>;
  PersonDetails: {
    nationalId: string;
    /** Pre-fetched citizen name — shown in header while loading */
    displayName?: string;
  };
  CaseDetail: { caseId: string; caseNumber?: string };
  EvidenceDetail: { evidenceId: string; qrCode?: string };
  AlertDetail: { alertId: string; title?: string };
  SearchHistory: undefined;
  FaydaQrScanner: undefined;
};

// ─── Root ─────────────────────────────────────────────────────────────────────

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Main: NavigatorScreenParams<MainStackParamList>;
};

// ─── Typed screen props ───────────────────────────────────────────────────────

export type LoginScreenProps = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export type DashboardScreenProps = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Dashboard'>,
  NativeStackScreenProps<MainStackParamList>
>;

export type SearchScreenProps = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Search'>,
  NativeStackScreenProps<MainStackParamList>
>;

export type AlertsScreenProps = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Alerts'>,
  NativeStackScreenProps<MainStackParamList>
>;

export type CasesScreenProps = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Cases'>,
  NativeStackScreenProps<MainStackParamList>
>;

export type ProfileScreenProps = BottomTabScreenProps<TabParamList, 'Profile'>;

export type PersonDetailsScreenProps = NativeStackScreenProps<
  MainStackParamList,
  'PersonDetails'
>;

export type CaseDetailScreenProps = NativeStackScreenProps<MainStackParamList, 'CaseDetail'>;

export type EvidenceDetailScreenProps = NativeStackScreenProps<
  MainStackParamList,
  'EvidenceDetail'
>;

export type AlertDetailScreenProps = NativeStackScreenProps<MainStackParamList, 'AlertDetail'>;

export type SearchHistoryScreenProps = NativeStackScreenProps<
  MainStackParamList,
  'SearchHistory'
>;

export type FaydaQrScannerScreenProps = NativeStackScreenProps<
  MainStackParamList,
  'FaydaQrScanner'
>;
