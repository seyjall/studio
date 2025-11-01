"use client";

import React, { createContext, useContext, useState, ReactNode, useEffect, Dispatch, SetStateAction } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { 
  onAuthStateChanged, 
  signOut, 
  User as FirebaseUser, 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useFirebase } from '@/firebase';

export enum UserRole {
  STUDENT = 'student',
  ADMIN = 'admin',
}

export interface AppUser {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl: string;
}

interface AuthContextType {
  user: AppUser | null;
  setUser: Dispatch<SetStateAction<AppUser | null>>;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { auth, firestore } = useFirebase();
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    };

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        if (!firestore) {
          setLoading(false);
          return;
        }
        const userRef = doc(firestore, 'users', firebaseUser.uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
          const appUser = userSnap.data() as AppUser;
          setUser(appUser);
          
          if (pathname === '/') {
            if (appUser.role === UserRole.ADMIN) {
              router.push('/dashboard/admin');
            } else {
              router.push('/dashboard/student');
            }
          }

        }
        // New user profile creation is handled in signUp function now.
      } else {
        setUser(null);
        if (pathname.startsWith('/dashboard')) {
          router.push('/');
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [auth, firestore, router, pathname]);

  const signIn = async (email: string, password: string) => {
    if (!auth) throw new Error("Firebase Auth not initialized");
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signUp = async (email: string, password: string) => {
    if (!auth || !firestore) throw new Error("Firebase not initialized");

    let role = UserRole.STUDENT;
    if (email.includes('@admin')) {
      role = UserRole.ADMIN;
    } else if (!email.includes('@student')) {
      throw new Error("Invalid email domain. Please use a valid student or admin email.");
    }
    
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;

    const newUser: AppUser = {
      uid: firebaseUser.uid,
      name: firebaseUser.displayName || email.split('@')[0],
      email: firebaseUser.email || '',
      role: role,
      avatarUrl: firebaseUser.photoURL || `https://picsum.photos/seed/${firebaseUser.uid}/40/40`,
    };
    
    const userRef = doc(firestore, 'users', firebaseUser.uid);
    await setDoc(userRef, { ...newUser, createdAt: serverTimestamp() });
    
    setUser(newUser);
    
    if (newUser.role === UserRole.ADMIN) {
      router.push('/dashboard/admin');
    } else {
      router.push('/dashboard/student');
    }
  };

  const logout = async () => {
    if (auth) {
      try {
        await signOut(auth);
        setUser(null);
        router.push('/');
      } catch (error) {
        console.error("Error signing out: ", error);
      }
    }
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, signIn, signUp, logout }}>
      {loading ? <div>Loading...</div> : children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
