"""
Módulo para procesar y mostrar videos de guía con MediaPipe Pose overlay.
"""
from pathlib import Path
from typing import Optional

import cv2
import numpy as np

from movia_pose import PoseEstimator, draw_pose_overlay


VIDEOS_DIR = Path(__file__).parent / "guide_videos"
VIDEO_MAP = {
    "sentadilla": "sentadilla.mp4",
    "flexion": "flexion.mp4",
    "rodillas": "rodillas.mp4",
}


def get_guide_video_path(exercise_name: str) -> Optional[Path]:
    """
    Devuelve la ruta del video de guía para un ejercicio, si existe.
    """
    if exercise_name not in VIDEO_MAP:
        return None
    
    video_path = VIDEOS_DIR / VIDEO_MAP[exercise_name]
    if video_path.exists():
        return video_path
    return None


def process_guide_video(video_path: Path, pose_estimator: PoseEstimator) -> list:
    """
    Procesa un video de guía frame por frame, aplicando MediaPipe Pose y guardando
    los frames procesados en memoria para reproducción rápida.
    
    Retorna una lista de frames BGR con el overlay de pose aplicado.
    """
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        return []
    
    processed_frames = []
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        
        # Procesar frame con MediaPipe
        pose_result = pose_estimator.process(frame)
        
        if pose_result is not None:
            # Dibujar overlay siempre en verde (es un ejemplo correcto)
            overlay = draw_pose_overlay(
                pose_result,
                target_exercise="ejemplo",
                is_correct=True,  # Siempre verde porque es el ejemplo correcto
                is_neutral=False
            )
            processed_frames.append(overlay)
        else:
            # Si no detecta pose, usar frame original
            processed_frames.append(frame)
    
    cap.release()
    return processed_frames


def create_dummy_guide_video(exercise_name: str) -> bool:
    """
    Crea un video dummy simple si no existe el video de guía.
    Esto es solo para demostración - el usuario debería agregar videos reales.
    """
    video_path = get_guide_video_path(exercise_name)
    if video_path and video_path.exists():
        return True
    
    # Crear directorio si no existe
    VIDEOS_DIR.mkdir(exist_ok=True)
    
    # Crear un video dummy simple (frame negro con texto)
    video_path = VIDEOS_DIR / VIDEO_MAP.get(exercise_name, "dummy.mp4")
    
    # Crear un video simple de 3 segundos a 30 fps
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter(str(video_path), fourcc, 30.0, (640, 480))
    
    for i in range(90):  # 3 segundos a 30 fps
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        cv2.putText(frame, f"Video de guia: {exercise_name}", (50, 200),
                   cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)
        cv2.putText(frame, "Agrega tu propio video aqui", (50, 250),
                   cv2.FONT_HERSHEY_SIMPLEX, 0.7, (200, 200, 200), 2)
        cv2.putText(frame, f"Ruta: {video_path.name}", (50, 300),
                   cv2.FONT_HERSHEY_SIMPLEX, 0.6, (150, 150, 150), 2)
        out.write(frame)
    
    out.release()
    return True
