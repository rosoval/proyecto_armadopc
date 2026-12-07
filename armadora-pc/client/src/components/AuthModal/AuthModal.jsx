import { useState } from 'react';
import './AuthModal.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

// Presenta el formulario de registro o inicio de sesión y envía los datos al servidor.
export default function AuthModal({ onClose, onSuccess }) {
  const [mode, setMode] = useState('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Envía el registro o inicio de sesión y recibe el usuario autenticado.
  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, email, password }),
      });
      const data = await response.json();

      if (!response.ok || !data.success || !data.user) {
        throw new Error(data.error || 'No se pudo completar la solicitud.');
      }

      onSuccess(data);
    } catch (requestError) {
      setError(
        requestError instanceof TypeError
          ? 'No se pudo conectar con el servidor. Comprueba que esté funcionando.'
          : requestError.message,
      );
    } finally {
      setSubmitting(false);
    }
  }

  // Cambia entre los modos de registro e inicio de sesión.
  function changeMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  return (
    // Fondo modal que también permite cerrar al hacer clic fuera del diálogo.
    <div className="auth-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        className="auth-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
      >
        {/* Título, descripción y cierre del diálogo. */}
        <button className="auth-close" type="button" onClick={onClose} aria-label="Cerrar">
          &times;
        </button>
        <p className="auth-eyebrow">PC Builder Pro</p>
        <h2 id="auth-title">{mode === 'register' ? 'Crea tu cuenta' : 'Bienvenido de nuevo'}</h2>
        <p className="auth-description">
          {mode === 'register'
            ? 'Guarda tu experiencia y empieza a armar tu PC.'
            : 'Inicia sesión para continuar.'}
        </p>

        {/* Selector del modo de autenticación. */}
        <div className="auth-switch" role="tablist" aria-label="Acceso a la cuenta">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={mode === 'register' ? 'selected' : ''}
            onClick={() => changeMode('register')}
          >
            Registrarme
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'selected' : ''}
            onClick={() => changeMode('login')}
          >
            Iniciar sesión
          </button>
        </div>

        {/* Formulario y mensajes de validación. */}
        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <label>
              Nombre
              <input
                type="text"
                name="name"
                autoComplete="name"
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </label>
          )}
          <label>
            Correo electrónico
            <input
              type="email"
              name="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Contraseña
            <input
              type="password"
              name="password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            {mode === 'register' && <span className="auth-hint">Usa entre 8 y 128 caracteres.</span>}
          </label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit" disabled={submitting}>
            {submitting
              ? 'Un momento...'
              : mode === 'register'
                ? 'Crear cuenta'
                : 'Iniciar sesión'}
          </button>
        </form>
      </section>
    </div>
  );
}