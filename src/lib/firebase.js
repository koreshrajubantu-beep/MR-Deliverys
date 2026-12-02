import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyC_fwMoDV7rrYdtyUfUdNIHPEJhH053Rfc",
  authDomain: "mr-deliverys.firebaseapp.com",
  projectId: "mr-deliverys",
  storageBucket: "mr-deliverys.firebasestorage.app",
  messagingSenderId: "281821442035",
  appId: "1:281821442035:web:d3648982c1aafb31672c86",
  measurementId: "G-Y68HYTZT0W"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
