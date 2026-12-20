#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
echo "Menjalankan Sywit Security Workbench..."
echo "Buka di browser: http://localhost:5186/"
npm run dev
