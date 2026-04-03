/** Controles e indicadores del HUD en la vista de entreno (tema oscuro MOVIA). */

export function WorkoutPauseIconButton({ ready, isPaused, onPauseToggle }) {
  return (
    <button
      type="button"
      className="workout-tb-ic"
      disabled={!ready}
      onClick={onPauseToggle}
      aria-label={isPaused ? 'Reanudar' : 'Pausar'}
      title={isPaused ? 'Reanudar' : 'Pausar'}
    >
      {isPaused ? (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M8 5v14l11-7z" />
        </svg>
      ) : (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
        </svg>
      )}
    </button>
  );
}

export function WorkoutResetIconButton({ ready, onReset }) {
  return (
    <button
      type="button"
      className="workout-tb-ic"
      disabled={!ready}
      onClick={onReset}
      aria-label="Reiniciar contador"
      title="Reiniciar"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M3 12a9 9 0 1 0 3-7.1" strokeLinecap="round" />
        <path d="M3 4v4h4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

export function WorkoutRepsAndSeries({ count, seriesFilled, seriesTotal = 10 }) {
  return (
    <div className="workout-session-widgets">
      <div className="workout-session-reps">
        <span className="workout-hud-label workout-hud-label--session">Repeticiones</span>
        <div className="workout-hud-flip">
          <div className="workout-hud-flip-inner">
            <span className="workout-hud-flip-line" aria-hidden />
            <span className="workout-hud-flip-num">{count}</span>
          </div>
        </div>
      </div>
      <div className="workout-session-series">
        <span className="workout-hud-label workout-hud-label--series">Series</span>
        <div
          className="workout-hud-series-bar"
          role="img"
          aria-label={`${seriesFilled} de ${seriesTotal} segmentos completados`}
        >
          {Array.from({ length: seriesTotal }, (_, i) => (
            <div
              key={i}
              className={`workout-hud-series-seg ${i < seriesFilled ? 'workout-hud-series-seg--on' : ''}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
