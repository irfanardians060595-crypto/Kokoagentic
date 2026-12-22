#!/bin/bash
set -Eeuo pipefail

# KOKO AGENTIC — macOS local preview launcher
cd "$(dirname "$0")"

printf '\n'
printf '  ==============================================\n'
printf '           KOKO AGENTIC - LOCAL PREVIEW\n'
printf '  ==============================================\n\n'

if ! command -v node >/dev/null 2>&1; then
  echo '[ERROR] Node.js belum terpasang.'
  echo 'Install Node.js LTS (20+) dari https://nodejs.org/ lalu jalankan START.command lagi.'
  echo
  read -r -p 'Tekan Enter untuk keluar...'
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo '[ERROR] npm tidak ditemukan. Install ulang Node.js LTS.'
  echo
  read -r -p 'Tekan Enter untuk keluar...'
  exit 1
fi

NODE_VERSION="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_VERSION" -lt 20 ]; then
  echo "[ERROR] Node.js versi 20+ dibutuhkan. Versi saat ini: $(node --version)"
  echo 'Update Node.js dari https://nodejs.org/ lalu coba lagi.'
  echo
  read -r -p 'Tekan Enter untuk keluar...'
  exit 1
fi

if [ ! -f "node_modules/next/package.json" ]; then
  echo '[SETUP] Menyiapkan dependency KOKO AGENTIC untuk pertama kali...'
  echo '       Tunggu sampai proses selesai; tidak perlu mengetik npm install.'
  if ! npm install; then
    echo
    echo '[ERROR] Setup dependency gagal. Periksa koneksi internet lalu coba lagi.'
    read -r -p 'Tekan Enter untuk keluar...'
    exit 1
  fi
fi

if [ ! -f '.env.local' ] && [ -f '.env.example' ]; then
  cp '.env.example' '.env.local'
  echo '[INFO] File .env.local dibuat dari .env.example.'
fi

echo
if [ -d '.next' ]; then
  echo '[CLEAN] Menghapus cache Next.js lama agar source terbaru dimuat bersih...'
  rm -rf '.next'
fi

echo '[START] Menjalankan KOKO AGENTIC...'
echo '[INFO] Browser akan dibuka di http://localhost:3000'
echo '[INFO] Biarkan jendela Terminal ini tetap terbuka.'
echo '[INFO] Tekan Control + C untuk menghentikan server.'
echo

# Open browser shortly before starting Next.js; the page may take a moment to load.
(open 'http://localhost:3000' >/dev/null 2>&1 || true) &
npm run dev
