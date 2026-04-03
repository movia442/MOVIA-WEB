@echo off
cd /d "%~dp0"
echo Instalando dependencias (incluye Google OAuth, requests, Kivy, etc.)...
python -m pip install -r requirements.txt -q
python -m pip install pyinstaller -q
echo.
echo Construyendo ejecutable movIA.exe (puede tardar varios minutos)...
python -m PyInstaller --onefile --windowed --name movIA ^
  --hidden-import=google_auth_oauthlib.flow ^
  --hidden-import=google_auth_oauthlib ^
  --hidden-import=requests ^
  --hidden-import=google.auth ^
  --hidden-import=google.auth.transport.requests ^
  --hidden-import=httplib2 ^
  --add-data "movia_ui.kv;." ^
  --add-data "pose_landmarker_full.task;." ^
  main.py
if errorlevel 1 (
    echo Error al construir. Revisa los mensajes anteriores.
    pause
    exit /b 1
)
echo.
echo Listo. El .exe esta en: dist\movIA.exe
echo Copia client_secrets.json y la carpeta guide_videos junto a movIA.exe si los usas.
pause
