import { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // Firebase Auth user
  const [profile, setProfile] = useState(null); // users/{uid} document
  const [loading, setLoading] = useState(true);

  async function loadProfile(uid) {
    const snap = await getDoc(doc(db, "users", uid));
    if (snap.exists()) {
      setProfile({ uid, ...snap.data() });
      return { uid, ...snap.data() };
    }
    setProfile(null);
    return null;
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          await loadProfile(firebaseUser.uid);
        } catch {
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  // Creates the Auth account AND the users/{uid} profile document.
  // profile doc shape matches the seed data: { uid, name, email, role,
  // createdAt, healthProfile } (+ doctorProfileComplete for doctors).
  async function signup({ email, password, name, role }) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const uid = cred.user.uid;
    const profileData = {
      uid,
      name,
      email,
      role,
      createdAt: serverTimestamp(),
      healthProfile:
        role === "patient"
          ? { age: "", bloodGroup: "", allergies: [], chronicConditions: [] }
          : null,
      doctorProfileComplete: role === "doctor" ? false : null,
    };
    await setDoc(doc(db, "users", uid), profileData);
    setProfile(profileData);
    return profileData;
  }

  // Resolves to the users/{uid} profile document, or null if none exists.
  async function login({ email, password }) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return loadProfile(cred.user.uid);
  }

  async function logout() {
    await signOut(auth);
    setUser(null);
    setProfile(null);
  }

  // Re-read the profile doc (e.g. after the doctor completes their profile).
  async function refreshProfile() {
    if (user) return loadProfile(user.uid);
    return null;
  }

  return (
    <AuthContext.Provider
      value={{ user, profile, loading, signup, login, logout, refreshProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
