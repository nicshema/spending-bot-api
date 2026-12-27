# spending-bot-api

An API for simple spending bot for personal usage

## E2E tests

Requires Docker.

```sh
npm run test:e2e
```

This starts a throwaway PostgreSQL container (`docker/compose.test.yml`, port 5433, in-memory storage),
recreates the schema from `migrations/` and runs `test/*.e2e-spec.ts`. The connection is hardcoded in
`test/test-db.ts`, so the databases from `.env` / `development.env` are never touched. No requests are
sent to Telegram.

The container is left running to speed up the next run. Stop it with `npm run test:e2e:db:down`.
