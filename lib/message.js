import { randomUUID } from 'node:crypto';

export const ACTION_SOURCE_KIND = 'action-action';

export function createActionMessage(text, hash = '', meta = null) {
  return deepFreeze({
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text: String(text) }],
    source: {
      kind: ACTION_SOURCE_KIND,
      form: 'notice',
      hash: String(hash),
      ...(meta && typeof meta === 'object'
        ? { summary: String(meta.summary ?? ''), meta }
        : {}),
    },
  });
}

export function isActionMessage(message) {
  return message?.role === 'user' && message?.source?.kind === ACTION_SOURCE_KIND;
}

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}
