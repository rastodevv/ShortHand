@echo off
rem -------- Shorthand local server: install what's needed, then start on a free port --------
cd /d "%~dp0"

rem -------- Setup: create the virtual environment once, keep packages up to date --------
if not exist .venv (
    echo Creating the virtual environment...
    python -m venv .venv || goto :error
)
.venv\Scripts\python -m pip install -q -r requirements-dev.txt
if errorlevel 1 (
    rem Offline or a package server problem: start with what is already installed
    echo Warning: could not update packages. Starting with the installed ones.
)

rem -------- Website: build it once (needs Node.js); "npm run build" in frontend\ rebuilds --------
if not exist frontend\dist (
    echo Building the website...
    call npm --prefix frontend install --silent && call npm --prefix frontend run build
    if errorlevel 1 echo Warning: the website could not be built. The API still works.
)

rem -------- Port: ask the system for a free one --------
for /f %%p in ('.venv\Scripts\python -c "import socket; s=socket.socket(); s.bind(('127.0.0.1', 0)); print(s.getsockname()[1])"') do set PORT=%%p

rem -------- Start: reloads automatically when code changes --------
echo.
echo Shorthand is running at http://127.0.0.1:%PORT%
echo Press Ctrl+C to stop.
echo.
.venv\Scripts\python -m uvicorn api.main:app --host 127.0.0.1 --port %PORT% --reload
pause
goto :eof

:error
echo Setup failed. See the message above.
pause
