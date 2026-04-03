import math
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, Tuple, Optional

import cv2
import mediapipe as mp
import numpy as np
from mediapipe.tasks import python
from mediapipe.tasks.python import vision


MODEL_PATH = Path("pose_landmarker_full.task")
MODEL_URL = (
    "https://storage.googleapis.com/mediapipe-models/pose_landmarker/"
    "pose_landmarker_full/float16/1/pose_landmarker_full.task"
)


@dataclass
class JointAngle:
    name: str
    value: float
    is_valid: bool


@dataclass
class PoseResult:
    image: np.ndarray
    angles: Dict[str, JointAngle]
    landmarks: Dict[str, Tuple[int, int]]


def ensure_model_downloaded() -> Path:
    """
    Descarga el modelo de MediaPipe Tasks si no está presente en el proyecto.
    """
    if MODEL_PATH.exists():
        return MODEL_PATH

    try:
        import urllib.request

        print("Descargando modelo de pose de MediaPipe (una sola vez)...")
        urllib.request.urlretrieve(MODEL_URL, MODEL_PATH)
    except Exception as e:
        raise RuntimeError(
            "No se pudo descargar el modelo de MediaPipe Pose. "
            "Verifica tu conexión a internet o descarga manualmente el archivo "
            f"desde:\n{MODEL_URL}\ny guárdalo como {MODEL_PATH.name} en la carpeta del proyecto."
        ) from e

    return MODEL_PATH


