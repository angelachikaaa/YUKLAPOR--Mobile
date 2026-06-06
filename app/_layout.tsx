import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import 'react-native-reanimated';
import '../global.css';

import { useColorScheme } from '@/hooks/use-color-scheme';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const segments = useSegments();
  const router = useRouter();

  // Cek status autentikasi saat app pertama kali dibuka
  useEffect(() => {
    checkAuthStatus();
  }, []);

  // Monitor perubahan route dan redirect jika perlu
  useEffect(() => {
    if (isAuthenticated === null) return;

    // Halaman auth (bisa diakses tanpa login)
    const inAuthGroup = segments[0] === 'login' || segments[0] === 'register';

    // Halaman protected (perlu login)
    const inProtectedGroup = segments[0] === 'homepage' || segments[0] === 'laporan' || segments[0] === 'detaillaporan' || segments[0] === '(tabs)';

    if (!isAuthenticated && inProtectedGroup) {
      // Belum login, tapi mencoba akses halaman protected -> redirect ke login
      router.replace('/login');
    } else if (isAuthenticated && inAuthGroup) {
      // Sudah login, tapi mencoba akses halaman login/register -> redirect ke homepage
      router.replace('/homepage');
    }
  }, [isAuthenticated, segments]);

  async function checkAuthStatus() {
    try {
      const token = await AsyncStorage.getItem('token');
      setIsAuthenticated(!!token);
    } catch (error) {
      console.error('Auth check error:', error);
      setIsAuthenticated(false);
    }
  }

  // Loading state saat mengecek autentikasi
  if (isAuthenticated === null) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fce7f3' }}>
        <ActivityIndicator size="large" color="#ec4899" />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        {/* Auth Screens - bisa diakses tanpa login */}
        <Stack.Screen
          name="login"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="register"
          options={{
            headerShown: false,
          }}
        />

        {/* Protected Screens - hanya bisa diakses setelah login */}
        <Stack.Screen
          name="homepage"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="laporan"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="detaillaporan"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="(tabs)"
          options={{
            headerShown: false,
          }}
        />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
