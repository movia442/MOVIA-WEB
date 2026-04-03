"""
Script para configurar client_secrets.json para inicio de sesión con Google.
Copia la plantilla si no existe el archivo.
"""
from pathlib import Path

TEMPLATE = """{
  "installed": {
    "client_id": "REEMPLAZA_CON_TU_CLIENT_ID.apps.googleusercontent.com",
    "project_id": "movia-app",
    "auth_uri": "https://accounts.google.com/o/oauth2/auth",
    "token_uri": "https://oauth2.googleapis.com/token",
    "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
    "client_secret": "REEMPLAZA_CON_TU_CLIENT_SECRET",
    "redirect_uris": ["http://localhost"]
  }
}
"""

def main():
    base = Path(__file__).parent
    target = base / "client_secrets.json"

    if target.exists():
        print("client_secrets.json ya existe.")
        return

    target.write_text(TEMPLATE, encoding="utf-8")
    print("Creado client_secrets.json desde plantilla.")
    print("\nSIGUIENTE PASO: Obten tus credenciales en https://console.cloud.google.com/")
    print("1. Crear proyecto > Credenciales > ID de cliente OAuth")
    print("2. Tipo: Aplicación de escritorio")
    print("3. Descarga el JSON y reemplaza client_secrets.json con ese archivo")
    print("   O edita client_secrets.json y reemplaza client_id y client_secret.")

if __name__ == "__main__":
    main()
