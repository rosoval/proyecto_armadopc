import { useState, useEffect } from 'react';
import Header from './components/Header/Header';
import PcBuilder from './components/PcBuilder/PcBuilder';
import InfoComponents from './components/InfoComponents/InfoComponents';
import AssemblyGuide from './components/AssemblyGuide/AssemblyGuide';
import Footer from './components/Footer/Footer';
import AuthModal from './components/AuthModal/AuthModal';
import { useAuth } from './context/useAuth';
import './App.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

// Organiza las pantallas principales, carga las categorías y abre el acceso a la cuenta.
export default function App() {
  const { login, authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('info');
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');
  const [authOpen, setAuthOpen] = useState(false);

  // Pide al servidor las categorías de componentes una vez al abrir la aplicación.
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

  return (
    <div className="app-container">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAuth={() => setAuthOpen(true)}
      />
      {authOpen && (
        <AuthModal
          onClose={() => setAuthOpen(false)}
          onSuccess={(data) => {
            login(data.user);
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
          ) : authLoading ? (
            <div className="loading-container">Comprobando sesión...</div>
          ) : categoriesError ? (
            <div className="app-error" role="alert">{categoriesError}</div>
          ) : (
            <PcBuilder
              categories={categories}
              onRequestAuth={() => setAuthOpen(true)}
            />
          )
        )}
      </main>

      <Footer />
    </div>
  );
}