@echo off
echo ================================================
echo   Velan AI - Voice Assistant for Farmers
echo ================================================
echo.
echo Starting backend server...
echo.

cd /d "%~dp0backend"

:: Check if virtual environment exists
if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
)

:: Activate virtual environment
call venv\Scripts\activate.bat

:: Install dependencies
echo Installing dependencies...
pip install -r requirements.txt --quiet

:: Check for .env file
if not exist ".env" (
    echo.
    echo WARNING: .env file not found!
    echo Please copy .env.example to .env and add your GEMINI_API_KEY
    echo.
    copy .env.example .env
    echo Created .env file. Please edit it with your API key.
    pause
    exit /b 1
)

:: Start the server
echo.
echo Starting Velan AI server...
echo Server will be available at http://localhost:8000
echo Frontend: Open frontend/index.html in your browser
echo.
python main.py

pause
