# SSH Config 导入功能测试指南

## 功能概述

已成功实现 SSH Config 导入功能，允许用户从 `~/.ssh/config` 文件直接导入服务器配置到 `.vscode/sftp.json`。

## 实现的文件

### 新增文件
1. **`src/modules/sshConfigImporter.ts`** - SSH Config 解析和导入核心模块
   - `SSHConfigImporter` 类：解析 SSH config 文件
   - `parseSSHConfig()` 方法：提取所有有效的 Host 配置
   - `generateSFTPConfig()` 方法：生成 SFTP 配置对象

### 修改的文件
1. **`src/constants.ts`** - 添加工作区状态常量
   - `WORKSPACE_STATE_SSH_IMPORT_DECLINED` - 用于记录用户是否选择"不再提示"

2. **`src/modules/config.ts`** - 配置创建逻辑
   - `promptForSSHConfigImport()` - 提示用户是否导入
   - `importFromSSHConfig()` - 执行导入流程
   - `createDefaultConfig()` - 创建默认配置
   - `newConfig()` - 修改为支持 SSH config 导入

3. **`src/commands/commandConfig.ts`** - 命令处理
   - 修改为传递 `context` 参数给 `newConfig()`

4. **`src/commands/abstract/command.ts`** - 命令基类
   - 添加 `context?: ExtensionContext` 属性

5. **`src/initCommands.ts`** - 命令初始化
   - 在创建命令实例后注入 `context`

## 测试场景

### 场景 1：SSH config 不存在
**步骤：**
1. 确保 `~/.ssh/config` 不存在或为空
2. 在 VS Code 中执行 `SFTP: config` 命令
3. 预期：直接创建默认配置，不提示导入

### 场景 2：SSH config 存在，单个 Host
**准备：**
创建 `~/.ssh/config` 文件：
```
Host dev-server
    HostName 192.168.1.100
    User ubuntu
    Port 22
    IdentityFile ~/.ssh/id_rsa
```

**步骤：**
1. 执行 `SFTP: config` 命令
2. 预期：提示"检测到 SSH config 文件中有 1 个服务器配置，是否导入？"
3. 选择"是"
4. 预期：显示 Host 列表，选择 `dev-server`
5. 输入 remotePath（默认 `/`）
6. 预期：生成简单配置格式

**预期生成的配置：**
```json
{
  "name": "dev-server",
  "host": "192.168.1.100",
  "protocol": "sftp",
  "port": 22,
  "username": "ubuntu",
  "remotePath": "/",
  "uploadOnSave": false,
  "useTempFile": false,
  "openSsh": false,
  "privateKeyPath": "/Users/username/.ssh/id_rsa"
}
```

### 场景 3：SSH config 存在，多个 Host
**准备：**
创建 `~/.ssh/config` 文件：
```
Host dev-server
    HostName 192.168.1.100
    User ubuntu
    Port 22
    IdentityFile ~/.ssh/id_rsa

Host staging
    HostName staging.example.com
    User deploy
    Port 2222
    IdentityFile ~/.ssh/staging_key

Host prod
    HostName prod.example.com
    User admin
    IdentityFile ~/.ssh/prod_key
    ConnectTimeout 30

Host *
    ServerAliveInterval 60
```

**步骤：**
1. 执行 `SFTP: config` 命令
2. 预期：提示"检测到 SSH config 文件中有 3 个服务器配置，是否导入？"
3. 选择"是"
4. 预期：显示 Host 列表（不包含 `Host *`）
5. 多选 `dev-server` 和 `staging`
6. 输入 remotePath（默认 `/`）
7. 预期：生成 profiles 格式配置

**预期生成的配置：**
```json
{
  "name": "Imported from SSH Config",
  "protocol": "sftp",
  "port": 22,
  "username": "ubuntu",
  "remotePath": "/",
  "uploadOnSave": false,
  "useTempFile": false,
  "openSsh": false,
  "privateKeyPath": "/Users/username/.ssh/id_rsa",
  "profiles": {
    "dev-server": {
      "host": "192.168.1.100",
      "remotePath": "/"
    },
    "staging": {
      "host": "staging.example.com",
      "remotePath": "/",
      "port": 2222,
      "username": "deploy",
      "privateKeyPath": "/Users/username/.ssh/staging_key"
    }
  },
  "defaultProfile": "dev-server"
}
```

