import { useNavigate } from 'react-router-dom';
import { setProfileLevel, PROFILE_LEVELS } from '../lib/storage';

export default function Profile() {
  const navigate = useNavigate();

  function handleSelect(level) {
    setProfileLevel(level);
    navigate('/menu');
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2 className="page-title">¿Cuál es tu nivel?</h2>
        <p className="page-subtitle">Selecciona tu perfil para personalizar tu experiencia</p>
      </div>
      <div className="profile-cards">
        {Object.entries(PROFILE_LEVELS).map(([key, { label, description }]) => (
          <button
            key={key}
            className="profile-card"
            onClick={() => handleSelect(key)}
          >
            <span className="profile-label">{label}</span>
            <p className="profile-desc">{description}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
