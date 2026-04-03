"""
Almacenamiento de datos del usuario: nombre, apellidos, fecha de nacimiento, perfil.
"""
import json
from pathlib import Path
from typing import Optional

USER_FILE = Path(__file__).parent / "user_data.json"

PROFILE_LEVELS = {
    "principiante": {
        "label": "Principiante",
        "description": "Estás empezando a entrenar. Te guiaremos paso a paso con ejercicios básicos y descansos adecuados para que ganes confianza.",
    },
    "intermedio": {
        "label": "Intermedio",
        "description": "Ya tienes experiencia. Ejercicios más intensos y variados para seguir progresando y alcanzar tus metas.",
    },
    "avanzado": {
        "label": "Avanzado",
        "description": "Experienciado. Rutinas desafiantes y metas avanzadas para maximizar tu rendimiento y superar tus límites.",
    },
}


def load_user() -> Optional[dict]:
    """Carga los datos del usuario desde el archivo JSON."""
    if not USER_FILE.exists():
        return None
    try:
        with USER_FILE.open("r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def save_user(data: dict) -> None:
    """Guarda los datos del usuario en el archivo JSON."""
    with USER_FILE.open("w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def get_current_user() -> Optional[dict]:
    """Devuelve el usuario actual (el último que inició sesión)."""
    return load_user()


def has_profile_level() -> bool:
    """Indica si el usuario ya eligió su nivel de perfil."""
    user = load_user()
    return bool(user and user.get("profile_level"))


def set_profile_level(level: str) -> None:
    """Guarda el nivel de perfil del usuario."""
    user = load_user() or {}
    user["profile_level"] = level
    save_user(user)


def save_user_from_form(
    name: str,
    lastname: str,
    birthdate: str,
    email: str,
    source: str = "form",
) -> None:
    """Guarda los datos del usuario desde el formulario de login/registro."""
    user = load_user() or {}
    user.update({
        "name": name.strip(),
        "lastname": lastname.strip(),
        "birthdate": birthdate.strip(),
        "email": email.strip(),
        "source": source,
    })
    save_user(user)


def save_user_from_google(email: str, name: str, picture: str = "") -> None:
    """Guarda datos del usuario cuando inicia sesión con Google."""
    user = load_user() or {}
    parts = (name or "").strip().split(None, 1)
    user.update({
        "email": email.strip(),
        "name": parts[0] if parts else "",
        "lastname": parts[1] if len(parts) > 1 else "",
        "birthdate": user.get("birthdate", ""),
        "source": "google",
        "picture": picture,
    })
    save_user(user)