class PoseEstimator:
    """
    Encapsula MediaPipe Tasks PoseLandmarker y cálculo de ángulos articulares.
    Funciona cuadro a cuadro (modo IMAGE) para simplificar la integración.
    Aplica suavizado temporal para reducir el temblor de los puntos.
    """

    def __init__(self, min_detection_confidence: float = 0.5, smoothing_factor: float = 0.78):
        model_path = ensure_model_downloaded()
        base_options = python.BaseOptions(model_asset_path=str(model_path))
        options = vision.PoseLandmarkerOptions(
            base_options=base_options,
            running_mode=vision.RunningMode.IMAGE,
            min_pose_detection_confidence=min_detection_confidence,
            min_pose_presence_confidence=min_detection_confidence,
            min_tracking_confidence=min_detection_confidence,
            num_poses=1,
        )
        self.detector = vision.PoseLandmarker.create_from_options(options)
        # Suavizado temporal: factor entre 0 y 1 (más alto = más suave pero más lento)
        self.smoothing_factor = smoothing_factor
        self.smoothed_landmarks: Optional[Dict[str, Tuple[float, float]]] = None

    def _calc_angle(self, a, b, c) -> float:
        """
        Calcula el ángulo ABC (en grados) dados tres puntos en 2D.
        """
        a = np.array(a, dtype=np.float32)
        b = np.array(b, dtype=np.float32)
        c = np.array(c, dtype=np.float32)

        ba = a - b
        bc = c - b

        if np.linalg.norm(ba) == 0 or np.linalg.norm(bc) == 0:
            return 0.0

        cosine_angle = np.dot(ba, bc) / (np.linalg.norm(ba) * np.linalg.norm(bc))
        cosine_angle = max(min(cosine_angle, 1.0), -1.0)
        angle = math.degrees(math.acos(cosine_angle))
        return angle

    def process(self, frame_bgr: np.ndarray) -> Optional[PoseResult]:
        """
        Procesa un frame BGR y devuelve pose, ángulos y coordenadas de articulaciones clave.
        Aplica suavizado temporal para reducir el temblor.
        """
        image_rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=image_rgb)
        result = self.detector.detect(mp_image)

        if not result.pose_landmarks or len(result.pose_landmarks) == 0:
            self.smoothed_landmarks = None
            return None

        landmarks = result.pose_landmarks[0]
        h, w, _ = frame_bgr.shape

        # Obtener coordenadas actuales (normalizadas)
        def get_normalized_xy(idx: int) -> Tuple[float, float]:
            lm = landmarks[idx]
            return float(lm.x), float(lm.y)

        # Índices de pose MediaPipe (sin rostro para evitar falsos positivos)
        L_SHOULDER = 11
        R_SHOULDER = 12
        L_ELBOW = 13
        R_ELBOW = 14
        L_WRIST = 15
        R_WRIST = 16
        L_HIP = 23
        R_HIP = 24
        L_KNEE = 25
        R_KNEE = 26
        L_ANKLE = 27
        R_ANKLE = 28
        L_HEEL = 29
        R_HEEL = 30
        L_FOOT = 31
        R_FOOT = 32

        # Obtener coordenadas normalizadas actuales (sin rostro)
        current_norm = {
            "L_SHOULDER": get_normalized_xy(L_SHOULDER),
            "R_SHOULDER": get_normalized_xy(R_SHOULDER),
            "L_ELBOW": get_normalized_xy(L_ELBOW),
            "R_ELBOW": get_normalized_xy(R_ELBOW),
            "L_WRIST": get_normalized_xy(L_WRIST),
            "R_WRIST": get_normalized_xy(R_WRIST),
            "L_HIP": get_normalized_xy(L_HIP),
            "R_HIP": get_normalized_xy(R_HIP),
            "L_KNEE": get_normalized_xy(L_KNEE),
            "R_KNEE": get_normalized_xy(R_KNEE),
            "L_ANKLE": get_normalized_xy(L_ANKLE),
            "R_ANKLE": get_normalized_xy(R_ANKLE),
            "L_HEEL": get_normalized_xy(L_HEEL),
            "R_HEEL": get_normalized_xy(R_HEEL),
            "L_FOOT": get_normalized_xy(L_FOOT),
            "R_FOOT": get_normalized_xy(R_FOOT),
        }

        # Aplicar suavizado temporal (filtro exponencial móvil)
        if self.smoothed_landmarks is None:
            self.smoothed_landmarks = current_norm.copy()
        else:
            for key in current_norm:
                old_x, old_y = self.smoothed_landmarks[key]
                new_x, new_y = current_norm[key]
                # Interpolación exponencial
                self.smoothed_landmarks[key] = (
                    old_x * self.smoothing_factor + new_x * (1 - self.smoothing_factor),
                    old_y * self.smoothing_factor + new_y * (1 - self.smoothing_factor),
                )

        # Convertir coordenadas normalizadas suavizadas a píxeles
        def xy_smoothed(name: str) -> Tuple[int, int]:
            nx, ny = self.smoothed_landmarks[name]
            return int(nx * w), int(ny * h)

        pts = {
            "L_SHOULDER": xy_smoothed("L_SHOULDER"),
            "R_SHOULDER": xy_smoothed("R_SHOULDER"),
            "L_ELBOW": xy_smoothed("L_ELBOW"),
            "R_ELBOW": xy_smoothed("R_ELBOW"),
            "L_WRIST": xy_smoothed("L_WRIST"),
            "R_WRIST": xy_smoothed("R_WRIST"),
            "L_HIP": xy_smoothed("L_HIP"),
            "R_HIP": xy_smoothed("R_HIP"),
            "L_KNEE": xy_smoothed("L_KNEE"),
            "R_KNEE": xy_smoothed("R_KNEE"),
            "L_ANKLE": xy_smoothed("L_ANKLE"),
            "R_ANKLE": xy_smoothed("R_ANKLE"),
            "L_HEEL": xy_smoothed("L_HEEL"),
            "R_HEEL": xy_smoothed("R_HEEL"),
            "L_FOOT": xy_smoothed("L_FOOT"),
            "R_FOOT": xy_smoothed("R_FOOT"),
        }

        angles: Dict[str, JointAngle] = {}

        # Codo (bíceps / flexiones)
        left_elbow_angle = self._calc_angle(pts["L_SHOULDER"], pts["L_ELBOW"], pts["L_WRIST"])
        right_elbow_angle = self._calc_angle(pts["R_SHOULDER"], pts["R_ELBOW"], pts["R_WRIST"])
        elbow_angle = (left_elbow_angle + right_elbow_angle) / 2.0
        angles["elbow"] = JointAngle("elbow", elbow_angle, True)

        # Rodilla (sentadillas, levantamiento de rodilla)
        left_knee_angle = self._calc_angle(pts["L_HIP"], pts["L_KNEE"], pts["L_ANKLE"])
        right_knee_angle = self._calc_angle(pts["R_HIP"], pts["R_KNEE"], pts["R_ANKLE"])
        knee_angle = (left_knee_angle + right_knee_angle) / 2.0
        angles["knee"] = JointAngle("knee", knee_angle, True)

        # Cadera (inclinación tronco)
        left_hip_angle = self._calc_angle(pts["L_SHOULDER"], pts["L_HIP"], pts["L_KNEE"])
        right_hip_angle = self._calc_angle(pts["R_SHOULDER"], pts["R_HIP"], pts["R_KNEE"])
        hip_angle = (left_hip_angle + right_hip_angle) / 2.0
        angles["hip"] = JointAngle("hip", hip_angle, True)

        return PoseResult(image=frame_bgr, angles=angles, landmarks=pts)


