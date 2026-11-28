@echo off
cd /d "%~dp0"
echo ====================================================
echo   SPACE RACE - VISOR 3D
 echo   Abrir en navegador: http://localhost:5500
 echo   Cierra esta ventana para detener el servidor.
echo ====================================================
where py >nul 2>nul
if %ERRORLEVEL%==0 (
  start "" "http://localhost:5500"
  py -3 -m http.server 5500
  goto :eof
)
where python >nul 2>nul
if %ERRORLEVEL%==0 (
  start "" "http://localhost:5500"
  python -m http.server 5500
  goto :eof
)
echo No se encontro Python.
echo Alternativa: VS Code ^> Extension Live Server ^> Open with Live Server.
pause
