import AsyncStorage from '@react-native-async-storage/async-storage';

const USER_KEY = '@chatapp_user';
const MESSAGES_KEY = '@chatapp_messages';

export type StoredUser = {
  email: string;
  username: string;
  uid: string;
};

export type StoredMessage = {
  id: string;
  text: string;
  user: string;
  imageData?: string;
  createdAt: { seconds: number; nanoseconds: number } | null;
};

// Simpan user untuk auto-login
export const saveUser = async (user: StoredUser): Promise<void> => {
  try {
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch (error) {
    console.error('Error saving user:', error);
  }
};

// Ambil user yang tersimpan
export const getStoredUser = async (): Promise<StoredUser | null> => {
  try {
    const user = await AsyncStorage.getItem(USER_KEY);
    return user ? JSON.parse(user) : null;
  } catch (error) {
    console.error('Error getting stored user:', error);
    return null;
  }
};

// Hapus user (logout)
export const removeUser = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(USER_KEY);
  } catch (error) {
    console.error('Error removing user:', error);
  }
};

// Simpan messages untuk offline mode
export const saveMessages = async (messages: StoredMessage[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
  } catch (error) {
    console.error('Error saving messages:', error);
  }
};

// Ambil messages offline
export const getStoredMessages = async (): Promise<StoredMessage[]> => {
  try {
    const messages = await AsyncStorage.getItem(MESSAGES_KEY);
    return messages ? JSON.parse(messages) : [];
  } catch (error) {
    console.error('Error getting stored messages:', error);
    return [];
  }
};