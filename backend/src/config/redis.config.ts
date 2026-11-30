import { registerAs } from '@nestjs/config';
import { IsOptional, IsInt, Min, Max, IsString } from 'class-validator';
import validateConfig from '../utils/validate-config';
import { RedisConfig } from './redis-config.type';

class EnvironmentVariablesValidator {
  @IsString()
  @IsOptional()
  REDIS_HOST: string;

  @IsInt()
  @Min(0)
  @Max(65535)
  @IsOptional()
  REDIS_PORT: number;

  @IsString()
  @IsOptional()
  REDIS_PASSWORD: string;

  @IsString()
  @IsOptional()
  REDIS_URL: string;

  @IsString()
  @IsOptional()
  REDIS_TLS: string;
}

function parseRedisUrl(raw?: string): {
  host?: string;
  port?: number;
  password?: string;
  tls: boolean;
} {
  const value = raw?.trim();
  if (!value) {
    return { tls: false };
  }
  try {
    const parsed = new URL(value);
    return {
      host: parsed.hostname || undefined,
      port: parsed.port ? parseInt(parsed.port, 10) : undefined,
      password: parsed.password
        ? decodeURIComponent(parsed.password)
        : undefined,
      tls: parsed.protocol === 'rediss:',
    };
  } catch {
    return { tls: value.startsWith('rediss://') };
  }
}

export default registerAs<RedisConfig>('redis', () => {
  validateConfig(process.env, EnvironmentVariablesValidator);

  const urlParsed = parseRedisUrl(
    process.env.REDIS_URL || process.env.WORKER_HOST,
  );
  const host = process.env.REDIS_HOST?.trim() || urlParsed.host || 'localhost';
  const port = process.env.REDIS_PORT
    ? parseInt(process.env.REDIS_PORT, 10)
    : (urlParsed.port ?? 6379);
  const password =
    process.env.REDIS_PASSWORD?.trim() || urlParsed.password || undefined;

  const explicitTls = process.env.REDIS_TLS?.trim().toLowerCase();
  const tls =
    explicitTls === 'false' || explicitTls === '0'
      ? false
      : explicitTls === 'true' ||
        explicitTls === '1' ||
        urlParsed.tls ||
        host.includes('.serverless.');

  return {
    host,
    port,
    password,
    tls,
  };
});
