import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import { Colors } from '../constants/colors';
import type { RootStackParamList, MainStackParamList } from './types';

import AuthStack from './AuthStack';
import TabNavigator from './TabNavigator';
import PersonDetailsScreen from '../screens/search/PersonDetailsScreen';
import CaseDetailScreen from '../screens/cases/CaseDetailScreen';
import EvidenceDetailScreen from '../screens/cases/EvidenceDetailScreen';
import AlertDetailScreen from '../screens/alerts/AlertDetailScreen';
import SearchHistoryScreen from '../screens/history/SearchHistoryScreen';
import FaydaQrScannerScreen from '../screens/search/FaydaQrScannerScreen';
import LoadingScreen from '../components/common/LoadingScreen';

const Root = createNativeStackNavigator<RootStackParamList>();
const Main = createNativeStackNavigator<MainStackParamList>();

function MainStack() {
  return (
    <Main.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: Colors.primary },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '700', fontSize: 16 },
        headerBackTitle: 'Back',
      }}
    >
      <Main.Screen name="Tabs" component={TabNavigator} options={{ headerShown: false }} />
      <Main.Screen
        name="PersonDetails"
        component={PersonDetailsScreen}
        options={({ route }) => ({
          title: route.params.displayName ?? 'Person Details',
          headerBackTitle: 'Search',
        })}
      />
      <Main.Screen
        name="CaseDetail"
        component={CaseDetailScreen}
        options={({ route }) => ({
          title: route.params.caseNumber ?? 'Case Detail',
          headerBackTitle: 'Cases',
        })}
      />
      <Main.Screen
        name="EvidenceDetail"
        component={EvidenceDetailScreen}
        options={({ route }) => ({
          title: route.params.qrCode ?? 'Evidence',
          headerBackTitle: 'Case',
        })}
      />
      <Main.Screen
        name="AlertDetail"
        component={AlertDetailScreen}
        options={({ route }) => ({
          title: route.params.title ?? 'Alert',
          headerBackTitle: 'Alerts',
        })}
      />
      <Main.Screen
        name="SearchHistory"
        component={SearchHistoryScreen}
        options={{ title: 'Search History', headerBackTitle: 'Back' }}
      />
      <Main.Screen
        name="FaydaQrScanner"
        component={FaydaQrScannerScreen}
        options={{ headerShown: false, presentation: 'fullScreenModal' }}
      />
    </Main.Navigator>
  );
}

export default function RootNavigator() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <LoadingScreen message="Initializing SafeNet..." />;

  return (
    <NavigationContainer>
      <Root.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
        {isAuthenticated ? (
          <Root.Screen name="Main" component={MainStack} />
        ) : (
          <Root.Screen name="Auth" component={AuthStack} />
        )}
      </Root.Navigator>
    </NavigationContainer>
  );
}