def draw_pose_overlay(
    result: PoseResult,
    target_exercise: str,
    is_correct: bool,
    is_neutral: bool = True,
    show_debug_text: bool = False,
) -> np.ndarray:
    """
    Dibuja líneas y puntos sobre el cuerpo (estilo AR).
    - Color neutro (gris) cuando está en posición inicial
    - Verde cuando el movimiento es correcto
    - Rojo cuando necesita corrección
    - show_debug_text=False: vista limpia sin números (para workout)
    """
    img = result.image.copy()

    # Tres estados de color
    color_neutral = (128, 128, 128)
    color_ok = (0, 255, 0)
    color_bad = (0, 0, 255)

    if is_neutral:
        color = color_neutral
    elif is_correct:
        color = color_ok
    else:
        color = color_bad

    lm = result.landmarks

    def line(p1, p2, c):
        if p1 in lm and p2 in lm:
            cv2.line(img, lm[p1], lm[p2], c, 3)

    # Esqueleto (sin rostro para evitar falsos positivos)
    # Torso
    line("L_SHOULDER", "R_SHOULDER", color)
    line("L_SHOULDER", "L_HIP", color)
    line("R_SHOULDER", "R_HIP", color)
    line("L_HIP", "R_HIP", color)

    # Brazos
    line("L_SHOULDER", "L_ELBOW", color)
    line("L_ELBOW", "L_WRIST", color)
    line("R_SHOULDER", "R_ELBOW", color)
    line("R_ELBOW", "R_WRIST", color)

    # Piernas
    line("L_HIP", "L_KNEE", color)
    line("L_KNEE", "L_ANKLE", color)
    line("L_ANKLE", "L_HEEL", color)
    line("L_HEEL", "L_FOOT", color)
    line("R_HIP", "R_KNEE", color)
    line("R_KNEE", "R_ANKLE", color)
    line("R_ANKLE", "R_HEEL", color)
    line("R_HEEL", "R_FOOT", color)

    # Puntos en cada articulación
    for name, pt in lm.items():
        cv2.circle(img, pt, 5, (0, 255, 255), -1)

    # Solo mostrar texto si se solicita (vista de depuración)
    if show_debug_text:
        knee_angle = result.angles["knee"].value
        hip_angle = result.angles["hip"].value
        elbow_angle = result.angles["elbow"].value
        cv2.putText(img, f"Rodilla: {knee_angle:0.1f}", (10, 30),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        cv2.putText(img, f"Cadera: {hip_angle:0.1f}", (10, 60),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        cv2.putText(img, f"Codo: {elbow_angle:0.1f}", (10, 90),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        cv2.putText(img, f"Ejercicio: {target_exercise}", (10, img.shape[0] - 20),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.8, color, 2)

    return img

