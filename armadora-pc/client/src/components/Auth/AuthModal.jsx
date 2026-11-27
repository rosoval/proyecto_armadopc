import { useState } from 'react';
import './Auth.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export default function Auth({ onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const endpoint = `${API_URL}/api/auth/${isLogin ? 'login' : 'register'}`;
    
    const payload = isLogin ? { email, password } : { name, email, password };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success || !data.user) {
        throw new Error(data.error || 'Ocurrió un error en la autenticación.');
      }

      if (isLogin) {
        if (onLoginSuccess) onLoginSuccess(data.user);
        alert(`¡Bienvenido de nuevo, ${data.user.name}!`);
      } else {
        if (onLoginSuccess) onLoginSuccess(data.user);
        setSuccessMsg('¡Registro exitoso! Tu sesión ya está iniciada.');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>{isLogin ? 'Iniciar Sesión' : 'Crear Cuenta'}</h2>
        <p className="auth-subtitle">
          {isLogin ? 'Accede a tu cuenta para guardar tus configuraciones.' : 'Regístrate para comenzar a armar tu PC.'}
        </p>

        {error && <div className="auth-alert error">⚠️ {error}</div>}
        {successMsg && <div className="auth-alert success">✅ {successMsg}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          {!isLogin && (
            <div className="form-group">
              <label>Nombre completo</label>
              <input 
                type="text" 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                required 
                placeholder="Tu nombre"
              />
            </div>
          )}

          <div className="form-group">
            <label>Correo electrónico</label>
            <input 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              required 
              placeholder="correo@ejemplo.com"
            />
          </div>

          <div className="form-group">
            <label>Contraseña</label>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn-auth-submit">
            {isLogin ? 'Entrar' : 'Registrarse'}
          </button>
        </form>

        <p className="auth-switch-text">
          {isLogin ? '¿No tienes una cuenta?' : '¿Ya tienes cuenta?'}{' '}
          <button type="button" onClick={() => { setIsLogin(!isLogin); setError(''); setSuccessMsg(''); }} className="btn-link">
            {isLogin ? 'Regístrate aquí' : 'Inicia sesión'}
          </button>
        </p>
      </div>
    </div>
  );
}