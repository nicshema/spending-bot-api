import { createTestKnex } from './test-db';

export default async function globalSetup() {
  const db = createTestKnex();
  try {
    await db.raw('DROP SCHEMA public CASCADE');
    await db.raw('CREATE SCHEMA public');
    await db.migrate.latest();
  } finally {
    await db.destroy();
  }
}
