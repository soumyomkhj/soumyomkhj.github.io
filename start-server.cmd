@echo off
cd /d "%~dp0"

set PORT=8000
echo Starting local server for soumyomkhj.github.io at http://localhost:%PORT%/
echo Press Ctrl+C to stop the server.
echo.

where python >nul 2>nul
if %errorlevel%==0 (
    start "" "http://localhost:%PORT%/"
    python -m http.server %PORT%
    goto :eof
)

where py >nul 2>nul
if %errorlevel%==0 (
    start "" "http://localhost:%PORT%/"
    py -m http.server %PORT%
    goto :eof
)

echo Python was not found. Please install Python or serve this folder with another static server.
pause
