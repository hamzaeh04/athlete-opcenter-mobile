# AthleteOpCenter Admin

The staff web panel (single admin login): Exercise Library CMS, Sport
Configuration, athlete and subscription support. Vite + React + TypeScript.

```bash
npm install
npm run dev      # http://localhost:5173, talks to the API at VITE_API_URL
npm run build    # dist/, served by Nginx (see ../deploy)
```

`VITE_API_URL` per mode: `.env.development` (local API), `.env.staging`,
`.env.production`. The deploy script builds with `--mode <environment>`.
The API must list this panel's origin in `CORS_ORIGINS`.

Sign in with the account from the API's `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
