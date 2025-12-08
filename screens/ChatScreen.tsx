import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Image,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import {
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
} from '../firebase';
import { messagesCollection, auth, signOut } from '../firebase';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import { 
  saveMessages, 
  getStoredMessages, 
  removeUser,
  StoredMessage 
} from '../utils/storage';
import { launchImageLibrary } from 'react-native-image-picker';
import ImageResizer from 'react-native-image-resizer';

type MessageType = {
  id: string;
  text: string;
  user: string;
  imageData?: string;
  createdAt: { seconds: number; nanoseconds: number } | null;
};

type Props = NativeStackScreenProps<RootStackParamList, 'Chat'>;

export default function ChatScreen({ route }: Props) {
  const { username } = route.params;
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<MessageType[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    // Load offline messages first
    loadOfflineMessages();

    // Listen to Firestore real-time
    const q = query(messagesCollection, orderBy('createdAt', 'asc'));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list: MessageType[] = [];
        snapshot.forEach((doc) => {
          list.push({
            id: doc.id,
            ...(doc.data() as Omit<MessageType, 'id'>),
          });
        });
        setMessages(list);
        setIsOnline(true);
        
        // Save to local storage for offline mode
        saveMessages(list as StoredMessage[]);
      },
      (error) => {
        console.error('Firestore error:', error);
        setIsOnline(false);
      }
    );

    return () => unsub();
  }, []);

  const loadOfflineMessages = async () => {
    const offlineMessages = await getStoredMessages();
    if (offlineMessages.length > 0) {
      setMessages(offlineMessages);
      setIsOnline(false);
    }
  };

  const pickImage = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.5,
      includeBase64: true, // Enable base64
      maxWidth: 800,
      maxHeight: 800,
    });

    if (result.didCancel) return;
    if (result.errorCode) {
      Alert.alert('Error', 'Gagal memilih gambar');
      return;
    }

    const asset = result.assets?.[0];
    if (!asset?.uri) return;

    try {
      setUploading(true);
      
      // Use base64 directly from picker
      if (asset.base64) {
        const base64data = `data:${asset.type || 'image/jpeg'};base64,${asset.base64}`;
        setSelectedImage(base64data);
      } else {
        // Fallback: compress with ImageResizer and get base64
        const resizedImage = await ImageResizer.createResizedImage(
          asset.uri,
          800,
          800,
          'JPEG',
          70,
          0
        );

        // Read file as base64 using React Native's built-in method
        const RNFS = require('react-native-fs');
        const base64 = await RNFS.readFile(resizedImage.uri, 'base64');
        const base64data = `data:image/jpeg;base64,${base64}`;
        setSelectedImage(base64data);
      }
      
      setUploading(false);
    } catch (error) {
      console.error('Error processing image:', error);
      Alert.alert('Error', 'Gagal memproses gambar');
      setUploading(false);
    }
  };

  const sendMessage = async () => {
    if (!message.trim() && !selectedImage) return;

    if (!isOnline) {
      Alert.alert('Offline', 'Tidak dapat mengirim pesan. Cek koneksi internet Anda.');
      return;
    }

    try {
      await addDoc(messagesCollection, {
        text: message.trim(),
        user: username,
        imageData: selectedImage || null,
        createdAt: serverTimestamp(),
      });
      
      setMessage('');
      setSelectedImage(null);
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Gagal mengirim pesan');
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Yakin ingin keluar?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut(auth);
              await removeUser();
            } catch (error) {
              console.error('Logout error:', error);
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: MessageType }) => {
    const isMyMessage = item.user === username;
    
    return (
      <View
        style={[
          styles.msgBox,
          isMyMessage ? styles.myMsg : styles.otherMsg,
        ]}
      >
        <Text style={styles.sender}>{item.user}</Text>
        
        {item.imageData && (
          <Image 
            source={{ uri: item.imageData }} 
            style={styles.messageImage}
            resizeMode="cover"
          />
        )}
        
        {item.text ? <Text style={styles.messageText}>{item.text}</Text> : null}
        
        <Text style={styles.timestamp}>
          {item.createdAt 
            ? new Date(item.createdAt.seconds * 1000).toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'Sending...'}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header dengan status online/offline */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={[styles.statusDot, isOnline ? styles.online : styles.offline]} />
          <Text style={styles.headerText}>
            {isOnline ? 'Online' : 'Offline Mode'}
          </Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Messages List */}
      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.messagesList}
      />

      {/* Preview selected image */}
      {selectedImage && (
        <View style={styles.imagePreviewContainer}>
          <Image source={{ uri: selectedImage }} style={styles.imagePreview} />
          <TouchableOpacity 
            style={styles.removeImageButton}
            onPress={() => setSelectedImage(null)}
          >
            <Text style={styles.removeImageText}>✕</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Input Area */}
      <View style={styles.inputRow}>
        <TouchableOpacity 
          style={styles.imageButton}
          onPress={pickImage}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator size="small" color="#007AFF" />
          ) : (
            <Text style={styles.imageButtonText}>📷</Text>
          )}
        </TouchableOpacity>

        <TextInput
          style={styles.input}
          placeholder="Ketik pesan..."
          placeholderTextColor="#999"
          value={message}
          onChangeText={setMessage}
          multiline
        />

        <TouchableOpacity 
          style={styles.sendButton}
          onPress={sendMessage}
          disabled={!isOnline}
        >
          <Text style={styles.sendButtonText}>Kirim</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  online: {
    backgroundColor: '#34C759',
  },
  offline: {
    backgroundColor: '#FF3B30',
  },
  headerText: {
    fontSize: 14,
    color: '#666',
  },
  logoutButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  logoutText: {
    color: '#FF3B30',
    fontWeight: '600',
  },
  messagesList: {
    padding: 12,
  },
  msgBox: {
    padding: 12,
    marginVertical: 4,
    borderRadius: 16,
    maxWidth: '75%',
  },
  myMsg: {
    backgroundColor: '#007AFF',
    alignSelf: 'flex-end',
  },
  otherMsg: {
    backgroundColor: '#fff',
    alignSelf: 'flex-start',
  },
  sender: {
    fontWeight: 'bold',
    marginBottom: 4,
    fontSize: 12,
    color: '#666',
  },
  messageText: {
    fontSize: 16,
    color: '#000',
  },
  messageImage: {
    width: 200,
    height: 200,
    borderRadius: 12,
    marginVertical: 8,
  },
  timestamp: {
    fontSize: 10,
    color: '#999',
    marginTop: 4,
    textAlign: 'right',
  },
  imagePreviewContainer: {
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    position: 'relative',
  },
  imagePreview: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#FF3B30',
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeImageText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  inputRow: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    alignItems: 'center',
  },
  imageButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  imageButtonText: {
    fontSize: 24,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    marginRight: 8,
    padding: 12,
    borderRadius: 20,
    backgroundColor: '#f9f9f9',
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  sendButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});