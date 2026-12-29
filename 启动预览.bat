@echo off
chcp 65001 >nul
title 中国少年儿童百科全书 · 本地预览 (4174)
start "" http://127.0.0.1:4174/
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Port 4174
pause