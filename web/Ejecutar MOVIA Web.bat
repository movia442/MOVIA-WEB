@echo off
cd /d "%~dp0"
echo Iniciando movIA Web...
start "" "http://localhost:5173"
npm run dev
