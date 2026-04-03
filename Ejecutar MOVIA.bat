@echo off
cd /d "%~dp0"
echo Comprobando dependencias...
python -m pip install -r requirements.txt -q
if errorlevel 1 (
    echo No se pudieron instalar las dependencias. Revisa que Python y pip esten instalados.
    pause
    exit /b 1
)
echo Iniciando movIA...
python main.py
if errorlevel 1 (
    echo.
    echo Hubo un error. Presiona una tecla para cerrar.
    pause >nul
)
