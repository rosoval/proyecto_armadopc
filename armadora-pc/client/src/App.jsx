import { useState, useEffect } from 'react';
import Header from './components/Header/Header';
import PcBuilder from './components/PcBuilder/PcBuilder';
import InfoComponents from './components/InfoComponents/InfoComponents';
import AssemblyGuide from './components/AssemblyGuide/AssemblyGuide';
import Footer from './components/Footer/Footer';
import { fetchCategories } from './services/categoryService';
import './App.css';

export default function App() {
  const [activeTab, setActiveTab] = useState('info'); // 'info', 'guide', 'builder'
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');
  const [user, setUser] = useState(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }

    fetchCategories()
      .then(data => {
        setCategories(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error al cargar las categorías:', err);
        setCategoriesError('No se pudieron cargar los componentes. Comprueba que el servidor y la base de datos estén funcionando.');
        setLoading(false);
      });
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    window.location.reload();
  };

  return (
    <div className="app-container">
      <Header 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        user={user} 
        onLogout={handleLogout} 
      />

      <main className="main-content">
        {activeTab === 'info' && <InfoComponents />}
        {activeTab === 'guide' && <AssemblyGuide />}
        {activeTab === 'builder' && (
          loading ? (
            <div className="loading-container">Cargando componentes...</div>
          ) : categoriesError ? (
            <div className="app-error" role="alert">{categoriesError}</div>
          ) : (
            <PcBuilder categories={categories} />
          )
        )}
      </main>

      <Footer />
    </div>
  );
}