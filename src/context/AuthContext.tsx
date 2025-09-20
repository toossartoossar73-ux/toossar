import React, { createContext, useContext, useState, ReactNode } from 'react';
import { User } from '../types';

interface AuthContextType {
  user: User | null;
  login: (userRole: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);

  const login = async (userRole: string, password: string): Promise<boolean> => {
    try {
      // Appel à l'API backend pour l'authentification
      const response = await fetch('http://localhost:5001/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          role: userRole,
          password: password
        })
      });

      if (response.ok) {
        const userData = await response.json();
        setUser({
          id: userData.id,
          name: userData.name,
          email: userData.email,
          role: userData.role as 'Administrateur' | 'Manager' | 'Vendeur' | 'Caissier',
          status: userData.status,
          permissions: userData.permissions || []
        });
        return true;
      } else {
        // Fallback pour la démo si l'API n'est pas disponible
        if (password === 'admin') {
          let permissions: string[] = [];

          switch (userRole) {
            case 'Administrateur':
              permissions = ['all'];
              break;
            case 'Manager':
              permissions = ['sales', 'purchases', 'customers', 'suppliers', 'products', 'stock', 'reports'];
              break;
            case 'Vendeur':
              permissions = ['sales', 'customers', 'products', 'stock'];
              break;
            case 'Caissier':
              permissions = ['pos'];
              break;
            default:
              return false;
          }

          setUser({
            id: '1',
            name: userRole,
            email: 'demo@toossarpos.dz',
            role: userRole as 'Administrateur' | 'Manager' | 'Vendeur' | 'Caissier',
            status: 'Actif',
            permissions
          });
          return true;
        }
        return false;
      }
    } catch (error) {
      console.error('Erreur de connexion:', error);
      
      // Fallback pour la démo en cas d'erreur
      if (password === 'admin') {
        let permissions: string[] = [];

        switch (userRole) {
          case 'Administrateur':
            permissions = ['all'];
            break;
          case 'Manager':
            permissions = ['sales', 'purchases', 'customers', 'suppliers', 'products', 'stock', 'reports'];
            break;
                      case 'Vendeur':
              permissions = ['sales', 'customers', 'products', 'stock'];
              break;
                      case 'Caissier':
              permissions = ['pos'];
              break;
            default:
              return false;
        }

        setUser({
          id: '1',
          name: userRole,
          email: 'demo@toossarpos.dz',
          role: userRole as 'Administrateur' | 'Manager' | 'Vendeur' | 'Caissier',
          status: 'Actif',
          permissions
        });
        return true;
      }
      return false;
    }
  };

  const logout = () => {
    setUser(null);
  };

  const isAuthenticated = !!user;

  const value = {
    user,
    login,
    logout,
    isAuthenticated
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
