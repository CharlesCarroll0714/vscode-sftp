# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

这是一个 VS Code 扩展，用于通过 SFTP/FTP 协议同步本地和远程文件。由 @Natizyskunk 维护，从 liximomo 的原始项目 fork 而来。

## Build & Development Commands

### 构建和编译
```bash
npm run compile      # 生产环境构建（使用 webpack）
npm run dev          # 开发模式（watch 模式）
npm run package      # 创建 VSIX 安装包
```

### 测试
```bash
npm test            # 运行 Jest 测试
```

### 构建流程
- 入口文件：`src/extension.ts`
- 输出文件：`dist/extension.js`
- 使用 webpack 打包，ts-loader 编译 TypeScript
- 外部依赖：vscode, ssh2

## Architecture Overview

### 核心架构层次

1. **Extension Layer** (`src/extension.ts`)
   - 扩展激活入口点
   - 初始化命令和工作区文件夹
   - 设置 fileActivityMonitor 和 RemoteExplorer

2. **Service Layer** (`src/core/fileService.ts`)
   - FileService 是核心服务类，管理文件操作
   - 每个配置文件（sftp.json）对应一个 FileService 实例
   - 通过 `src/modules/ext.ts` 中的 serviceManager 管理多个服务实例

3. **Remote Client Layer** (`src/core/remote-client/`)
   - **RemoteClient** (抽象基类) - 定义连接接口
   - **SSHClient** - SFTP 协议实现，支持连接跳转（hop）
   - **FTPClient** - FTP/FTPS 协议实现
   - 客户端通过 ConnectOption 配置连接参数

4. **File System Abstraction** (`src/core/fs/`)
   - FileSystem 接口抽象本地和远程文件系统
   - LocalFileSystem - 本地文件操作
   - RemoteFileSystem/SFTPFileSystem - 远程文件操作

5. **Command Layer** (`src/commands/`)
   - 40+ 命令文件，每个命令一个文件
   - 命名模式：`fileCommand*.ts` (文件操作), `command*.ts` (通用命令)
   - 所有命令在 `src/initCommands.ts` 中注册

6. **File Handlers** (`src/fileHandlers/`)
   - transfer - 文件传输逻辑
   - diff - 本地与远程文件对比
   - create/remove/rename - 文件操作处理器

### 关键模块

- **config.ts** - 使用 Joi 验证配置文件 (`.vscode/sftp.json`)
- **fileActivityMonitor.ts** - 监控文件变化，实现 uploadOnSave 功能
- **fileWatcher.ts** - 文件监视器，支持自动上传/删除
- **remoteExplorer.ts** - Remote Explorer 视图提供者
- **appState.ts** - 全局应用状态管理（如当前 profile）

### 配置系统

- 配置文件位置：`.vscode/sftp.json`
- 支持多种配置模式：
  - Simple - 单一配置
  - Profiles - 多环境配置（dev/prod）
  - Multiple Context - 多个不同上下文
  - Connection Hopping - 通过代理服务器连接
- 配置验证在 `src/modules/config.ts` 中使用 Joi schema

### 重要设计模式

1. **Service Manager Pattern**
   - 通过 `createFileService()` 创建服务实例
   - 通过 `getFileService()` 获取当前文件对应的服务
   - 支持多个工作区文件夹，每个文件夹可有多个配置

2. **Remote Client Abstraction**
   - 抽象类 RemoteClient 定义统一接口
   - FTPClient 和 SSHClient 实现具体协议
   - 支持连接跳转（SSH hop）用于多级代理

3. **Transfer Task Queue**
   - `src/core/transferTask.ts` 管理文件传输任务
   - `src/core/scheduler.ts` 调度任务执行
   - 支持并发控制和任务取消

## Configuration File Structure

`.vscode/sftp.json` 是项目配置文件，包含：
- 连接信息：host, port, username, password/privateKeyPath
- 协议选择：protocol (sftp/ftp/local)
- 路径映射：remotePath (远程路径)
- 行为配置：uploadOnSave, downloadOnOpen, ignore
- 高级功能：profiles, watcher, hop (连接跳转)

Schema 定义在 `schema/config.schema.json`

## Testing

- 测试框架：Jest
- 测试文件位置：`test/` 目录和 `src/**/__tests__/`
- TypeScript 预处理器：`test/preprocessor.js`
- 运行测试：`npm test`

## Extension Activation

扩展在以下情况激活：
1. 执行 `SFTP: config` 命令
2. 工作区包含 `.vscode/sftp.json` 文件

## Key Files to Understand

- `src/extension.ts` - 扩展入口，理解激活流程
- `src/core/fileService.ts` - 核心服务类，理解文件操作流程
- `src/core/remote-client/remoteClient.ts` - 远程客户端抽象
- `src/modules/ext.ts` - 服务管理器（查找 serviceManager 相关代码）
- `src/modules/config.ts` - 配置加载和验证
- `src/initCommands.ts` - 所有命令注册

## Common Development Patterns

### 添加新命令
1. 在 `src/commands/` 创建新命令文件
2. 在 `src/initCommands.ts` 注册命令
3. 在 `package.json` 的 `contributes.commands` 添加命令定义
4. 如需菜单项，在 `contributes.menus` 添加

### 修改远程客户端行为
- SFTP: 修改 `src/core/remote-client/sshClient.ts`
- FTP: 修改 `src/core/remote-client/ftpClient.ts`
- 通用接口: 修改 `src/core/remote-client/remoteClient.ts`

### 调试
1. 在 VS Code 用户设置中设置 `"sftp.debug": true`
2. 重新加载 VS Code
3. 查看输出面板：View > Output > sftp
