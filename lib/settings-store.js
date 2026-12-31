import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';
import { ACTION_LIMITS, DEFAULT_PALETTE, DEFAULT_PRONOUNS, PALETTE_IDS, PRONOUN_MAX, defaultActions } from './defaults.js';

const ACTION_ID = /^[a-z][a-z0-9_-]{0,31}$/;

export function defaultSettingsFile() {
  const home = process.env.DSH_HOME || join(homedir(), '.dsh');
  return join(home, 'dsh-action-action', 'settings.json');
}

export function normalizePronouns(input) {
  const src = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const pick = (value, fallback) => {
    const text = typeof value === 'string' ? value.trim() : '';
    return text ? text.slice(0, PRONOUN_MAX) : fallback;
  };
  return { her: pick(src.her, DEFAULT_PRONOUNS.her), you: pick(src.you, DEFAULT_PRONOUNS.you) };
}

export function defaultSettings() {
  return { version: 1, palette: DEFAULT_PALETTE, pronouns: { ...DEFAULT_PRONOUNS }, actions: defaultActions() };
}

function normalizePalette(value) {
  return PALETTE_IDS.includes(value) ? value : DEFAULT_PALETTE;
}

function cleanText(value, max) {
  if (typeof value !== 'string') return '';
  const text = value.trim();
  return text.length > max ? text.slice(0, max) : text;
}

export function normalizeSettings(input = {}) {
  const defaults = defaultActions();
  const defaultsById = new Map(defaults.map((action) => [action.id, action]));
  const order = [];
  const byId = new Map();
  const incoming = Array.isArray(input.actions) ? input.actions : [];
  for (const item of incoming) {
    const id = typeof item?.id === 'string' ? item.id.trim() : '';
    if (!ACTION_ID.test(id)) continue;
    if (byId.has(id)) continue;
    if (byId.size >= ACTION_LIMITS.maxActions) break;
    const name = cleanText(item.name, ACTION_LIMITS.maxName);
    if (!name) continue;
    const fallback = defaultsById.get(id);
    const description = cleanText(item.description, ACTION_LIMITS.maxDescription) || name;
    const speech = cleanText(item.speech, ACTION_LIMITS.maxSpeech);
    byId.set(id, { id, name, description, speech });
    order.push(id);
  }
  const pronouns = normalizePronouns(input.pronouns);
  if (order.length === 0) {
    return { ...defaultSettings(), palette: normalizePalette(input.palette), pronouns };
  }
  return { version: 1, palette: normalizePalette(input.palette), pronouns, actions: order.map((id) => byId.get(id)) };
}

export function validateSettings(settings) {
  const errors = [];
  if (settings?.palette !== undefined && !PALETTE_IDS.includes(settings.palette)) {
    errors.push(`配色不在可选范围（可选：${PALETTE_IDS.join(' / ')}）`);
  }
  if (settings?.pronouns !== undefined) {
    const pronouns = settings.pronouns;
    if (!pronouns || typeof pronouns !== 'object' || Array.isArray(pronouns)) {
      errors.push('人称配置格式不对');
    } else {
      for (const [key, label] of [['her', '她'], ['you', '你']]) {
        const value = pronouns[key];
        if (typeof value !== 'string' || !value.trim()) errors.push(`人称「${label}」不能为空`);
        else if (value.trim().length > PRONOUN_MAX) errors.push(`人称「${label}」最多 ${PRONOUN_MAX} 个字`);
        else if (/[<>{}\r\n]/.test(value)) errors.push(`人称「${label}」不能包含 < > { } 或换行`);
      }
    }
  }
  const actions = Array.isArray(settings?.actions) ? settings.actions : [];
  if (actions.length === 0) errors.push('至少要有一个动作');
  if (actions.length > ACTION_LIMITS.maxActions) errors.push(`动作最多 ${ACTION_LIMITS.maxActions} 个`);
  const seen = new Set();
  for (const action of actions) {
    const id = String(action?.id ?? '');
    const label = id || '（空 id）';
    if (!ACTION_ID.test(id)) {
      errors.push(`${label}：id 要写成小写英文开头，只能含小写字母、数字、下划线或连字符，最长 32 位`);
    }
    if (seen.has(id)) errors.push(`${label}：id 重复`);
    seen.add(id);
    const name = String(action?.name ?? '').trim();
    if (!name) errors.push(`${label}：动作名不能为空`);
    if (name.length > ACTION_LIMITS.maxName) errors.push(`${label}：动作名最多 ${ACTION_LIMITS.maxName} 字`);
    if (String(action?.description ?? '').length > ACTION_LIMITS.maxDescription) {
      errors.push(`${label}：动作描写最多 ${ACTION_LIMITS.maxDescription} 字`);
    }
    if (String(action?.speech ?? '').length > ACTION_LIMITS.maxSpeech) {
      errors.push(`${label}：默认话语最多 ${ACTION_LIMITS.maxSpeech} 字`);
    }
  }
  return errors;
}

export function createSettingsStore(file = defaultSettingsFile()) {
  const target = file;
  const load = () => {
    try {
      if (!existsSync(target)) return defaultSettings();
      return normalizeSettings(JSON.parse(readFileSync(target, 'utf8')));
    } catch {
      return defaultSettings();
    }
  };
  return {
    file: target,
    defaults: defaultSettings,
    load,
    save(input) {
      const current = load();
      const incomingPronouns = input?.pronouns;
      const pronouns = incomingPronouns === undefined
        ? current.pronouns
        : (incomingPronouns && typeof incomingPronouns === 'object' && !Array.isArray(incomingPronouns)
          ? { ...current.pronouns, ...incomingPronouns }
          : incomingPronouns);
      const merged = {
        palette: input?.palette === undefined ? current.palette : input.palette,
        pronouns,
        actions: input?.actions === undefined ? current.actions : input.actions,
      };
      const errors = validateSettings(merged);
      if (errors.length > 0) {
        const error = new Error('invalid settings');
        error.errors = errors;
        throw error;
      }
      const normalized = normalizeSettings(merged);
      mkdirSync(dirname(target), { recursive: true });
      const tmp = `${target}.${process.pid}.tmp`;
      writeFileSync(tmp, JSON.stringify(normalized, null, 2), 'utf8');
      renameSync(tmp, target);
      return normalized;
    },
    reset() {
      try { rmSync(target, { force: true }); } catch { /* 文件不存在 */ }
      return defaultSettings();
    },
  };
}
