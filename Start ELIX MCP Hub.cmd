@echo off
setlocal
cd /d "%~dp0"
title ELIX MCP Hub
where node >nul 2>&1 || (echo Install Node.js 22 or newer first. & pause & exit /b 1)
if not exist "node_modules" (echo Run Install ELIX Connect.cmd first. & pause & exit /b 1)
if not exist "dist\index.js" (echo Run npx --yes pnpm@10.34.9 run build first. & pause & exit /b 1)
if not exist "frontend\dist\index.html" (echo Run npx --yes pnpm@10.34.9 run build first. & pause & exit /b 1)
set "MCPHUB_HOST=127.0.0.1"
set "ELIX_LOCAL_DESKTOP=true"
set "PORT=3000"
set "NODE_ENV=production"
set "MCPHUB_SETTING_PATH=%CD%\data\mcp_settings.dev.json"
node scripts/dev-backend.js --prepare-only
if errorlevel 1 (echo Failed to prepare local settings. & pause & exit /b 1)
echo Starting ELIX MCP Hub. Open http://127.0.0.1:3000/ after startup.
echo Keep this window open. Press Ctrl+C to stop the service.
node dist/index.js
set "HUB_EXIT=%ERRORLEVEL%"
if not "%HUB_EXIT%"=="0" pause
exit /b %HUB_EXIT%
