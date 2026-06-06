import AsyncStorage from '@react-native-async-storage/async-storage';

export async function saveAuth(token: string, role: string, user: any) {
  await AsyncStorage.setItem('token', token);
  await AsyncStorage.setItem('role', role);
  await AsyncStorage.setItem('user', JSON.stringify(user));
}

export async function logout() {
  await AsyncStorage.removeItem('token');
  await AsyncStorage.removeItem('role');
  await AsyncStorage.removeItem('user');
}

export async function getToken() {
  return await AsyncStorage.getItem('token');
}

export async function getRole() {
  return await AsyncStorage.getItem('role');
}

export async function getUser() {
  const user = await AsyncStorage.getItem('user');
  return user ? JSON.parse(user) : null;
}
