"""
Autenticación con Google para movIA.
Abre el navegador para que el usuario inicie sesión con su cuenta de Google.
"""
from pathlib import Path
from typing import Optional, Tuple

# Scopes para obtener email y perfil básico
SCOPES = [
    "openid",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/userinfo.profile",
]


def get_client_secrets_path() -> Path:
    """Ruta al archivo client_secrets.json (junto a main.py)."""
    return Path(__file__).parent / "client_secrets.json"


def has_google_credentials() -> bool:
    """Comprueba si existe el archivo de credenciales de Google."""
    return get_client_secrets_path().exists()


def has_valid_google_credentials() -> bool:
    """Comprueba si las credenciales están configuradas (no son placeholders)."""
    path = get_client_secrets_path()
    if not path.exists():
        return False
    try:
        import json
        data = json.loads(path.read_text(encoding="utf-8"))
        client_id = data.get("installed", {}).get("client_id", "")
        client_secret = data.get("installed", {}).get("client_secret", "")
        return (
            bool(client_id and client_secret)
            and "REEMPLAZA" not in client_id
            and "REEMPLAZA" not in client_secret
        )
    except Exception:
        return False


def do_google_oauth() -> Tuple[bool, Optional[dict], Optional[str]]:
    """
    Ejecuta el flujo OAuth de Google.
    Abre el navegador para que el usuario inicie sesión.

    Returns:
        (éxito, datos_usuario, mensaje_error)
        datos_usuario: {"email": str, "name": str, "picture": str} si éxito
    """
    try:
        from google_auth_oauthlib.flow import InstalledAppFlow
        import requests
    except ImportError as e:
        return False, None, f"Faltan dependencias. Ejecuta: pip install google-auth-oauthlib requests\n{e}"

    secrets_path = get_client_secrets_path()
    if not secrets_path.exists():
        return False, None, _get_setup_instructions()

    if not has_valid_google_credentials():
        return False, None, _get_setup_instructions()

    try:
        flow = InstalledAppFlow.from_client_secrets_file(
            str(secrets_path),
            scopes=SCOPES,
        )
        # Abre el navegador y espera el callback en un servidor local
        credentials = flow.run_local_server(port=0, prompt="consent")

        # Obtener datos del usuario
        access_token = credentials.token
        resp = requests.get(
            "https://www.googleapis.com/oauth2/v2/userinfo",
            headers={"Authorization": f"Bearer {access_token}"},
            timeout=10,
        )
        resp.raise_for_status()
        user_data = resp.json()

        return True, {
            "email": user_data.get("email", ""),
            "name": user_data.get("name", ""),
            "picture": user_data.get("picture", ""),
        }, None

    except Exception as e:
        err_msg = str(e)
        if "invalid_client" in err_msg or "401" in err_msg or "OAuth client was not found" in err_msg:
            return False, None, _get_setup_instructions()
        return False, None, err_msg


def _get_setup_instructions() -> str:
    """Instrucciones para configurar Google OAuth."""
    return (
        "Error 401: Las credenciales de Google no están configuradas.\n\n"
        "Para usar inicio con Google:\n\n"
        "1. Ve a: https://console.cloud.google.com/\n"
        "2. Crea un proyecto (o selecciona uno)\n"
        "3. Menú > APIs y servicios > Credenciales\n"
        "4. Crear credenciales > ID de cliente OAuth\n"
        "5. Tipo: Aplicación de escritorio\n"
        "6. Descarga el archivo JSON\n"
        "7. Renómbralo a 'client_secrets.json'\n"
        "8. Cópialo en la carpeta del proyecto movIA\n"
        "   (donde está main.py)\n\n"
        "Consulta GOOGLE_AUTH_SETUP.md para más detalles."
    )
