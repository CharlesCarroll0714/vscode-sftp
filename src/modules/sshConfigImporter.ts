import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { replaceHomePath } from '../helper';

// ssh-config 导出的是函数，使用 require 确保 webpack 打包后行为一致
const sshConfig = require('ssh-config');

export interface SSHHostConfig {
  host: string;           // SSH config 中的 Host 名称（别名）
  hostname?: string;      // 实际服务器地址
  port?: number;
  user?: string;
  identityFile?: string;
  connectTimeout?: number;
}

export class SSHConfigImporter {
  private sshConfigPath: string;

  constructor(sshConfigPath?: string) {
    this.sshConfigPath = sshConfigPath || path.join(os.homedir(), '.ssh', 'config');
  }

  /**
   * 检查 SSH config 文件是否存在
   */
  hasSSHConfig(): boolean {
    return fs.existsSync(this.sshConfigPath);
  }

  /**
   * 解析 SSH config 文件，返回所有有效的 Host 配置
   */
  parseSSHConfig(): SSHHostConfig[] {
    if (!this.hasSSHConfig()) {
      console.log('[SFTP] SSH config file not found at:', this.sshConfigPath);
      return [];
    }

    try {
      const content = fs.readFileSync(this.sshConfigPath, 'utf8');
      console.log('[SFTP] SSH config content length:', content.length);

      const parsed = sshConfig.parse(content);
      console.log('[SFTP] Parsed type:', typeof parsed);
      console.log('[SFTP] Parsed constructor:', parsed && parsed.constructor && parsed.constructor.name);
      console.log('[SFTP] Parsed length:', parsed.length);
      console.log('[SFTP] Parsed keys:', Object.keys(parsed));

      const hosts: SSHHostConfig[] = [];

      for (let i = 0; i < parsed.length; i++) {
        const section = parsed[i];
        console.log('[SFTP] Section', i, '- type:', section.type, 'param:', section.param, 'value:', section.value);

        if (section.param === 'Host' && section.value) {
          const hostValue = section.value.trim();

          if (hostValue.includes('*') || hostValue.includes('?')) {
            console.log('[SFTP] Skipping wildcard host:', hostValue);
            continue;
          }

          const configItems = section.config || [];
          console.log('[SFTP] Host', hostValue, 'has', configItems.length, 'config items');

          const hostConfig: SSHHostConfig = {
            host: hostValue,
            hostname: this.findParam(configItems, 'hostname') || hostValue,
            port: this.parsePort(this.findParam(configItems, 'port')),
            user: this.findParam(configItems, 'user'),
            identityFile: this.findParam(configItems, 'identityfile'),
            connectTimeout: this.parseTimeout(this.findParam(configItems, 'connecttimeout')),
          };

          hosts.push(hostConfig);
        }
      }

      console.log('[SFTP] Total hosts found:', hosts.length);
      return hosts;
    } catch (error) {
      console.error('[SFTP] Failed to parse SSH config:', error);
      return [];
    }
  }

  /**
   * 生成 SFTP 配置对象
   */
  generateSFTPConfig(hosts: SSHHostConfig[], remotePath: string = '/'): any {
    if (hosts.length === 0) {
      throw new Error('No hosts provided');
    }

    if (hosts.length === 1) {
      // 单个 Host：生成简单配置
      return this.generateSimpleConfig(hosts[0], remotePath);
    } else {
      // 多个 Host：生成 profiles 配置
      return this.generateProfilesConfig(hosts, remotePath);
    }
  }

  /**
   * 生成简单配置（单个 Host）
   */
  private generateSimpleConfig(host: SSHHostConfig, remotePath: string): any {
    const config: any = {
      name: host.host,
      host: host.hostname || host.host,
      protocol: 'sftp',
      port: host.port || 22,
      username: host.user || '',
      remotePath: remotePath,
      uploadOnSave: false,
      useTempFile: false,
      openSsh: false,
    };

    if (host.identityFile) {
      config.privateKeyPath = replaceHomePath(host.identityFile);
    }

    if (host.connectTimeout) {
      config.connectTimeout = host.connectTimeout * 1000; // 转换为毫秒
    }

    return config;
  }

  /**
   * 生成 profiles 配置（多个 Host）
   */
  private generateProfilesConfig(hosts: SSHHostConfig[], remotePath: string): any {
    const firstHost = hosts[0];
    const profiles: any = {};

    // 为每个 Host 创建 profile
    for (const host of hosts) {
      const profileConfig: any = {
        host: host.hostname || host.host,
        remotePath: remotePath,
      };

      if (host.port && host.port !== 22) {
        profileConfig.port = host.port;
      }

      if (host.user && host.user !== firstHost.user) {
        profileConfig.username = host.user;
      }

      if (host.identityFile) {
        profileConfig.privateKeyPath = replaceHomePath(host.identityFile);
      }

      profiles[host.host] = profileConfig;
    }

    // 基础配置
    const config: any = {
      name: 'Imported from SSH Config',
      protocol: 'sftp',
      port: firstHost.port || 22,
      username: firstHost.user || '',
      remotePath: remotePath,
      uploadOnSave: false,
      useTempFile: false,
      openSsh: false,
      profiles: profiles,
      defaultProfile: hosts[0].host,
    };

    if (firstHost.identityFile) {
      config.privateKeyPath = replaceHomePath(firstHost.identityFile);
    }

    return config;
  }

  /**
   * 从配置数组中查找参数值
   */
  private findParam(config: any, param: string): string | undefined {
    const lowerParam = param.toLowerCase();
    for (let i = 0; i < config.length; i++) {
      const item = config[i];
      if (item.param && item.param.toLowerCase() === lowerParam) {
        return item.value;
      }
    }
    return undefined;
  }

  /**
   * 解析端口号
   */
  private parsePort(port: string | undefined): number | undefined {
    if (!port) return undefined;
    const parsed = parseInt(port, 10);
    return isNaN(parsed) ? undefined : parsed;
  }

  /**
   * 解析超时时间（秒转毫秒）
   */
  private parseTimeout(timeout: string | undefined): number | undefined {
    if (!timeout) return undefined;
    const parsed = parseInt(timeout, 10);
    return isNaN(parsed) ? undefined : parsed;
  }
}
