import { useState, useEffect } from 'react';
import Header from './components/Header/Header';
import PcBuilder from './components/PcBuilder/PcBuilder';
import InfoComponents from './components/InfoComponents/InfoComponents';
import AssemblyGuide from './components/AssemblyGuide/AssemblyGuide';
import Footer from './components/Footer/Footer';
import AuthModal from './components/AuthModal/AuthModal';
import './App.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const AUTH_TOKEN_KEY = 'authToken';

export default function App() {
  const [activeTab, setActiveTab] = useState('info');
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/api/categories`)
      .then(res => {
        if (!res.ok) {
          throw new Error(`El servidor respondió con el estado ${res.status}.`);
        }
        return res.json();
      })
      .then(data => {
        if (!Array.isArray(data?.categories)) {
          throw new Error('La respuesta del servidor no contiene una lista de categorías.');
        }
        setCategories(data.categories);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error al cargar las categorías:', err);
        setCategoriesError('No se pudieron cargar los componentes. Comprueba que el servidor y la base de datos estén funcionando.');
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) return;

    fetch(`${API_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        if (response.status === 401) {
          localStorage.removeItem(AUTH_TOKEN_KEY);
          return null;
        }
        const data = await response.json();
        if (!response.ok || !data.success || !data.user) {
          throw new Error(data.error || 'La sesión ya no es válida.');
        }
        return data.user;
      })
      .then((authenticatedUser) => {
        if (authenticatedUser) setUser(authenticatedUser);
      })
      .catch((error) => {
        console.error('No se pudo recuperar la sesión:', error);
      });
  }, []);

  function handleAuthSuccess({ token, user: authenticatedUser }) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    setUser(authenticatedUser);
  }

  function handleLogout() {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setUser(null);
  }

  return (
    <div className="app-container">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        onLogout={handleLogout}
      />
      {authOpen && (
        <AuthModal
          onClose={() => setAuthOpen(false)}
          onSuccess={(data) => {
            handleAuthSuccess(data);
            setAuthOpen(false);
          }}
        />
      )}

      <main className="main-content">
        {activeTab === 'info' && <InfoComponents />}
        {activeTab === 'guide' && <AssemblyGuide />}
        {activeTab === 'builder' && (
          loading ? (
            <div className="loading-container">Cargando componentes...</div>
          ) : categoriesError ? (
            <div className="app-error" role="alert">{categoriesError}</div>
          ) : (
            <PcBuilder
              categories={categories}
              user={user}
              onRequestAuth={() => setAuthOpen(true)}
            />
          )
        )}
      </main>

      <Footer />
    </div>
  );
}