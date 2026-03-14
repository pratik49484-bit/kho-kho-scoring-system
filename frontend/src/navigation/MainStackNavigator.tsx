import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation.types';

import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import CreateMatchScreen from '../screens/CreateMatchScreen';
import TossScreen from '../screens/TossScreen';
import SelectSubstitutesScreen from '../screens/SelectSubstitutesScreen';
import ConfirmationScreen from '../screens/ConfirmationScreen';
import ScorerManagement from '../screens/scorerManagement';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function MainStackNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: '#f8fafc' },
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="CreateMatch" component={CreateMatchScreen} />
      <Stack.Screen name="Toss" component={TossScreen} />
      <Stack.Screen name="SelectSubstitutes" component={SelectSubstitutesScreen} />
      <Stack.Screen name="Confirmation" component={ConfirmationScreen} />
      <Stack.Screen
        name="Scorer"
        component={ScorerManagement}
        options={{ animation: 'slide_from_right' }}
      />
    </Stack.Navigator>
  );
}

