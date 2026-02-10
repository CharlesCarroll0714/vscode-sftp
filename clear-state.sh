#!/bin/bash

# 清除工作区状态脚本
echo "清除 VS Code 工作区状态..."
echo ""
echo "请在 VS Code 中执行以下步骤："
echo ""
echo "1. 打开命令面板 (Cmd+Shift+P / Ctrl+Shift+P)"
echo "2. 输入: Developer: Open Workspace Storage"
echo "3. 找到并删除包含 'sftp.sshConfigImportDeclined' 的文件"
echo ""
echo "或者："
echo ""
echo "1. 关闭 VS Code"
echo "2. 删除工作区存储目录"
echo "3. 重新打开 VS Code"
echo ""
echo "然后重新测试 SFTP: config 命令"
