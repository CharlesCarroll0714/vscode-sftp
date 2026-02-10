## 调试步骤

现在代码中已添加调试日志，请按以下步骤测试：

### 1. 确认 SSH config 文件存在
```bash
cat ~/.ssh/config
```
应该看到 test-dev, test-staging, test-prod 三个 Host

### 2. 在 VS Code 中测试

1. **按 F5** 启动扩展开发主机
2. 在新窗口中打开一个文件夹
3. **打开开发者工具**：
   - 菜单：Help > Toggle Developer Tools
   - 或按 Cmd+Option+I (Mac) / Ctrl+Shift+I (Windows)
4. 切换到 **Console** 标签
5. 执行命令：
   - 按 Cmd+Shift+P (Mac) 或 Ctrl+Shift+P (Windows)
   - 输入 "SFTP: config"
   - 执行

### 3. 查看控制台输出

你应该看到类似这样的日志：

```
[SFTP] commandConfig - context available: true
[SFTP] promptForSSHConfigImport called
[SFTP] User previously declined: false
[SFTP] SSH config exists: true
[SFTP] Found hosts: 3 ['test-dev', 'test-staging', 'test-prod']
[SFTP] User choice: 是
```

### 4. 可能的问题

**如果看到 `context available: false`**
- 说明 context 没有正确传递
- 这是主要问题

**如果看到 `SSH config exists: false`**
- SSH config 文件路径不对
- 检查 ~/.ssh/config 是否存在

**如果看到 `Found hosts: 0`**
- SSH config 解析失败
- 检查文件格式是否正确

**如果没有看到任何日志**
- 扩展可能没有正确加载
- 尝试重新加载窗口（Cmd+R / Ctrl+R）

### 5. 报告结果

请告诉我你在控制台看到了什么日志，这样我就能知道问题出在哪里。
