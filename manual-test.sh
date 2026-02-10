#!/bin/bash

# SSH Config 导入功能 - 手动测试脚本
# 用法：./manual-test.sh

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║       SSH Config 导入功能 - 手动测试指南                     ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""

# 检查是否已编译
if [ ! -f "dist/extension.js" ]; then
    echo "⚠️  扩展尚未编译，正在编译..."
    npm run compile
    if [ $? -ne 0 ]; then
        echo "❌ 编译失败，请检查错误信息"
        exit 1
    fi
    echo "✓ 编译成功"
    echo ""
fi

echo "📋 测试步骤："
echo ""
echo "1️⃣  创建测试 SSH Config"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# 备份现有的 SSH config（如果存在）
if [ -f ~/.ssh/config ]; then
    echo "   发现现有 SSH config，正在备份..."
    cp ~/.ssh/config ~/.ssh/config.backup.$(date +%Y%m%d_%H%M%S)
    echo "   ✓ 已备份到 ~/.ssh/config.backup.*"
fi

# 创建测试 SSH config
mkdir -p ~/.ssh
cat > ~/.ssh/config << 'EOF'
# 测试配置 - 由 vscode-sftp 测试脚本生成
Host test-dev
    HostName 192.168.1.100
    User developer
    Port 22
    IdentityFile ~/.ssh/id_rsa

Host test-staging
    HostName staging.example.com
    User deploy
    Port 2222
    IdentityFile ~/.ssh/staging_key

Host test-prod
    HostName prod.example.com
    User admin
    IdentityFile ~/.ssh/prod_key
    ConnectTimeout 30
EOF

echo "   ✓ 测试 SSH config 已创建"
echo "   位置: ~/.ssh/config"
echo ""

echo "2️⃣  在 VS Code 中测试"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "   a) 按 F5 启动扩展开发主机"
echo "   b) 在新窗口中打开一个文件夹"
echo "   c) 按 Cmd+Shift+P (Mac) 或 Ctrl+Shift+P (Windows/Linux)"
echo "   d) 输入 'SFTP: config' 并执行"
echo "   e) 应该看到提示：'检测到 SSH config 文件中有 3 个服务器配置，是否导入？'"
echo "   f) 选择 '是'"
echo "   g) 在列表中选择一个或多个服务器（可多选）"
echo "   h) 输入 remotePath（默认 /）"
echo "   i) 验证生成的 .vscode/sftp.json 文件"
echo ""

echo "3️⃣  测试场景"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "   场景 1: 选择单个服务器"
echo "           → 应生成简单配置格式"
echo ""
echo "   场景 2: 选择多个服务器"
echo "           → 应生成 profiles 配置格式"
echo ""
echo "   场景 3: 选择 '不再提示'"
echo "           → 再次执行命令时不应提示导入"
echo ""
echo "   场景 4: sftp.json 已存在"
echo "           → 应提示覆盖/打开/取消选项"
echo ""

echo "4️⃣  验证配置"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "   检查生成的 .vscode/sftp.json 文件："
echo "   • name 字段正确"
echo "   • host 字段为实际服务器地址（HostName）"
echo "   • port 字段正确"
echo "   • username 字段正确"
echo "   • privateKeyPath 已转换为绝对路径"
echo "   • 多选时有 profiles 和 defaultProfile 字段"
echo ""

echo "5️⃣  清理测试环境"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "   测试完成后，运行以下命令清理："
echo ""
echo "   # 恢复原始 SSH config（如果有备份）"
echo "   mv ~/.ssh/config.backup.* ~/.ssh/config"
echo ""
echo "   # 或删除测试 SSH config"
echo "   rm ~/.ssh/config"
echo ""
echo "   # 删除生成的 sftp.json"
echo "   rm .vscode/sftp.json"
echo "   rm .vscode/sftp.json.backup  # 如果有备份"
echo ""

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║                    准备就绪                                   ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""
echo "✓ 测试 SSH config 已创建"
echo "✓ 扩展已编译"
echo "✓ 可以开始测试"
echo ""
echo "按 F5 在 VS Code 中启动扩展开发主机开始测试..."
echo ""
