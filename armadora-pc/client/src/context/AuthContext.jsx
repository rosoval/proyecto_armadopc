import { useEffect, useState } from 'react';
import AuthContext from './authContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

// Comparte el usuario y las acciones de sesión con todos los componentes del cliente.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Al iniciar, pregunta al servidor si la cookie del navegador todavía representa una sesión válida.
  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    fetch(`${API_URL}/api/auth/me`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = await response.json();
        if (response.status === 401) return null;
        if (!response.ok || !data.success || !data.user) {
          throw new Error(data.error || 'La sesión ya no es válida.');
        }
        return data.user;
      })
      .then((authenticatedUser) => {
        if (active && authenticatedUser) setUser(authenticatedUser);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          console.error('No se pudo recuperar la sesión:', error);
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  // Actualiza la sesión local después de que el servidor autentica al usuario.
  function login(authenticatedUser) {
    setUser(authenticatedUser);
    setAuthLoading(false);
  }

  // Pide al servidor cerrar la sesión y quita al usuario del estado local.
  async function logout() {
    try {
      const response = await fetch(`${API_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'No se pudo cerrar la sesión.');
      }
      setUser(null);
    } catch (error) {
      console.error('No se pudo cerrar la sesión:', error);
    }
  }

  return (
    <AuthContext.Provider value={{ user, authLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
