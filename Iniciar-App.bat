@echo off
title Pingpong Manager
cd /d "%~dp0"
if exist "PingpongManager.exe" (
    start "" "PingpongManager.exe"
    exit
)
set "EDGE_PATH=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE_PATH%" set "EDGE_PATH=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE_PATH%" set "EDGE_PATH=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%EDGE_PATH%" (
    start "" "%~dp0index.html"
    exit
)
start "" "%EDGE_PATH%" --app="file:///%~dp0index.html" --window-size=1360,820
exit
