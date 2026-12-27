/**
 * 迷雾档案 · 文渊楼失窃夜
 * 领域模型：线索、场景、事件节点、选项、推理结论、游戏状态。
 *
 * 本文件只包含类型定义与状态对象，不依赖任何 HarmonyOS 系统能力，
 * 因此可以被纯逻辑单元测试直接构造和断言。
 */

/** 存档结构版本号，结构发生不兼容变更时递增，用于拒绝过期存档 */
export const SAVE_VERSION: number = 2;

/** 起始事件节点 */
export const START_NODE_ID: string = 'N01';

/** 事件节点的类型，决定页面呈现方式与交互语义 */
export enum NodeType {
  INSPECT = 'inspect',      // 勘查取证
  DIALOGUE = 'dialogue',    // 人物对话
  MOVE = 'move',            // 场景转移
  DECISION = 'decision',    // 普通抉择
  ACCUSATION = 'accusation',// 最终指认
  ENDING = 'ending'         // 结局
}

/** 调查阶段，用于顶部进度提示 */
export enum Stage {
  COMMISSION = 0, // 接受委托
  SURVEY = 1,     // 现场勘查
  ARCHIVE = 2,    // 线索建档
  DEDUCE = 3,     // 关联推理
  ACCUSE = 4,     // 最终指认
  CLOSED = 5      // 结案归档
}

/** 阶段的中文名称，供界面直接展示 */
export function stageLabel(stage: Stage): string {
  switch (stage) {
    case Stage.COMMISSION:
      return '接受委托';
    case Stage.SURVEY:
      return '现场勘查';
    case Stage.ARCHIVE:
      return '线索建档';
    case Stage.DEDUCE:
      return '关联推理';
    case Stage.ACCUSE:
      return '最终指认';
    default:
      return '结案归档';
  }
}

/** 可探索场景 */
export interface Scene {
  id: string;
  name: string;
  subtitle: string;
  /** 场景的主色，用于页面氛围区分 */
  tint: string;
}

/** 可查阅线索 */
export interface Clue {
  id: string;
  title: string;
  /** 线索板上展示的一句话摘要 */
  brief: string;
  /** 线索详情，可反复查阅 */
  detail: string;
  sceneId: string;
  /** 权重，1 为旁证，3 为关键证据 */
  weight: number;
}

/** 选项执行后对环境产生的影响 */
export interface ChoiceEffect {
  /** 新增线索 */
  addClues?: Array<string>;
  /** 置位的剧情标记 */
  setFlags?: Array<string>;
  /** 清除的剧情标记，用于让旧选项失效 */
  clearFlags?: Array<string>;
  /** 跳转到的下一个节点；缺省表示停留在当前节点 */
  nextNodeId?: string;
  /** 指认对象，仅最终指认节点使用 */
  accuseId?: string;
}

/** 一个可选操作 */
export interface Choice {
  id: string;
  label: string;
  /** 选择后玩家看到的反馈文字 */
  feedback: string;
  /** 需要已持有的线索，任一缺失即视为锁定 */
  requiresClues?: Array<string>;
  /** 需要已置位的剧情标记 */
  requiresFlags?: Array<string>;
  /** 效果 */
  effects: ChoiceEffect;
}

/** 事件节点 */
export interface StoryNode {
  id: string;
  sceneId: string;
  type: NodeType;
  title: string;
  /** 节点正文，支持用 \n 分段 */
  body: string;
  /** 进入该节点所需的最少线索数 */
  minimumClues?: number;
  /** 进入该节点所需的最少推理结论数 */
  minimumDeductions?: number;
  /** 进入该节点所需的线索 */
  requiresClues?: Array<string>;
  /** 进入该节点所需的剧情标记 */
  requiresFlags?: Array<string>;
  choices: Array<Choice>;
}

/** 由两条线索关联得出的推理结论 */
export interface Deduction {
  id: string;
  clueA: string;
  clueB: string;
  conclusion: string;
}

/** 结局定义 */
export interface EndingDef {
  id: string;
  title: string;
  subtitle: string;
  epilogue: string;
  /** 评级，用于结局页与统计 */
  grade: string;
}

/**
 * 一次调查的全部可变状态。
 * 使用类而不是字面量对象，保证存档编解码时有稳定的字段集合。
 */
export class GameState {
  version: number;
  currentNodeId: string;
  /** 已经到达过的节点，用于避免重复触发一次性事件 */
  visited: Array<string>;
  /** 已收集线索 id */
  clues: Array<string>;
  /** 剧情标记 */
  flags: Array<string>;
  /** 已完成推理结论 id */
  deductions: Array<string>;
  /** 被指认者 id，空串表示尚未指认 */
  accusedId: string;
  /** 操作步数，用于统计调查耗时 */
  steps: number;
  /** 开局时间戳 */
  startedAt: number;

  constructor(version: number, currentNodeId: string, visited: Array<string>, clues: Array<string>,
    flags: Array<string>, deductions: Array<string>, accusedId: string, steps: number, startedAt: number) {
    this.version = version;
    this.currentNodeId = currentNodeId;
    this.visited = visited;
    this.clues = clues;
    this.flags = flags;
    this.deductions = deductions;
    this.accusedId = accusedId;
    this.steps = steps;
    this.startedAt = startedAt;
  }

  /** 深拷贝，保证每次状态变更都产生新对象，避免界面持有被就地修改的引用 */
  clone(): GameState {
    return new GameState(this.version, this.currentNodeId, this.visited.slice(), this.clues.slice(),
      this.flags.slice(), this.deductions.slice(), this.accusedId, this.steps, this.startedAt);
  }
}
