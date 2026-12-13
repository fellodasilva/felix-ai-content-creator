
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCcyU8DCaGo-D_UaDkXEi1UrBPo5ilF79Y",
  authDomain: "felix-ai-content-creator.firebaseapp.com",
  projectId: "felix-ai-content-creator",
  storageBucket: "felix-ai-content-creator.firebasestorage.app",
  messagingSenderId: "191196315510",
  appId: "1:191196315510:web:be6e8c49d343a077880457"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
