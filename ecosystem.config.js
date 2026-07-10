module.exports = {
  apps: [{
    name: 'cronos-analytics',
    script: 'src/index.js',
    env: {
      NODE_ENV: 'production',
      PORT: 3000,
    },
    env_production: {
      NODE_ENV: 'production',
    },
    instances: 1,
    exec_mode: 'fork',
    watch: false,
    max_memory_restart: '256M',
  }],
};
