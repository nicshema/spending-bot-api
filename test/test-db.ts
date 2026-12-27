import { knex, Knex } from 'knex';
import { join } from 'node:path';

// Hardcoded on purpose: the tests wipe this database, so the connection must
// never come from .env / development.env. See docker/compose.test.yml.
export const createTestKnex = (): Knex =>
  knex({
    client: 'pg',
    connection: {
      host: '127.0.0.1',
      port: 5433,
      database: 'spending_bot_test',
      user: 'test',
      password: 'test',
    },
    migrations: { directory: join(__dirname, '..', 'migrations') },
  });
