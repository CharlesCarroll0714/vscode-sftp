## 🔍 调试测试步骤

### 重要提示
代码已添加详细的调试日志，现在需要在 VS Code 开发者工具中查看这些日志。

---

## 📋 详细测试步骤

### 步骤 1: 启动扩展开发主机
1. 在 VS Code 中打开 vscode-sftp 项目
2. **按 F5** 键（或点击 Run > Start Debugging）
3. 会打开一个新的 VS Code 窗口（标题栏显示 "[Extension Development Host]"）

### 步骤 2: 在新窗口中打开文件夹
1. 在新窗口中，点击 File > Open Folder
2. 选择任意一个文件夹（可以是空文件夹）
3. 确保文件夹已打开

### 步骤 3: 打开开发者工具（关键步骤！）
在 **Extension Development Host** 窗口中：
1. 点击菜单：**Help > Toggle Developer Tools**
2. 或按快捷键：
   - Mac: **Cmd + Option + I**
   - Windows/Linux: **Ctrl + Shift + I**
3. 开发者工具面板会出现
4. 点击 **Console** 标签

### 步骤 4: 执行命令
1. 按 **Cmd+Shift+P** (Mac) 或 **Ctrl+Shift+P** (Windows/Linux)
2. 输入：**SFTP: config**
3. 按回车执行

### 步骤 5: 查看控制台输出
在 Console 标签中，你应该看到类似这样的日志：

**✅ 正常情况（context 正确传递）：**
```
[SFTP] commandConfig - context available: true
[SFTP] promptForSSHConfigImport called
[SFTP] User previously declined: false
[SFTP] SSH config exists: true
[SFTP] Found hosts: 3 ['test-dev', 'test-staging', 'test-prod']
```
然后会弹出提示框："检测到 SSH config 文件中有 3 个服务器配置，是否导入？"

**❌ 问题情况（context 未传递）：**
```
[SFTP] commandConfig - context available: false
[SFTP] Warning: ExtensionContext not available, SSH config import disabled
```
然后直接打开默认配置文件，没有导入提示

---

## 📸 请告诉我

1. **你看到了哪些日志？**
   - 请复制粘贴 Console 中所有以 `[SFTP]` 开头的日志

2. **是否出现了导入提示框？**
   - 是 / 否

3. **发生了什么？**
   - 直接打开了配置文件？
   - 还是出现了其他情况？

---

## 🔧 可能的问题和解决方案

### 问题 1: 看到 "context available: false"
**原因：** ExtensionContext 没有正确注入到命令实例
**解决方案：** 我需要修改命令注册逻辑

### 问题 2: 没有看到任何 [SFTP] 日志
**原因：** 扩展可能没有正确加载或编译
**解决方案：**
```bash
# 重新编译
npm run compile

# 在原始 VS Code 窗口中重新启动调试（按 F5）
```

### 问题 3: 看到 "SSH config exists: false"
**原因：** SSH config 文件路径不对
**解决方案：** 检查 ~/.ssh/config 是否存在

### 问题 4: 看到 "Found hosts: 0"
**原因：** SSH config 解析失败
**解决方案：** 检查 SSH config 文件格式

---

## 💡 提示

- 确保在 **Extension Development Host** 窗口中打开开发者工具，不是原始窗口
- Console 标签可能有很多其他日志，查找以 `[SFTP]` 开头的
- 如果看不到日志，尝试在原始窗口中按 Ctrl+Shift+F5 重新启动调试

---

请按照上述步骤操作，然后告诉我你在 Console 中看到了什么！
