@echo off
setlocal
cd /d "%~dp0"
title KOKO AGENTIC - Local Preview

 echo.
 echo  ==============================================
 echo          KOKO AGENTIC - LOCAL PREVIEW
 echo  ==============================================
 echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js belum terpasang.
  echo Install Node.js LTS terlebih dahulu dari https://nodejs.org/
  echo Setelah itu jalankan START.bat lagi.
  echo.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm tidak ditemukan. Install ulang Node.js LTS.
  pause
  exit /b 1
)

for /f "tokens=1 delims=." %%v in ('node -p "process.versions.node"') do set NODE_MAJOR=%%v
if %NODE_MAJOR% LSS 20 (
  echo [ERROR] Node.js 20+ dibutuhkan. Versi saat ini: & node --version
  echo Update Node.js LTS dari https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules\next\package.json" (
  echo [SETUP] Menyiapkan dependency KOKO AGENTIC untuk pertama kali...
  echo      Proses ini otomatis, tidak perlu mengetik npm install.
  call npm install
  if errorlevel 1 (
    echo.
    echo [ERROR] Setup dependency gagal. Periksa koneksi internet lalu coba lagi.
    pause
    exit /b 1
  )
)

if not exist ".env.local" if exist ".env.example" (
  copy ".env.example" ".env.local" >nul
  echo [INFO] File .env.local dibuat dari .env.example.
)

if exist ".next" (
  echo [CLEAN] Menghapus cache Next.js lama agar source terbaru dimuat bersih...
  rmdir /s /q ".next"
)

echo.
echo [START] Menjalankan KOKO AGENTIC...
echo [INFO] Browser akan dibuka di http://localhost:3000
 echo [INFO] Tutup jendela ini untuk menghentikan server.
echo.
start "" http://localhost:3000
call npm run dev

 echo.
echo Server KOKO AGENTIC sudah berhenti.
pause
