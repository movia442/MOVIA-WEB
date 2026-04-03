/**
 * Utilidades para calcular ángulos desde landmarks de MediaPipe Pose
 * Índices según MediaPipe Pose: https://developers.google.com/mediapipe/solutions/vision/pose_landmarker
 */

/** Índices de cara (0-10): nariz, ojos, orejas, boca */
const FACE_INDICES = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

/**
 * Filtra landmarks para excluir puntos del rostro (solo cuerpo: hombros, codos, caderas, etc.)
 */
export function getBodyOnlyLandmarks(landmarks) {
  if (!landmarks || landmarks.length < 33) return null;
  return landmarks.filter((_, i) => !FACE_INDICES.has(i));
}

/**
 * Filtra POSE_CONNECTIONS para excluir conexiones que involucran puntos del rostro.
 * Devuelve conexiones con índices re-mapeados (11->0, 12->1, ...) para usar con getBodyOnlyLandmarks.
 * Acepta Connection[] con {start, end} o [start, end].
 */
export function getBodyOnlyConnections(poseConnections) {
  if (!poseConnections) return [];
  return poseConnections
    .map((c) => (Array.isArray(c) ? [c[0], c[1]] : [c.start, c.end]))
    .filter(([a, b]) => !FACE_INDICES.has(a) && !FACE_INDICES.has(b))
    .map(([a, b]) => ({ start: a - 11, end: b - 11 }));
}

const L_SHOULDER = 11;
const R_SHOULDER = 12;
const L_ELBOW = 13;
const R_ELBOW = 14;
const L_WRIST = 15;
const R_WRIST = 16;
const L_HIP = 23;
const R_HIP = 24;
const L_KNEE = 25;
const R_KNEE = 26;
const L_ANKLE = 27;
const R_ANKLE = 28;

function calcAngle(a, b, c) {
  const ba = [a.x - b.x, a.y - b.y];
  const bc = [c.x - b.x, c.y - b.y];
  const normBa = Math.sqrt(ba[0] * ba[0] + ba[1] * ba[1]);
  const normBc = Math.sqrt(bc[0] * bc[0] + bc[1] * bc[1]);
  if (normBa === 0 || normBc === 0) return 0;
  const cos = (ba[0] * bc[0] + ba[1] * bc[1]) / (normBa * normBc);
  const clamped = Math.max(-1, Math.min(1, cos));
  return (Math.acos(clamped) * 180) / Math.PI;
}

const L_HEEL = 29;
const R_HEEL = 30;
const L_FOOT = 31;
const R_FOOT = 32;

export function getAnglesFromLandmarks(landmarks) {
  if (!landmarks || landmarks.length < 33) return null;

  const get = (i) => landmarks[i];

  const leftElbow = calcAngle(get(L_SHOULDER), get(L_ELBOW), get(L_WRIST));
  const rightElbow = calcAngle(get(R_SHOULDER), get(R_ELBOW), get(R_WRIST));
  const elbow = (leftElbow + rightElbow) / 2;

  const leftKnee = calcAngle(get(L_HIP), get(L_KNEE), get(L_ANKLE));
  const rightKnee = calcAngle(get(R_HIP), get(R_KNEE), get(R_ANKLE));
  const knee = (leftKnee + rightKnee) / 2;

  const leftHip = calcAngle(get(L_SHOULDER), get(L_HIP), get(L_KNEE));
  const rightHip = calcAngle(get(R_SHOULDER), get(R_HIP), get(R_KNEE));
  const hip = (leftHip + rightHip) / 2;

  const kneeMin = Math.min(leftKnee, rightKnee);
  const kneeMax = Math.max(leftKnee, rightKnee);

  /** Abducción horizontal del hombro: ángulo cadera‑hombro‑codo (sube al abrir brazos lateralmente). */
  const leftShoulderAbd = calcAngle(get(L_HIP), get(L_SHOULDER), get(L_ELBOW));
  const rightShoulderAbd = calcAngle(get(R_HIP), get(R_SHOULDER), get(R_ELBOW));
  const shoulderAbduction = (leftShoulderAbd + rightShoulderAbd) / 2;

  return { knee, hip, elbow, kneeMin, kneeMax, shoulderAbduction };
}

/**
 * Convierte landmarks normalizados (0-1) a coordenadas en píxeles.
 */
function landmarksToPixels(landmarks, width, height) {
  const pts = {};
  const CONNECTIONS = {
    L_SHOULDER: 11, R_SHOULDER: 12, L_ELBOW: 13, R_ELBOW: 14,
    L_WRIST: 15, R_WRIST: 16, L_HIP: 23, R_HIP: 24, L_KNEE: 25,
    R_KNEE: 26, L_ANKLE: 27, R_ANKLE: 28, L_HEEL: 29, R_HEEL: 30,
    L_FOOT: 31, R_FOOT: 32,
  };
  for (const [name, idx] of Object.entries(CONNECTIONS)) {
    const lm = landmarks[idx];
    if (lm) {
      pts[name] = [Math.round(lm.x * width), Math.round(lm.y * height)];
    }
  }
  return pts;
}

/**
 * Dibuja el esqueleto de la pose sobre el canvas (estilo AR).
 * - Gris: posición neutra
 * - Verde: movimiento correcto
 * - Naranja: corrige postura
 */
export function drawPoseOverlay(ctx, landmarks, width, height, isCorrect, isNeutral) {
  if (!landmarks || landmarks.length < 33) return;
  const pts = landmarksToPixels(landmarks, width, height);

  const color = isNeutral ? '#a3a1a1' : isCorrect ? '#24c26d' : '#e8912d';
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';

  const line = (a, b) => {
    if (pts[a] && pts[b]) {
      ctx.beginPath();
      ctx.moveTo(pts[a][0], pts[a][1]);
      ctx.lineTo(pts[b][0], pts[b][1]);
      ctx.stroke();
    }
  };

  line('L_SHOULDER', 'R_SHOULDER');
  line('L_SHOULDER', 'L_HIP');
  line('R_SHOULDER', 'R_HIP');
  line('L_HIP', 'R_HIP');
  line('L_SHOULDER', 'L_ELBOW');
  line('L_ELBOW', 'L_WRIST');
  line('R_SHOULDER', 'R_ELBOW');
  line('R_ELBOW', 'R_WRIST');
  line('L_HIP', 'L_KNEE');
  line('L_KNEE', 'L_ANKLE');
  line('L_ANKLE', 'L_HEEL');
  line('L_HEEL', 'L_FOOT');
  line('R_HIP', 'R_KNEE');
  line('R_KNEE', 'R_ANKLE');
  line('R_ANKLE', 'R_HEEL');
  line('R_HEEL', 'R_FOOT');

  ctx.fillStyle = '#ffff00';
  for (const pt of Object.values(pts)) {
    ctx.beginPath();
    ctx.arc(pt[0], pt[1], 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Textos de guía por ejercicio (panel en la vista de entreno) */
export const EXERCISE_GUIDE_HINTS = {
  sentadilla: 'Coloca el cuerpo completo en el encuadre. Mantén el torso erguido y baja hasta aproximadamente 90° en rodillas.',
  flexion: 'De pie: flexiona un poco rodillas y cadera para impulsar el salto y aterriza extendiendo. Mantén el torso estable.',
  rodillas: 'Alterna elevando cada rodilla hacia el pecho, manteniendo buena postura.',
  laterales: 'Brazos a los lados del cuerpo; súbelos hasta la altura de los hombros.',
  desplantes: 'Da un paso largo hacia adelante; la rodilla delantera no debe rebasar la línea del tobillo.',
};
