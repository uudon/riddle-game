#!/bin/bash

echo "=================================="
echo "  猜灯谜服务器 - 快速启动"
echo "  (文件存储模式，无需 MongoDB)"
echo "=================================="
echo ""

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 未安装 Node.js，请先安装"
    echo "   访问 https://nodejs.org 下载安装"
    exit 1
fi

echo "✅ Node.js 版本: $(node -v)"
echo "✅ npm 版本: $(npm -v)"
echo ""

# 进入目录
cd "$(dirname "$0")"

# 检查依赖
if [ ! -d "node_modules" ]; then
    echo "📦 安装依赖..."
    npm install
    echo ""
fi

echo "🚀 启动服务器..."
echo ""
echo "   访问地址:"
echo "   🎮 游戏: http://localhost:3000"
echo "   ⚙️  管理: http://localhost:3000/admin.html"
echo ""
echo "   默认管理员: admin / admin123"
echo ""
echo "   数据将保存在 ./data/ 目录下"
echo "   按 Ctrl+C 停止服务器"
echo "=================================="
echo ""

node server-file.js
