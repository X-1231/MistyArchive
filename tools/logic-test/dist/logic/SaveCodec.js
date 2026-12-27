"use strict";
/**
 * 存档编解码与校验。
 *
 * 关闭进程后能否正确恢复，取决于两件事：
 * 1. 写盘时结构完整（字段齐全、类型正确）；
 * 2. 读盘时对不可信内容做防御——旧版本存档、被截断的 JSON、未知线索 id，
 *    都必须给出可解释的结果，而不是让应用直接崩溃。
 *
 * decode() 采用“致命错误拒绝、可修复错误清洗”的策略：
 * - 语法错误 / 版本不符 / 节点不存在 / 字段类型错误 → 拒绝恢复；
 * - 未知线索或未知结论 id → 丢弃该项，其余数据照常恢复。
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.decode = exports.encode = exports.PREF_NAME = exports.AUTO_KEY = exports.SAVE_KEY = exports.DecodeResult = void 0;
const StoryData_1 = require("../model/StoryData");
const Types_1 = require("../model/Types");
/** 解码结果 */
class DecodeResult {
    constructor(ok, message, state) {
        this.ok = ok;
        this.message = message;
        this.state = state;
    }
}
exports.DecodeResult = DecodeResult;
/** 存档文件的键名常量，服务层与测试共用 */
exports.SAVE_KEY = 'slot_main';
exports.AUTO_KEY = 'slot_auto';
exports.PREF_NAME = 'misty_archive';
/** 空状态，用于解码失败时返回，避免调用方拿到 null */
function emptyState() {
    return new Types_1.GameState(Types_1.SAVE_VERSION, 'N01', [], [], [], [], '', 0, 0);
}
/** 序列化：显式列出字段，避免把界面层的临时字段写进存档 */
function encode(state) {
    const payload = {
        'version': state.version,
        'currentNodeId': state.currentNodeId,
        'visited': state.visited,
        'clues': state.clues,
        'flags': state.flags,
        'deductions': state.deductions,
        'accusedId': state.accusedId,
        'steps': state.steps,
        'startedAt': state.startedAt
    };
    return JSON.stringify(payload);
}
exports.encode = encode;
/** 判断某 id 是否为已知线索 */
function isKnownClue(id) {
    for (const clue of StoryData_1.CLUES) {
        if (clue.id === id) {
            return true;
        }
    }
    return false;
}
/** 判断某 id 是否为已知结论 */
function isKnownDeduction(id) {
    for (const item of StoryData_1.DEDUCTIONS) {
        if (item.id === id) {
            return true;
        }
    }
    return false;
}
/** 判断节点是否存在 */
function isKnownNode(id) {
    for (const node of StoryData_1.NODES) {
        if (node.id === id) {
            return true;
        }
    }
    return false;
}
/** 把 JSON 里的数组字段转成 string[]，类型不符时返回 undefined */
function readStringArray(source, key) {
    const value = source[key];
    if (value === undefined || value === null) {
        return undefined;
    }
    if (!Array.isArray(value)) {
        return undefined;
    }
    const result = [];
    const list = value;
    for (const item of list) {
        if (typeof item !== 'string') {
            return undefined;
        }
        result.push(item);
    }
    return result;
}
/** 清洗数组中的未知 id */
function keepKnown(ids, checker) {
    const result = [];
    for (const id of ids) {
        if (checker(id)) {
            result.push(id);
        }
    }
    return result;
}
/**
 * 反序列化并校验。
 * @param raw 从 Preferences 读出的字符串
 */
function decode(raw) {
    if (raw === undefined || raw === null || raw === '') {
        return new DecodeResult(false, '没有找到存档', emptyState());
    }
    let parsed = null;
    try {
        parsed = JSON.parse(raw);
    }
    catch (error) {
        return new DecodeResult(false, '存档内容已损坏，无法解析', emptyState());
    }
    if (parsed === null || parsed === undefined || typeof parsed !== 'object') {
        return new DecodeResult(false, '存档格式不是有效对象', emptyState());
    }
    const versionValue = parsed['version'];
    if (typeof versionValue !== 'number') {
        return new DecodeResult(false, '存档缺少版本号', emptyState());
    }
    const version = versionValue;
    if (version !== Types_1.SAVE_VERSION) {
        return new DecodeResult(false, `存档版本 ${version} 与当前版本 ${Types_1.SAVE_VERSION} 不一致`, emptyState());
    }
    const nodeValue = parsed['currentNodeId'];
    if (typeof nodeValue !== 'string') {
        return new DecodeResult(false, '存档缺少当前节点', emptyState());
    }
    const currentNodeId = nodeValue;
    if (!isKnownNode(currentNodeId)) {
        return new DecodeResult(false, `存档中的节点 ${currentNodeId} 已不存在`, emptyState());
    }
    const visited = readStringArray(parsed, 'visited');
    const clues = readStringArray(parsed, 'clues');
    const flags = readStringArray(parsed, 'flags');
    const deductions = readStringArray(parsed, 'deductions');
    if (visited === undefined || clues === undefined || flags === undefined || deductions === undefined) {
        return new DecodeResult(false, '存档字段类型错误', emptyState());
    }
    const stepsValue = parsed['steps'];
    const steps = typeof stepsValue === 'number' ? stepsValue : 0;
    const startedValue = parsed['startedAt'];
    const startedAt = typeof startedValue === 'number' ? startedValue : 0;
    const accusedValue = parsed['accusedId'];
    const accusedId = typeof accusedValue === 'string' ? accusedValue : '';
    const knownClues = keepKnown(clues, isKnownClue);
    const knownDeductions = keepKnown(deductions, isKnownDeduction);
    const cleaned = knownClues.length !== clues.length || knownDeductions.length !== deductions.length;
    const state = new Types_1.GameState(version, currentNodeId, visited, knownClues, flags, knownDeductions, accusedId, steps < 0 ? 0 : steps, startedAt);
    const message = cleaned ? '存档已恢复，其中无法识别的条目已被清理' : '存档恢复成功';
    return new DecodeResult(true, message, state);
}
exports.decode = decode;
