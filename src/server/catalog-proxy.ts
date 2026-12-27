import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { AIHUB_PRICES } from '../providers/compatible-prices.js'
import { FREE_API_TEMPLATES } from '../../web/src/data/free-api-templates.js'

// 仅本地 Windows 版受理系统已启用的回环 HTTP 代理。只匹配内置地址的目录读取，
// 不改变对话、登录、同步、Buddy 分流或用户自定义地址，不解析 PAC 脚本。
const targets = new Set(FREE_API_TEMPLATES.map((t) => t.baseUrl.replace(/\/+$/, '') + '/models'))
targets.add(AIHUB_PRICES)
targets.add('https://raw.githubusercontent.com/RitOnchain/awesome-free-ai-apis/main/data/models.json')

export function catalogProxyRule(server: string, exceptions: string) {
  const match = /^(?:http:\/\/)?127\.0\.0\.1:(\d{1,5})$/i.exec(server.trim())
  if (!match || Number(match[1]) < 1 || Number(match[1]) > 65535) return undefined
  const proxy = new URL('http://127.0.0.1:' + match[1])
  const skip = exceptions.split(/[;,]/).map((s) => s.trim().toLowerCase()).filter(Boolean)
  return (url: URL): URL | undefined => {
    if (!targets.has(url.href)) return undefined
    for (const raw of skip) {
      const pattern = raw.replace(/^https?:\/\//, '').replace(/:443$/, '')
      if (pattern === '<local>') continue
      if (pattern.startsWith('.') && url.hostname.endsWith(pattern)) return undefined
      const re = pattern.split('*').map((s) => s.replace(/[^\w-]/g, '\\$&')).join('.*')
      if (new RegExp('^' + re + '$', 'i').test(url.hostname)) return undefined
    }
    return proxy
  }
}

export function windowsCatalogProxy() {
  if (process.platform !== 'win32' || !process.env.SystemRoot || process.env.HTTPS_PROXY) return undefined
  try {
    const raw = execFileSync(path.join(process.env.SystemRoot, 'System32', 'reg.exe'), [
      'query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings',
    ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true, timeout: 1200 })
    if (!/^\s*ProxyEnable\s+REG_DWORD\s+0x1\s*$/im.test(raw) || /^\s*AutoConfigURL\s+REG_SZ\s+\S/im.test(raw)) return undefined
    const server = /^\s*ProxyServer\s+REG_SZ\s+([^\r\n]+)/im.exec(raw)?.[1] ?? ''
    const bypass = /^\s*ProxyOverride\s+REG_SZ\s+([^\r\n]+)/im.exec(raw)?.[1] ?? ''
    return catalogProxyRule(server, bypass + ';' + (process.env.NO_PROXY ?? ''))
  } catch {
    return undefined
  }
}
