@echo off
chcp 65001 >nul
cd /d "%~dp0"
title AEROSTRIKE 2
where node >nul 2>nul
if errorlevel 1 (
  echo 请先安装 Node.js 22 或更新版本。单机游玩请直接打开 index.html。
  pause
  exit /b 1
)
if not exist node_modules\ws\package.json (
  echo 首次运行，正在安装联机依赖...
  call npm ci --omit=dev --ignore-scripts
  if errorlevel 1 (
    echo 依赖安装未完成，请检查网络。
    pause
    exit /b 1
  )
)
echo 请在同一网络下，用电脑或手机打开相同的 LAN 地址，进入好友对战。按 Ctrl+C 停止服务。
node server.mjs --open
if errorlevel 1 pause
