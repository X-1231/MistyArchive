"use strict";
/**
 * 迷雾档案 · 文渊楼失窃夜
 * 领域模型：线索、场景、事件节点、选项、推理结论、游戏状态。
 *
 * 本文件只包含类型定义与状态对象，不依赖任何 HarmonyOS 系统能力，
 * 因此可以被纯逻辑单元测试直接构造和断言。
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.GameState = exports.stageLabel = exports.Stage = exports.NodeType = exports.START_NODE_ID = exports.SAVE_VERSION = void 0;
/** 存档结构版本号，结构发生不兼容变更时递增，用于拒绝过期存档 */
exports.SAVE_VERSION = 2;
/** 起始事件节点 */
exports.START_NODE_ID = 'N01';
/** 事件节点的类型，决定页面呈现方式与交互语义 */
var NodeType;
(function (NodeType) {
    NodeType["INSPECT"] = "inspect";
    NodeType["DIALOGUE"] = "dialogue";
    NodeType["MOVE"] = "move";
    NodeType["DECISION"] = "decision";
    NodeType["ACCUSATION"] = "accusation";
    NodeType["ENDING"] = "ending"; // 结局
})(NodeType || (exports.NodeType = NodeType = {}));
/** 调查阶段，用于顶部进度提示 */
var Stage;
(function (Stage) {
    Stage[Stage["COMMISSION"] = 0] = "COMMISSION";
    Stage[Stage["SURVEY"] = 1] = "SURVEY";
    Stage[Stage["ARCHIVE"] = 2] = "ARCHIVE";
    Stage[Stage["DEDUCE"] = 3] = "DEDUCE";
    Stage[Stage["ACCUSE"] = 4] = "ACCUSE";
    Stage[Stage["CLOSED"] = 5] = "CLOSED"; // 结案归档
})(Stage || (exports.Stage = Stage = {}));
/** 阶段的中文名称，供界面直接展示 */
function stageLabel(stage) {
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
exports.stageLabel = stageLabel;
/**
 * 一次调查的全部可变状态。
 * 使用类而不是字面量对象，保证存档编解码时有稳定的字段集合。
 */
class GameState {
    constructor(version, currentNodeId, visited, clues, flags, deductions, accusedId, steps, startedAt) {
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
    clone() {
        return new GameState(this.version, this.currentNodeId, this.visited.slice(), this.clues.slice(), this.flags.slice(), this.deductions.slice(), this.accusedId, this.steps, this.startedAt);
    }
}
exports.GameState = GameState;
