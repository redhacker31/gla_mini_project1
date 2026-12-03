import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { setAuthTokenProvider } from '../services/api';

const firebaseConfig = {
  projectId: 'angelic-grove-7f6jr',
  appId: '1:916541311279:web:c72d4270f8febe5f3d79da',
  apiKey: 'AIzaSyA0pdELRAfRg9_xD4FFMxpbVZKw5RuYI_Q',
  authDomain: 'angelic-grove-7f6jr.firebaseapp.com',
  firestoreDatabaseId: 'ai-studio-glaminiproject1-cb76d029-08dc-4677-b8e8-ce74d7bd985c',
  storageBucket: 'angelic-grove-7f6jr.firebasestorage.app',
  messagingSenderId: '916541311279',
  measurementId: '',
  oAuthClientId: '916541311279-gqk9qe5gvaonfpjbv44cfkasp5c2rme3.apps.googleusercontent.com',
  recaptchaSiteKey: '',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

export function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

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
