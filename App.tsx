import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import ChatScreen from './screens/ChatScreen';
import { auth, onAuthStateChanged } from './firebase';
import { getStoredUser, saveUser } from './utils/storage';
import { User } from 'firebase/auth';

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Chat: { username: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Auto-login: cek apakah ada user tersimpan
    const checkStoredUser = async () => {
      const storedUser = await getStoredUser();
      
      if (storedUser) {
        // Ada user tersimpan, coba login otomatis
        const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
          if (firebaseUser) {
            setUser(firebaseUser);
          }
          setLoading(false);
        });
        return unsubscribe;
      } else {
        setLoading(false);
      }
    };

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Simpan user untuk auto-login next time
        await saveUser({
          email: firebaseUser.email || '',
          username: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
          uid: firebaseUser.uid,
        });
        setUser(firebaseUser);
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    checkStoredUser();

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator>
        {!user ? (
          <>
            <Stack.Screen 
              name="Login" 
              component={LoginScreen}
              options={{ title: 'Login' }}
            />
            <Stack.Screen 
              name="Register" 
              component={RegisterScreen}
              options={{ title: 'Register' }}
            />
          </>
        ) : (
          <Stack.Screen 
            name="Chat" 
            component={ChatScreen}
            options={{ title: 'Chat Room' }}
            initialParams={{ 
              username: user.displayName || user.email?.split('@')[0] || 'User' 
            }}
          />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
});