### 场景 4：用户选择"不再提示"
**步骤：**
1. 执行 `SFTP: config` 命令
2. 选择"不再提示"
3. 预期：创建默认配置
4. 再次执行命令
5. 预期：不再提示导入，直接创建默认配置

**重置方法：**
需要清除工作区状态（重新打开工作区或使用 VS Code 开发者工具）

### 场景 5：sftp.json 已存在
**步骤：**
1. 已有 `.vscode/sftp.json` 文件
2. 执行 `SFTP: config` 命令
3. 预期：提示"sftp.json 配置文件已存在，是否要从 SSH config 导入并覆盖？"
4. 选项：
   - "打开现有配置" - 打开现有文件
   - "覆盖" - 备份现有配置并导入新配置
   - "取消" - 不做任何操作

### 场景 6：SSH config 包含通配符 Host
**准备：**
```
Host *.example.com
    User admin

Host dev-*
    User developer

Host normal-server
    HostName 192.168.1.1
    User ubuntu
```

**步骤：**
1. 执行 `SFTP: config` 命令
2. 预期：只显示 `normal-server`，通配符 Host 被过滤

### 场景 7：用户取消选择
**步骤：**
1. 执行 `SFTP: config` 命令
2. 选择"是"导入
3. 在 Host 列表中按 ESC 取消
4. 预期：创建默认配置

### 场景 8：IdentityFile 路径包含 ~
**准备：**
```
Host test-server
    HostName test.example.com
    User testuser
    IdentityFile ~/.ssh/test_key
```

**步骤：**
1. 导入配置
2. 预期：`privateKeyPath` 被正确转换为绝对路径（如 `/Users/username/.ssh/test_key`）

## 手动测试步骤

### 快速测试
1. 创建测试 SSH config：
```bash
mkdir -p ~/.ssh
cat > ~/.ssh/config << 'EOF'
Host test-dev
    HostName 192.168.1.100
    User developer
    Port 22
    IdentityFile ~/.ssh/id_rsa

Host test-prod
    HostName prod.example.com
    User admin
    Port 2222
    IdentityFile ~/.ssh/prod_key
EOF
```

2. 在 VS Code 中：
   - 打开一个工作区文件夹
   - 按 `Cmd+Shift+P` (Mac) 或 `Ctrl+Shift+P` (Windows/Linux)
   - 输入 `SFTP: config`
   - 按照提示操作

3. 验证生成的 `.vscode/sftp.json` 文件内容

### 清理测试环境
```bash
# 删除测试 SSH config
rm ~/.ssh/config

# 删除生成的 sftp.json
rm .vscode/sftp.json
rm .vscode/sftp.json.backup  # 如果有备份
```

## 已知限制

1. **不支持的 SSH config 特性：**
   - `ProxyJump` / `ProxyCommand` - 不支持跳板机配置
   - `Match` 指令 - 不支持条件匹配
   - `Include` 指令 - 不支持包含其他配置文件

2. **字段映射：**
   - 只映射基本字段：Host, HostName, Port, User, IdentityFile, ConnectTimeout
   - 其他 SSH 选项（如 Compression, ForwardAgent）不会被导入

3. **通配符过滤：**
   - 包含 `*` 或 `?` 的 Host 会被自动过滤

4. **用户输入：**
   - 如果 SSH config 中缺少 `User` 字段，生成的配置中 `username` 为空字符串，需要用户手动填写

## 调试

如果遇到问题，可以：

1. 启用调试日志：
   - 在 VS Code 设置中设置 `"sftp.debug": true`
   - 重新加载 VS Code
   - 查看输出面板：View > Output > sftp

2. 检查 SSH config 解析：
   - 在 `src/modules/sshConfigImporter.ts` 的 `parseSSHConfig()` 方法中添加 `console.log`
   - 查看 VS Code 开发者工具控制台（Help > Toggle Developer Tools）

3. 验证配置生成：
   - 检查生成的 `.vscode/sftp.json` 文件
   - 使用 JSON 验证器确保格式正确

## 下一步

功能已完全实现并编译成功。建议：

1. 进行手动测试验证所有场景
2. 如果需要，可以添加单元测试
3. 更新用户文档（README.md）说明此功能
4. 考虑添加配置选项来禁用此功能（如果用户不需要）
