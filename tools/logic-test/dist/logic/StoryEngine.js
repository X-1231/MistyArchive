"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.nodeTypeLabel = exports.deductionTexts = exports.sortedClues = exports.evaluateEnding = exports.accusationGap = exports.accusationReady = exports.deduce = exports.progressOf = exports.stageText = exports.stageOf = exports.cluesOfScene = exports.deductionCount = exports.clueCount = exports.apply = exports.availableChoices = exports.checkChoice = exports.checkNode = exports.hasFlag = exports.hasClue = exports.newGame = exports.sceneTint = exports.sceneName = exports.findClue = exports.findNode = exports.DeduceOutcome = exports.ApplyOutcome = exports.ChoiceView = exports.Gate = void 0;
const StoryData_1 = require("../model/StoryData");
const Types_1 = require("../model/Types");
const Types_2 = require("../model/Types");
/** 条件校验结果 */
class Gate {
    constructor(allowed, reason) {
        this.allowed = allowed;
        this.reason = reason;
    }
}
exports.Gate = Gate;
/** 选项在界面上的呈现模型 */
class ChoiceView {
    constructor(choice, enabled, lockedReason) {
        this.choice = choice;
        this.enabled = enabled;
        this.lockedReason = lockedReason;
    }
}
exports.ChoiceView = ChoiceView;
/** 执行选项的结果 */
class ApplyOutcome {
    constructor(ok, message, state) {
        this.ok = ok;
        this.message = message;
        this.state = state;
    }
}
exports.ApplyOutcome = ApplyOutcome;
/** 关联推理的结果 */
class DeduceOutcome {
    constructor(ok, message, deductionId, state) {
        this.ok = ok;
        this.message = message;
        this.deductionId = deductionId;
        this.state = state;
    }
}
exports.DeduceOutcome = DeduceOutcome;
/** 按 id 取节点 */
function findNode(nodeId) {
    for (const node of StoryData_1.NODES) {
        if (node.id === nodeId) {
            return node;
        }
    }
    return undefined;
}
exports.findNode = findNode;
/** 按 id 取线索 */
function findClue(clueId) {
    for (const clue of StoryData_1.CLUES) {
        if (clue.id === clueId) {
            return clue;
        }
    }
    return undefined;
}
exports.findClue = findClue;
/** 按 id 取场景名 */
function sceneName(sceneId) {
    for (const scene of StoryData_1.SCENES) {
        if (scene.id === sceneId) {
            return scene.name;
        }
    }
    return '未知场景';
}
exports.sceneName = sceneName;
/** 按 id 取场景主色 */
function sceneTint(sceneId) {
    for (const scene of StoryData_1.SCENES) {
        if (scene.id === sceneId) {
            return scene.tint;
        }
    }
    return '#1F2A38';
}
exports.sceneTint = sceneTint;
/** 开局状态 */
function newGame(now = 0) {
    return new Types_1.GameState(Types_1.SAVE_VERSION, Types_1.START_NODE_ID, [Types_1.START_NODE_ID], [], [], [], '', 0, now);
}
exports.newGame = newGame;
/** 是否已持有某线索 */
function hasClue(state, clueId) {
    return state.clues.indexOf(clueId) >= 0;
}
exports.hasClue = hasClue;
/** 是否已置位某标记 */
function hasFlag(state, flag) {
    return state.flags.indexOf(flag) >= 0;
}
exports.hasFlag = hasFlag;
/** 节点解锁校验 */
function checkNode(node, state) {
    const minimumClues = node.minimumClues === undefined ? 0 : node.minimumClues;
    if (state.clues.length < minimumClues) {
        return new Gate(false, `还需要 ${minimumClues - state.clues.length} 条线索才能进入`);
    }
    const needClues = node.requiresClues === undefined ? [] : node.requiresClues;
    for (const clueId of needClues) {
        if (!hasClue(state, clueId)) {
            const clue = findClue(clueId);
            const name = clue === undefined ? clueId : clue.title;
            return new Gate(false, `缺少线索《${name}》`);
        }
    }
    const needFlags = node.requiresFlags === undefined ? [] : node.requiresFlags;
    for (const flag of needFlags) {
        if (!hasFlag(state, flag)) {
            return new Gate(false, '调查尚未推进到这一步');
        }
    }
    const minimumDeductions = node.minimumDeductions === undefined ? 0 : node.minimumDeductions;
    if (state.deductions.length < minimumDeductions) {
        return new Gate(false, `还需要 ${minimumDeductions - state.deductions.length} 条推理结论`);
    }
    return new Gate(true, '');
}
exports.checkNode = checkNode;
/** 选项可用性校验 */
function checkChoice(choice, state) {
    const needClues = choice.requiresClues === undefined ? [] : choice.requiresClues;
    for (const clueId of needClues) {
        if (!hasClue(state, clueId)) {
            const clue = findClue(clueId);
            const name = clue === undefined ? clueId : clue.title;
            return new Gate(false, `需要先掌握《${name}》`);
        }
    }
    const needFlags = choice.requiresFlags === undefined ? [] : choice.requiresFlags;
    for (const flag of needFlags) {
        if (!hasFlag(state, flag)) {
            return new Gate(false, '当前了解到的情况还不足以这样问');
        }
    }
    return new Gate(true, '');
}
exports.checkChoice = checkChoice;
/** 当前节点的全部选项及其可用状态 */
function availableChoices(node, state) {
    const views = [];
    for (const choice of node.choices) {
        const gate = checkChoice(choice, state);
        views.push(new ChoiceView(choice, gate.allowed, gate.reason));
    }
    return views;
}
exports.availableChoices = availableChoices;
/** 把若干 id 追加进数组，自动去重（重复取证不应被计两次） */
function mergeIds(target, additions) {
    const result = target.slice();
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
function removeIds(target, removals) {
    if (removals === undefined) {
        return target.slice();
    }
    const result = [];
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
function apply(state, choiceId) {
    const node = findNode(state.currentNodeId);
    if (node === undefined) {
        return new ApplyOutcome(false, '当前节点不存在，存档可能已损坏', state.clone());
    }
    let target = undefined;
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
    const next = state.clone();
    next.clues = mergeIds(next.clues, target.effects.addClues);
    next.flags = mergeIds(next.flags, target.effects.setFlags);
    next.flags = removeIds(next.flags, target.effects.clearFlags);
    next.steps = next.steps + 1;
    if (target.effects.accuseId !== undefined) {
        next.accusedId = target.effects.accuseId;
    }
    const nextNodeId = target.effects.nextNodeId;
    if (nextNodeId !== undefined) {
        next.currentNodeId = nextNodeId;
        if (next.visited.indexOf(nextNodeId) < 0) {
            next.visited.push(nextNodeId);
        }
    }
    const feedback = target.feedback === undefined ? '' : target.feedback;
    return new ApplyOutcome(true, feedback, next);
}
exports.apply = apply;
/** 已收集线索数 */
function clueCount(state) {
    return state.clues.length;
}
exports.clueCount = clueCount;
/** 已完成推理数 */
function deductionCount(state) {
    return state.deductions.length;
}
exports.deductionCount = deductionCount;
/** 按场景统计已收集线索 */
function cluesOfScene(state, sceneId) {
    const result = [];
    for (const clueId of state.clues) {
        const clue = findClue(clueId);
        if (clue !== undefined && clue.sceneId === sceneId) {
            result.push(clue);
        }
    }
    return result;
}
exports.cluesOfScene = cluesOfScene;
/** 当前阶段 */
function stageOf(state) {
    if (state.currentNodeId === 'N19' || state.accusedId !== '') {
        return Types_1.Stage.CLOSED;
    }
    if (state.clues.length >= 6 && state.deductions.length >= 3) {
        return Types_1.Stage.ACCUSE;
    }
    if (state.deductions.length >= 2) {
        return Types_1.Stage.DEDUCE;
    }
    if (state.clues.length >= 4) {
        return Types_1.Stage.ARCHIVE;
    }
    if (state.clues.length >= 1) {
        return Types_1.Stage.SURVEY;
    }
    return Types_1.Stage.COMMISSION;
}
exports.stageOf = stageOf;
/** 当前阶段的提示文案 */
function stageText(state) {
    return (0, Types_2.stageLabel)(stageOf(state));
}
exports.stageText = stageText;
/** 阶段进度百分比，用于顶部进度条 */
function progressOf(state) {
    const cluePart = Math.min(state.clues.length, 8) / 8 * 40;
    const deducePart = Math.min(state.deductions.length, 4) / 4 * 30;
    const visitPart = Math.min(state.visited.length, StoryData_1.NODES.length) / StoryData_1.NODES.length * 30;
    const total = cluePart + deducePart + visitPart;
    return Math.round(total);
}
exports.progressOf = progressOf;
/**
 * 关联推理：两条线索必须命中同一张结论表才成立。
 * 已成立的结论重复提交不重复计数；不成立的组合明确拒绝。
 */
function deduce(state, clueIdA, clueIdB) {
    if (clueIdA === clueIdB) {
        return new DeduceOutcome(false, '需要选择两条不同的线索', '', state.clone());
    }
    if (!hasClue(state, clueIdA) || !hasClue(state, clueIdB)) {
        return new DeduceOutcome(false, '只能关联已经掌握的线索', '', state.clone());
    }
    let matched = undefined;
    for (const item of StoryData_1.DEDUCTIONS) {
        const sameOrder = item.clueA === clueIdA && item.clueB === clueIdB;
        const crossOrder = item.clueA === clueIdB && item.clueB === clueIdA;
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
    const next = state.clone();
    next.deductions = mergeIds(next.deductions, [matched.id]);
    next.steps = next.steps + 1;
    return new DeduceOutcome(true, matched.conclusion, matched.id, next);
}
exports.deduce = deduce;
/** 指认条件是否具备 */
function accusationReady(state) {
    return state.clues.length >= 6 && state.deductions.length >= 3;
}
exports.accusationReady = accusationReady;
/** 指认条件的缺口说明 */
function accusationGap(state) {
    if (state.clues.length < 6) {
        return `线索 ${state.clues.length}/6`;
    }
    if (state.deductions.length < 3) {
        return `推理 ${state.deductions.length}/3`;
    }
    return '可以指认';
}
exports.accusationGap = accusationGap;
/**
 * 结局判定：由「指认对象 + 已成立的结论 + 线索总量」共同决定。
 * 这是本应用的核心业务规则，两条不同的条件分支分别触发不同结局。
 */
function evaluateEnding(state) {
    const hasD03 = state.deductions.indexOf('D03') >= 0;
    const hasD04 = state.deductions.indexOf('D04') >= 0;
    if (state.accusedId === 'outsider' && hasD03 && hasD04 && state.clues.length >= 6) {
        return StoryData_1.ENDINGS[0];
    }
    if (state.accusedId === 'shen') {
        return StoryData_1.ENDINGS[1];
    }
    if (state.accusedId === 'zhou') {
        return StoryData_1.ENDINGS[2];
    }
    return StoryData_1.ENDINGS[3];
}
exports.evaluateEnding = evaluateEnding;
/** 已收集线索的展示顺序：按权重降序，权重相同按场景顺序 */
function sortedClues(state) {
    const result = [];
    for (const clueId of state.clues) {
        const clue = findClue(clueId);
        if (clue !== undefined) {
            result.push(clue);
        }
    }
    result.sort((a, b) => b.weight - a.weight);
    return result;
}
exports.sortedClues = sortedClues;
/** 已成立的结论文本，用于结局页与日志 */
function deductionTexts(state) {
    const result = [];
    for (const id of state.deductions) {
        for (const item of StoryData_1.DEDUCTIONS) {
            if (item.id === id) {
                result.push(item.conclusion);
            }
        }
    }
    return result;
}
exports.deductionTexts = deductionTexts;
/** 节点类型的中文标签，用于界面角标 */
function nodeTypeLabel(type) {
    switch (type) {
        case Types_1.NodeType.INSPECT:
            return '勘查';
        case Types_1.NodeType.DIALOGUE:
            return '对话';
        case Types_1.NodeType.MOVE:
            return '移动';
        case Types_1.NodeType.DECISION:
            return '抉择';
        case Types_1.NodeType.ACCUSATION:
            return '指认';
        default:
            return '归档';
    }
}
exports.nodeTypeLabel = nodeTypeLabel;
