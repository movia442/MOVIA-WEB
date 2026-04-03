import { Link } from 'react-router-dom';

export default function ForgotPassword() {
  return (
    <div className="page auth-page">
      <div className="auth-logo">
        <h2 className="auth-title">Recuperar contraseña</h2>
        <p className="logo-sub">Funcionalidad próximamente</p>
      </div>
      <div className="card">
        <p style={{ textAlign: 'center', marginBottom: 16 }}>
          Por ahora, inicia sesión con Google o contacta al administrador.
        </p>
        <Link to="/auth" className="btn btn-primary" style={{ display: 'block', textAlign: 'center' }}>
          Volver a iniciar sesión
        </Link>
      </div>
    </div>
  );
}
