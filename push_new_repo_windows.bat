@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

echo ============================================================
echo   Pelican Workbench x PelicanPet - 全新独立仓库一键初始化推送
echo ============================================================
echo.
set /p REPO_URL="请粘贴你在 GitHub 新建的空仓库地址 (例如 https://github.com/你的用户名/新仓库名.git): "
if "%REPO_URL%"=="" (
    echo [错误] 仓库地址不能为空！
    pause
    exit /b 1
)

if exist ".git" (
    echo 检测到已有 .git 目录，正在重置为干净的单主干分支 main ...
    rmdir /s /q ".git"
)

git init -b main
if errorlevel 1 (
    git init
    git checkout -b main
)
git add .
git commit -m "feat: initial commit of Pelican Workbench x PelicanPet (Lv.1-20 & full B01 art assets)"
git branch -M main
git remote add origin "%REPO_URL%"
echo.
echo 正在推送到 %REPO_URL% (main 分支)...
git push -u origin main

if errorlevel 1 (
    echo.
    echo [提示] 推送未完成，请确认远端是新建的空仓库，且本地已登录 GitHub 凭据（如需强制覆盖空初始化仓库可执行: git push -u origin main --force）。
) else (
    echo.
    echo [成功] 全量源码与全部美术资产已推送至新仓库 main 主分支！
)
pause
