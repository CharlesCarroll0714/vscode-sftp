#!/bin/bash

# 快速诊断脚本
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║           SSH Config 导入功能 - 快速诊断                     ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""

echo "1️⃣  检查 SSH config 文件"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
if [ -f ~/.ssh/config ]; then
    echo "✓ SSH config 文件存在"
    echo "  路径: ~/.ssh/config"
    echo ""
    echo "  内容预览:"
    head -20 ~/.ssh/config | sed 's/^/    /'
    echo ""
    HOST_COUNT=$(grep -c "^Host " ~/.ssh/config)
    echo "  找到 $HOST_COUNT 个 Host 配置"
else
    echo "✗ SSH config 文件不存在"
    echo "  请运行: ./manual-test.sh"
fi
echo ""

echo "2️⃣  检查编译状态"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
if [ -f dist/extension.js ]; then
    echo "✓ 扩展已编译"
    COMPILE_TIME=$(stat -f "%Sm" -t "%Y-%m-%d %H:%M:%S" dist/extension.js)
    echo "  编译时间: $COMPILE_TIME"
    SIZE=$(ls -lh dist/extension.js | awk '{print $5}')
    echo "  文件大小: $SIZE"
else
    echo "✗ 扩展未编译"
    echo "  请运行: npm run compile"
fi
echo ""

echo "3️⃣  检查关键文件"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
FILES=(
    "src/modules/sshConfigImporter.ts"
    "src/modules/config.ts"
    "src/commands/commandConfig.ts"
    "src/commands/abstract/command.ts"
    "src/initCommands.ts"
)

for file in "${FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "✓ $file"
    else
        echo "✗ $file (缺失)"
    fi
done
echo ""

echo "4️⃣  检查是否有现有配置"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
if [ -f .vscode/sftp.json ]; then
    echo "⚠️  .vscode/sftp.json 已存在"
    echo "  这会导致不显示导入提示"
    echo "  解决方法："
    echo "    1. 删除文件: rm .vscode/sftp.json"
    echo "    2. 或重命名: mv .vscode/sftp.json .vscode/sftp.json.old"
    echo "    3. 然后重新测试"
else
    echo "✓ .vscode/sftp.json 不存在（正常）"
fi
echo ""

echo "5️⃣  测试 SSH config 解析"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
if command -v node &> /dev/null && [ -f dist/extension.js ]; then
    echo "尝试解析 SSH config..."
    # 这里可以添加 Node.js 测试代码
    echo "  (需要在 VS Code 环境中测试)"
else
    echo "  跳过（需要 Node.js 和编译后的代码）"
fi
echo ""

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║                    诊断完成                                   ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""
echo "📋 下一步："
echo ""
echo "1. 如果 .vscode/sftp.json 存在，请删除它"
echo "2. 确保扩展已编译（npm run compile）"
echo "3. 在 VS Code 中按 F5 启动扩展开发主机"
echo "4. 打开开发者工具（Help > Toggle Developer Tools）"
echo "5. 执行 SFTP: config 命令"
echo "6. 查看控制台日志"
echo ""
echo "如果仍然没有提示，请将控制台日志发给我。"
echo ""
