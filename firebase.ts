import { initializeApp } from "firebase/app";
import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  CollectionReference,
  DocumentData,
} from "firebase/firestore";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from "firebase/auth";

// 🔥 GANTI DENGAN CONFIG FIREBASE ANDA!
const firebaseConfig = {
  apiKey: "AIzaSyB7nMLYh1IQCd1uQmPAU7FYUOV5vtgjWME",
  authDomain: "chatapp-83be4.firebaseapp.com",
  projectId: "chatapp-83be4",
  storageBucket: "chatapp-83be4.firebasestorage.app",
  messagingSenderId: "453074913574",
  appId: "1:453074913574:web:670f379891b28821bb99e7"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export const messagesCollection = collection(db, "messages") as CollectionReference<DocumentData>;

export {
  auth,
  db,
  collection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
};