@echo off
setlocal EnableExtensions
chcp 65001 >nul
title Математический склад - сервер игры

rem Работаем из папки, где лежит этот файл (важно при двойном клике из Проводника)
cd /d "%~dp0"

if not exist "index.html" (
  echo [ОШИБКА] Рядом с start_game.bat не найден index.html.
  echo Положите start_game.bat в корень проекта игры.
  pause
  exit /b 1
)

rem ---------- поиск свободного порта, начиная с 8000 ----------
set "PORT=8000"
:findport
netstat -ano | findstr /c:":%PORT% " >nul
if errorlevel 1 goto portfound
set /a PORT+=1
if %PORT% GTR 8050 (
  echo [ОШИБКА] Не найден свободный порт в диапазоне 8000-8050.
  pause
  exit /b 1
)
goto findport
:portfound

set "URL=http://localhost:%PORT%/"

rem ---------- выбор доступного сервера ----------
rem Python: проверяем, что это настоящий Python 3, а не заглушка из Microsoft Store
python -c "import sys; sys.exit(0 if sys.version_info[0] >= 3 else 1)" >nul 2>&1
if not errorlevel 1 (
  set "SERVER=python"
  goto run
)
py -3 -c "import sys" >nul 2>&1
if not errorlevel 1 (
  set "SERVER=py -3"
  goto run
)
where node >nul 2>&1
if not errorlevel 1 if exist "tools\dev_server.mjs" (
  set "SERVER=node"
  goto run
)
where npx >nul 2>&1
if not errorlevel 1 (
  set "SERVER=npx"
  goto run
)

echo.
echo [ОШИБКА] Не найден ни Python 3, ни Node.js.
echo Установите один из них:
echo   Python 3: https://www.python.org/downloads/  (отметьте "Add python.exe to PATH")
echo   Node.js:  https://nodejs.org/
echo.
pause
exit /b 1

:run
echo.
echo  ==============================================================
echo    Математический склад запущен!
echo.
echo    Адрес игры:  %URL%
echo    Сервер:      %SERVER%
echo.
echo    НЕ закрывайте это окно, пока играете.
echo    Чтобы остановить игру, просто закройте это окно.
echo  ==============================================================
echo.

rem Открыть браузер по умолчанию через ~2 секунды (в фоне, пока стартует сервер)
if /i not "%~1"=="--no-browser" (
  start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start "" %URL%"
)

if "%SERVER%"=="node" goto run_node
if "%SERVER%"=="npx" goto run_npx

rem Python: принудительно отдаём .js как text/javascript
rem (на некоторых Windows реестр подменяет тип на text/plain, и ES-модули не грузятся)
%SERVER% -c "import http.server as h, sys; H = h.SimpleHTTPRequestHandler; H.extensions_map.update({'.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.css': 'text/css'}); h.test(HandlerClass=H, port=int(sys.argv[1]), bind='127.0.0.1')" %PORT%
goto stopped

:run_node
node tools\dev_server.mjs %PORT%
goto stopped

:run_npx
call npx --yes serve -l %PORT% .
goto stopped

:stopped
echo.
echo Сервер остановлен.
pause
endlocal
