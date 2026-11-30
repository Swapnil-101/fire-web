#!/bin/zsh
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Please install Node.js 20 or newer, then run this file again."
  read -r "answer?Press Return to close."
  exit 1
fi
node server.mjs
