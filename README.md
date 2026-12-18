# agh-coding-tools-mcp

把 [coding-tools-mcp](https://github.com/xyTom/coding-tools-mcp) —— 一个与模型无关的编码代理运行时 MCP 服务 —— 接入 AGH。

上游 npm 包 `coding-tools-mcp` 只是启动器：服务本体是 PyPI 上的 Python 包，通过 stdio 通信；启动器依次尝试 `uvx coding-tools-mcp`、`pipx run coding-tools-mcp`，并原样转发参数与 stdio。本插件按这个事实选择 MCP 桥接：

- `mcp.json`：把该 stdio 服务声明为 AGH 连接，命令与参数取自上游 README（`--stdio`）与启动器的首选命令（`uvx`）。
- `coding_tools_mcp_launcher_status`：唯一的插件工具，只读、无网络、不启动子进程，复刻上游启动器的实际职责——检测 `uvx` / `pipx` 是否存在，缺失时给出上游启动器自己打印的安装命令，并按 `CODING_TOOLS_MCP_VERSION` 说明版本锁定状态。

服务端工具在用户启用 MCP 连接后由服务端注册，本插件不复制、不伪造。

## 安装

```bash
agh plugins add ./agh-coding-tools-mcp.tgz
```

启用前请先阅读 [SETUP.md](SETUP.md)：其中说明要填什么、在哪里改、需要预先安装的 `uv` / `pipx`，以及严格沙箱下首次下载需要放行网络的注意事项。

## 兼容性

- AGH `>=0.1.0 <0.2.0`，Node.js `>=18`。
- 插件许可证：Apache-2.0（与上游一致，见 [LICENSE](LICENSE)）。
