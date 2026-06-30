const MODULE_NAME = 'npcAutonomyDirector';
const PANEL_ID = 'npc-autonomy-director-panel';
const FLOAT_PANEL_ID = 'npc-autonomy-director-float';
const FLOAT_MODAL_ID = 'npc-autonomy-director-modal';
const PROMPT_KEY = '3_npc_autonomy_director';
const HISTORY_LIMIT_MAX = 24;
const DRAWER_STATE_KEY = 'npcAutonomyDirector.drawerOpen';
const FLOAT_COLLAPSED_KEY = 'npcAutonomyDirector.floatCollapsed';
const ACTION_BLOCK_OPEN = '<npcad-actions>';
const ACTION_BLOCK_CLOSE = '</npcad-actions>';

const LONG_TERM_DRIVES = [
  '想逐步取得更多局面掌控权，并避免再次被轻视。',
  '想让关系朝更亲近、更可信赖的方向自然发展。',
  '想证明自己的能力与判断值得被重视。',
  '想从被动应对转向主动塑造局势。',
  '想建立更鲜明、更不容易被忽视的个人存在感。',
  '想在保护自身安全的同时，稳步扩展影响力。',
];

const APPEARANCE_ARCS = [
  {
    id: 'practical-refined',
    label: '实用 → 精致',
    stages: [
      '穿搭偏实用与克制，以耐用、低调、方便行动为主。',
      '开始加入更合身的剪裁与更统一的配色，整体显得利落。',
      '逐步出现更明确的层次感、材质区分与细节装饰。',
      '外在形象已经明显精致起来，会主动挑选能凸显身份与心情的服饰。',
    ],
  },
  {
    id: 'reserved-bold',
    label: '克制 → 张扬',
    stages: [
      '颜色与款式都比较保守，尽量不让自己过于显眼。',
      '开始尝试更鲜明的配色点缀或更有存在感的配件。',
      '会在关键场合用更醒目的款式来表达态度与立场。',
      '穿搭已经具备强烈的个人主张，能够主动利用外表制造印象。',
    ],
  },
  {
    id: 'soft-commanding',
    label: '柔和 → 强势',
    stages: [
      '轮廓与材质偏柔和，给人的感觉较温顺、低压。',
      '开始引入更利落的线条和更明确的结构感。',
      '整体风格在保留气质的同时，逐渐强化了威慑力与控制感。',
      '穿搭与姿态都会主动传达“我知道自己要什么”的气场。',
    ],
  },
];

const BEHAVIOR_ARCS = [
  {
    id: 'guarded-warm',
    label: '戒备 → 温热',
    stages: [
      '表达谨慎，常先观察、试探，再决定是否表露真实态度。',
      '开始在安全时机透露更多想法，偶尔给出更柔软的回应。',
      '会更自然地主动接话、延长互动，并给出带情绪温度的反馈。',
      '面对在意的人时明显更温热，也更愿意主动维系关系。',
    ],
  },
  {
    id: 'passive-assertive',
    label: '被动 → 主动',
    stages: [
      '更多是对局势作出回应，很少主动提出自己的安排。',
      '会开始在小事上做选择、给建议、推动话题方向。',
      '能较明确地主导节奏，并让自己的偏好进入共同决策。',
      '会主动布局、主动试探、主动索取自己想要的结果。',
    ],
  },
  {
    id: 'formal-intimate',
    label: '正式 → 亲密',
    stages: [
      '语气克制有分寸，会保持相对安全的社交距离。',
      '开始用更贴近私人关系的称呼、玩笑或暗示。',
      '会在对话中加入更多只有双方能理解的默契与偏爱。',
      '语言和行为都明显更亲密，愿意通过细节表达占有欲、关心或依赖。',
    ],
  },
];

const GOAL_TEMPLATES = {
  early: [
    '确认当前局势中谁最值得信任，并建立一个只属于自己的安全支点。',
    '通过一次低风险试探，判断{user}会如何回应自己的主动表达。',
    '在不引人警觉的前提下，让别人开始注意到自己的判断力。',
    '先为自己争取一个更有利的位置、话语权或行动空间。',
  ],
  middle: [
    '把一次普通互动悄悄导向更有利于自己的结果。',
    '让{user}更依赖自己的观点、审美或安排。',
    '借一次细节变化测试周围人对自己新形象的反应。',
    '为下一步更大胆的表态铺垫气氛与理由。',
  ],
  late: [
    '把已经积累的影响力转化为更明确的主动权。',
    '让自己的外在与态度形成一致的强烈个人印象。',
    '通过一次关键选择，证明自己不再只是被动跟随。',
    '在关系推进与自我表达之间找到一个更有掌控感的平衡点。',
  ],
};

const DEFAULT_SETTINGS = {
  enabled: true,
  promptDepth: 2,
  historyLimit: 10,
  actionReportEnabled: true,
  hideActionBlockFromMessage: true,
  floatingWindowEnabled: true,
  floatingWindowItems: 5,
  globalExtraInstruction: '',
  defaultAutonomyIntensity: 72,
  defaultGoalTurnInterval: 3,
  defaultAppearanceStep: 16,
  defaultBehaviorStep: 14,
  defaultAppearanceKeywords: '低调,利落,层次,配饰',
  defaultBehaviorKeywords: '观察,试探,靠近,主导',
};

function getContextSafe() {
  if (!window.SillyTavern?.getContext) {
    throw new Error('未检测到 SillyTavern 上下文接口');
  }
  return window.SillyTavern.getContext();
}

function getSettings() {
  const ctx = getContextSafe();
  const settings = ctx.extensionSettings[MODULE_NAME] || {};
  return { ...DEFAULT_SETTINGS, ...settings };
}

function saveSettings(patch) {
  const ctx = getContextSafe();
  const next = { ...getSettings(), ...patch };
  ctx.extensionSettings[MODULE_NAME] = next;
  ctx.saveSettingsDebounced?.();
  return next;
}

function persistMetadata() {
  const ctx = getContextSafe();
  ctx.saveMetadataDebounced?.();
  if (!ctx.saveMetadataDebounced && typeof ctx.saveMetadata === 'function') {
    void ctx.saveMetadata();
  }
}

function persistChat() {
  const ctx = getContextSafe();
  ctx.saveChatDebounced?.();
  if (!ctx.saveChatDebounced && typeof ctx.saveChat === 'function') {
    void ctx.saveChat();
  }
}

