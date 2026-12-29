import { showShareSheet, showToast } from '@devvit/web/client';
import type { ApiErrorResponse } from '../../shared/api';

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const parseError = (data: unknown, fallback: string): string => {
  if (isRecord(data) && typeof data['error'] === 'string') {
    return data['error'];
  }
  return fallback;
};

export const apiGet = async <T extends { ok: true }>(
  path: string
): Promise<T | ApiErrorResponse> => {
  try {
    const res = await fetch(path, { method: 'GET' });
    const data: unknown = await res.json();
    if (!res.ok || !isRecord(data) || data['ok'] !== true) {
      return { ok: false, error: parseError(data, `Request failed (${res.status})`) };
    }
    // Runtime check passed above; narrow through generic return contract
    return data as T;
  } catch {
    return { ok: false, error: 'Network hiccup. Please try again!' };
  }
};

export const apiPost = async <T extends { ok: true }>(
  path: string,
  body: Record<string, unknown>
): Promise<T | ApiErrorResponse> => {
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data: unknown = await res.json();
    if (!res.ok || !isRecord(data) || data['ok'] !== true) {
      return { ok: false, error: parseError(data, `Request failed (${res.status})`) };
    }
    return data as T;
  } catch {
    return { ok: false, error: 'Network hiccup. Please try again!' };
  }
};

export const notify = (message: string, appearance?: 'neutral' | 'success'): void => {
  try {
    if (appearance) {
      showToast({ text: message, appearance });
    } else {
      showToast(message);
    }
  } catch {
    // fallback if running outside Devvit iframe
  }
};

export const shareText = async (title: string, text: string): Promise<void> => {
  try {
    await showShareSheet({ title, text: text.slice(0, 1000) });
    return;
  } catch {
    // Fall back to clipboard API
  }
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      notify('Copied result to clipboard!', 'success');
      return;
    }
  } catch {
    // ignore
  }
  notify('Share text ready — screenshot & tag your friends!');
};
