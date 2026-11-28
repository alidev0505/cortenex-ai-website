@echo off
title Cortenex AI Website Server
echo ========================================================
echo        Starting Cortenex AI Local Dev Server
echo ========================================================
echo.
echo Website will open at http://localhost:3000
echo Press Ctrl + C to stop the server anytime.
echo.

cd /d "%~dp0frontend"
npx yarn start
pause

