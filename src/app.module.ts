import { Module } from '@nestjs/common';
import { BotModule } from './bot/bot.module';
import { KnexModule } from './knex/knex.module';
import { ConfigService, ConfigModule } from '@nestjs/config';
import { SpendingsModule } from './spendings/spendings.module';

@Module({
  imports: [
    ConfigModule,
    BotModule,
    KnexModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        client: 'pg',
        connection: {
          host: configService.get('DB_HOST'),
          port: configService.get('DB_PORT'),
          database: configService.get('DB_NAME'),
          user: configService.get('DB_USER'),
          password: configService.get('DB_PASSWORD'),
          // The local database from docker/compose.yml doesn't support SSL
          ssl:
            process.env.NODE_ENV === 'development'
              ? false
              : { rejectUnauthorized: false },
        },
      }),
      inject: [ConfigService],
    }),
    SpendingsModule,
  ],
})
export class AppModule {}
