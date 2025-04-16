// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDRM24QMwc8M2eMViNMv_3pNrW-Dxgmkis",
  authDomain: "appadopcion-adopta.firebaseapp.com",
  projectId: "appadopcion-adopta",
  storageBucket: "appadopcion-adopta.firebasestorage.app",
  messagingSenderId: "732840014720",
  appId: "1:732840014720:web:3b9e957feed41ef9ca4765",
  measurementId: "G-W553ZSDW2Z"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);