import { useNavigate } from 'react-router-dom';
import { logout } from '../lib/storage';

export default function Menu() {
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/auth');
  }

  return (
    <div className="page menu-page auth-page">
      <div className="auth-logo menu-header">
        <div className="auth-logo-box">
          <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M24 8c-4 0-7 3-7 7 0 2 1 4 2 5-2 1-3 3-3 5 0 3 2 5 5 5h6c3 0 5-2 5-5 0-2-1-4-3-5 1-1 2-3 2-5 0-4-3-7-7-7z" stroke="#a78bfa" strokeWidth="2" fill="none"/>
            <path d="M18 28c-2 2-3 5-3 8 0 4 3 7 7 7h8c4 0 7-3 7-7 0-3-1-6-3-8" stroke="#a78bfa" strokeWidth="2" fill="none"/>
            <path d="M24 22c-2 0-4-2-4-4s2-4 4-4 4 2 4 4-2 4-4 4z" fill="#ec4899"/>
          </svg>
        </div>
        <h1 className="menu-logo auth-title">
          <span className="logo-mov">MOV</span><span className="logo-ia">IA</span>
        </h1>
        <p className="logo-sub menu-sub">
          Entrena en casa con realidad aumentada y guía de postura.
        </p>
      </div>
      <div className="card menu-card">
        <div className="menu-buttons">
          <button
            className="btn btn-primary menu-btn-primary"
            onClick={() => navigate('/exercises')}
          >
            Iniciar
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="5" y1="12" x2="19" y2="12"/>
              <polyline points="12 5 19 12 12 19"/>
            </svg>
          </button>
          <button
            className="btn btn-secondary menu-btn-secondary"
            onClick={() => {
              if (confirm('¿Cerrar sesión?')) handleLogout();
            }}
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}
