@echo off
setlocal
cd /d "%~dp0"
powershell -ExecutionPolicy Bypass -Command "$d = [Environment]::GetFolderPath('Desktop'); $sc = Join-Path $d 'Pingpong Manager.lnk'; $w = New-Object -ComObject WScript.Shell; $s = $w.CreateShortcut($sc); $s.TargetPath = '%~dp0PingpongManager.exe'; $s.WorkingDirectory = '%~dp0'; $s.IconLocation = '%~dp0app.ico'; $s.Description = 'Pingpong Manager - Club OS'; $s.Save(); if (Test-Path $sc) { Write-Host 'Acceso directo creado con exito en el Escritorio.' -ForegroundColor Green } else { Write-Host 'No se pudo crear el acceso directo.' -ForegroundColor Red }"
echo.
pause
