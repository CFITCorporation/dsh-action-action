const MAX_NAME = 24;
const MAX_DETAIL = 300;
const MAX_SPEECH = 200;
const MAX_NOTE = 300;

function cleanInline(value, max) {
  return String(value ?? '')
    .replace(/<\/?action\b[^>]*>/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function pronounOr(value, fallback) {
  const text = String(value ?? '').trim();
  return text ? text.slice(0, 8) : fallback;
}

export function describeAction(preset, actor = 'user', pronouns) {
  const her = pronounOr(pronouns?.her, '她');
  const you = pronounOr(pronouns?.you, '你');
  const from = actor === 'assistant' ? you : her;
  const to = actor === 'assistant' ? her : you;
  const name = cleanInline(preset?.name, MAX_NAME) || '动作';
  const raw = cleanInline(preset?.description, MAX_DETAIL) || name;
  const body = raw.split('{ta}').join(to);
  return {
    from,
    to,
    name,
    detail: cleanInline(`${from}${body}`, MAX_DETAIL + 8),
  };
}

export function renderAction({ preset, actor = 'user', speech = '', note = '', pronouns }) {
  const { from, to, name, detail } = describeAction(preset, actor, pronouns);
  const lines = [
    `<action from="${escapeAttr(from)}" to="${escapeAttr(to)}" name="${escapeAttr(name)}">`,
    `【人称】${from}`,
    `【动作】${name}`,
    `【描写】${detail}`,
  ];
  const speechText = cleanInline(speech, MAX_SPEECH);
  if (speechText) lines.push(`【话语】「${speechText}」`);
  const noteText = cleanInline(note, MAX_NOTE);
  if (noteText) lines.push(`【备注】${noteText}`);
  lines.push('</action>');
  return lines.join('\n');
}

export function parseActionBlock(text) {
  const value = String(text ?? '');
  const tag = value.match(/<action\b([^>]*)>/i);
  if (!tag) return null;
  const attrs = {};
  const re = /([a-zA-Z][\w-]*)="([^"]*)"/g;
  let hit;
  while ((hit = re.exec(tag[1])) !== null) attrs[hit[1]] = hit[2];
  const pick = (label) => {
    const line = value.split('\n').find((item) => item.startsWith(`【${label}】`));
    return line ? line.slice(label.length + 2).trim() : '';
  };
  return {
    from: attrs.from ?? '',
    to: attrs.to ?? '',
    name: attrs.name ?? '',
    person: pick('人称'),
    action: pick('动作'),
    detail: pick('描写'),
    speech: pick('话语').replace(/^「/, '').replace(/」$/, ''),
    note: pick('备注'),
  };
}
