import { useContext } from 'react';
import AuthContext from './authContext';

// Permite que un componente lea los datos de sesión compartidos por AuthProvider.
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  }

  return context;
}
