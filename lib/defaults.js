export const ACTION_LIMITS = {
  maxActions: 60,
  maxName: 24,
  maxDescription: 200,
  maxSpeech: 120,
};

export const PALETTE_IDS = ['bluepink', 'goldpink', 'purplegold', 'tealgold'];
export const DEFAULT_PALETTE = 'bluepink';
export const DEFAULT_PRONOUNS = { her: '她', you: '你' };
export const PRONOUN_MAX = 8;

export const DEFAULT_ACTIONS = [
  { id: 'pat', name: '摸摸头', description: '轻轻摸了摸{ta}的头', speech: '' },
  { id: 'ruffle', name: '揉头发', description: '伸手揉了揉{ta}的头发', speech: '' },
  { id: 'bonk', name: '敲一下', description: '抬手在{ta}的脑袋上轻轻敲了一下', speech: '' },
  { id: 'hammer', name: '锤了一下', description: '握拳在{ta}脑袋上「咚」地敲了一下', speech: '' },
  { id: 'poke', name: '戳一下', description: '伸手指戳了戳{ta}', speech: '' },
  { id: 'pinch', name: '捏脸', description: '伸手捏了捏{ta}的脸', speech: '' },
  { id: 'flick', name: '弹脑门', description: '屈起手指在{ta}额头上弹了一下', speech: '' },
  { id: 'headbutt', name: '撞一下', description: '用额头轻轻顶了顶{ta}', speech: '' },
  { id: 'slap', name: '拍一下', description: '抬手轻轻拍了{ta}一下', speech: '' },
  { id: 'hug', name: '抱抱', description: '张开手臂抱住了{ta}', speech: '' },
  { id: 'nuzzle', name: '蹭蹭', description: '凑过去轻轻蹭了蹭{ta}', speech: '' },
  { id: 'feed', name: '投喂', description: '往{ta}嘴边喂了一口大白饭', speech: '' },
  { id: 'stare', name: '盯着看', description: '凑近了一点，盯着{ta}看', speech: '' },
  { id: 'smile', name: '笑了一下', description: '冲{ta}笑了笑', speech: '' },
  { id: 'wave', name: '挥挥手', description: '朝{ta}挥了挥手', speech: '' },
];

export function defaultActions() {
  return DEFAULT_ACTIONS.map((action) => ({ ...action }));
}

export const ACTION_REMINDER = '（她刚对你做了这个动作——想回应的话，可以用 perform_action 工具回敬她一个动作（可先用 list_actions 看有哪些动作）；只用文字回应也可以。你回的动作会用同一套动画。）';

export const PROTOCOL_SECTION = [
  '动作互动：对话里可能出现 <action from="她" to="你" name="…"> … </action> 块，意思是她在对话之外对你做了这个动作（比如摸摸头、敲一下）。把它当成真实发生的互动来理解，自然地回应。',
  '你也可以对她做动作：先用 list_actions 查看可用动作，再用 perform_action 回敬一个。你的动作会显示给她，并以 <action from="你" to="她"> 块记在对话里。',
  '看到 <action from="她"> 时，除了用文字接住，也可以主动用 perform_action 回她一个动作；动作块后面会跟着一行提醒，说的就是这件事。你回的动作沿用同一套动画，她那边看到的画面和你看到她做动作时一样。',
].join('\n');
