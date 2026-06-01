import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
const firebaseConfig = {
    apiKey: "AIzaSyBDkO_tqbwOQIv6zWL3ZjZOqGuHHG2TJEY",
    authDomain: "shop-5ed98.firebaseapp.com",
    projectId: "shop-5ed98",
    storageBucket: "shop-5ed98.firebasestorage.app",
    messagingSenderId: "1059257305722",
    appId: "1:1059257305722:web:fb0250ffc39159fdc349c3"
  };

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

