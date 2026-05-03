// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC0Ou8Bt4OzFKQmc0ykwzwTrO-POs3UjgU",
  authDomain: "rankaura-c4639.firebaseapp.com",
  projectId: "rankaura-c4639",
  storageBucket: "rankaura-c4639.firebasestorage.app",
  messagingSenderId: "846689714834",
  appId: "1:846689714834:web:702464957cb452efce1c4b",
  measurementId: "G-T3K9GE350S"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
export const auth = getAuth(app);
export const db = getFirestore(app);