import { useNavigate } from 'react-router-dom';
import { EXERCISES } from '../lib/exerciseCounter';

export default function Exercises() {
  const navigate = useNavigate();

  return (
    <div className="page">
      <button
        className="btn btn-ghost"
        style={{ marginBottom: 20 }}
        onClick={() => navigate('/menu')}
      >
        ← Volver al menú
      </button>
      <div className="page-header">
        <h2 className="page-title">Elige un ejercicio</h2>
        <p className="page-subtitle">
          La cámara se abrirá y se contarán solo las repeticiones correctas.
        </p>
      </div>
      <div className="exercise-list">
        {Object.entries(EXERCISES).map(([key, label]) => (
          <button
            key={key}
            className="exercise-card"
            onClick={() => navigate(`/workout/${key}`)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
