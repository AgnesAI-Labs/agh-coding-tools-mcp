# coding-tools-mcp 接入配置

本插件通过 `mcp.json` 把上游的 **coding-tools-mcp** MCP 服务声明为 AGH 连接。
该服务是 PyPI 上的 Python 包（`coding-tools-mcp`），用 stdio 协议通信，**不需要填写 URL，也不需要 API Key**。
上游 npm 包 `coding-tools-mcp` 只是它的启动器：优先 `uvx`，回退 `pipx run`，并原样转发参数与 stdio。

## 1. 要填的是什么

本插件的 `mcp.json` 已写好 stdio 启动命令，无需填地址：

```json
{
  "mcpServers": {
    "coding-tools-mcp": {
      "type": "stdio",
      "command": "uvx",
      "args": ["coding-tools-mcp", "--stdio"]
    }
  }
}
```

- `command`：启动器。默认 `uvx`；只有本机没有 `uvx` 时才改成 `pipx`。
- `args`：包名与上游 README 所示的 `--stdio`。使用 `pipx` 时改成 `["run", "coding-tools-mcp", "--stdio"]`。
- 环境变量 `CODING_TOOLS_MCP_VERSION`：可选的服务端版本锁定，例如 `0.2.0`，对应 `coding-tools-mcp==0.2.0`；留空表示用 PyPI 最新发布。该值在 AGH 连接的运行环境里设置，不写死在 `mcp.json` 中。
- 若要在固定工作目录里运行，按服务端参数追加 `--workspace /path/to/repo`（路径必须是真实存在的绝对路径）。

## 2. 在哪里改

- 本包内的 `mcp.json`：安装前的声明来源，随插件包一起发布。
- 安装后：在 AGH 的 **Connections（MCP）** 里编辑该连接，改命令行、参数与环境变量；改完需要重新审查并启用，旧定义的启用状态不会顺延。

## 3. 需要预先安装的运行时（不是 Key）

上游启动器要求本机具备 `uv` 或 `pipx` 之一：

```bash
# 安装 uv（上游启动器给出的命令）
curl -LsSf https://astral.sh/uv/install.sh | sh

# 或安装 pipx
python3 -m pip install --user pipx

# 或直接安装服务端
pip install coding-tools-mcp
```

安装后确认 `uvx --version` 可用。插件自带的只读工具 `coding_tools_mcp_launcher_status` 会检查 `uvx` / `pipx` 是否在 PATH 中，并直接给出上述修复步骤，不会启动服务。

## 4. 启用顺序与排错

1. 先跑一次 `coding_tools_mcp_launcher_status`，确认启动器存在。
2. 在 **Connections（MCP）** 中选中该连接并做连接测试；测试成功不会自动启用，需再手动启用。
3. 本地沙箱默认 `strict`，会阻断网络；`uvx` 首次运行需要下载 PyPI 包，此时需要显式选择允许网络的沙箱档位并在测试中确认。
4. 连接失败时先区分「启动器缺失」（见第 3 节）与「服务端参数不对」（检查 `--workspace` 是否为存在的绝对路径）。

服务端提供的具体工具由 MCP 连接启用后由服务端自己注册，本插件不复制、不伪造这些工具。
