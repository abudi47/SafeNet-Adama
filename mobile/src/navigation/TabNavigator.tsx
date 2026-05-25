import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { alertsAPI } from '../lib/api';
import { isAcknowledgedByUser } from '../lib/alertUtils';
import type { TabParamList } from './types';
import { Colors } from '../constants/colors';

import DashboardScreen from '../screens/dashboard/DashboardScreen';
import SearchScreen from '../screens/search/SearchScreen';
import AlertsScreen from '../screens/alerts/AlertsScreen';
import CasesScreen from '../screens/cases/CasesScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';

const Tab = createBottomTabNavigator<TabParamList>();

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_ICONS: Record<keyof TabParamList, { active: IoniconName; inactive: IoniconName }> = {
  Dashboard: { active: 'shield-checkmark', inactive: 'shield-checkmark-outline' },
  Search: { active: 'search', inactive: 'search-outline' },
  Alerts: { active: 'notifications', inactive: 'notifications-outline' },
  Cases: { active: 'folder-open', inactive: 'folder-open-outline' },
  Profile: { active: 'person', inactive: 'person-outline' },
};

function TabIcon({
  name,
  focused,
  badge,
}: {
  name: keyof TabParamList;
  focused: boolean;
  badge?: number;
}) {
  const icon = TAB_ICONS[name];
  return (
    <View>
      <Ionicons
        name={focused ? icon.active : icon.inactive}
        size={24}
        color={focused ? Colors.accent : Colors.tabInactive}
      />
      {badge != null && badge > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      )}
    </View>
  );
}

function useUnacknowledgedCount() {
  const { user } = useAuth();
  const { data: active = [] } = useQuery({
    queryKey: ['alerts', 'active'],
    queryFn: alertsAPI.active,
    refetchInterval: 30_000,
  });
  return active.filter(
    (a) => a.status === 'active' && !isAcknowledgedByUser(a, user?._id),
  ).length;
}

export default function TabNavigator() {
  const unackCount = useUnacknowledgedCount();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: Colors.accent,
        tabBarInactiveTintColor: Colors.tabInactive,
        tabBarLabelStyle: styles.tabLabel,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused }) => <TabIcon name="Dashboard" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Search"
        component={SearchScreen}
        options={{
          tabBarLabel: 'Search',
          tabBarIcon: ({ focused }) => <TabIcon name="Search" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Alerts"
        component={AlertsScreen}
        options={{
          tabBarLabel: 'Alerts',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="Alerts" focused={focused} badge={unackCount} />
          ),
        }}
      />
      <Tab.Screen
        name="Cases"
        component={CasesScreen}
        options={{
          tabBarLabel: 'Cases',
          tabBarIcon: ({ focused }) => <TabIcon name="Cases" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ focused }) => <TabIcon name="Profile" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.tabBar,
    borderTopColor: Colors.border,
    borderTopWidth: 1,
    height: 60,
    paddingBottom: 6,
    paddingTop: 6,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    backgroundColor: Colors.danger,
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: Colors.tabBar,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
});
