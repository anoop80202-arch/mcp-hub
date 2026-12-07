@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\tsx\dist\cli.mjs" (echo Run Install ELIX Connect.cmd first. & pause & exit /b 1)
if not exist "node_modules\vite\bin\vite.js" (echo Run Install ELIX Connect.cmd first. & pause & exit /b 1)
set "MCPHUB_HOST=127.0.0.1"
set "ELIX_LOCAL_DESKTOP=true"
set "PORT=3000"
set "NODE_ENV=development"
set "MCPHUB_SETTING_PATH=%CD%\data\mcp_settings.dev.json"
start "ELIX MCP Hub - Backend" cmd /k "node scripts/dev-backend.js"
start "ELIX MCP Hub - Frontend" cmd /k "cd frontend && node ..\node_modules\vite\bin\vite.js --host 127.0.0.1 --port 5173 --strictPort"
echo Open http://127.0.0.1:5173/ when both terminals report ready.
echo Stop both terminals with Ctrl+C when finished.
pause
