import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ActivityIndicator, View } from 'react-native';

export default function Index() {
  const router = useRouter();

  useEffect(() => {
    checkAuthAndRedirect();
  }, []);

  async function checkAuthAndRedirect() {
    try {
      const token = await AsyncStorage.getItem('token');

      if (token) {
        // Sudah login, redirect ke homepage
        router.replace('/homepage');
      } else {
        // Belum login, redirect ke login
        router.replace('/login');
      }
    } catch (error) {
      console.error('Redirect error:', error);
      router.replace('/login');
    }
  }

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fce7f3' }}>
      <ActivityIndicator size="large" color="#ec4899" />
    </View>
  );
}
