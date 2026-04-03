import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import { getAnglesFromLandmarks, drawPoseOverlay, EXERCISE_GUIDE_HINTS } from '../lib/poseUtils';
import { createExerciseCounter } from '../lib/exerciseCounter';
import { addSession, getStats } from '../lib/storage';
import { EXERCISES, REFERENCE_VIDEOS } from '../lib/exerciseCounter';
import { ErrorBoundary } from '../components/ErrorBoundary';
import {
  WorkoutPauseIconButton,
  WorkoutResetIconButton,
  WorkoutRepsAndSeries,
} from '../components/WorkoutHudBar';

const POSE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const WASM_PATH = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/wasm';

/** Repeticiones por segmento encendido en la barra de series (10 barras) */
const REPS_PER_SERIE = 10;

function formatTimerMmSs(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function WorkoutInner() {
  const { exercise } = useParams();
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const poseLandmarkerRef = useRef(null);
  const animationRef = useRef(null);
  const [count, setCount] = useState(0);
  const [status, setStatus] = useState('Solicitando permiso de cámara...');
  const [statusColor, setStatusColor] = useState('gray');
  const [stats, setStats] = useState({});
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);
  const [videoAspect, setVideoAspect] = useState({ w: 4, h: 3 });
  const [isPaused, setIsPaused] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  const counterRef = useRef(null);
  const pausedRef = useRef(false);
  const lastSoundRef = useRef({ correct: 0 });

  useEffect(() => {
    if (!exercise || !EXERCISES[exercise]) {
      navigate('/exercises');
      return;
    }
    counterRef.current = createExerciseCounter(exercise);
    setStats(getStats());
  }, [exercise, navigate]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setTimerSeconds((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        setStatus('Solicitando permiso de cámara...');
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user' },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;

        const video = videoRef.current;
        if (!video) {
          setError('Error: elemento de video no disponible.');
          return;
        }
        video.srcObject = stream;
        await video.play();
        if (cancelled) return;

        setStatus('Cargando modelo de detección...');
        const vision = await FilesetResolver.forVisionTasks(WASM_PATH);
        if (cancelled) return;

        const landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: POSE_MODEL },
          runningMode: 'VIDEO',
        });
        if (cancelled) return;
        poseLandmarkerRef.current = landmarker;

        setReady(true);
        setStatus('En espera - Empieza el movimiento');
      } catch (err) {
        if (!cancelled) {
          console.error('Workout init error:', err);
          setError(err.message || 'Error al iniciar la cámara. Permite el acceso en tu navegador.');
        }
      }
    }

    init();
    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  useEffect(() => {
    if (!ready || !videoRef.current || !canvasRef.current || !poseLandmarkerRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const landmarker = poseLandmarkerRef.current;
    const counter = counterRef.current;
    if (!counter || !ctx) return;

    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    let running = true;

    function detect() {
      if (!running) return;
      try {
        if (pausedRef.current) {
          animationRef.current = requestAnimationFrame(detect);
          return;
        }

        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 480;
        }

        let state = null;
        let landmarks = null;
        let angles = null;
        if (video.readyState >= 2) {
          const timestampMs = performance.now();
          const result = landmarker.detectForVideo(video, timestampMs);
          landmarks = result?.landmarks?.[0] ?? null;
          if (landmarks) {
            angles = getAnglesFromLandmarks(landmarks);
            if (angles) {
              state = counter.update(angles);
              setCount(state.count);

              if (state.is_neutral) {
                setStatus('En espera - Empieza el movimiento');
                setStatusColor('gray');
              } else if (state.is_correct_now) {
                setStatus('Movimiento correcto');
                setStatusColor('green');
                if (state.count > lastSoundRef.current.correct) {
                  lastSoundRef.current.correct = state.count;
                }
              } else {
                setStatus('Corrige tu postura');
                setStatusColor('orange');
              }
            } else {
              setStatus('No se detecta cuerpo');
              setStatusColor('orange');
            }
          } else {
            setStatus('No se detecta cuerpo');
            setStatusColor('orange');
          }
        }

        if (canvas.width && canvas.height) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          if (landmarks) {
            drawPoseOverlay(
              ctx,
              landmarks,
              canvas.width,
              canvas.height,
              state ? state.is_correct_now : false,
              state ? state.is_neutral : true
            );
          }
        }
      } catch (e) {
        console.warn('Detect loop:', e);
      }
      animationRef.current = requestAnimationFrame(detect);
    }

    detect();

    return () => {
      running = false;
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [ready, exercise]);

  function handleStop() {
    if (counterRef.current?.state.count > 0) {
      addSession(exercise, counterRef.current.state.count);
      setStats(getStats());
    }
    navigate('/exercises');
  }

  function handleReset() {
    counterRef.current?.reset();
    setCount(0);
    setStatus('En espera - Empieza el movimiento');
    setStatusColor('gray');
    lastSoundRef.current.correct = 0;
    if (pausedRef.current) {
      pausedRef.current = false;
      setIsPaused(false);
    }
    const v = videoRef.current;
    if (v) {
      v.play().catch(() => {});
    }
  }

  function togglePause() {
    if (!ready) return;
    const next = !pausedRef.current;
    pausedRef.current = next;
    setIsPaused(next);
    const v = videoRef.current;
    if (v) {
      if (next) v.pause();
      else v.play().catch(() => {});
    }
  }

  function toggleManualTimer() {
    setTimerRunning((r) => !r);
  }

  function resetManualTimer() {
    setTimerRunning(false);
    setTimerSeconds(0);
  }

  const exerciseLabel = EXERCISES[exercise] || exercise;
  const referenceVideoSrc = REFERENCE_VIDEOS[exercise] || null;
  const guideText = EXERCISE_GUIDE_HINTS[exercise] || '';
  const statsText = Object.keys(stats).length
    ? Object.entries(stats)
        .map(([k, v]) => `${EXERCISES[k] || k}: ${v}`)
        .join(' | ')
    : 'Sin datos';

  const seriesFilled = Math.min(10, Math.floor(count / REPS_PER_SERIE));

  if (error) {
    return (
      <div className="page workout-error-page">
        <div className="workout-error-card">
          <h3>Error de cámara</h3>
          <p className="error-msg">{error}</p>
          <p className="workout-error-hint">
            Asegúrate de permitir el acceso a la cámara en tu navegador.
            Si la bloqueaste, recarga la página y acepta cuando lo solicite.
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/exercises')}>
            Volver a ejercicios
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page workout-page">
      <header className="workout-header">
        <button type="button" className="btn btn-ghost workout-back" onClick={() => navigate('/exercises')}>
          Volver
        </button>
        {ready && <span className="workout-live-pill">En vivo</span>}
        <h1 className="workout-headline">{exerciseLabel}</h1>
        <div className="workout-toolbar">
          <WorkoutPauseIconButton ready={ready} isPaused={isPaused} onPauseToggle={togglePause} />
          <WorkoutResetIconButton ready={ready} onReset={handleReset} />
          <button type="button" className="btn btn-danger workout-btn-stop" onClick={handleStop}>
            Detener
          </button>
        </div>
      </header>

      <section className="workout-stage card">
        <div className="workout-stage-grid">
          <div className="workout-camera-column">
            <div className="workout-column-heading">
              <span className="workout-column-icon" aria-hidden>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
              </span>
              <h2 className="workout-column-title">Tu cámara</h2>
            </div>
            <div className="camera-stage-wrap">
              <div className="camera-container">
                <div
                  className="camera-viewport"
                  style={{
                    ['--cam-vw']: videoAspect.w,
                    ['--cam-vh']: videoAspect.h,
                  }}
                >
                  <div className="camera-aspect-box">
                    <video
                      ref={videoRef}
                      className={`camera-video camera-mirror ${ready ? 'camera-visible' : ''}`}
                      playsInline
                      muted
                      autoPlay
                      onLoadedMetadata={(e) => {
                        const v = e.target;
                        if (v.videoWidth > 0 && v.videoHeight > 0) {
                          setVideoAspect({ w: v.videoWidth, h: v.videoHeight });
                        }
                      }}
                    />
                    {ready && <canvas ref={canvasRef} className="camera-overlay camera-mirror" />}
                  </div>
                </div>
                {!ready && (
                  <div className="camera-loading">
                    <div className="camera-loading-spinner" />
                    <p>{status}</p>
                  </div>
                )}
              </div>
              <p className="camera-caption">
                Imagen tal como la entrega tu cámara o webcam, sin recortes ni encuadre automático.
              </p>
            </div>
          </div>

          <aside className="workout-guides-panel">
            <div className="workout-guide-card">
              <h3 className="workout-guide-title">Cómo hacerlo</h3>
              <p className="workout-guide-body">{guideText}</p>
            </div>

            <div className="workout-guide-card workout-legend-card">
              <h3 className="workout-guide-title">Colores del esqueleto</h3>
              <ul className="workout-legend workout-legend--inline">
                <li>
                  <span className="workout-legend-dot workout-legend-neutral" />
                  <span>
                    <strong>Neutro</strong> — reposo
                  </span>
                </li>
                <li>
                  <span className="workout-legend-dot workout-legend-ok" />
                  <span>
                    <strong>Correcto</strong> — válido
                  </span>
                </li>
                <li>
                  <span className="workout-legend-dot workout-legend-warn" />
                  <span>
                    <strong>Ajusta</strong> — postura
                  </span>
                </li>
              </ul>
            </div>

            <div className="workout-guides-row">
              <div className="workout-guide-card workout-timer-card">
                <h3 className="workout-guide-title">Temporizador</h3>
                <p className="workout-guide-muted workout-timer-hint">Inicia, pausa o reinicia cuando quieras.</p>
                <div className="workout-manual-timer-display" aria-live="polite">
                  <span className="workout-manual-timer-digits">{formatTimerMmSs(timerSeconds)}</span>
                </div>
                <div className="workout-manual-timer-actions">
                  <button
                    type="button"
                    className={`btn ${timerRunning ? 'btn-secondary' : 'btn-primary'}`}
                    onClick={toggleManualTimer}
                  >
                    {timerRunning ? 'Pausar' : 'Iniciar'}
                  </button>
                  <button type="button" className="btn btn-ghost workout-manual-timer-reset" onClick={resetManualTimer}>
                    Reiniciar
                  </button>
                </div>
              </div>

              <div className="workout-guide-card workout-reference-card">
                <h3 className="workout-guide-title">Video de referencia</h3>
                {referenceVideoSrc ? (
                  <video
                    className="workout-reference-video"
                    key={referenceVideoSrc}
                    src={referenceVideoSrc}
                    controls
                    playsInline
                    autoPlay
                    loop
                    muted
                    preload="auto"
                  >
                    Tu navegador no reproduce video embebido.
                  </video>
                ) : (
                  <p className="workout-guide-muted workout-reference-placeholder">Próximamente</p>
                )}
              </div>
            </div>

            <div className="workout-guide-card workout-stats-card">
              <h3 className="workout-guide-title">Estado de la sesión</h3>
              <WorkoutRepsAndSeries count={count} seriesFilled={seriesFilled} seriesTotal={10} />
              <p className={`status-text status-${statusColor}`}>{status}</p>
              <p className="progress-text">Progreso total: {statsText}</p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}

export default function Workout() {
  return (
    <ErrorBoundary>
      <WorkoutInner />
    </ErrorBoundary>
  );
}