function hashString(input) {
  let hash = 0;
  const text = String(input || '');
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash << 5) - hash + text.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function escapeHtml(input) {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeRegex(input) {
  return String(input || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function splitKeywords(text) {
  return String(text || '')
    .split(/[，,\n]/)
    .map(item => item.trim())
    .filter(Boolean);
}

function splitLines(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map(item => item.trim())
    .filter(Boolean);
}

function joinLines(items) {
  return (Array.isArray(items) ? items : [])
    .map(item => String(item || '').trim())
    .filter(Boolean)
    .join('\n');
}

function pickDeterministic(list, seed, offset = 0) {
  if (!list.length) {
    return '';
  }
  const index = (hashString(`${seed}-${offset}`) + offset) % list.length;
  return list[index];
}

function createRoleId(name) {
  return `role-${Date.now()}-${hashString(`${name}-${Math.random()}`)}`;
}

function getCurrentIdentifiers() {
  const ctx = getContextSafe();
  return {
    chatId: ctx.getCurrentChatId?.() || 'no-chat',
    userName: ctx.name1 || '用户',
    charName: ctx.name2 || '角色',
    groupId: ctx.groupId || '',
  };
}

function getAppearanceArcById(arcId) {
  return APPEARANCE_ARCS.find(item => item.id === arcId) || APPEARANCE_ARCS[0];
}

function getBehaviorArcById(arcId) {
  return BEHAVIOR_ARCS.find(item => item.id === arcId) || BEHAVIOR_ARCS[0];
}

function cloneGoalTemplates(inputTemplates) {
  const source = inputTemplates || GOAL_TEMPLATES;
  return {
    early: [...(source.early || GOAL_TEMPLATES.early)],
    middle: [...(source.middle || GOAL_TEMPLATES.middle)],
    late: [...(source.late || GOAL_TEMPLATES.late)],
  };
}

function normalizeStageList(list, fallback) {
  const source = Array.isArray(list) ? list : splitLines(list);
  const base = Array.isArray(fallback) && fallback.length ? fallback : ['', '', '', ''];
  const next = [];
  for (let index = 0; index < 4; index += 1) {
    next.push(String(source[index] || base[index] || '').trim());
  }
  return next;
}

function buildDefaultRole(name, seedHint = '') {
  const settings = getSettings();
  const ids = getCurrentIdentifiers();
  const safeName = String(name || '').trim() || `角色 ${Date.now()}`;
  const seed = `${ids.chatId}:${seedHint || safeName}`;
  const appearanceArc = pickDeterministic(APPEARANCE_ARCS, `${seed}:appearance`);
  const behaviorArc = pickDeterministic(BEHAVIOR_ARCS, `${seed}:behavior`);
  return normalizeRole({
    id: createRoleId(safeName),
    name: safeName,
    enabled: true,
    seed,
    longTermDrive: pickDeterministic(LONG_TERM_DRIVES, `${seed}:drive`),
    currentGoal: '',
    turnCounter: 0,
    turnsSinceGoal: 0,
    appearanceProgress: 0,
    behaviorProgress: 0,
    appearanceArcId: appearanceArc.id,
    behaviorArcId: behaviorArc.id,
    autonomyIntensity: settings.defaultAutonomyIntensity,
    goalTurnInterval: settings.defaultGoalTurnInterval,
    appearanceStep: settings.defaultAppearanceStep,
    behaviorStep: settings.defaultBehaviorStep,
    appearanceKeywords: settings.defaultAppearanceKeywords,
    behaviorKeywords: settings.defaultBehaviorKeywords,
    appearanceStages: [...appearanceArc.stages],
    behaviorStages: [...behaviorArc.stages],
    goalTemplates: cloneGoalTemplates(GOAL_TEMPLATES),
    customLongTermDrive: '',
    manualAppearanceNote: '',
    manualBehaviorNote: '',
    extraInstruction: '',
    currentAction: '',
    currentActionSource: '',
    lastActionAt: '',
    history: [],
    updatedAt: new Date().toISOString(),
  });
}

function normalizeRole(role) {
  const settings = getSettings();
  const baseAppearanceArc = getAppearanceArcById(role?.appearanceArcId);
  const baseBehaviorArc = getBehaviorArcById(role?.behaviorArcId);
  const name = String(role?.name || '').trim() || '未命名角色';
  const seed = role?.seed || `${getCurrentIdentifiers().chatId}:${name}`;
  const goalTemplates = cloneGoalTemplates(role?.goalTemplates);
  return {
    id: String(role?.id || createRoleId(name)),
    name,
    enabled: role?.enabled !== false,
    seed,
    longTermDrive: String(role?.longTermDrive || pickDeterministic(LONG_TERM_DRIVES, `${seed}:drive`)),
    currentGoal: String(role?.currentGoal || ''),
    turnCounter: Number(role?.turnCounter || 0),
    turnsSinceGoal: Number(role?.turnsSinceGoal || 0),
    appearanceProgress: clamp(Number(role?.appearanceProgress || 0), 0, 100),
    behaviorProgress: clamp(Number(role?.behaviorProgress || 0), 0, 100),
    appearanceArcId: baseAppearanceArc.id,
    behaviorArcId: baseBehaviorArc.id,
    autonomyIntensity: clamp(Number(role?.autonomyIntensity || settings.defaultAutonomyIntensity), 0, 100),
    goalTurnInterval: clamp(Number(role?.goalTurnInterval || settings.defaultGoalTurnInterval), 1, 99),
    appearanceStep: clamp(Number(role?.appearanceStep || settings.defaultAppearanceStep), 1, 30),
    behaviorStep: clamp(Number(role?.behaviorStep || settings.defaultBehaviorStep), 1, 30),
    appearanceKeywords: String(role?.appearanceKeywords ?? settings.defaultAppearanceKeywords),
    behaviorKeywords: String(role?.behaviorKeywords ?? settings.defaultBehaviorKeywords),
    appearanceStages: normalizeStageList(role?.appearanceStages, baseAppearanceArc.stages),
    behaviorStages: normalizeStageList(role?.behaviorStages, baseBehaviorArc.stages),
    goalTemplates,
    customLongTermDrive: String(role?.customLongTermDrive || ''),
    manualAppearanceNote: String(role?.manualAppearanceNote || ''),
    manualBehaviorNote: String(role?.manualBehaviorNote || ''),
    extraInstruction: String(role?.extraInstruction || ''),
    currentAction: String(role?.currentAction || ''),
    currentActionSource: String(role?.currentActionSource || ''),
    lastActionAt: String(role?.lastActionAt || ''),
    history: Array.isArray(role?.history) ? role.history : [],
    updatedAt: String(role?.updatedAt || ''),
  };
}

function migrateLegacyState(rawState) {
  if (!rawState || Array.isArray(rawState.roles)) {
    return rawState;
  }
  if (!Object.keys(rawState).length) {
    return rawState;
  }
  const ids = getCurrentIdentifiers();
  const appearanceArc = getAppearanceArcById(rawState.appearanceArcId);
  const behaviorArc = getBehaviorArcById(rawState.behaviorArcId);
  const legacyRole = normalizeRole({
    id: createRoleId(ids.charName),
    name: ids.charName || '角色',
    seed: rawState.seed || `${ids.chatId}:${ids.charName}`,
    longTermDrive: rawState.longTermDrive,
    currentGoal: rawState.currentGoal,
    turnCounter: rawState.turnCounter,
    turnsSinceGoal: rawState.turnsSinceGoal,
    appearanceProgress: rawState.appearanceProgress,
    behaviorProgress: rawState.behaviorProgress,
    appearanceArcId: appearanceArc.id,
    behaviorArcId: behaviorArc.id,
    appearanceStages: appearanceArc.stages,
    behaviorStages: behaviorArc.stages,
    appearanceKeywords: getSettings().defaultAppearanceKeywords,
    behaviorKeywords: getSettings().defaultBehaviorKeywords,
    manualAppearanceNote: rawState.manualAppearanceNote,
    manualBehaviorNote: rawState.manualBehaviorNote,
    history: rawState.history,
    updatedAt: rawState.updatedAt,
  });
  return {
    version: 2,
    selectedRoleId: legacyRole.id,
    roles: [legacyRole],
    updatedAt: rawState.updatedAt || new Date().toISOString(),
  };
}

function getRawChatState() {
  const ctx = getContextSafe();
  return ctx.chatMetadata[MODULE_NAME] || {};
}

function normalizeChatState(inputState) {
  const rawState = migrateLegacyState(inputState || {});
  const ids = getCurrentIdentifiers();
  const rawRoles = Array.isArray(rawState.roles) ? rawState.roles : [];
  const roles = rawRoles.length
    ? rawRoles.map(normalizeRole)
    : [buildDefaultRole(ids.charName || '角色', ids.charName || '默认角色')];
  const selectedRoleId = roles.some(role => role.id === rawState.selectedRoleId) ? rawState.selectedRoleId : roles[0].id;
  return {
    version: 2,
    selectedRoleId,
    roles,
    updatedAt: String(rawState.updatedAt || ''),
  };
}

function saveChatState(nextState) {
  const ctx = getContextSafe();
  const normalized = normalizeChatState(nextState);
  ctx.chatMetadata[MODULE_NAME] = normalized;
  persistMetadata();
  return normalized;
}

function ensureState() {
  const raw = getRawChatState();
  const normalized = normalizeChatState(raw);
  const needsPersist = !Array.isArray(raw.roles)
    || !raw.roles?.length
    || raw.selectedRoleId !== normalized.selectedRoleId
    || Number(raw.version || 0) !== 2;
  if (needsPersist) {
    return saveChatState({ ...normalized, updatedAt: new Date().toISOString() });
  }
  return normalized;
}

function getSelectedRole(state = ensureState()) {
  return state.roles.find(role => role.id === state.selectedRoleId) || state.roles[0];
}

function updateState(updater) {
  const current = ensureState();
  const next = normalizeChatState(typeof updater === 'function' ? updater(current) : updater);
  next.updatedAt = new Date().toISOString();
  return saveChatState(next);
}

function updateRole(roleId, updater) {
  return updateState(state => ({
    ...state,
    roles: state.roles.map(role => (role.id === roleId ? normalizeRole(updater(role)) : role)),
  }));
}

function addHistory(role, title, detail, turn) {
  const settings = getSettings();
  const historyLimit = clamp(Number(settings.historyLimit) || DEFAULT_SETTINGS.historyLimit, 1, HISTORY_LIMIT_MAX);
  const history = Array.isArray(role.history) ? [...role.history] : [];
  history.unshift({
    title,
    detail,
    turn: Number((turn ?? role.turnCounter) || 0),
    at: new Date().toLocaleString(),
  });
  return history.slice(0, historyLimit);
}

function getStageIndex(progress) {
  if (progress >= 75) return 3;
  if (progress >= 50) return 2;
  if (progress >= 25) return 1;
  return 0;
}

function getGoalBucket(progressValue) {
  if (progressValue < 34) return 'early';
  if (progressValue < 68) return 'middle';
  return 'late';
}

function formatGoal(template, ids, roleName) {
  return String(template || '')
    .replace(/\{user\}/g, ids.userName)
    .replace(/\{char\}/g, roleName || ids.charName);
}

function getAppearanceSummary(role) {
  const stageText = role.appearanceStages[getStageIndex(role.appearanceProgress)] || role.appearanceStages[0] || '';
  const keywords = splitKeywords(role.appearanceKeywords);
  const keywordText = keywords.length ? `关键词：${keywords.join('、')}。` : '';
  const manualText = role.manualAppearanceNote?.trim() ? `额外提示：${role.manualAppearanceNote.trim()}。` : '';
  const arcLabel = getAppearanceArcById(role.appearanceArcId).label;
  return `${arcLabel}｜${stageText}${keywordText ? ` ${keywordText}` : ''}${manualText ? ` ${manualText}` : ''}`.trim();
}

function getBehaviorSummary(role) {
  const stageText = role.behaviorStages[getStageIndex(role.behaviorProgress)] || role.behaviorStages[0] || '';
  const keywords = splitKeywords(role.behaviorKeywords);
  const keywordText = keywords.length ? `关键词：${keywords.join('、')}。` : '';
  const manualText = role.manualBehaviorNote?.trim() ? `额外提示：${role.manualBehaviorNote.trim()}。` : '';
  const arcLabel = getBehaviorArcById(role.behaviorArcId).label;
  return `${arcLabel}｜${stageText}${keywordText ? ` ${keywordText}` : ''}${manualText ? ` ${manualText}` : ''}`.trim();
}

function rotateGoalForRole(role, ids, force = false) {
  const interval = clamp(Number(role.goalTurnInterval || DEFAULT_SETTINGS.defaultGoalTurnInterval), 1, 99);
  if (!force && Number(role.turnsSinceGoal || 0) < interval) {
    return normalizeRole(role);
  }
  const combinedProgress = Math.round((Number(role.appearanceProgress || 0) + Number(role.behaviorProgress || 0)) / 2);
  const bucket = getGoalBucket(combinedProgress);
  const pool = role.goalTemplates?.[bucket]?.length ? role.goalTemplates[bucket] : GOAL_TEMPLATES[bucket];
  const offset = Number(role.turnCounter || 0) + Math.floor(combinedProgress / 10);
  const template = pickDeterministic(pool, `${role.seed}:${bucket}`, offset);
  const nextGoal = formatGoal(template, ids, role.name);
  const changed = nextGoal !== role.currentGoal;
  const nextRole = normalizeRole({
    ...role,
    currentGoal: nextGoal,
    turnsSinceGoal: 0,
    updatedAt: new Date().toISOString(),
  });
  if (!changed) {
    return nextRole;
  }
  return normalizeRole({
    ...nextRole,
    history: addHistory(nextRole, '目标刷新', nextGoal, nextRole.turnCounter),
  });
}

function ensureRoleInitialized(role) {
  const ids = getCurrentIdentifiers();
  let nextRole = normalizeRole(role);
  if (nextRole.customLongTermDrive.trim()) {
    nextRole.longTermDrive = nextRole.customLongTermDrive.trim();
  }
  if (!nextRole.longTermDrive) {
    nextRole.longTermDrive = pickDeterministic(LONG_TERM_DRIVES, `${nextRole.seed}:drive`);
  }
  if (!nextRole.currentGoal) {
    nextRole = rotateGoalForRole(nextRole, ids, true);
  }
  return normalizeRole(nextRole);
}

function ensureRolesInitialized(state = ensureState()) {
  let changed = false;
  const roles = state.roles.map(role => {
    const nextRole = ensureRoleInitialized(role);
    const roleChanged = JSON.stringify(role) !== JSON.stringify(nextRole);
    if (roleChanged) {
      changed = true;
    }
    return nextRole;
  });
  if (!changed) {
    return state;
  }
  return saveChatState({ ...state, roles, updatedAt: new Date().toISOString() });
}

function buildPrompt(state = ensureRolesInitialized(), settings = getSettings()) {
  const ids = getCurrentIdentifiers();
  const enabledRoles = state.roles.filter(role => role.enabled);
  if (!enabledRoles.length) {
    return '';
  }
  const roleBlocks = enabledRoles.map(role => {
    const intensity = clamp(Number(role.autonomyIntensity) || 0, 0, 100);
    const lastAction = role.currentAction?.trim() ? `最近行动：${role.currentAction.trim()}` : '最近行动：暂无记录';
    const extra = role.extraInstruction?.trim() ? `附加限制：${role.extraInstruction.trim()}` : '';
    return [
      `【受控角色：${role.name}】`,
      `长期驱动力：${role.customLongTermDrive.trim() || role.longTermDrive}`,
      `当前目标：${role.currentGoal}`,
      `外在穿搭变化：${getAppearanceSummary(role)}`,
      `行为表现变化：${getBehaviorSummary(role)}`,
      lastAction,
      `自主强度：${intensity}/100。`,
      extra,
    ].filter(Boolean).join('\n');
  });

  const actionInstruction = settings.actionReportEnabled
    ? [
        '每轮主回复结束后，必须额外追加一个结构化行动区块，列出所有已启用受控角色当前正在做什么。',
        '行动区块固定格式如下：',
        ACTION_BLOCK_OPEN,
        '角色名::一句话行动描述',
        ACTION_BLOCK_CLOSE,
        '要求：',
        '1. 区块内必须覆盖每一个已启用受控角色，一行一个角色。',
        '2. 行动描述应是“此刻正在进行或准备进行的动作/意图”，简洁具体。',
        '3. 如果角色暂未出场，也要写出其当前状态，例如“未出场，仍在观察局势”。',
        '4. 不要在行动区块外解释这个格式，也不要省略标签。',
      ].join('\n')
    : '';

  return [
    '[NPC 多角色自主性导演指令]',
    `你正在为同一轮主回复同时维护 ${enabledRoles.length} 个受控角色的连续行动与渐进变化。`,
    '正文写作要求：',
    '1. 始终让受控角色像“有自己打算的人”一样行动，而不是只被动回应。',
    '2. 每次回复只推进一小步，通过措辞、动作、关注点、穿搭细节和选择倾向体现变化。',
    '3. 不要突然 OOC 地宣布“进入下一阶段”；所有变化必须自然、连贯、渐进。',
    '4. 如果多个受控角色同时存在，必须让他们的行动彼此区分，避免同质化。',
    '5. 当前目标优先影响角色的主动性、提议、观察重点、欲望表达和风险选择。',
    '6. 穿搭变化通过材质、配色、剪裁、配饰、整理程度、气场等具体细节体现。',
    '7. 行为变化通过语气、主动程度、边界感、亲密度、控制欲或依赖感的细微变化体现。',
    settings.globalExtraInstruction?.trim() ? `全局附加限制：${settings.globalExtraInstruction.trim()}` : '',
    actionInstruction,
    roleBlocks.join('\n\n'),
    `主互动对象：${ids.userName}`,
  ].filter(Boolean).join('\n\n');
}

function getMessageText(message) {
  return String(message?.mes ?? message?.message ?? message?.text ?? '');
}

function setMessageText(message, text) {
  if (!message) return;
  if (Object.prototype.hasOwnProperty.call(message, 'mes')) {
    message.mes = text;
  }
  if (Object.prototype.hasOwnProperty.call(message, 'message')) {
    message.message = text;
  }
  if (Object.prototype.hasOwnProperty.call(message, 'text')) {
    message.text = text;
  }
}

function stripActionBlock(text) {
  const pattern = new RegExp(`${escapeRegex(ACTION_BLOCK_OPEN)}[\\s\\S]*?${escapeRegex(ACTION_BLOCK_CLOSE)}`, 'i');
  return String(text || '')
    .replace(pattern, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function normalizeNameKey(name) {
  return String(name || '').trim().toLowerCase();
}

function parseActionBlock(text, roles) {
  const match = String(text || '').match(new RegExp(`${escapeRegex(ACTION_BLOCK_OPEN)}([\\s\\S]*?)${escapeRegex(ACTION_BLOCK_CLOSE)}`, 'i'));
  if (!match) {
    return { actions: {}, hasBlock: false };
  }

  const lines = splitLines(match[1]);
  const roleMap = new Map(roles.map(role => [normalizeNameKey(role.name), role]));
  const actions = {};

  for (const line of lines) {
    const cleaned = line.replace(/^[-*]\s*/, '');
    const parts = cleaned.split(/::|：|:/);
    if (parts.length < 2) continue;
    const rawName = String(parts.shift() || '').trim();
    const actionText = String(parts.join(':') || '').trim();
    const matchedRole = roleMap.get(normalizeNameKey(rawName));
    if (!matchedRole || !actionText) continue;
    actions[matchedRole.id] = actionText;
  }

  return { actions, hasBlock: true };
}

function advanceRole(role, reason = 'auto') {
  if (!role.enabled) {
    return normalizeRole(role);
  }

  const previousAppearanceStage = getStageIndex(role.appearanceProgress);
  const previousBehaviorStage = getStageIndex(role.behaviorProgress);
  const intensityFactor = clamp(Number(role.autonomyIntensity || 0), 0, 100) / 100;
  const appearanceDelta = clamp(Math.round(Number(role.appearanceStep || 0) * intensityFactor), 1, 25);
  const behaviorDelta = clamp(Math.round(Number(role.behaviorStep || 0) * intensityFactor), 1, 25);

  let nextRole = normalizeRole({
    ...role,
    turnCounter: Number(role.turnCounter || 0) + 1,
    turnsSinceGoal: Number(role.turnsSinceGoal || 0) + 1,
    appearanceProgress: clamp(Number(role.appearanceProgress || 0) + appearanceDelta, 0, 100),
    behaviorProgress: clamp(Number(role.behaviorProgress || 0) + behaviorDelta, 0, 100),
    updatedAt: new Date().toISOString(),
  });

  const nextAppearanceStage = getStageIndex(nextRole.appearanceProgress);
  const nextBehaviorStage = getStageIndex(nextRole.behaviorProgress);

  if (nextAppearanceStage !== previousAppearanceStage) {
    nextRole = normalizeRole({
      ...nextRole,
      history: addHistory(nextRole, '穿搭推进', getAppearanceSummary(nextRole), nextRole.turnCounter),
    });
  }

  if (nextBehaviorStage !== previousBehaviorStage) {
    nextRole = normalizeRole({
      ...nextRole,
      history: addHistory(nextRole, '行为推进', getBehaviorSummary(nextRole), nextRole.turnCounter),
    });
  }

  nextRole = rotateGoalForRole(nextRole, getCurrentIdentifiers(), false);

  if (reason === 'manual') {
    nextRole = normalizeRole({
      ...nextRole,
      history: addHistory(nextRole, '手动推进', '你手动触发了一次自主性演化。', nextRole.turnCounter),
    });
  }

  return nextRole;
}

function applyRoleAction(role, actionText, source = 'llm') {
  const detail = String(actionText || '').trim();
  if (!detail) {
    return normalizeRole(role);
  }

  const nextRole = normalizeRole({
    ...role,
    currentAction: detail,
    currentActionSource: source,
    lastActionAt: new Date().toLocaleString(),
    updatedAt: new Date().toISOString(),
  });

  return normalizeRole({
    ...nextRole,
    history: addHistory(nextRole, '行动更新', detail, nextRole.turnCounter),
  });
}

function getStatusSnapshot() {
  const settings = getSettings();
  const state = ensureRolesInitialized();
  const selectedRole = getSelectedRole(state);
  return {
    settings,
    state,
    selectedRole,
    appearanceStage: getStageIndex(selectedRole.appearanceProgress) + 1,
    behaviorStage: getStageIndex(selectedRole.behaviorProgress) + 1,
    appearanceSummary: getAppearanceSummary(selectedRole),
    behaviorSummary: getBehaviorSummary(selectedRole),
  };
}

function renderRoleTabs(roles, selectedRoleId) {
  return roles
    .map(
      role => `
        <button type="button" class="npcad-role-chip ${role.id === selectedRoleId ? 'is-active' : ''}" data-role-select="${escapeHtml(role.id)}">
          <span>${escapeHtml(role.name)}</span>
          <span class="npcad-role-chip-meta">${role.enabled ? '启用' : '停用'}</span>
        </button>
      `,
    )
    .join('');
}

function createPanelHtml() {
  const snapshot = getStatusSnapshot();
  const { settings, state, selectedRole, appearanceStage, behaviorStage, appearanceSummary, behaviorSummary } = snapshot;
  const enabledChecked = settings.enabled ? 'checked' : '';
  const floatingChecked = settings.floatingWindowEnabled ? 'checked' : '';
  const actionChecked = settings.actionReportEnabled ? 'checked' : '';
  const hideActionChecked = settings.hideActionBlockFromMessage ? 'checked' : '';
  const history = Array.isArray(selectedRole.history) ? selectedRole.history : [];

  return `
    <div class="inline-drawer npc-autonomy-director-drawer">
      <div class="inline-drawer-toggle inline-drawer-header">
        <b>NPC 多角色自主性导演</b>
        <div class="inline-drawer-icon fa-solid fa-circle-chevron-down"></div>
      </div>
      <div class="inline-drawer-content npc-autonomy-director-content">
        <div class="npcad-grid">
          <section class="npcad-card npcad-hero">
            <div class="npcad-card-title">总览</div>
            <div class="npcad-pill-row">
              <span class="npcad-pill ${settings.enabled ? 'is-on' : 'is-off'}">扩展：${settings.enabled ? '启用' : '停用'}</span>
              <span class="npcad-pill">受控角色：${state.roles.length}</span>
              <span class="npcad-pill">当前角色：${escapeHtml(selectedRole.name)}</span>
              <span class="npcad-pill">外在阶段：${appearanceStage}/4</span>
              <span class="npcad-pill">行为阶段：${behaviorStage}/4</span>
            </div>
            <div class="npcad-summary-grid">
              <div>
                <div class="npcad-summary-title">当前目标</div>
                <div class="npcad-summary-box npcad-goal">${escapeHtml(selectedRole.currentGoal || '暂无')}</div>
              </div>
              <div>
                <div class="npcad-summary-title">最近行动</div>
                <div class="npcad-summary-box">${escapeHtml(selectedRole.currentAction || '暂无记录')}</div>
              </div>
            </div>
            <div class="npcad-progress-group">
              <div>
                <div class="npcad-progress-label">穿搭推进 ${escapeHtml(selectedRole.appearanceProgress)}%</div>
                <div class="npcad-progress"><span style="width:${escapeHtml(selectedRole.appearanceProgress)}%"></span></div>
              </div>
              <div>
                <div class="npcad-progress-label">行为推进 ${escapeHtml(selectedRole.behaviorProgress)}%</div>
                <div class="npcad-progress"><span style="width:${escapeHtml(selectedRole.behaviorProgress)}%"></span></div>
              </div>
            </div>
          </section>

          <section class="npcad-card">
            <div class="npcad-card-title">角色管理</div>
            <div class="npcad-role-tabs">${renderRoleTabs(state.roles, state.selectedRoleId)}</div>
            <div class="npcad-form-row">
              <label>新增受控角色</label>
              <div class="npcad-inline-input-row">
                <input type="text" id="npcad-new-role-name" placeholder="例如：女仆长、卫兵长、商会秘书" />
                <button type="button" class="menu_button" data-action="add-role">新增角色</button>
              </div>
            </div>
            <div class="npcad-button-row">
              <button type="button" class="menu_button" data-action="advance">推进当前角色</button>
              <button type="button" class="menu_button" data-action="goal">刷新当前角色目标</button>
              <button type="button" class="menu_button" data-action="sync">同步提示词</button>
              <button type="button" class="menu_button danger_button" data-action="reset-role">重置当前角色</button>
              <button type="button" class="menu_button danger_button" data-action="delete-role">删除当前角色</button>
            </div>
          </section>

          <section class="npcad-card">
            <div class="npcad-card-title">当前角色设置</div>
            <div class="npcad-form-row">
              <label>角色名称</label>
              <input type="text" data-role-field="name" value="${escapeHtml(selectedRole.name)}" />
            </div>
            <div class="npcad-form-row npcad-toggle-row">
              <label>启用该角色</label>
              <input type="checkbox" data-role-field="enabled" ${selectedRole.enabled ? 'checked' : ''} />
            </div>
            <div class="npcad-form-row">
              <label>自主强度</label>
              <input type="range" min="0" max="100" step="1" value="${escapeHtml(selectedRole.autonomyIntensity)}" data-role-field="autonomyIntensity" />
            </div>
            <div class="npcad-form-row">
              <label>目标刷新间隔（回合）</label>
              <input type="number" min="1" max="99" step="1" value="${escapeHtml(selectedRole.goalTurnInterval)}" data-role-field="goalTurnInterval" />
            </div>
            <div class="npcad-form-row">
              <label>穿搭推进速度</label>
              <input type="range" min="1" max="30" step="1" value="${escapeHtml(selectedRole.appearanceStep)}" data-role-field="appearanceStep" />
            </div>
            <div class="npcad-form-row">
              <label>行为推进速度</label>
              <input type="range" min="1" max="30" step="1" value="${escapeHtml(selectedRole.behaviorStep)}" data-role-field="behaviorStep" />
            </div>
            <div class="npcad-form-row">
              <label>自定义长期驱动力</label>
              <textarea rows="3" data-role-field="customLongTermDrive" placeholder="为空则自动生成">${escapeHtml(selectedRole.customLongTermDrive)}</textarea>
            </div>
            <div class="npcad-form-row">
              <label>当前目标（可手动覆盖）</label>
              <textarea rows="3" data-role-field="currentGoal" placeholder="例如：用一次安排试探对方是否愿意让出主导权。">${escapeHtml(selectedRole.currentGoal)}</textarea>
            </div>
            <div class="npcad-form-row">
              <label>当前行动（可手动修正）</label>
              <textarea rows="3" data-role-field="currentAction" placeholder="例如：正在观察门口动静，同时故意坐近用户半步。">${escapeHtml(selectedRole.currentAction)}</textarea>
            </div>
            <div class="npcad-form-row">
              <label>穿搭关键词（逗号分隔）</label>
              <input type="text" data-role-field="appearanceKeywords" value="${escapeHtml(selectedRole.appearanceKeywords)}" />
            </div>
            <div class="npcad-form-row">
              <label>行为关键词（逗号分隔）</label>
              <input type="text" data-role-field="behaviorKeywords" value="${escapeHtml(selectedRole.behaviorKeywords)}" />
            </div>
            <div class="npcad-form-row">
              <label>穿搭补充</label>
              <textarea rows="2" data-role-field="manualAppearanceNote">${escapeHtml(selectedRole.manualAppearanceNote)}</textarea>
            </div>
            <div class="npcad-form-row">
              <label>行为补充</label>
              <textarea rows="2" data-role-field="manualBehaviorNote">${escapeHtml(selectedRole.manualBehaviorNote)}</textarea>
            </div>
            <div class="npcad-form-row">
              <label>该角色附加限制</label>
              <textarea rows="3" data-role-field="extraInstruction">${escapeHtml(selectedRole.extraInstruction)}</textarea>
            </div>
          </section>

          <section class="npcad-card">
            <div class="npcad-card-title">阶段与目标池</div>
            <div class="npcad-form-row">
              <label>穿搭弧线</label>
              <select data-role-field="appearanceArcId">
                ${APPEARANCE_ARCS.map(item => `<option value="${escapeHtml(item.id)}" ${item.id === selectedRole.appearanceArcId ? 'selected' : ''}>${escapeHtml(item.label)}</option>`).join('')}
              </select>
            </div>
            <div class="npcad-form-row">
              <label>穿搭四阶段（每行一阶段）</label>
              <textarea rows="6" class="npcad-stage-textarea" data-role-field="appearanceStages">${escapeHtml(joinLines(selectedRole.appearanceStages))}</textarea>
            </div>
            <div class="npcad-form-row">
              <label>行为弧线</label>
              <select data-role-field="behaviorArcId">
                ${BEHAVIOR_ARCS.map(item => `<option value="${escapeHtml(item.id)}" ${item.id === selectedRole.behaviorArcId ? 'selected' : ''}>${escapeHtml(item.label)}</option>`).join('')}
              </select>
            </div>
            <div class="npcad-form-row">
              <label>行为四阶段（每行一阶段）</label>
              <textarea rows="6" class="npcad-stage-textarea" data-role-field="behaviorStages">${escapeHtml(joinLines(selectedRole.behaviorStages))}</textarea>
            </div>
            <div class="npcad-form-row">
              <label>早期目标池（每行一个目标）</label>
              <textarea rows="5" data-role-field="goalTemplates.early">${escapeHtml(joinLines(selectedRole.goalTemplates.early))}</textarea>
            </div>
            <div class="npcad-form-row">
              <label>中期目标池（每行一个目标）</label>
              <textarea rows="5" data-role-field="goalTemplates.middle">${escapeHtml(joinLines(selectedRole.goalTemplates.middle))}</textarea>
            </div>
            <div class="npcad-form-row">
              <label>后期目标池（每行一个目标）</label>
              <textarea rows="5" data-role-field="goalTemplates.late">${escapeHtml(joinLines(selectedRole.goalTemplates.late))}</textarea>
            </div>
            <div class="npcad-button-row">
              <button type="button" class="menu_button" data-action="reset-stages">重置当前角色阶段默认值</button>
            </div>
          </section>

          <section class="npcad-card">
            <div class="npcad-card-title">全局设置与提示词</div>
            <div class="npcad-form-row npcad-toggle-row">
              <label>启用扩展</label>
              <input type="checkbox" data-setting="enabled" ${enabledChecked} />
            </div>
            <div class="npcad-form-row npcad-toggle-row">
              <label>要求主 AI 输出行动区块</label>
              <input type="checkbox" data-setting="actionReportEnabled" ${actionChecked} />
            </div>
            <div class="npcad-form-row npcad-toggle-row">
              <label>自动隐藏行动区块</label>
              <input type="checkbox" data-setting="hideActionBlockFromMessage" ${hideActionChecked} />
            </div>
            <div class="npcad-form-row npcad-toggle-row">
              <label>启用悬浮行动窗</label>
              <input type="checkbox" data-setting="floatingWindowEnabled" ${floatingChecked} />
            </div>
            <div class="npcad-form-row">
              <label>悬浮窗展示条数</label>
              <input type="number" min="1" max="12" step="1" value="${escapeHtml(settings.floatingWindowItems)}" data-setting="floatingWindowItems" />
            </div>
            <div class="npcad-form-row">
              <label>提示词注入深度</label>
              <input type="number" min="0" max="10" step="1" value="${escapeHtml(settings.promptDepth)}" data-setting="promptDepth" />
            </div>
            <div class="npcad-form-row">
              <label>历史记录条数</label>
              <input type="number" min="1" max="24" step="1" value="${escapeHtml(settings.historyLimit)}" data-setting="historyLimit" />
            </div>
            <div class="npcad-form-row">
              <label>全局附加限制</label>
              <textarea rows="4" data-setting="globalExtraInstruction" placeholder="例如：行动要更偏宫廷权谋；避免过快进入亲密表达。">${escapeHtml(settings.globalExtraInstruction)}</textarea>
            </div>
            <div class="npcad-summary-box npcad-action-format-box">
              <div class="npcad-summary-title">固定行动区块格式</div>
              <div>${escapeHtml(ACTION_BLOCK_OPEN)}</div>
              <div>角色名::一句话行动描述</div>
              <div>${escapeHtml(ACTION_BLOCK_CLOSE)}</div>
            </div>
          </section>

          <section class="npcad-card">
            <div class="npcad-card-title">当前角色摘要</div>
            <div class="npcad-summary-grid">
              <div>
                <div class="npcad-summary-title">穿搭摘要</div>
                <div class="npcad-summary-box">${escapeHtml(appearanceSummary)}</div>
              </div>
              <div>
                <div class="npcad-summary-title">行为摘要</div>
                <div class="npcad-summary-box">${escapeHtml(behaviorSummary)}</div>
              </div>
            </div>
          </section>

          <section class="npcad-card">
            <div class="npcad-card-title">当前角色历史</div>
            <div class="npcad-history">
              ${history.length
                ? history
                    .map(
                      item => `
                        <div class="npcad-history-item">
                          <div class="npcad-history-head">
                            <strong>${escapeHtml(item.title || '记录')}</strong>
                            <span>回合 ${escapeHtml(item.turn || 0)} · ${escapeHtml(item.at || '')}</span>
                          </div>
                          <div>${escapeHtml(item.detail || '')}</div>
                        </div>
                      `,
                    )
                    .join('')
                : '<div class="npcad-empty">当前角色还没有演化记录。</div>'}
            </div>
          </section>
        </div>
      </div>
    </div>
  `;
}

function isDrawerOpen() {
  try {
    return localStorage.getItem(DRAWER_STATE_KEY) === '1';
  } catch {
    return false;
  }
}

function setDrawerOpenState(isOpen) {
  try {
    localStorage.setItem(DRAWER_STATE_KEY, isOpen ? '1' : '0');
  } catch {
  }
}

function isFloatCollapsed() {
  try {
    return localStorage.getItem(FLOAT_COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
}

function setFloatCollapsed(isCollapsed) {
  try {
    localStorage.setItem(FLOAT_COLLAPSED_KEY, isCollapsed ? '1' : '0');
  } catch {
  }
}

function ensurePanelMount() {
  let root = document.getElementById(PANEL_ID);
  if (!root) {
    root = document.createElement('div');
    root.id = PANEL_ID;
    const mountTarget = document.querySelector('#extensions_settings');
    if (!mountTarget) return null;
    mountTarget.append(root);
  }
  return root;
}

function ensureFloatMount() {
  let root = document.getElementById(FLOAT_PANEL_ID);
  if (!root) {
    root = document.createElement('div');
    root.id = FLOAT_PANEL_ID;
    document.body.append(root);
  }
  return root;
}

function ensureModalMount() {
  let root = document.getElementById(FLOAT_MODAL_ID);
  if (!root) {
    root = document.createElement('div');
    root.id = FLOAT_MODAL_ID;
    document.body.append(root);
  }
  return root;
}

function createFloatingHtml(state = ensureRolesInitialized(), settings = getSettings()) {
  if (!settings.floatingWindowEnabled) {
    return '';
  }
  const roles = state.roles.filter(role => role.enabled);
  if (!roles.length) {
    return '';
  }
  const collapsed = isFloatCollapsed();
  const visibleItems = clamp(Number(settings.floatingWindowItems) || DEFAULT_SETTINGS.floatingWindowItems, 1, 12);
  const roleItems = roles
    .slice(0, visibleItems)
    .map(
      role => `
        <button type="button" class="npcad-float-item" data-role-select="${escapeHtml(role.id)}" data-open-modal="1">
          <div class="npcad-float-item-name">${escapeHtml(role.name)}</div>
          <div class="npcad-float-item-action">${escapeHtml(role.currentAction || '暂无行动记录')}</div>
        </button>
      `,
    )
    .join('');

  return `
    <div class="npcad-float ${collapsed ? 'is-collapsed' : ''}">
      <div class="npcad-float-head">
        <button type="button" class="npcad-float-title" data-open-modal="1">受控角色行动</button>
        <div class="npcad-float-actions">
          <button type="button" class="npcad-icon-button" data-action="toggle-float" title="折叠/展开"><i class="fa-solid ${collapsed ? 'fa-up-right-and-down-left-from-center' : 'fa-compress'}"></i></button>
          <button type="button" class="npcad-icon-button" data-open-modal="1" title="放大查看"><i class="fa-solid fa-expand"></i></button>
        </div>
      </div>
      <div class="npcad-float-body">${roleItems}</div>
    </div>
  `;
}

function createModalHtml(state = ensureRolesInitialized()) {
  const roles = state.roles.filter(role => role.enabled);
  return `
    <div class="npcad-modal-backdrop is-hidden" data-modal-close="1">
      <div class="npcad-modal" role="dialog" aria-modal="true" aria-label="受控角色行动详情">
        <div class="npcad-modal-head">
          <div>
            <div class="npcad-card-title">受控角色当前行动</div>
            <div class="npcad-modal-subtitle">点击角色卡可切换当前编辑对象</div>
          </div>
          <button type="button" class="npcad-icon-button" data-modal-close="1"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="npcad-modal-grid">
          ${roles.length
            ? roles
                .map(
                  role => `
                    <button type="button" class="npcad-modal-role ${role.id === state.selectedRoleId ? 'is-active' : ''}" data-role-select="${escapeHtml(role.id)}" data-modal-keep="1">
                      <div class="npcad-modal-role-name">${escapeHtml(role.name)}</div>
                      <div class="npcad-modal-role-action">${escapeHtml(role.currentAction || '暂无行动记录')}</div>
                      <div class="npcad-modal-role-meta">目标：${escapeHtml(role.currentGoal || '暂无')}</div>
                    </button>
                  `,
                )
                .join('')
            : '<div class="npcad-empty">暂无启用角色。</div>'}
        </div>
      </div>
    </div>
  `;
}

function renderPanel() {
  const root = ensurePanelMount();
  if (!root) return;
  root.innerHTML = createPanelHtml();

  const drawer = root.querySelector('.inline-drawer');
  const content = root.querySelector('.inline-drawer-content');
  const icon = root.querySelector('.inline-drawer-icon');
  const open = isDrawerOpen();

  if (drawer && content) {
    drawer.classList.toggle('open', open);
    content.style.display = open ? 'block' : 'none';
  }

  if (icon) {
    icon.classList.toggle('down', !open);
    icon.classList.toggle('up', open);
    icon.classList.toggle('fa-circle-chevron-down', !open);
    icon.classList.toggle('fa-circle-chevron-up', open);
  }
}

function renderFloatingWidgets() {
  const state = ensureRolesInitialized();
  const settings = getSettings();
  const floatRoot = ensureFloatMount();
  const modalRoot = ensureModalMount();
  if (floatRoot) {
    floatRoot.innerHTML = createFloatingHtml(state, settings);
  }
  if (modalRoot) {
    modalRoot.innerHTML = createModalHtml(state);
  }
}

function renderAll() {
  renderPanel();
  renderFloatingWidgets();
}

function coerceSettingValue(key, rawValue) {
  if (['enabled', 'actionReportEnabled', 'hideActionBlockFromMessage', 'floatingWindowEnabled'].includes(key)) {
    return Boolean(rawValue);
  }
  if (['promptDepth', 'historyLimit', 'floatingWindowItems'].includes(key)) {
    return Number(rawValue);
  }
  return String(rawValue ?? '');
}

function coerceRoleFieldValue(role, key, rawValue) {
  if (key === 'enabled') {
    return Boolean(rawValue);
  }
  if (['autonomyIntensity', 'goalTurnInterval', 'appearanceStep', 'behaviorStep'].includes(key)) {
    return Number(rawValue);
  }
  if (key === 'appearanceStages') {
    return normalizeStageList(splitLines(rawValue), getAppearanceArcById(role.appearanceArcId).stages);
  }
  if (key === 'behaviorStages') {
    return normalizeStageList(splitLines(rawValue), getBehaviorArcById(role.behaviorArcId).stages);
  }
  if (key === 'goalTemplates.early' || key === 'goalTemplates.middle' || key === 'goalTemplates.late') {
    return splitLines(rawValue);
  }
  return String(rawValue ?? '');
}

function updateSelectedRoleField(key, rawValue) {
  const state = ensureRolesInitialized();
  const selectedRole = getSelectedRole(state);
  const coerced = coerceRoleFieldValue(selectedRole, key, rawValue);
  const nextRole = { ...selectedRole };

  if (key.startsWith('goalTemplates.')) {
    const bucket = key.split('.')[1];
    nextRole.goalTemplates = cloneGoalTemplates(selectedRole.goalTemplates);
    nextRole.goalTemplates[bucket] = coerced.length ? coerced : [...GOAL_TEMPLATES[bucket]];
  } else if (key === 'appearanceArcId') {
    const nextArc = getAppearanceArcById(coerced);
    nextRole.appearanceArcId = nextArc.id;
    nextRole.appearanceStages = normalizeStageList(selectedRole.appearanceStages, nextArc.stages);
  } else if (key === 'behaviorArcId') {
    const nextArc = getBehaviorArcById(coerced);
    nextRole.behaviorArcId = nextArc.id;
    nextRole.behaviorStages = normalizeStageList(selectedRole.behaviorStages, nextArc.stages);
  } else if (key === 'customLongTermDrive') {
    nextRole.customLongTermDrive = coerced;
    nextRole.longTermDrive = String(coerced || '').trim() || pickDeterministic(LONG_TERM_DRIVES, `${selectedRole.seed}:drive`);
  } else {
    nextRole[key] = coerced;
  }

  updateRole(selectedRole.id, () => ({
    ...nextRole,
    updatedAt: new Date().toISOString(),
  }));
  syncPrompt();
  renderAll();
}

function resetSelectedRoleState() {
  const state = ensureRolesInitialized();
  const selectedRole = getSelectedRole(state);
  const replacement = buildDefaultRole(selectedRole.name, selectedRole.name);
  replacement.id = selectedRole.id;
  updateRole(selectedRole.id, () => ({ ...replacement, id: selectedRole.id, name: selectedRole.name }));
  syncPrompt();
  renderAll();
}

function resetSelectedRoleStages() {
  const state = ensureRolesInitialized();
  const selectedRole = getSelectedRole(state);
  const appearanceArc = getAppearanceArcById(selectedRole.appearanceArcId);
  const behaviorArc = getBehaviorArcById(selectedRole.behaviorArcId);
  updateRole(selectedRole.id, role => ({
    ...role,
    appearanceStages: [...appearanceArc.stages],
    behaviorStages: [...behaviorArc.stages],
    goalTemplates: cloneGoalTemplates(GOAL_TEMPLATES),
    updatedAt: new Date().toISOString(),
  }));
  syncPrompt();
  renderAll();
}

function deleteSelectedRole() {
  const state = ensureRolesInitialized();
  if (state.roles.length <= 1) {
    toastr.warning('至少保留一个受控角色。', 'NPC 多角色自主性导演');
    return;
  }
  const selectedRole = getSelectedRole(state);
  const confirmed = window.confirm(`确定删除受控角色“${selectedRole.name}”吗？`);
  if (!confirmed) return;
  const nextRoles = state.roles.filter(role => role.id !== selectedRole.id);
  saveChatState({
    ...state,
    roles: nextRoles,
    selectedRoleId: nextRoles[0]?.id || '',
    updatedAt: new Date().toISOString(),
  });
  syncPrompt();
  renderAll();
  toastr.success(`已删除角色：${selectedRole.name}`, 'NPC 多角色自主性导演');
}

function addRoleFromInput() {
  const input = document.getElementById('npcad-new-role-name');
  const name = String(input?.value || '').trim();
  if (!name) {
    toastr.warning('请先填写角色名称。', 'NPC 多角色自主性导演');
    return;
  }
  const state = ensureRolesInitialized();
  const exists = state.roles.some(role => normalizeNameKey(role.name) === normalizeNameKey(name));
  if (exists) {
    toastr.warning('已存在同名受控角色，请换个名字。', 'NPC 多角色自主性导演');
    return;
  }
  const newRole = ensureRoleInitialized(buildDefaultRole(name, name));
  saveChatState({
    ...state,
    roles: [...state.roles, newRole],
    selectedRoleId: newRole.id,
    updatedAt: new Date().toISOString(),
  });
  if (input) input.value = '';
  syncPrompt();
  renderAll();
  toastr.success(`已新增受控角色：${name}`, 'NPC 多角色自主性导演');
}

function openModal() {
  const modal = document.querySelector(`#${FLOAT_MODAL_ID} .npcad-modal-backdrop`);
  modal?.classList.remove('is-hidden');
}

function closeModal() {
  const modal = document.querySelector(`#${FLOAT_MODAL_ID} .npcad-modal-backdrop`);
  modal?.classList.add('is-hidden');
}

function bindPanelEvents() {
  $(document).off('.npcad');

  $(document).on('inline-drawer-toggle.npcad', `#${PANEL_ID} .inline-drawer`, event => {
    const drawer = event.currentTarget;
    const isOpen = drawer.classList.contains('openDrawer') || drawer.classList.contains('open');
    setDrawerOpenState(isOpen);
  });

  $(document).on('change.npcad', `#${PANEL_ID} [data-setting]`, event => {
    const element = event.currentTarget;
    const key = element.dataset.setting;
    const rawValue = element.type === 'checkbox' ? element.checked : element.value;
    saveSettings({ [key]: coerceSettingValue(key, rawValue) });
    syncPrompt();
    renderAll();
  });

  $(document).on('change.npcad', `#${PANEL_ID} [data-role-field]`, event => {
    const element = event.currentTarget;
    const key = element.dataset.roleField;
    const rawValue = element.type === 'checkbox' ? element.checked : element.value;
    updateSelectedRoleField(key, rawValue);
  });

  $(document).on('click.npcad', '[data-role-select]', event => {
    const roleId = event.currentTarget.dataset.roleSelect;
    const state = ensureRolesInitialized();
    if (!state.roles.some(role => role.id === roleId)) return;
    saveChatState({ ...state, selectedRoleId: roleId, updatedAt: new Date().toISOString() });
    syncPrompt();
    renderAll();
    if (event.currentTarget.dataset.openModal === '1') {
      openModal();
    }
  });

  $(document).on('click.npcad', `#${PANEL_ID} [data-action], #${FLOAT_PANEL_ID} [data-action]`, event => {
    const action = event.currentTarget.dataset.action;

    if (action === 'add-role') {
      addRoleFromInput();
      return;
    }

    if (action === 'advance') {
      const selectedRole = getSelectedRole();
      updateRole(selectedRole.id, role => advanceRole(role, 'manual'));
      syncPrompt();
      renderAll();
      toastr.success('已推进当前角色一轮自主性演化。', 'NPC 多角色自主性导演');
      return;
    }

    if (action === 'goal') {
      const selectedRole = getSelectedRole();
      updateRole(selectedRole.id, role => rotateGoalForRole(role, getCurrentIdentifiers(), true));
      syncPrompt();
      renderAll();
      toastr.success('已刷新当前角色目标。', 'NPC 多角色自主性导演');
      return;
    }

    if (action === 'sync') {
      syncPrompt();
      renderAll();
      toastr.success('提示词已同步。', 'NPC 多角色自主性导演');
      return;
    }

    if (action === 'reset-role') {
      const confirmed = window.confirm('确定要重置当前受控角色的状态吗？');
      if (!confirmed) return;
      resetSelectedRoleState();
      toastr.success('当前受控角色已重置。', 'NPC 多角色自主性导演');
      return;
    }

    if (action === 'delete-role') {
      deleteSelectedRole();
      return;
    }

    if (action === 'reset-stages') {
      resetSelectedRoleStages();
      toastr.success('当前角色的阶段与目标池已恢复默认。', 'NPC 多角色自主性导演');
      return;
    }

    if (action === 'toggle-float') {
      setFloatCollapsed(!isFloatCollapsed());
      renderFloatingWidgets();
    }
  });

  $(document).on('click.npcad', '[data-open-modal]', () => {
    openModal();
  });

  $(document).on('click.npcad', `#${FLOAT_MODAL_ID} [data-modal-close]`, event => {
    if (event.target !== event.currentTarget && !event.target.closest('[data-modal-close]')) {
      return;
    }
    closeModal();
  });
}

function handleMessageReceived(messageId) {
  const ctx = getContextSafe();
  const message = ctx.chat?.[messageId];
  const settings = getSettings();
  if (!settings.enabled || !message) return;
  if (message.is_user || message.is_system) return;

  const state = ensureRolesInitialized();
  const roles = state.roles.filter(role => role.enabled);
  if (!roles.length) return;

  const originalText = getMessageText(message);
  const { actions, hasBlock } = parseActionBlock(originalText, roles);
  let nextState = state;

  if (Object.keys(actions).length) {
    nextState = updateState(currentState => ({
      ...currentState,
      roles: currentState.roles.map(role => {
        if (!actions[role.id]) return role;
        const withAction = applyRoleAction(role, actions[role.id], 'llm');
        return advanceRole(withAction, 'auto');
      }),
    }));
  } else {
    const selectedRole = getSelectedRole(state);
    nextState = updateRole(selectedRole.id, role => advanceRole(role, 'auto'));
  }

  if (hasBlock && settings.hideActionBlockFromMessage) {
    setMessageText(message, stripActionBlock(originalText));
    persistChat();
  }

  syncPrompt();
  renderAll();

  if (Object.keys(actions).length) {
    const updatedNames = nextState.roles
      .filter(role => Object.keys(actions).includes(role.id))
      .map(role => role.name)
      .join('、');
    toastr.info(`已同步行动：${updatedNames}`, 'NPC 多角色自主性导演');
  }
}

function buildStatusText(role) {
  return [
    `角色：${role.name}`,
    `长期驱动力：${role.longTermDrive}`,
    `当前目标：${role.currentGoal}`,
    `最近行动：${role.currentAction || '暂无记录'}`,
    `穿搭进度：${role.appearanceProgress}%`,
    `行为进度：${role.behaviorProgress}%`,
  ].join('\n');
}

function registerSlashCommands() {
  const ctx = getContextSafe();
  const { SlashCommandParser, SlashCommand } = ctx;
  if (!SlashCommandParser?.addCommandObject || !SlashCommand?.fromProps) {
    return;
  }

  SlashCommandParser.addCommandObject(
    SlashCommand.fromProps({
      name: 'npc-auto-status',
      callback: () => buildStatusText(getSelectedRole()),
      returns: '当前受控角色状态文本',
      unnamedArgumentList: [],
      namedArgumentList: [],
      helpString: '<div>输出当前选中受控角色的驱动力、目标、行动和渐变进度。</div>',
    }),
  );

  SlashCommandParser.addCommandObject(
    SlashCommand.fromProps({
      name: 'npc-auto-step',
      callback: () => {
        const selectedRole = getSelectedRole();
        const nextState = updateRole(selectedRole.id, role => advanceRole(role, 'manual'));
        syncPrompt();
        renderAll();
        return `已推进 ${getSelectedRole(nextState).name}。当前目标：${getSelectedRole(nextState).currentGoal}`;
      },
      returns: '推进后的目标说明',
      unnamedArgumentList: [],
      namedArgumentList: [],
      helpString: '<div>手动推进当前选中受控角色一轮自主性演化。</div>',
    }),
  );

  SlashCommandParser.addCommandObject(
    SlashCommand.fromProps({
      name: 'npc-auto-reset',
      callback: () => {
        const selectedRole = getSelectedRole();
        const replacement = buildDefaultRole(selectedRole.name, selectedRole.name);
        replacement.id = selectedRole.id;
        updateRole(selectedRole.id, () => replacement);
        syncPrompt();
        renderAll();
        return `已重置受控角色：${selectedRole.name}`;
      },
      returns: '重置结果',
      unnamedArgumentList: [],
      namedArgumentList: [],
      helpString: '<div>重置当前选中受控角色的状态。</div>',
    }),
  );
}

function wireEvents() {
  const ctx = getContextSafe();
  ctx.eventSource.on(ctx.eventTypes.APP_READY, () => {
    ensureRolesInitialized();
    renderAll();
    syncPrompt();
  });

  ctx.eventSource.on(ctx.eventTypes.CHAT_CHANGED, () => {
    ensureRolesInitialized();
    renderAll();
    syncPrompt();
  });

  ctx.eventSource.on(ctx.eventTypes.MESSAGE_RECEIVED, messageId => {
    handleMessageReceived(messageId);
  });

  ctx.eventSource.on(ctx.eventTypes.SETTINGS_UPDATED, () => {
    renderAll();
    syncPrompt();
  });
}

function bootstrap() {
  ensureRolesInitialized();
  renderAll();
  syncPrompt();
  bindPanelEvents();
  registerSlashCommands();
  wireEvents();
}

jQuery(() => {
  try {
    bootstrap();
  } catch (error) {
    console.error('[NPC 多角色自主性导演] 初始化失败', error);
    toastr.error(String(error?.message || error), 'NPC 多角色自主性导演');
  }
});
