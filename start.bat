@echo off
chcp 65001 >nul
title 作业批改系统 - 启动脚本

echo.
echo ╔══════════════════════════════════════════════════════════════════════╗
echo ║                    🎓 作业批改系统启动脚本                           ║
echo ╚══════════════════════════════════════════════════════════════════════╝
echo.

set "NODE_ENV=development"

echo [1/3] 检查 Node.js 环境...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 错误：未找到 Node.js，请先安装 Node.js
    pause
    exit /b 1
)
echo ✅ Node.js 环境正常

echo.
echo [2/3] 启动后端服务...
start "认证服务器" cmd /k "cd /d %~dp0 && node server/auth-server.cjs"
start "AI评分服务器" cmd /k "cd /d %~dp0 && node server/grading-server.mjs"

echo ⏳ 等待后端服务启动...
timeout /t 3 /nobreak >nul

echo.
echo [3/3] 启动前端开发服务器...
start "前端服务器" cmd /k "cd /d %~dp0 && npm run dev"

echo ⏳ 等待前端服务启动...
timeout /t 5 /nobreak >nul

echo.
echo 🚀 所有服务已启动！
echo.
echo ┌───────────────────────────────────────────────────────────────┐
echo │ 服务地址:                                                   │
echo │   前端页面:    http://localhost:5173                        │
echo │   认证服务器:  http://localhost:3002                        │
echo │   AI评分服务器: http://localhost:3001                       │
echo ├───────────────────────────────────────────────────────────────┤
echo │ 登录账号:                                                   │
echo │   学生:     student / 123456                              │
echo │   教师:     teacher / 123456                               │
echo │   管理员:   admin / admin123 (即将打开)                      │
echo └───────────────────────────────────────────────────────────────┘
echo.

echo 🔧 正在打开管理员控制面板...
start http://localhost:5173/admin/login

echo.
echo 按任意键退出监控...
pause >nul