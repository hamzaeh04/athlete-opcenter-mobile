// PM2 process file for the VPS. Each environment runs from its own checkout:
//   /srv/athleteopcenter/production  →  api-production on :3000
//   /srv/athleteopcenter/staging     →  api-staging    on :3001
// Secrets come from /etc/athleteopcenter/<env>.env (never from the repo).
//
// Scheduled jobs (from M3) run only in the instance with INSTANCE_ID 0, so
// cluster mode never runs a reminder twice.

const app = (env, port, instances) => ({
  name: `api-${env}`,
  cwd: `/srv/athleteopcenter/${env}/backend`,
  script: 'dist/main.js',
  node_args: `--env-file=/etc/athleteopcenter/${env}.env`,
  exec_mode: 'cluster',
  instances,
  instance_var: 'INSTANCE_ID',
  env: { NODE_ENV: 'production', PORT: String(port), HOST: '127.0.0.1' },
  // Let Nest finish in-flight requests (terminus waits 2 s) before PM2 kills it.
  kill_timeout: 8000,
  wait_ready: false,
  listen_timeout: 15000,
  max_memory_restart: '700M',
  // JSON lines from Nest go to these files; pm2-logrotate rotates them.
  out_file: `/var/log/athleteopcenter/${env}.out.log`,
  error_file: `/var/log/athleteopcenter/${env}.err.log`,
  merge_logs: true,
  time: false,
});

module.exports = {
  apps: [app('production', 3000, 2), app('staging', 3001, 1)],
};
