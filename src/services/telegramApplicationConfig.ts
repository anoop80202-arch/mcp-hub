import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { getSettingsPath } from '../config/index.js';

export interface TelegramApplication { apiId: string; apiHash: string }
export function parseTelegramApplication(value: unknown): TelegramApplication | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const { apiId, apiHash } = value as Record<string, unknown>;
  const id = typeof apiId === 'number' && Number.isInteger(apiId) ? String(apiId) : apiId;
  if (typeof id !== 'string' || !/^[1-9]\d{0,9}$/.test(id) || Number(id)>2147483647 || typeof apiHash !== 'string' || !/^[a-f0-9]{32}$/i.test(apiHash)) return;
  return { apiId: id, apiHash };
}

// Provisioned by the ELIX developer/operator, never by normal account login.
// Keep out of Git, settings exports, browser responses and child environments.
export function readTelegramApplication(): TelegramApplication | undefined {
  const file = path.join(path.dirname(getSettingsPath()), 'integrations', 'telegram-application.json');
  try {
    const stat = statSync(file);
    if (!stat.isFile() || stat.size > 4096) return;
    return parseTelegramApplication(JSON.parse(readFileSync(file, 'utf8')));
  } catch { return; }
}
export function validTelegramPairConsent(value: unknown): value is { consent: true; write: boolean } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const body = value as Record<string, unknown>;
  return Object.keys(body).length === 2 && body.consent === true && typeof body.write === 'boolean';
}
