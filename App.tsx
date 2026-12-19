// App.tsx
import './global.css';
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { BiometricGate } from './src/context/BiometricGate';
import LoadingOverlay from './src/components/LoadingOverlay';
import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';

function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingOverlay visible message="Restoring MotoVault session..." />;
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <BiometricGate>
      <DashboardScreen />
    </BiometricGate>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}