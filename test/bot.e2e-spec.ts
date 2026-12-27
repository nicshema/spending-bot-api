import { CreateSpending } from '../src/knex/interfaces/entities/spending';
import { TestApp, USERNAME } from './test-app';

describe('Bot text messages (e2e)', () => {
  const year = new Date().getFullYear();
  let app: TestApp;

  const spending = (
    category: string,
    amount: string,
    created_at = new Date(),
  ): CreateSpending => ({ category, amount, username: USERNAME, created_at });

  const seed = (...rows: CreateSpending[]) => app.db('spendings').insert(rows);

  beforeAll(async () => {
    app = await TestApp.create();
  });

  beforeEach(async () => {
    await app.db('spendings').truncate();
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('add <category> <cost>', () => {
    it('stores the spending and replies with the summary for today', async () => {
      const replies = await app.sendText('add food 12.5');

      const rows = await app.db('spendings');
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        category: 'food',
        amount: '12.50',
        username: USERNAME,
      });

      const today = rows[0].created_at.toLocaleDateString('de-DE');
      expect(replies).toHaveLength(1);
      expect(replies[0]).toContain('Added!');
      expect(replies[0]).toContain(`Summary for ${today} - ${today}:`);
      expect(replies[0]).toContain('food - 12.50');
      expect(replies[0]).toMatch(/Total: 12\.50\s*$/);
    });

    it.each([
      ['add eating out 7', 'eating out', '7.00'],
      ['add food .5', 'food', '0.50'],
      ['add refund -20.25', 'refund', '-20.25'],
      ['add food 1.239', 'food', '1.24'],
    ])('parses "%s"', async (text, category, amount) => {
      await app.sendText(text);

      const rows = await app.db('spendings').select('category', 'amount');
      expect(rows).toEqual([{ category, amount }]);
    });

    it('sums up the spendings of the day by category', async () => {
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
      await seed(
        spending('food', '10.00'),
        spending('taxi', '5.00'),
        spending('old', '99.00', yesterday),
      );

      const [reply] = await app.sendText('add food 2.5');

      expect(reply).toContain('food - 12.50');
      expect(reply).toContain('taxi - 5.00');
      expect(reply).not.toContain('old');
      expect(reply).toMatch(/Total: 17\.50\s*$/);
    });
  });

  describe('get <month>', () => {
    it('lists one category per line and an exact total', async () => {
      const date = new Date(year, 4, 15);
      await seed(spending('a', '0.10', date), spending('b', '0.20', date));

      const [reply] = await app.sendText('get 4');

      const lines = reply.split('\n').map((line) => line.trim());
      expect(lines.filter((line) => line.includes(' - ')).sort()).toEqual([
        `Summary for 1.5.${year} - 31.5.${year}:`,
        'a - 0.10',
        'b - 0.20',
      ]);
      expect(lines).toContain('Total: 0.30');
    });

    it('includes the whole month and nothing outside of it', async () => {
      // Months are zero-based: 1 is February
      await seed(
        spending('january', '1.00', new Date(year, 0, 31, 23, 59, 59)),
        spending('first', '10.00', new Date(year, 1, 1, 0, 0, 0)),
        spending('last', '20.00', new Date(year, 2, 0, 23, 59, 59)),
        spending('march', '2.00', new Date(year, 2, 1, 0, 0, 0)),
        spending('last year', '4.00', new Date(year - 1, 1, 10)),
      );

      const replies = await app.sendText('get 1');

      const lastDay = new Date(year, 2, 0).getDate();
      expect(replies).toHaveLength(1);
      expect(replies[0]).toContain(
        `Summary for 1.2.${year} - ${lastDay}.2.${year}:`,
      );
      expect(replies[0]).toContain('first - 10.00');
      expect(replies[0]).toContain('last - 20.00');
      expect(replies[0]).not.toMatch(/january|march|last year/);
      expect(replies[0]).toMatch(/Total: 30\.00\s*$/);
    });

    it('sums up the spendings by category', async () => {
      const date = new Date(year, 4, 15);
      await seed(
        spending('food', '10.10', date),
        spending('food', '5.15', date),
        spending('taxi', '3.00', date),
      );

      const [reply] = await app.sendText('get 4');

      expect(reply).toContain('food - 15.25');
      expect(reply).toContain('taxi - 3.00');
      expect(reply).toMatch(/Total: 18\.25\s*$/);
    });

    it.each([
      [0, `1.1.${year} - 31.1.${year}`],
      [11, `1.12.${year} - 31.12.${year}`],
    ])('replies with an empty summary for month %i', async (month, range) => {
      const [reply] = await app.sendText(`get ${month}`);

      expect(reply).toContain(`Summary for ${range}:`);
      expect(reply).toMatch(/Total: 0\.00\s*$/);
    });
  });

  it.each([
    'whatever',
    'add',
    'add food',
    'add food abc',
    'add food -',
    'get',
    'get 12',
  ])('rejects "%s" without storing anything', async (text) => {
    expect(await app.sendText(text)).toEqual(['Wrong input']);
    expect(await app.db('spendings')).toEqual([]);
  });
});
