@echo off
chcp 65001 >nul
cd /d "%~dp0server"

set "JAVA_EXE=D:\java\bin\java.exe"
if not exist "%JAVA_EXE%" set "JAVA_EXE=java"

if not exist "target\workorder-server-1.0.0.jar" (
  echo JAR not found: target\workorder-server-1.0.0.jar
  echo Please run: mvn -DskipTests package
  pause
  exit /b 1
)

echo Starting Smart Work Order...
echo Open http://127.0.0.1:8080 after startup.
start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 5; Start-Process 'http://127.0.0.1:8080'"
"%JAVA_EXE%" -jar target\workorder-server-1.0.0.jar
pause
