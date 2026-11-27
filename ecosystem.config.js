// Configuração do PM2 (process manager no VPS).
// Uso: npm run pm2:start
export default {
  apps: [
    {
      name: 'sarnentozap',
      script: 'src/index.js',
      node_args: '--env-file-if-exists=.env',
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      restart_delay: 5000,
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
