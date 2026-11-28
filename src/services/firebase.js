// Firebase Configuration & Initialization
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyA5Ox5bUSLSwguaTgceytbdNZEVLZft6Ms",
  authDomain: "rentmate-c78de.firebaseapp.com",
  projectId: "rentmate-c78de",
  storageBucket: "rentmate-c78de.firebasestorage.app",
  messagingSenderId: "105783341178",
  appId: "1:105783341178:web:89f52da4364ac7df6c8bc3",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage };
