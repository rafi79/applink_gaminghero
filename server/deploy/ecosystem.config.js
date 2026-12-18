// pm2 keeps the GamingHero server running and restarts it after a crash or reboot.
// Start:  pm2 start server/deploy/ecosystem.config.js && pm2 save
module.exports = {
  apps: [{
    name: 'gaminghero',
    script: 'server/server.js',
    cwd: __dirname + '/../..',
    env: { NODE_ENV: 'production', PORT: 8080, HOST: '127.0.0.1' },
    max_memory_restart: '400M',
    restart_delay: 3000,
    time: true,
  }],
};
