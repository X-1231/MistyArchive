/**
 * 剧情引擎：所有业务规则集中在此，全部为无副作用（除返回新状态外）的纯函数。
 *
 * 设计要点：
 * 1. 状态不可变——apply() 在副本上推进，调用方拿到的永远是新的 GameState，
 *    界面不应直接修改引擎返回的对象。
 * 2. 规则声明化——节点与选项的解锁条件写在剧情数据里，引擎只做求值，
 *    因此新增剧情不需要改逻辑，也便于为规则写单元测试。
 * 3. 失败可解释——所有校验返回 Gate / Outcome，携带 reason，
 *    界面据此提示“缺少哪条线索”，而不是简单置灰。
 */

import { CLUES, DEDUCTIONS, ENDINGS, NODES, SCENES } from '../model/StoryData';
import { Choice, Clue, Deduction, EndingDef, GameState, NodeType, SAVE_VERSION, Stage, START_NODE_ID, StoryNode } from '../model/Types';
import { stageLabel } from '../model/Types';

/** 条件校验结果 */
export class Gate {
  allowed: boolean;
  /** 未通过时给出的可读原因 */
  reason: string;

  constructor(allowed: boolean, reason: string) {
    this.allowed = allowed;
    this.reason = reason;
  }
}

/** 选项在界面上的呈现模型 */
export class ChoiceView {
  choice: Choice;
  enabled: boolean;
  lockedReason: string;

  constructor(choice: Choice, enabled: boolean, lockedReason: string) {
    this.choice = choice;
    this.enabled = enabled;
    this.lockedReason = lockedReason;
  }
}

/** 执行选项的结果 */
export class ApplyOutcome {
  ok: boolean;
  message: string;
  state: GameState;

  constructor(ok: boolean, message: string, state: GameState) {
    this.ok = ok;
    this.message = message;
    this.state = state;
  }
}

/** 关联推理的结果 */
export class DeduceOutcome {
  ok: boolean;
  message: string;
  deductionId: string;
  state: GameState;

  constructor(ok: boolean, message: string, deductionId: string, state: GameState) {
    this.ok = ok;
    this.message = message;
    this.deductionId = deductionId;
    this.state = state;
  }
}

/** 按 id 取节点 */
export function findNode(nodeId: string): StoryNode | undefined {
  for (const node of NODES) {
    if (node.id === nodeId) {
      return node;
    }
  }
  return undefined;
}

/** 按 id 取线索 */
export function findClue(clueId: string): Clue | undefined {
  for (const clue of CLUES) {
    if (clue.id === clueId) {
      return clue;
    }
  }
  return undefined;
}

/** 按 id 取场景名 */
export function sceneName(sceneId: string): string {
  for (const scene of SCENES) {
    if (scene.id === sceneId) {
      return scene.name;
    }
  }
  return '未知场景';
}

/** 按 id 取场景主色 */
export function sceneTint(sceneId: string): string {
  for (const scene of SCENES) {
    if (scene.id === sceneId) {
      return scene.tint;
    }
  }
  return '#1F2A38';
}

/** 开局状态 */
export function newGame(now: number = 0): GameState {
  return new GameState(SAVE_VERSION, START_NODE_ID, [START_NODE_ID], [], [], [], '', 0, now);
}

/** 是否已持有某线索 */
export function hasClue(state: GameState, clueId: string): boolean {
  return state.clues.indexOf(clueId) >= 0;
}

/** 是否已置位某标记 */
export function hasFlag(state: GameState, flag: string): boolean {
  return state.flags.indexOf(flag) >= 0;
}

/** 节点解锁校验 */
export function checkNode(node: StoryNode, state: GameState): Gate {
  const minimumClues: number = node.minimumClues === undefined ? 0 : node.minimumClues;
  if (state.clues.length < minimumClues) {
    return new Gate(false, `还需要 ${minimumClues - state.clues.length} 条线索才能进入`);
  }
  const needClues: Array<string> = node.requiresClues === undefined ? [] : node.requiresClues;
  for (const clueId of needClues) {
    if (!hasClue(state, clueId)) {
      const clue = findClue(clueId);
      const name: string = clue === undefined ? clueId : clue.title;
      return new Gate(false, `缺少线索《${name}》`);
    }
  }
  const needFlags: Array<string> = node.requiresFlags === undefined ? [] : node.requiresFlags;
  for (const flag of needFlags) {
    if (!hasFlag(state, flag)) {
      return new Gate(false, '调查尚未推进到这一步');
    }
  }
  const minimumDeductions: number = node.minimumDeductions === undefined ? 0 : node.minimumDeductions;
  if (state.deductions.length < minimumDeductions) {
    return new Gate(false, `还需要 ${minimumDeductions - state.deductions.length} 条推理结论`);
  }
  return new Gate(true, '');
}

