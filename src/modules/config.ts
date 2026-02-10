import * as vscode from 'vscode';
import * as fse from 'fs-extra';
import * as path from 'path';
import * as Joi from 'joi';
import { CONFIG_PATH, WORKSPACE_STATE_SSH_IMPORT_DECLINED } from '../constants';
import { reportError } from '../helper';
import { showTextDocument } from '../host';
import { SSHConfigImporter, SSHHostConfig } from './sshConfigImporter';

const nullable = schema => schema.optional().allow(null);

const configScheme = {
  name: Joi.string(),

  context: Joi.string(),
  protocol: Joi.any().valid('sftp', 'ftp', 'local'),

  host: Joi.string().required(),
  port: Joi.number().integer(),
  connectTimeout: Joi.number().integer(),
  username: Joi.string().required(),
  password: nullable(Joi.string()),

  agent: nullable(Joi.string()),
  privateKeyPath: nullable(Joi.string()),
  passphrase: nullable(Joi.string().allow(true)),
  interactiveAuth: Joi.alternatives([
    Joi.boolean(),
    Joi.array()
      .items(Joi.string()),
  ]).optional(),
  algorithms: Joi.any(),
  sshConfigPath: Joi.string(),
  sshCustomParams: Joi.string(),

  secure: Joi.any().valid(true, false, 'control', 'implicit'),
  secureOptions: nullable(Joi.object()),
  passive: Joi.boolean(),

  remotePath: Joi.string().required(),
  uploadOnSave: Joi.boolean(),
  useTempFile: Joi.boolean(),
  openSsh: Joi.boolean(),
  downloadOnOpen: Joi.boolean().allow('confirm'),

  ignore: Joi.array()
    .min(0)
    .items(Joi.string()),
  ignoreFile: Joi.string(),
  watcher: {
    files: Joi.string().allow(false, null),
    autoUpload: Joi.boolean(),
    autoDelete: Joi.boolean(),
  },
  concurrency: Joi.number().integer(),

  syncOption: {
    delete: Joi.boolean(),
    skipCreate: Joi.boolean(),
    ignoreExisting: Joi.boolean(),
    update: Joi.boolean(),
  },
  remoteTimeOffsetInHours: Joi.number(),

  remoteExplorer: {
    filesExclude: Joi.array()
      .min(0)
      .items(Joi.string()),
    order: Joi.number(),
  },
};

const defaultConfig = {
  // common
  // name: undefined,
  remotePath: './',
  uploadOnSave: false,
  useTempFile: false,
  openSsh: false,
  downloadOnOpen: false,
  ignore: [],
  // ignoreFile: undefined,
  // watcher: {
  //   files: false,
  //   autoUpload: false,
  //   autoDelete: false,
  // },
  concurrency: 4,
  // limitOpenFilesOnRemote: false

  protocol: 'sftp',

  // server common
  // host,
  // port,
  // username,
  // password,
  connectTimeout: 10 * 1000,

  // sftp
  // agent,
  // privateKeyPath,
  // passphrase,
  interactiveAuth: false,
  // algorithms,

  // ftp
  secure: false,
  // secureOptions,
  // passive: false,
  remoteTimeOffsetInHours: 0,

  remoteExplorer: {
    order: 0,
  },
};

function mergedDefault(config) {
  return {
    ...defaultConfig,
    ...config,
  };
}

function getConfigPath(basePath) {
  return path.join(basePath, CONFIG_PATH);
}

export function validateConfig(config) {
  const { error } = Joi.validate(config, configScheme, {
    allowUnknown: true,
    convert: false,
    language: {
      object: {
        child: '!!prop "{{!child}}" fails because {{reason}}',
      },
    },
  });
  return error;
}

export function readConfigsFromFile(configPath): Promise<any[]> {
  return fse.readJson(configPath).then(config => {
    const configs = Array.isArray(config) ? config : [config];
    return configs.map(mergedDefault);
  });
}

export function tryLoadConfigs(workspace): Promise<any[]> {
  const configPath = getConfigPath(workspace);
  return fse.pathExists(configPath).then(
    exist => {
      if (exist) {
        return readConfigsFromFile(configPath);
      }
      return [];
    },
    _ => []
  );
}

// export function getConfig(activityPath: string) {
//   const config = configTrie.findPrefix(normalizePath(activityPath));
//   if (!config) {
//     throw new Error(`(${activityPath}) config file not found`);
//   }

//   return normalizeConfig(config);
// }

/**
 * 提示用户是否从 SSH config 导入
 */
async function promptForSSHConfigImport(context: vscode.ExtensionContext): Promise<boolean> {
  console.log('[SFTP] promptForSSHConfigImport called');

  // 检查用户是否已拒绝导入
  const declined = context.workspaceState.get(WORKSPACE_STATE_SSH_IMPORT_DECLINED);
  console.log('[SFTP] User previously declined:', declined);
  if (declined) {
    return false;
  }

  // 检查 SSH config 是否存在
  const importer = new SSHConfigImporter();
  const hasConfig = importer.hasSSHConfig();
  console.log('[SFTP] SSH config exists:', hasConfig);
  if (!hasConfig) {
    return false;
  }

  // 检查是否有可用的 Host
  const hosts = importer.parseSSHConfig();
  console.log('[SFTP] Found hosts:', hosts.length, hosts.map(h => h.host));
  if (hosts.length === 0) {
    return false;
  }

  // 提示用户
  const choice = await vscode.window.showInformationMessage(
    `检测到 SSH config 文件中有 ${hosts.length} 个服务器配置，是否导入？`,
    { modal: false },
    '是',
    '否',
    '不再提示'
  );

  console.log('[SFTP] User choice:', choice);

  if (choice === '不再提示') {
    await context.workspaceState.update(WORKSPACE_STATE_SSH_IMPORT_DECLINED, true);
    return false;
  }

  return choice === '是';
}

