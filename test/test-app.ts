import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Knex } from 'knex';
import { getBotToken } from 'nestjs-telegraf';
import { Telegraf, Telegram } from 'telegraf';
import { AppModule } from '../src/app.module';
import { KNEX_INSTANCE } from '../src/knex/knex.module';
import { createTestKnex } from './test-db';

export const USERNAME = 'test_user';
const CHAT_ID = 100;

export class TestApp {
  private updateId = 0;

  private constructor(
    private readonly app: INestApplication,
    private readonly bot: Telegraf,
    private readonly callApi: jest.SpyInstance,
    public readonly db: Knex,
  ) {}

  static async create(): Promise<TestApp> {
    // Every outgoing Telegram request goes through callApi
    const callApi = jest
      .spyOn(Telegram.prototype, 'callApi')
      .mockResolvedValue({} as never);

    // The real provider registers a webhook in Telegram as soon as it's created
    const bot = new Telegraf('test-token');
    bot.botInfo = {
      id: 1,
      is_bot: true,
      first_name: 'Test bot',
      username: 'test_bot',
      can_join_groups: false,
      can_read_all_group_messages: false,
      supports_inline_queries: false,
    };
    // Never launched, so the real stop() would throw on app shutdown
    jest.spyOn(bot, 'stop').mockReturnValue(undefined);

    const db = createTestKnex();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(getBotToken())
      .useValue(bot)
      .overrideProvider(KNEX_INSTANCE)
      .useValue(db)
      .compile();
    const app = moduleRef.createNestApplication();
    await app.init();

    return new TestApp(app, bot, callApi, db);
  }

  /** Delivers a text message to the bot and returns the texts it replied with. */
  async sendText(text: string, username = USERNAME): Promise<string[]> {
    this.callApi.mockClear();
    const updateId = ++this.updateId;
    await this.bot.handleUpdate({
      update_id: updateId,
      message: {
        message_id: updateId,
        date: Math.floor(Date.now() / 1000),
        chat: { id: CHAT_ID, type: 'private', first_name: 'Test' },
        from: { id: CHAT_ID, is_bot: false, first_name: 'Test', username },
        text,
      },
    });
    return this.callApi.mock.calls.map(([method, payload]) => {
      expect(method).toBe('sendMessage');
      expect(payload.chat_id).toBe(CHAT_ID);
      return payload.text;
    });
  }

  async close(): Promise<void> {
    await this.app.close();
    await this.db.destroy();
    this.callApi.mockRestore();
  }
}
