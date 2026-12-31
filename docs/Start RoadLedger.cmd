@echo off
setlocal
set "HOST=127.0.0.1"
set "ROADLEDGER_DB="
cd /d "%~dp0"
echo Open the address printed by the service below in your browser.
echo Press Ctrl+C in this window to stop.
node --experimental-sqlite server/index.mjs
if errorlevel 1 pause
endlocal
