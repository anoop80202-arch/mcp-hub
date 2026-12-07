@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js 22 or newer first. & pause & exit /b 1)
call npx --yes pnpm@10.34.9 install --frozen-lockfile
if errorlevel 1 (echo Installation failed. Review the error above. & pause & exit /b 1)
echo ELIX MCP Hub dependencies installed. Open Start ELIX Connect.cmd for development or Start ELIX MCP Hub.cmd for standalone use.
pause
