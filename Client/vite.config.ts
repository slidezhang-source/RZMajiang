import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { snapshotStoragePlugin } from './vite/snapshotStorage';
import { json5TextPlugin } from '../build/json5TextPlugin';

const agentProxy = {
  '/agent-api': {
    target: process.env.MAHJONG_AGENT_CLIENT_TARGET || 'http://127.0.0.1:8787',
    changeOrigin: true,
    rewrite: (requestPath: string) => requestPath.replace(/^\/agent-api/, ''),
  },
};

const onlineProxy = {
  '/game-ws': {
    target: process.env.MAHJONG_ONLINE_CLIENT_TARGET || 'ws://127.0.0.1:8788',
    ws: true,
    changeOrigin: true,
  },
};

export default defineConfig({
  // 使用相对资源路径，兼容 IP + HTTP、反向代理子路径和静态目录部署。
  base: './',
  plugins: [json5TextPlugin(), react(), snapshotStoragePlugin()],
  server: {
    proxy: { ...agentProxy, ...onlineProxy },
  },
  preview: {
    proxy: { ...agentProxy, ...onlineProxy },
  },
  resolve: {
    alias: {
      '@engine': path.resolve(__dirname, '../Engine'),
    },
  },
});
