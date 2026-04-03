from dataclasses import dataclass
from typing import Dict, Optional

from movia_pose import PoseResult

# Frames de confirmación (margen mínimo: no ser tan estricto con el timing)
CONFIRM_FRAMES = 3  # Para todos los ejercicios


@dataclass
class ExerciseState:
    name: str
    count: int = 0
    phase: str = "start"  # por ejemplo: "up", "down"
    is_correct_now: bool = False
    is_neutral: bool = True  # True cuando está en posición inicial o analizando
    _confirm_count: int = 0  # Frames consecutivos en posición correcta


class ExerciseCounter:
    """
    Contador de repeticiones basado en ángulos articulares.
    Usa calibración del usuario con margen de error mínimo.
    """

    def __init__(self, target_exercise: str = "sentadilla", calibration=None):
        self.target_exercise = target_exercise
        self.state = ExerciseState(name=target_exercise)
        self.calibration = calibration

    def set_exercise(self, name: str):
        self.target_exercise = name
        self.state = ExerciseState(name=name)
        self.state._confirm_count = 0

    def _get_thresholds(self) -> dict:
        """Obtiene umbrales calibrados o por defecto con margen mínimo."""
        if self.calibration:
            return self.calibration.get_thresholds(self.target_exercise)
        # Valores por defecto con margen de error mínimo (±5°)
        m = 5
        defaults = {
            "sentadilla": {
                "standing_knee_min": 155, "standing_hip_min": 155,
                "bottom_knee_lo": 55, "bottom_knee_hi": 110,
                "bottom_hip_lo": 55, "bottom_hip_hi": 120,
                "trans_knee_lo": 95, "trans_knee_hi": 165,
                "trans_hip_lo": 100, "trans_hip_hi": 165,
            },
            "flexion": {
                "high_min": 142, "low_lo": 42, "low_hi": 108,
                "trans_lo": 95, "trans_hi": 155,
            },
            "rodillas": {
                "standing_min": 158, "raised_lo": 78, "raised_hi": 102,
                "trans_lo": 95, "trans_hi": 165,
            },
        }
        return defaults.get(self.target_exercise, {})

    def update(self, pose: PoseResult) -> ExerciseState:
        """
        Actualiza el estado del contador según el ejercicio seleccionado.
        """
        if self.target_exercise == "sentadilla":
            self._update_squat(pose)
        elif self.target_exercise == "flexion":
            self._update_pushup(pose)
        elif self.target_exercise == "rodillas":
            self._update_knee_raise(pose)
        else:
            self.state.is_correct_now = False

        return self.state

    # --- Ejercicio: Sentadilla ---
    def _update_squat(self, pose: PoseResult):
        t = self._get_thresholds()
        knee_angle = pose.angles["knee"].value
        hip_angle = pose.angles["hip"].value

        standing = knee_angle > t.get("standing_knee_min", 155) and hip_angle > t.get("standing_hip_min", 155)
        bottom = (t.get("bottom_knee_lo", 55) < knee_angle < t.get("bottom_knee_hi", 110) and
                  t.get("bottom_hip_lo", 55) < hip_angle < t.get("bottom_hip_hi", 120))

        # Estado neutro: solo cuando está en posición inicial esperando empezar
        if self.state.phase == "start":
            self.state.is_neutral = True
            self.state.is_correct_now = False
            if standing:
                self.state.phase = "up"
                self.state.is_neutral = False
            return

        # Ya empezó el ejercicio - solo marcar correcto cuando está en transición activa
        self.state.is_neutral = False

        if self.state.phase == "up":
            # Esperando bajar - requiere confirmación para reducir falsos positivos
            if bottom:
                self.state._confirm_count += 1
                self.state.is_correct_now = True
                if self.state._confirm_count >= CONFIRM_FRAMES:
                    self.state.phase = "down"
                    self.state._confirm_count = 0
            else:
                self.state._confirm_count = 0
                if not standing and not bottom:
                    tk, th = t.get("trans_knee_lo", 95), t.get("trans_knee_hi", 165)
                    hk, hh = t.get("trans_hip_lo", 100), t.get("trans_hip_hi", 165)
                    if (tk < knee_angle < th) or (hk < hip_angle < hh):
                        self.state.is_correct_now = True
                    else:
                        self.state.is_correct_now = False
                else:
                    self.state.is_neutral = True
                    self.state.is_correct_now = False

        elif self.state.phase == "down":
            # Esperando subir - requiere frames consecutivos para reducir falsos positivos
            if standing:
                self.state._confirm_count += 1
                self.state.is_correct_now = True
                if self.state._confirm_count >= CONFIRM_FRAMES:
                    self.state.count += 1
                    self.state.phase = "up"
                    self.state._confirm_count = 0
            else:
                self.state._confirm_count = 0
                if not bottom and not standing:
                    tk, th = t.get("trans_knee_lo", 95), t.get("trans_knee_hi", 165)
                    hk, hh = t.get("trans_hip_lo", 100), t.get("trans_hip_hi", 165)
                    if (tk < knee_angle < th) or (hk < hip_angle < hh):
                        self.state.is_correct_now = True
                    else:
                        self.state.is_correct_now = False
                else:
                    self.state.is_neutral = True
                    self.state.is_correct_now = False

    # --- Ejercicio: Flexión de pecho (push-up) ---
    def _update_pushup(self, pose: PoseResult):
        t = self._get_thresholds()
        elbow_angle = pose.angles["elbow"].value

        high = elbow_angle > t.get("high_min", 142)
        low = t.get("low_lo", 42) < elbow_angle < t.get("low_hi", 108)

        # Estado neutro: solo cuando está en posición inicial esperando empezar
        if self.state.phase == "start":
            self.state.is_neutral = True
            self.state.is_correct_now = False
            if high:
                self.state.phase = "up"
                self.state.is_neutral = False
            return

        # Ya empezó el ejercicio - solo marcar correcto cuando está en transición activa
        self.state.is_neutral = False

        if self.state.phase == "up":
            # Esperando bajar - requiere confirmación para reducir falsos positivos
            if low:
                self.state._confirm_count += 1
                self.state.is_correct_now = True
                if self.state._confirm_count >= CONFIRM_FRAMES:
                    self.state.phase = "down"
                    self.state._confirm_count = 0
            else:
                self.state._confirm_count = 0
                if not high and not low:
                    tl, th = t.get("trans_lo", 95), t.get("trans_hi", 155)
                    self.state.is_correct_now = tl < elbow_angle < th
                else:
                    self.state.is_neutral = True
                    self.state.is_correct_now = False

        elif self.state.phase == "down":
            if high:
                self.state._confirm_count += 1
                self.state.is_correct_now = True
                if self.state._confirm_count >= CONFIRM_FRAMES:
                    self.state.count += 1
                    self.state.phase = "up"
                    self.state._confirm_count = 0
            else:
                self.state._confirm_count = 0
                if not low and not high:
                    tl, th = t.get("trans_lo", 95), t.get("trans_hi", 155)
                    self.state.is_correct_now = tl < elbow_angle < th
                else:
                    self.state.is_neutral = True
                    self.state.is_correct_now = False

    # --- Ejercicio: Levantamiento de rodillas ---
    def _update_knee_raise(self, pose: PoseResult):
        t = self._get_thresholds()
        knee_angle = pose.angles["knee"].value

        standing = knee_angle > t.get("standing_min", 158)
        raised_correct = t.get("raised_lo", 78) <= knee_angle <= t.get("raised_hi", 102)

        # Estado neutro: solo cuando está en posición inicial esperando empezar
        if self.state.phase == "start":
            self.state.is_neutral = True
            self.state.is_correct_now = False
            if standing:
                self.state.phase = "down"
                self.state.is_neutral = False
            return

        # Ya empezó el ejercicio
        self.state.is_neutral = False

        if self.state.phase == "down":
            # Esperando levantar rodilla - rango estricto y más confirmación
            if raised_correct:
                self.state._confirm_count += 1
                self.state.is_correct_now = True
                if self.state._confirm_count >= CONFIRM_FRAMES:
                    self.state.phase = "up"
                    self.state._confirm_count = 0
            else:
                self.state._confirm_count = 0
                if not standing:
                    self.state.is_correct_now = False
                else:
                    self.state.is_neutral = True
                    self.state.is_correct_now = False

        elif self.state.phase == "up":
            # Esperando bajar rodilla - más confirmación para reducir falsos positivos
            if standing:
                self.state._confirm_count += 1
                self.state.is_correct_now = True
                if self.state._confirm_count >= CONFIRM_FRAMES:
                    self.state.count += 1
                    self.state.phase = "down"
                    self.state._confirm_count = 0
            else:
                self.state._confirm_count = 0
                if not raised_correct and not standing:
                    tl, th = t.get("trans_lo", 95), t.get("trans_hi", 165)
                    self.state.is_correct_now = tl < knee_angle < th
                else:
                    self.state.is_neutral = True
                    self.state.is_correct_now = False


def get_available_exercises() -> Dict[str, str]:
    """
    Devuelve un diccionario nombre->descripción corta de los ejercicios.
    """
    return {
        "sentadilla": "Sentadillas básicas",
        "flexion": "Flexiones de pecho",
        "rodillas": "Levantamiento alternado de rodillas",
    }

