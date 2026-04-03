"""
Calibración del usuario para personalizar detección de ejercicios.
Analiza los puntos de MediaPipe Pose y ajusta umbrales con margen de error mínimo.
"""
from collections import deque
from dataclasses import dataclass, field
from typing import Dict, Optional


MARGIN = 5  # Margen de error en grados (mínimo pero permite variación natural)
CALIBRATION_SAMPLES = 90  # ~3 segundos a 30 fps (más tiempo para calibrar)
MIN_SAMPLES = 20  # Mínimo para considerar calibración válida


@dataclass
class CalibrationData:
    """Datos de calibración por ejercicio."""
    knee_standing: float = 170.0
    knee_bottom: float = 85.0
    hip_standing: float = 170.0
    hip_bottom: float = 85.0
    elbow_high: float = 165.0
    elbow_low: float = 75.0
    knee_raised: float = 90.0
    samples_collected: int = 0


class UserCalibration:
    """
    Calibra al usuario analizando MediaPipe Pose para ajustar umbrales
    con un margen de error mínimo.
    """

    def __init__(self):
        self.data: Dict[str, CalibrationData] = {
            "sentadilla": CalibrationData(),
            "flexion": CalibrationData(),
            "rodillas": CalibrationData(),
        }
        self._samples: Dict[str, dict] = {
            "sentadilla": {"standing": deque(maxlen=CALIBRATION_SAMPLES), "bottom": deque(maxlen=CALIBRATION_SAMPLES)},
            "flexion": {"high": deque(maxlen=CALIBRATION_SAMPLES), "low": deque(maxlen=CALIBRATION_SAMPLES)},
            "rodillas": {"standing": deque(maxlen=CALIBRATION_SAMPLES), "raised": deque(maxlen=CALIBRATION_SAMPLES)},
        }
        self._calibrating: Optional[str] = None
        self._calibration_phase: str = "standing"

    def start_calibration(self, exercise: str):
        """Inicia fase de calibración para un ejercicio."""
        self._calibrating = exercise
        self._calibration_phase = "standing"
        for key in self._samples.get(exercise, {}):
            self._samples[exercise][key].clear()

    def stop_calibration(self):
        """Finaliza calibración y calcula umbrales."""
        if not self._calibrating:
            return
        ex = self._calibrating
        data = self.data[ex]

        if ex == "sentadilla":
            st = list(self._samples[ex]["standing"])
            bt = list(self._samples[ex]["bottom"])
            if len(st) >= MIN_SAMPLES:
                data.knee_standing = sum(s["knee"] for s in st) / len(st)
                data.hip_standing = sum(s["hip"] for s in st) / len(st)
            if len(bt) >= MIN_SAMPLES:
                data.knee_bottom = sum(b["knee"] for b in bt) / len(bt)
                data.hip_bottom = sum(b["hip"] for b in bt) / len(bt)
            data.samples_collected = len(st) + len(bt)

        elif ex == "flexion":
            hi = list(self._samples[ex]["high"])
            lo = list(self._samples[ex]["low"])
            if len(hi) >= MIN_SAMPLES:
                data.elbow_high = sum(h["elbow"] for h in hi) / len(hi)
            if len(lo) >= MIN_SAMPLES:
                data.elbow_low = sum(l["elbow"] for l in lo) / len(lo)
            data.samples_collected = len(hi) + len(lo)

        elif ex == "rodillas":
            st = list(self._samples[ex]["standing"])
            ra = list(self._samples[ex]["raised"])
            if len(st) >= MIN_SAMPLES:
                data.knee_standing = sum(s["knee"] for s in st) / len(st)
            if len(ra) >= MIN_SAMPLES:
                data.knee_raised = sum(r["knee"] for r in ra) / len(ra)
            data.samples_collected = len(st) + len(ra)

        self._calibrating = None

    def is_calibrating(self) -> bool:
        return self._calibrating is not None

    def collect_sample(self, exercise: str, knee: float, hip: float, elbow: float):
        """Recolecta muestra durante calibración."""
        if not self._calibrating or self._calibrating != exercise:
            return

        ex = exercise
        samples = self._samples[ex]

        if ex == "sentadilla":
            if knee > 155 and hip > 155:
                samples["standing"].append({"knee": knee, "hip": hip})
            elif 50 < knee < 120 and 50 < hip < 130:
                samples["bottom"].append({"knee": knee, "hip": hip})

        elif ex == "flexion":
            if elbow > 140:
                samples["high"].append({"elbow": elbow})
            elif 40 < elbow < 110:
                samples["low"].append({"elbow": elbow})

        elif ex == "rodillas":
            if knee > 155:
                samples["standing"].append({"knee": knee})
            elif 70 < knee < 115:
                samples["raised"].append({"knee": knee})

    def get_thresholds(self, exercise: str) -> dict:
        """
        Devuelve umbrales con margen de error mínimo aplicado.
        Usa datos calibrados si hay suficientes muestras, sino valores por defecto.
        """
        data = self.data[exercise]
        m = MARGIN

        if exercise == "sentadilla":
            return {
                "standing_knee_min": max(150, data.knee_standing - m),
                "standing_hip_min": max(150, data.hip_standing - m),
                "bottom_knee_lo": max(50, data.knee_bottom - m),
                "bottom_knee_hi": min(115, data.knee_bottom + m * 2),
                "bottom_hip_lo": max(50, data.hip_bottom - m),
                "bottom_hip_hi": min(125, data.hip_bottom + m * 2),
                "trans_knee_lo": 95,
                "trans_knee_hi": 165,
                "trans_hip_lo": 105,
                "trans_hip_hi": 165,
            }

        if exercise == "flexion":
            return {
                "high_min": max(140, data.elbow_high - m),
                "low_lo": max(40, data.elbow_low - m),
                "low_hi": min(115, data.elbow_low + m * 2),
                "trans_lo": 95,
                "trans_hi": 155,
            }

        if exercise == "rodillas":
            return {
                "standing_min": max(155, data.knee_standing - m),
                "raised_lo": max(75, data.knee_raised - m),
                "raised_hi": min(108, data.knee_raised + m),
                "trans_lo": 95,
                "trans_hi": 165,
            }

        return {}
