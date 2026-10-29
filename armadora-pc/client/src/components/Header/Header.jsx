import React, { useState } from 'react';
import AuthModal from '../Auth/AuthModal';
import './Header.css'; // Asegúrate de importar sus estilos

export default function Header({ activeTab, setActiveTab, user, onLogout }) {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');

  const openAuth = (mode) => {
    setAuthMode(mode);
    setShowAuthModal(true);
  };

  return (
    <header className="main-header">
      <div className="header-container">
        {/* Título / Logo */}
        <h1 className="header-title" onClick={() => setActiveTab('info')}>
          🖥️ PC Builder Pro
        </h1>

        {/* Pestañas de Navegación */}
        <nav>
          <ul className="nav-tabs">
            <li>
              <button 
                className={`nav-button ${activeTab === 'info' ? 'active' : ''}`}
                onClick={() => setActiveTab('info')}
              >
                ¿Qué hace cada componente?
              </button>
            </li>
            <li>
              <button 
                className={`nav-button ${activeTab === 'guide' ? 'active' : ''}`}
                onClick={() => setActiveTab('guide')}
              >
                Tutorial de Armado
              </button>
            </li>
            <li>
              <button 
                className={`nav-button ${activeTab === 'builder' ? 'active' : ''}`}
                onClick={() => setActiveTab('builder')}
              >
                Sistema de Armado
              </button>
            </li>
          </ul>
        </nav>

        {/* Acceso / Usuario en el Header */}
        <div className="header-auth">
          {user ? (
            <>
              <span className="user-greeting">👤 {user.name}</span>
              <button className="btn-logout-nav" onClick={onLogout}>
                Cerrar Sesión
              </button>
            </>
          ) : (
            <>
              <button className="btn-login-nav" onClick={() => openAuth('login')}>
                Iniciar Sesión
              </button>
              <button className="btn-register-nav" onClick={() => openAuth('register')}>
                Registrarse
              </button>
            </>
          )}
        </div>
      </div>

      {/* Modal flotante */}
      {showAuthModal && (
        <div className="auth-modal-overlay">
          <div className="auth-modal-container">
            <button className="btn-close-modal" onClick={() => setShowAuthModal(false)}>
              ✕
            </button>
            <AuthModal 
              initialMode={authMode}
              onLoginSuccess={() => {
                setShowAuthModal(false);
                window.location.reload();
              }} 
            />
          </div>
        </div>
      )}
    </header>
  );
}