"use client";

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';

export enum UserRole {
  STUDENT = 'student',
  ADMIN = 'admin',
}

interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl: string;
}

interface AuthContextType {
  user: User | null;
  login: (role: UserRole) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const mockUsers = {
    [UserRole.STUDENT]: {
        id: 'student123',
        name: 'John Doe',
        email: 'john.doe@example.com',
        role: UserRole.STUDENT,
        avatarUrl: 'https://picsum.photos/seed/student-user/40/40'
    },
    [UserRole.ADMIN]: {
        id: 'admin456',
        name: 'Dr. Evelyn Reed',
        email: 'e.reed@example.com',
        role: UserRole.ADMIN,
        avatarUrl: 'https://picsum.photos/seed/admin-user/40/40'
    }
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const storedUserRole = localStorage.getItem('userRole');
    if (storedUserRole) {
      const role = storedUserRole as UserRole;
      setUser(mockUsers[role]);
    }
  }, []);
  
  useEffect(() => {
    if (user) {
        if (user.role === UserRole.STUDENT && pathname.startsWith('/dashboard/admin')) {
            router.push('/dashboard/student');
        }
    } else {
        if (pathname.startsWith('/dashboard')) {
            router.push('/');
        }
    }
  }, [user, pathname, router]);

  const login = (role: UserRole) => {
    const userToLogin = mockUsers[role];
    setUser(userToLogin);
    localStorage.setItem('userRole', role);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('userRole');
    router.push('/');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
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