/**
 * 从 SSH config 导入配置
 */
async function importFromSSHConfig(basePath: string, context: vscode.ExtensionContext): Promise<void> {
  const importer = new SSHConfigImporter();
  const hosts = importer.parseSSHConfig();

  if (hosts.length === 0) {
    vscode.window.showInformationMessage('SSH config 中没有找到可用的服务器配置');
    return createDefaultConfig(basePath);
  }

  // 显示 Host 列表供用户选择
  interface HostQuickPickItem extends vscode.QuickPickItem {
    hostConfig: SSHHostConfig;
  }

  const items: HostQuickPickItem[] = hosts.map(host => ({
    label: host.host,
    description: `${host.user || ''}@${host.hostname || host.host}:${host.port || 22}`,
    detail: host.identityFile ? `Key: ${host.identityFile}` : undefined,
    hostConfig: host,
  }));

  const selected = await vscode.window.showQuickPick(items, {
    canPickMany: true,
    placeHolder: '选择要导入的服务器（可多选）',
    ignoreFocusOut: true,
  });

  if (!selected || selected.length === 0) {
    // 用户取消，创建默认配置
    return createDefaultConfig(basePath);
  }

  // 询问 remotePath（使用默认值 '/'）
  const remotePath = await vscode.window.showInputBox({
    prompt: '输入远程路径（所有服务器使用相同路径）',
    value: '/',
    ignoreFocusOut: true,
  });

  if (remotePath === undefined) {
    // 用户取消
    return;
  }

  // 生成配置
  const selectedHosts = selected.map(item => item.hostConfig);
  const config = importer.generateSFTPConfig(selectedHosts, remotePath || '/');

  // 保存配置文件
  const configPath = getConfigPath(basePath);
  await fse.outputJson(configPath, config, { spaces: 4 });

  // 打开配置文件
  await showTextDocument(vscode.Uri.file(configPath));

  vscode.window.showInformationMessage(
    `已成功导入 ${selectedHosts.length} 个服务器配置`
  );
}

/**
 * 创建默认配置
 */
function createDefaultConfig(basePath: string): Promise<void> {
  const configPath = getConfigPath(basePath);
  return fse
    .outputJson(
      configPath,
      {
        name: 'My Server',
        host: 'localhost',
        protocol: 'sftp',
        port: 22,
        username: 'username',
        remotePath: '/',
        uploadOnSave: false,
        useTempFile: false,
        openSsh: false,
      },
      { spaces: 4 }
    )
    .then(() => showTextDocument(vscode.Uri.file(configPath)))
    .then(() => {});
}

export function newConfig(basePath: string, context?: vscode.ExtensionContext) {
  const configPath = getConfigPath(basePath);

  console.log('[SFTP] newConfig called with context:', !!context);
  console.log('[SFTP] basePath:', basePath);
  console.log('[SFTP] configPath:', configPath);

  return fse
    .pathExists(configPath)
    .then(async exist => {
      console.log('[SFTP] Config file exists:', exist);

      if (exist) {
        // 配置文件已存在，询问是否覆盖
        if (context) {
          const choice = await vscode.window.showInformationMessage(
            'sftp.json 配置文件已存在，是否要从 SSH config 导入并覆盖？',
            { modal: true },
            '打开现有配置',
            '覆盖',
            '取消'
          );

          if (choice === '覆盖') {
            // 备份现有配置
            const backupPath = configPath + '.backup';
            await fse.copy(configPath, backupPath);
            vscode.window.showInformationMessage(`已备份现有配置到 ${backupPath}`);

            // 导入新配置
            return importFromSSHConfig(basePath, context);
          } else if (choice === '打开现有配置') {
            return showTextDocument(vscode.Uri.file(configPath));
          }
          // 取消，不做任何操作
          return;
        }

        return showTextDocument(vscode.Uri.file(configPath));
      }

      // 配置文件不存在，检查是否导入 SSH config
      console.log('[SFTP] Config file does not exist, checking SSH config import...');
      if (context) {
        console.log('[SFTP] Context available, calling promptForSSHConfigImport');
        const shouldImport = await promptForSSHConfigImport(context);
        console.log('[SFTP] shouldImport:', shouldImport);
        if (shouldImport) {
          return importFromSSHConfig(basePath, context);
        }
      } else {
        // 调试：context 未传递
        console.log('[SFTP] Warning: ExtensionContext not available, SSH config import disabled');
      }

      // 创建默认配置
      console.log('[SFTP] Creating default config');
      return createDefaultConfig(basePath);
    })
    .catch(reportError);
}
