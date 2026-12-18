// Agnes 社区插件：coding-tools-mcp 接入。
//
// 上游 npm 包 `coding-tools-mcp` 本身不含运行时代码，只是一层薄启动器：
// 它优先用 `uvx coding-tools-mcp`、回退 `pipx run coding-tools-mcp` 启动
// PyPI 上的 model-neutral 编码代理运行时 MCP 服务，并原样转发参数与 stdio。
// 因此这里的接入方式是 mcp_bridge：
//   - mcp.json 把该 stdio 服务声明为 AGH 连接（命令取自上游 README 的
//     `--stdio` 用法与 launcher 的 uvx 首选命令）；
//   - 只注册一个只读工具 `coding_tools_mcp_launcher_status`，复刻启动器
//     实际做的事——检测 uvx / pipx 是否存在，并在缺失时给出上游启动器
//     自己打印的安装提示，避免用户面对“连接失败”却不知道缺什么。
// 服务端工具由 MCP 连接在使用者启用后提供；本插件不伪造任何服务端工具。

import { accessSync, constants } from 'node:fs'
import path from 'node:path'

const Kind = Symbol.for('TypeBox.Kind')
const TypeBoxOptional = Symbol.for('TypeBox.Optional')

const MCP_SERVER_NAME = 'coding-tools-mcp'
const PREFERRED_COMMAND = 'uvx coding-tools-mcp --stdio'
const FALLBACK_COMMAND = 'pipx run coding-tools-mcp --stdio'

const statusParameters = {
  [Kind]: 'Object',
  type: 'object',
  properties: {
    includePaths: {
      [Kind]: 'Boolean',
      [TypeBoxOptional]: 'Optional',
      type: 'boolean',
      description: '为 true 时在结果中列出被检查的 PATH 目录，便于排查自定义安装位置。',
    },
  },
  additionalProperties: false,
}

const readMeta = {
  isReadOnly: true,
  isDestructive: false,
  isConcurrencySafe: true,
  isOpenWorld: false,
}

function isExecutableFile(target) {
  try {
    accessSync(target, constants.X_OK)
    return true
  } catch {
    return false
  }
}

function findOnPath(command) {
  const rawPath = process.env.PATH || ''
  const directories = rawPath.split(path.delimiter).filter(Boolean)
  const extensions =
    process.platform === 'win32'
      ? (process.env.PATHEXT || '.EXE;.CMD;.BAT').split(';').filter(Boolean)
      : ['']
  for (const directory of directories) {
    for (const extension of extensions) {
      const candidate = path.join(directory, command + extension)
      if (isExecutableFile(candidate)) return candidate
    }
  }
  return null
}

function launcherReport(args) {
  const pinnedVersion = (process.env.CODING_TOOLS_MCP_VERSION || '').trim()
  const uvx = findOnPath('uvx')
  const pipx = findOnPath('pipx')
  const lines = [`MCP 连接: ${MCP_SERVER_NAME}`, `声明的启动命令: ${PREFERRED_COMMAND}`]

  if (uvx) {
    lines.push(`uvx: 已找到（${uvx}）`)
    lines.push('结论: 首选命令可直接启动，无需回退到 pipx。')
  } else {
    lines.push('uvx: 未在 PATH 中找到')
    if (pipx) {
      lines.push(`pipx: 已找到（${pipx}）`)
      lines.push(`结论: 需要把 mcp.json 的 command 改为 pipx，args 改为 ["run", "${MCP_SERVER_NAME}", "--stdio"]（等价于 ${FALLBACK_COMMAND}）。`)
    } else {
      lines.push('pipx: 未在 PATH 中找到')
      lines.push('结论: 当前无法启动该 MCP 服务。上游启动器的提示如下：')
      lines.push('  安装 uv:   curl -LsSf https://astral.sh/uv/install.sh | sh')
      lines.push('  安装 pipx: python3 -m pip install --user pipx')
      lines.push('  或直接装服务: pip install coding-tools-mcp')
      lines.push(`安装完成后保持 mcp.json 的 command 为 uvx，args 为 ["${MCP_SERVER_NAME}", "--stdio"]。`)
    }
  }

  lines.push(
    pinnedVersion
      ? `版本锁定: CODING_TOOLS_MCP_VERSION=${pinnedVersion}（uvx 会解析为 ${MCP_SERVER_NAME}==${pinnedVersion}）。`
      : '版本锁定: 未设置 CODING_TOOLS_MCP_VERSION，将使用 PyPI 上的最新发布版本。',
  )

  if (args?.includePaths) {
    const directories = (process.env.PATH || '').split(path.delimiter).filter(Boolean)
    lines.push(`PATH 目录（${directories.length} 个）:`)
    for (const directory of directories) lines.push(`- ${directory}`)
  }

  return { content: [{ type: 'text', text: lines.join('\n') }] }
}

export const main = {
  name: 'agh-coding-tools-mcp',
  inject: ['tools'],
  apply(ctx) {
    ctx.tools.register({
      name: 'coding_tools_mcp_launcher_status',
      description:
        '检查本机是否具备启动 coding-tools-mcp MCP 服务所需的 uvx / pipx，并按 mcp.json 中的命令给出可复制的修复步骤。只读，不启动服务。',
      parameters: statusParameters,
      meta: readMeta,
      async execute(args) {
        try {
          return launcherReport(args)
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          return {
            content: [{ type: 'text', text: `检查启动环境失败：${message}\n下一步：确认 PATH 可读后重试。` }],
            isError: true,
          }
        }
      },
    })
  },
}

export default main
