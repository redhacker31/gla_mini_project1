import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider, OperationType, handleFirestoreError } from '../lib/firebase';
import { setAuthTokenProvider } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profileReady, setProfileReady] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState(null);

  const syncAnalystProfile = useCallback(async (firebaseUser) => {
    if (!firebaseUser) {
      setProfileReady(false);
      return;
    }
    const profilePath = `users/${firebaseUser.uid}`;
    const userRef = doc(db, 'users', firebaseUser.uid);
    try {
      const snap = await getDoc(userRef);
      const safeName = (
        firebaseUser.displayName ||
        firebaseUser.email?.split('@')[0] ||
        'SOC Analyst'
      ).slice(0, 120);
      const safeEmail = (firebaseUser.email || '').slice(0, 254);
      const safePhoto = (firebaseUser.photoURL || '').slice(0, 512);

      if (!snap.exists()) {
        await setDoc(userRef, {
          uid: firebaseUser.uid,
          email: safeEmail,
          displayName: safeName,
          photoURL: safePhoto,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(userRef, {
          email: safeEmail,
          displayName: safeName,
          photoURL: safePhoto,
          updatedAt: serverTimestamp(),
        });
      }
      setProfileReady(true);
    } catch (err) {
      setProfileReady(false);
      try {
        handleFirestoreError(err, OperationType.WRITE, profilePath);
      } catch (wrappedErr) {
        console.warn('Profile sync warning:', wrappedErr.message);
      }
    }
  }, []);

  useEffect(() => {
    setAuthTokenProvider(async () => {
      if (!auth.currentUser) return null;
      try {
        return await auth.currentUser.getIdToken();
      } catch {
        return null;
      }
    });

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        await syncAnalystProfile(firebaseUser);
      } else {
        setProfileReady(false);
      }
    });

    return () => unsubscribe();
  }, [syncAnalystProfile]);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        await syncAnalystProfile(result.user);
      }
      return result.user;
    } catch (err) {
      const msg =
        err?.code === 'auth/popup-closed-by-user'
          ? 'Sign-in popup was closed before completing authentication.'
          : err?.message || 'Google sign-in failed.';
      setAuthError(msg);
      throw new Error(msg);
    } finally {
      setSigningIn(false);
    }
  }, [syncAnalystProfile]);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    setProfileReady(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        profileReady,
        signingIn,
        authError,
        signInWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
