module.exports = {
  apps: [
    {
      name: 'koramarket-store',
      script: 'server.mjs',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
    },
  ],
};
