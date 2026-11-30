import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import databaseConfig from './database/config/database.config';
import authConfig from './auth/config/auth.config';
import appConfig from './config/app.config';
import mailConfig from './mail/config/mail.config';
import fileConfig from './files/config/file.config';
import redisConfig from './config/redis.config';
import path from 'path';
import fs from 'fs';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PrismaModule } from './database/prisma.module';
import { HeaderResolver, I18nModule } from 'nestjs-i18n';
import { MailModule } from './mail/mail.module';
import { HomeModule } from './home/home.module';
import { ProjectsModule } from './projects/projects.module';
import { ProjectTemplatesModule } from './project-templates/project-templates.module';
import { ActionPointsModule } from './action-points/action-points.module';
import { TasksModule } from './tasks/tasks.module';
import { WorkspaceDocumentsModule } from './workspace-documents/workspace-documents.module';
import { AllConfigType } from './config/config.type';
import { SessionModule } from './session/session.module';
import { MailerModule } from './mailer/mailer.module';
import { FilesModule } from './files/files.module';
import { BullModule } from '@nestjs/bull';
import loginSecurityConfig from './auth/config/login-security.config';
import sessionSecurityConfig from './auth/config/session-security.config';
import securityAlertsConfig from './auth/config/security-alerts.config';
import breakGlassConfig from './auth/config/break-glass.config';
import { RedisModule } from './redis/redis.module';
import { AuditLogsModule } from './audit/audit-logs.module';
import { CaslModule } from './casl/casl.module';
import { RolesModule } from './roles/roles.module';
import { SettingsModule } from './settings/settings.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ScheduleModule } from '@nestjs/schedule';
import { DashboardModule } from './dashboard/dashboard.module';
import { CurrenciesModule } from './currencies/currencies.module';
import { SearchModule } from './search/search.module';
import { BrandingModule } from './branding/branding.module';
import { MppImportModule } from './mpp-import/mpp-import.module';
import mppImportConfig from './mpp-import/config/mpp-import.config';
import { ImportsModule } from './imports/imports.module';
import { IntegrationsModule } from './integrations/integrations.module';
import { ResourcesModule } from './resources/resources.module';
import { TimesheetsModule } from './timesheets/timesheets.module';
import { ReportsModule } from './reports/reports.module';
import kekaConfig from './integrations/keka/config/keka.config';
import fxConfig from './fx/config/fx.config';
import { FxModule } from './fx/fx.module';
import { MeetingsModule } from './meetings/meetings.module';
import { SetupModule } from './setup/setup.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [
        databaseConfig,
        authConfig,
        appConfig,
        mailConfig,
        fileConfig,
        redisConfig,
        loginSecurityConfig,
        sessionSecurityConfig,
        securityAlertsConfig,
        breakGlassConfig,
        mppImportConfig,
        kekaConfig,
        fxConfig,
      ],
      envFilePath: ['.env'],
    }),
    // TC-M1.7-10 — global API rate limit (default 200 req / 10s per IP).
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService<AllConfigType>) => ({
        throttlers: [
          {
            name: 'default',
            ttl:
              configService.get('app.rateLimitTtlMs', { infer: true }) ??
              10_000,
            limit:
              configService.get('app.rateLimitPerIp', { infer: true }) ?? 200,
          },
        ],
      }),
    }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService<AllConfigType>) => {
        const host = configService.getOrThrow('redis.host', { infer: true });
        const port = configService.getOrThrow('redis.port', { infer: true });
        const password = configService.get('redis.password', { infer: true });
        const tls = configService.get('redis.tls', { infer: true });

        return {
          // Hash-tag prefix ensures Bull's multi-key Lua scripts map to a single
          // slot on AWS ElastiCache Serverless / Valkey Cluster mode.
          prefix: '{bull}',
          redis: {
            host,
            port,
            ...(password ? { password } : {}),
            ...(tls ? { tls: { servername: host } } : {}),
            maxRetriesPerRequest: null,
            enableReadyCheck: false,
          },
        };
      },
      inject: [ConfigService],
    }),
    RedisModule,
    PrismaModule,
    CaslModule,
    I18nModule.forRootAsync({
      useFactory: (configService: ConfigService<AllConfigType>) => {
        let i18nPath = path.join(__dirname, '/i18n/');
        if (!fs.existsSync(i18nPath)) {
          i18nPath = path.join(__dirname, '../i18n/');
        }
        return {
          fallbackLanguage: configService.getOrThrow('app.fallbackLanguage', {
            infer: true,
          }),
          loaderOptions: { path: i18nPath, watch: true },
        };
      },

      resolvers: [
        {
          use: HeaderResolver,
          useFactory: (configService: ConfigService<AllConfigType>) => {
            return [
              configService.get('app.headerLanguage', {
                infer: true,
              }),
            ];
          },
          inject: [ConfigService],
        },
      ],
      imports: [ConfigModule],
      inject: [ConfigService],
    }),
    UsersModule,
    AuthModule,
    SessionModule,
    MailModule,
    MailerModule,
    HomeModule,
    IntegrationsModule.register(),
    FxModule,
    ProjectsModule,
    ProjectTemplatesModule,
    ActionPointsModule,
    TasksModule,
    WorkspaceDocumentsModule,
    FilesModule,
    AuditLogsModule,
    RolesModule,
    SettingsModule,
    NotificationsModule,
    DashboardModule,
    CurrenciesModule,
    SearchModule,
    MppImportModule,
    ImportsModule,
    ResourcesModule,
    TimesheetsModule,
    ReportsModule,
    MeetingsModule,
    BrandingModule,
    SetupModule,
    ScheduleModule.forRoot(),
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}


