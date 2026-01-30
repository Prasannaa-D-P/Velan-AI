@echo off
echo ================================================
echo   Velan AI - Installing Dependencies
echo ================================================
echo.

cd /d "%~dp0backend"

:: Check Python version
python --version 2>NUL
if errorlevel 1 (
    echo ERROR: Python is not installed or not in PATH
    echo Please install Python 3.10+ from https://python.org
    pause
    exit /b 1
)

:: Create virtual environment
if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
) else (
    echo Virtual environment already exists.
)

:: Activate and install
call venv\Scripts\activate.bat

echo.
echo Installing Python dependencies...
echo This may take a few minutes (downloading AI models)...
echo.

pip install --upgrade pip
pip install -r requirements.txt

echo.
echo ================================================
echo   Installation Complete!
echo ================================================
echo.
echo Next steps:
echo 1. Copy backend\.env.example to backend\.env
echo 2. Add your GEMINI_API_KEY to .env
echo    (Get it from https://makersuite.google.com/app/apikey)
echo 3. Run start_server.bat to start the server
echo 4. Open frontend\index.html in your browser
echo.

pause
