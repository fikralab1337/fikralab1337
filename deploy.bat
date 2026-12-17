@echo off
REM One click: pushes everything to github.com/fikralab1337/fikralab1337
set USER_NAME=fikralab1337
git init -b main
git add .
git commit -m "New profile README"
where gh >nul 2>nul
if %errorlevel%==0 (
  gh repo create %USER_NAME%/%USER_NAME% --public --source=. --remote=origin --push
) else (
  git remote remove origin 2>nul
  git remote add origin https://github.com/%USER_NAME%/%USER_NAME%.git
  git push -u origin main
)
echo Done. Open https://github.com/%USER_NAME%
pause
