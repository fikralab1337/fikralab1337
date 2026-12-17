#!/usr/bin/env bash
# One command: creates the profile repo fikralab1337/fikralab1337 and pushes everything.
set -e
USER_NAME="fikralab1337"
git init -b main 2>/dev/null || true
git add .
git commit -m "New profile README" 2>/dev/null || true
if command -v gh >/dev/null 2>&1; then
  gh repo create "$USER_NAME/$USER_NAME" --public --source=. --remote=origin --push
else
  git remote remove origin 2>/dev/null || true
  git remote add origin "https://github.com/$USER_NAME/$USER_NAME.git"
  git push -u origin main
fi
echo "Done. Open https://github.com/$USER_NAME"
