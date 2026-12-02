import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const config = {
  apiKey: "AIzaSyC_fwMoDV7rrYdtyUfUdNIHPEJhH053Rfc",
  authDomain: "mr-deliverys.firebaseapp.com",
  projectId: "mr-deliverys",
  storageBucket: "mr-deliverys.firebasestorage.app",
  messagingSenderId: "281821442035",
  appId: "1:281821442035:web:d3648982c1aafb31672c86",
  measurementId: "G-Y68HYTZT0W"
};
if (!config.apiKey || !config.projectId) {
  console.warn("Firebase config missing. Copy .env.example to .env and fill Firebase web app settings.");
}
const app = initializeApp(config);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
