# BU_Basket

Campus marketplace and cab sharing for Bennett University students.

## Features

- Sign in with a `@bennett.edu.in` email.
- Marketplace: post listings with a photo, browse them and message the seller.
- Cab Pool: post a ride, search by place and day, message the rider, rate, report or block.
- Real-time chat for both.

## Run locally

Needs Node.js 22.18 or newer.

```bash
git clone https://github.com/ydvSajal/BU-Basket_MAIN.git
cd BU-Basket_MAIN
npm install
cp .env.example .env
npm run dev
```

Fill `.env` with the project URL and the publishable (anon) key from Supabase. Never put the secret or `service_role` key there. The app runs on http://localhost:8080.

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Development server |
| `npm run type-check` | TypeScript check |
| `npm run lint` | ESLint |
| `npm test` | Unit tests |
| `npm run build` | Production build into `dist/` |

## Layout

```
src/
  components/   layout, cab, chat, profile, landing sections, ui (shadcn)
  hooks/        auth, blocking, theme, clock
  lib/          chat data access, ride helpers, config
  pages/        one file per route
supabase/
  migrations/   database schema and access rules
  tests/        SQL checks for the access rules
```

## Database

Apply new files in `supabase/migrations` with `npx supabase db push`, or paste them into the SQL editor in the Supabase dashboard.

To check the access rules against a throwaway Postgres (needs Docker):

```bash
docker run -d --name bubtest -e POSTGRES_PASSWORD=test postgres:15-alpine
# wait a few seconds for the server to start
cat supabase/tests/security_baseline.sql \
    supabase/migrations/20260308*.sql \
    supabase/migrations/20261128120038_security_hardening.sql \
    supabase/tests/security_checks.sql |
  docker exec -i bubtest psql -U postgres
docker rm -f bubtest
```

The run ends with `ALL CHECKS PASSED`. One older cleanup statement reports a missing function; the stand-in schema does not include it.

Email sign-in setup is described in [docs/SUPABASE_EMAIL_SETUP.md](docs/SUPABASE_EMAIL_SETUP.md).

## Deployment

Vercel builds and deploys from the connected repository. Headers and the content security policy live in `vercel.json`.

## Contributing

See [CONTRIBUTING](docs/CONTRIBUTING.md), [SECURITY](docs/SECURITY.md) and the [Code of Conduct](docs/CODE_OF_CONDUCT.md). Licensed under [MIT](LICENSE).