/** 选项可用性校验 */
export function checkChoice(choice: Choice, state: GameState): Gate {
  const needClues: Array<string> = choice.requiresClues === undefined ? [] : choice.requiresClues;
  for (const clueId of needClues) {
    if (!hasClue(state, clueId)) {
      const clue = findClue(clueId);
      const name: string = clue === undefined ? clueId : clue.title;
      return new Gate(false, `需要先掌握《${name}》`);
    }
  }
  const needFlags: Array<string> = choice.requiresFlags === undefined ? [] : choice.requiresFlags;
  for (const flag of needFlags) {
    if (!hasFlag(state, flag)) {
      return new Gate(false, '当前了解到的情况还不足以这样问');
    }
  }
  return new Gate(true, '');
}

/** 当前节点的全部选项及其可用状态 */
export function availableChoices(node: StoryNode, state: GameState): Array<ChoiceView> {
  const views: Array<ChoiceView> = [];
  for (const choice of node.choices) {
    const gate = checkChoice(choice, state);
    views.push(new ChoiceView(choice, gate.allowed, gate.reason));
  }
  return views;
}

/** 把若干 id 追加进数组，自动去重（重复取证不应被计两次） */
function mergeIds(target: Array<string>, additions: Array<string> | undefined): Array<string> {
  const result: Array<string> = target.slice();
  if (additions === undefined) {
    return result;
  }
  for (const item of additions) {
    if (result.indexOf(item) < 0) {
      result.push(item);
    }
  }
  return result;
}

/** 从数组中移除若干 id */
function removeIds(target: Array<string>, removals: Array<string> | undefined): Array<string> {
  if (removals === undefined) {
    return target.slice();
  }
  const result: Array<string> = [];
  for (const item of target) {
    if (removals.indexOf(item) < 0) {
      result.push(item);
    }
  }
  return result;
}

/**
 * 执行当前节点下的某个选项。
 * 失败时不修改状态，返回带原因的结果，界面可直接提示。
 */
export function apply(state: GameState, choiceId: string): ApplyOutcome {
  const node = findNode(state.currentNodeId);
  if (node === undefined) {
    return new ApplyOutcome(false, '当前节点不存在，存档可能已损坏', state.clone());
  }
  let target: Choice | undefined = undefined;
  for (const choice of node.choices) {
    if (choice.id === choiceId) {
      target = choice;
    }
  }
  if (target === undefined) {
    return new ApplyOutcome(false, '该操作不属于当前场景', state.clone());
  }
  const gate = checkChoice(target, state);
  if (!gate.allowed) {
    return new ApplyOutcome(false, gate.reason, state.clone());
  }

  const next: GameState = state.clone();
  next.clues = mergeIds(next.clues, target.effects.addClues);
  next.flags = mergeIds(next.flags, target.effects.setFlags);
  next.flags = removeIds(next.flags, target.effects.clearFlags);
  next.steps = next.steps + 1;
  if (target.effects.accuseId !== undefined) {
    next.accusedId = target.effects.accuseId;
  }
  const nextNodeId: string | undefined = target.effects.nextNodeId;
  if (nextNodeId !== undefined) {
    next.currentNodeId = nextNodeId;
    if (next.visited.indexOf(nextNodeId) < 0) {
      next.visited.push(nextNodeId);
    }
  }
  const feedback: string = target.feedback === undefined ? '' : target.feedback;
  return new ApplyOutcome(true, feedback, next);
}

/** 已收集线索数 */
export function clueCount(state: GameState): number {
  return state.clues.length;
}

/** 已完成推理数 */
export function deductionCount(state: GameState): number {
  return state.deductions.length;
}

/** 按场景统计已收集线索 */
export function cluesOfScene(state: GameState, sceneId: string): Array<Clue> {
  const result: Array<Clue> = [];
  for (const clueId of state.clues) {
    const clue = findClue(clueId);
    if (clue !== undefined && clue.sceneId === sceneId) {
      result.push(clue);
    }
  }
  return result;
}

/** 当前阶段 */
export function stageOf(state: GameState): Stage {
  if (state.currentNodeId === 'N19' || state.accusedId !== '') {
    return Stage.CLOSED;
  }
  if (state.clues.length >= 6 && state.deductions.length >= 3) {
    return Stage.ACCUSE;
  }
  if (state.deductions.length >= 2) {
    return Stage.DEDUCE;
  }
  if (state.clues.length >= 4) {
    return Stage.ARCHIVE;
  }
  if (state.clues.length >= 1) {
    return Stage.SURVEY;
  }
  return Stage.COMMISSION;
}

