@echo off
setlocal
cd /d "%~dp0"
set "ROOT=%~dp0"
set "PROJECT=%ROOT%presentation\living"
where node >nul 2>&1 || (echo Node.js 22+ required. & pause & exit /b 1)
where py >nul 2>&1 || (echo Python 3 launcher required. & pause & exit /b 1)
py -3 "%PROJECT%\prepare.py"
if errorlevel 1 exit /b 1
if not defined GODOT set "GODOT=godot"
"%GODOT%" --version || (echo Godot 4.8 required. & pause & exit /b 1)
if not exist "%ROOT%MY-LIFE" mkdir "%ROOT%MY-LIFE"
set "SAVE=%ROOT%MY-LIFE\Unified-Life.json"
if not exist "%SAVE%" node "%ROOT%reboot\prototype-launch.mjs" "%SAVE%" 1851
if not exist "%SAVE%" exit /b 1
"%GODOT%" --headless --editor --import --path "%PROJECT%" --quit
if errorlevel 1 exit /b 1
"%GODOT%" --path "%PROJECT%" -- --ledger --life-save "%SAVE%"
