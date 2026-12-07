import './Header.css';
import { useAuth } from '../../context/useAuth';

// Muestra el menú de páginas y las acciones disponibles para la cuenta actual.
export default function Header({ activeTab, setActiveTab, onOpenAuth }) {
  const { user, logout } = useAuth();

  return (
    <header className="main-header">
      <div className="header-container">
        {/* Nombre de la aplicación. */}
        <h1 className="header-title">💻 PC Builder Pro</h1>
        {/* Navegación entre las secciones principales. */}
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
        {/* Acciones de cuenta según el estado de autenticación. */}
        <div className="account-actions">
          {user ? (
            <>
              <span className="account-name">Hola, {user.name}</span>
              <button className="account-button" type="button" onClick={logout}>
                Cerrar sesión
              </button>
            </>
          ) : (
            <button className="account-button" type="button" onClick={onOpenAuth}>
              Ingresar / Registrarme
            </button>
          )}
        </div>
      </div>
    </header>
  );
}