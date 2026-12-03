# Linux 服务器一键部署

## 首次部署

服务器需要安装 Node.js 18 或更高版本、npm 和 curl。将项目上传或克隆到服务器后执行：

```bash
cd RZMaJiang
cp .env.example .env.local
```

编辑 `.env.local`，至少填写：

```dotenv
MAHJONG_AGENT_API_KEY=你的_DeepSeek_API_Key
```

随后一键部署：

```bash
chmod +x deploy.sh
./deploy.sh
```

脚本会自动安装依赖、构建前后端、启动 Agent 和 Web 服务，并执行健康检查。默认访问地址为：

```text
http://服务器IP:5173
```

需要在服务器安全组或防火墙中开放 TCP 5173 端口。Agent 默认只监听 `127.0.0.1:8787`，API 密钥不会暴露给浏览器。

## 日常管理

```bash
./deploy.sh status   # 查看状态
./deploy.sh logs     # 查看实时日志，Ctrl+C 退出
./deploy.sh restart  # 重启
./deploy.sh stop     # 停止
./deploy.sh          # 拉取新代码后，重新安装、构建并启动
```

运行文件与日志保存在项目的 `.runtime/` 目录；牌局快照仍保存在运行服务的 Linux 用户主目录下的 `~/.majiang/`。

## 自定义端口

在 `.env.local` 中修改：

```dotenv
MAHJONG_WEB_HOST=0.0.0.0
MAHJONG_WEB_PORT=5173
MAHJONG_AGENT_HOST=127.0.0.1
MAHJONG_AGENT_PORT=8787
```

公网正式环境建议在 Web 服务前配置 Nginx/Caddy，并启用 HTTPS；反向代理目标为 `http://127.0.0.1:5173`，此时可将 `MAHJONG_WEB_HOST` 改为 `127.0.0.1`。
