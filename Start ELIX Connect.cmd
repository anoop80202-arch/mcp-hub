@echo off
setlocal
cd /d "%~dp0"
title ELIX MCP Hub - Development
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 22 or newer first.
  exit /b 1
)
if not exist "node_modules\tsx\dist\cli.mjs" (
  echo Run Install ELIX Connect.cmd first.
  exit /b 1
)
if not exist "node_modules\vite\bin\vite.js" (
  echo Run Install ELIX Connect.cmd first.
  exit /b 1
)
set "MCPHUB_HOST=127.0.0.1"
set "ELIX_LOCAL_DESKTOP=true"
set "PORT=3000"
set "NODE_ENV=development"
set "MCPHUB_SETTING_PATH=%CD%\data\mcp_settings.dev.json"
echo Starting ELIX MCP Hub backend and frontend in this terminal.
echo Open http://127.0.0.1:5173/ after both services report ready.
echo Press Ctrl+C to stop the services.
call npx --yes pnpm@10.34.9 exec concurrently --kill-others --names backend,frontend "node scripts/dev-backend.js" "node node_modules/vite/bin/vite.js frontend --host 127.0.0.1 --port 5173 --strictPort"
set "HUB_EXIT=%ERRORLEVEL%"
if not "%HUB_EXIT%"=="0" echo ELIX MCP Hub stopped with exit code %HUB_EXIT%.
exit /b %HUB_EXIT%
