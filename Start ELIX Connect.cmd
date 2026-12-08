@echo off
setlocal
cd /d "%~dp0"
title ELIX MCP Hub - Auto-updating development
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 22 or newer first.
  exit /b 1
)
if not exist "scripts\windows-auto-update.js" (
  echo ELIX automatic updater is missing. Update the ELIX source checkout first.
  exit /b 1
)
echo Starting ELIX MCP Hub with the safe automatic updater.
echo It checks the elix-dev branch and restarts the backend when code changes.
echo Local source changes are never overwritten.
echo Keep this window open while using ELIX.
echo Update log: data\elix-auto-update.log
node scripts/windows-auto-update.js
set "HUB_EXIT=%ERRORLEVEL%"
if not "%HUB_EXIT%"=="0" echo ELIX updater stopped with exit code %HUB_EXIT%.
exit /b %HUB_EXIT%
