import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { saveUserFromForm, saveUserFromGoogle } from '../lib/storage';
import { hasGoogleClientId, initGoogleSignIn } from '../lib/googleAuth';

export default function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [lastname, setLastname] = useState('');
  const [birthdate, setBirthdate] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loadingGoogle, setLoadingGoogle] = useState(false);

  function handleGoogleSignUp() {
    setError('');
    setLoadingGoogle(true);
    initGoogleSignIn((userData, err) => {
      setLoadingGoogle(false);
      if (err) {
        setError(err);
        return;
      }
      if (userData) {
        saveUserFromGoogle(userData.email, userData.name, userData.picture);
        navigate('/profile');
      }
    });
  }

  function handleRegister(e) {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Ingresa tu nombre.');
      return;
    }
    if (!lastname.trim()) {
      setError('Ingresa tus apellidos.');
      return;
    }
    if (!birthdate.trim()) {
      setError('Ingresa tu fecha de nacimiento (DD/MM/AAAA).');
      return;
    }
    if (!email.trim()) {
      setError('Ingresa tu correo electrónico.');
      return;
    }
    if (!password || password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    saveUserFromForm(name, lastname, birthdate, email, password);
    navigate('/profile');
  }

  return (
    <div className="page auth-page">
      <Link to="/auth" className="link" style={{ display: 'inline-block', marginBottom: 16, alignSelf: 'flex-start' }}>
        ← Volver
      </Link>
      <div className="auth-logo">
        <div className="auth-logo-box">
          <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M24 8c-4 0-7 3-7 7 0 2 1 4 2 5-2 1-3 3-3 5 0 3 2 5 5 5h6c3 0 5-2 5-5 0-2-1-4-3-5 1-1 2-3 2-5 0-4-3-7-7-7z" stroke="#a78bfa" strokeWidth="2" fill="none"/>
            <path d="M18 28c-2 2-3 5-3 8 0 4 3 7 7 7h8c4 0 7-3 7-7 0-3-1-6-3-8" stroke="#a78bfa" strokeWidth="2" fill="none"/>
            <path d="M24 22c-2 0-4-2-4-4s2-4 4-4 4 2 4 4-2 4-4 4z" fill="#ec4899"/>
          </svg>
        </div>
        <h2 className="auth-title">Crear cuenta</h2>
        <p className="logo-sub">Regístrate para guardar tu progreso</p>
      </div>
      <form onSubmit={handleRegister} className="card">
        <div className="input-group">
          <label>Nombre</label>
          <div className="input-wrap">
            <span className="input-icon" aria-hidden>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            </span>
            <input
              type="text"
              placeholder="Tu nombre"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        </div>
        <div className="input-group">
          <label>Apellidos</label>
          <div className="input-wrap">
            <span className="input-icon" aria-hidden>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            </span>
            <input
              type="text"
              placeholder="Tus apellidos"
              value={lastname}
              onChange={(e) => setLastname(e.target.value)}
            />
          </div>
        </div>
        <div className="input-group">
          <label>Fecha de nacimiento</label>
          <div className="input-wrap">
            <span className="input-icon" aria-hidden>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/>
                <line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
            </span>
            <input
              type="text"
              placeholder="DD/MM/AAAA"
              value={birthdate}
              onChange={(e) => setBirthdate(e.target.value)}
            />
          </div>
        </div>
        <div className="input-group">
          <label>Correo electrónico</label>
          <div className="input-wrap">
            <span className="input-icon" aria-hidden>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
            </span>
            <input
              type="email"
              placeholder="tu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>
        <div className="input-group">
          <label>Contraseña</label>
          <div className="input-wrap">
            <span className="input-icon" aria-hidden>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
            </span>
            <input
              type="password"
              placeholder="Mínimo 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>
        {error && <p className="error-msg">{error}</p>}
        <button type="submit" className="btn btn-primary btn-login">
          Registrarme
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="5" y1="12" x2="19" y2="12"/>
            <polyline points="12 5 19 12 12 19"/>
          </svg>
        </button>

        {hasGoogleClientId() && (
          <>
            <p className="auth-divider">o regístrate con</p>
            <button
              type="button"
              className="btn btn-google"
              onClick={handleGoogleSignUp}
              disabled={loadingGoogle}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z" fill="#4285F4"/>
                <path d="M9 18c2.43 0 4.467-.806 6.168-2.18l-2.908-2.258c-.806.54-1.837.86-3.26.86-2.513 0-4.646-1.697-5.413-4.07H.957v2.332C2.438 15.983 5.482 18 9 18z" fill="#34A853"/>
                <path d="M3.587 10.712c-.18-.54-.282-1.117-.282-1.71 0-.593.102-1.17.282-1.71V5.67H.957C.347 6.983 0 8.44 0 9.998c0 1.557.348 3.015.957 4.327l2.63-2.054z" fill="#FBBC05"/>
                <path d="M9 3.58c1.414 0 2.683.478 3.696 1.42l2.775-2.775C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 5.67l2.63 2.332C4.354 5.272 6.487 3.58 9 3.58z" fill="#EA4335"/>
              </svg>
              {loadingGoogle ? 'Conectando...' : 'Google'}
            </button>
          </>
        )}

        <p style={{ textAlign: 'center', marginTop: 20, marginBottom: 0 }}>
          ¿Ya tienes cuenta? <Link to="/auth" className="link">Inicia sesión</Link>
        </p>
      </form>
    </div>
  );
}