/** 当前阶段的提示文案 */
export function stageText(state: GameState): string {
  return stageLabel(stageOf(state));
}

/** 阶段进度百分比，用于顶部进度条 */
export function progressOf(state: GameState): number {
  const cluePart: number = Math.min(state.clues.length, 8) / 8 * 40;
  const deducePart: number = Math.min(state.deductions.length, 4) / 4 * 30;
  const visitPart: number = Math.min(state.visited.length, NODES.length) / NODES.length * 30;
  const total: number = cluePart + deducePart + visitPart;
  return Math.round(total);
}

/**
 * 关联推理：两条线索必须命中同一张结论表才成立。
 * 已成立的结论重复提交不重复计数；不成立的组合明确拒绝。
 */
export function deduce(state: GameState, clueIdA: string, clueIdB: string): DeduceOutcome {
  if (clueIdA === clueIdB) {
    return new DeduceOutcome(false, '需要选择两条不同的线索', '', state.clone());
  }
  if (!hasClue(state, clueIdA) || !hasClue(state, clueIdB)) {
    return new DeduceOutcome(false, '只能关联已经掌握的线索', '', state.clone());
  }
  let matched: Deduction | undefined = undefined;
  for (const item of DEDUCTIONS) {
    const sameOrder: boolean = item.clueA === clueIdA && item.clueB === clueIdB;
    const crossOrder: boolean = item.clueA === clueIdB && item.clueB === clueIdA;
    if (sameOrder || crossOrder) {
      matched = item;
      break;
    }
  }
  if (matched === undefined) {
    return new DeduceOutcome(false, '这两条线索之间还构不成一条完整的推断', '', state.clone());
  }
  if (state.deductions.indexOf(matched.id) >= 0) {
    return new DeduceOutcome(false, '这条结论已经记在档案上了', matched.id, state.clone());
  }
  const next: GameState = state.clone();
  next.deductions = mergeIds(next.deductions, [matched.id]);
  next.steps = next.steps + 1;
  return new DeduceOutcome(true, matched.conclusion, matched.id, next);
}

/** 指认条件是否具备 */
export function accusationReady(state: GameState): boolean {
  return state.clues.length >= 6 && state.deductions.length >= 3;
}

/** 指认条件的缺口说明 */
export function accusationGap(state: GameState): string {
  if (state.clues.length < 6) {
    return `线索 ${state.clues.length}/6`;
  }
  if (state.deductions.length < 3) {
    return `推理 ${state.deductions.length}/3`;
  }
  return '可以指认';
}

/**
 * 结局判定：由「指认对象 + 已成立的结论 + 线索总量」共同决定。
 * 这是本应用的核心业务规则，两条不同的条件分支分别触发不同结局。
 */
export function evaluateEnding(state: GameState): EndingDef {
  const hasD03: boolean = state.deductions.indexOf('D03') >= 0;
  const hasD04: boolean = state.deductions.indexOf('D04') >= 0;
  if (state.accusedId === 'outsider' && hasD03 && hasD04 && state.clues.length >= 6) {
    return ENDINGS[0];
  }
  if (state.accusedId === 'shen') {
    return ENDINGS[1];
  }
  if (state.accusedId === 'zhou') {
    return ENDINGS[2];
  }
  return ENDINGS[3];
}

/** 已收集线索的展示顺序：按权重降序，权重相同按场景顺序 */
export function sortedClues(state: GameState): Array<Clue> {
  const result: Array<Clue> = [];
  for (const clueId of state.clues) {
    const clue = findClue(clueId);
    if (clue !== undefined) {
      result.push(clue);
    }
  }
  result.sort((a: Clue, b: Clue) => b.weight - a.weight);
  return result;
}

/** 已成立的结论文本，用于结局页与日志 */
export function deductionTexts(state: GameState): Array<string> {
  const result: Array<string> = [];
  for (const id of state.deductions) {
    for (const item of DEDUCTIONS) {
      if (item.id === id) {
        result.push(item.conclusion);
      }
    }
  }
  return result;
}

/** 节点类型的中文标签，用于界面角标 */
export function nodeTypeLabel(type: NodeType): string {
  switch (type) {
    case NodeType.INSPECT:
      return '勘查';
    case NodeType.DIALOGUE:
      return '对话';
    case NodeType.MOVE:
      return '移动';
    case NodeType.DECISION:
      return '抉择';
    case NodeType.ACCUSATION:
      return '指认';
    default:
      return '归档';
  }
}
