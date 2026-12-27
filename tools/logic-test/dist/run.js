"use strict";
/**
 * 桌面端规则核验脚本（开发期工具，不参与 HarmonyOS 打包）
 *
 * 目的：在没有真机/模拟器的环境下，先把「与界面无关的业务规则」编译并执行一遍，
 * 确认节点解锁、线索去重、关联推理、结局判定、存档编解码的实际行为。
 * 仓库内正式的自动化测试位于 entry/src/ohosTest/ets/test，两者覆盖同一批规则。
 *
 * 运行方式见 tools/logic-test/README.md。
 */
Object.defineProperty(exports, "__esModule", { value: true });
const Types_1 = require("./model/Types");
const StoryEngine_1 = require("./logic/StoryEngine");
const SaveCodec_1 = require("./logic/SaveCodec");
let passed = 0;
let failed = 0;
const lines = [];
function report(id, kind, title, ok, detail) {
    if (ok) {
        passed = passed + 1;
    }
    else {
        failed = failed + 1;
    }
    lines.push(`${id} | ${kind} | ${title} | ${ok ? 'PASS' : 'FAIL'} | ${detail}`);
}
/** 构造一个用于测试的状态：指定线索、结论与当前节点 */
function makeState(nodeId, clues, deductions, accused) {
    return new Types_1.GameState(Types_1.SAVE_VERSION, nodeId, [nodeId], clues, [], deductions, accused, 0, 0);
}
// T01 正常：开局状态
{
    const state = (0, StoryEngine_1.newGame)(1000);
    const ok = state.currentNodeId === 'N01' && state.clues.length === 0 &&
        (0, StoryEngine_1.stageOf)(state) === Types_1.Stage.COMMISSION && state.version === Types_1.SAVE_VERSION;
    report('T01', '正常', '开局进入门厅值班台', ok, `节点=${state.currentNodeId} 线索=${state.clues.length} 阶段=${Types_1.Stage[(0, StoryEngine_1.stageOf)(state)]}`);
}
// T02 正常：取证链推进，三条线索依次入库
{
    let state = (0, StoryEngine_1.newGame)(1000);
    const first = (0, StoryEngine_1.apply)(state, 'ch_n01_book');
    state = first.state;
    const second = (0, StoryEngine_1.apply)(state, 'ch_n02_press');
    state = second.state;
    const third = (0, StoryEngine_1.apply)(state, 'ch_n03_log');
    state = third.state;
    const ok = first.ok && second.ok && third.ok &&
        state.clues.length === 3 && state.clues.indexOf('C01') >= 0 &&
        state.clues.indexOf('C07') >= 0 && state.clues.indexOf('C06') >= 0 &&
        state.currentNodeId === 'N04' && state.steps === 3;
    report('T02', '正常', '勘查→追问→调监控，三级取证', ok, `线索=${state.clues.join('/')} 节点=${state.currentNodeId} 步数=${state.steps}`);
}
// T03 正常：正确配对生成推理结论
{
    const state = makeState('N12', ['C03', 'C06', 'C05', 'C01'], [], '');
    const outcome = (0, StoryEngine_1.deduce)(state, 'C06', 'C03');
    const ok = outcome.ok && outcome.deductionId === 'D03' && (0, StoryEngine_1.deductionCount)(outcome.state) === 1;
    report('T03', '正常', '碎纸残条与断电记录关联（乱序选择）', ok, `结论=${outcome.deductionId} 推理数=${(0, StoryEngine_1.deductionCount)(outcome.state)} 文案=${outcome.message.slice(0, 18)}…`);
}
// T04 边界：线索够 6 条但只有 2 条结论，最终指认节点仍应锁定
{
    const state = makeState('N17', ['C01', 'C02', 'C03', 'C05', 'C06', 'C07'], ['D01', 'D02'], '');
    const node = (0, StoryEngine_1.findNode)('N18');
    const gate = node === undefined
        ? { allowed: false, reason: '节点缺失' }
        : (0, StoryEngine_1.checkNode)(node, state);
    const ok = !gate.allowed && gate.reason.indexOf('1 条推理结论') >= 0;
    report('T04', '边界', '线索 6/6、推理 2/3 时指认节点锁定', ok, `allowed=${gate.allowed} 原因=${gate.reason}`);
}
// T05 边界：同一组证据，指认对象不同触发不同结局
{
    const full = makeState('N19', ['C01', 'C02', 'C03', 'C04', 'C05', 'C06'], ['D03', 'D04', 'D02'], 'outsider');
    const e1 = (0, StoryEngine_1.evaluateEnding)(full);
    const full2 = makeState('N19', ['C01', 'C02', 'C03', 'C04', 'C05', 'C06'], ['D03', 'D04', 'D02'], 'shen');
    const e2 = (0, StoryEngine_1.evaluateEnding)(full2);
    const ok = e1.id === 'E1' && e2.id === 'E2';
    report('T05', '边界', '指认旧物商→真相大白，指认沈知微→沉默的档案', ok, `E1=${e1.title} E2=${e2.title}`);
}
// T06 异常：重复勘查同一线索不应重复计数，也不应报错
{
    const state = makeState('N01', ['C01'], [], '');
    const again = (0, StoryEngine_1.apply)(state, 'ch_n01_book');
    const ok = again.ok && again.state.clues.length === 1 && again.state.clues.indexOf('C01') >= 0;
    report('T06', '异常', '重复收集同一线索自动去重', ok, `线索数=${again.state.clues.length} 消息=${again.message.slice(0, 16)}…`);
}
// T07 异常：损坏 / 版本过期 / 空白的存档必须被拒绝且不抛出崩溃
{
    const empty = (0, SaveCodec_1.decode)('');
    const broken = (0, SaveCodec_1.decode)('{"version": 2, "currentNodeId":');
    const outdated = (0, SaveCodec_1.decode)('{"version":1,"currentNodeId":"N01","visited":[],"clues":[],"flags":[],"deductions":[]}');
    const ok = !empty.ok && !broken.ok && !outdated.ok && broken.state.currentNodeId === 'N01';
    report('T07', '异常', '空白/损坏/旧版本存档被拒绝', ok, `空=${empty.message.slice(0, 6)} 损坏=${broken.message.slice(0, 8)} 旧版=${outdated.message.slice(0, 8)}`);
}
// T08 异常：无依据的线索配对与自我配对都应被拒绝
{
    const state = makeState('N12', ['C01', 'C05'], [], '');
    const invalid = (0, StoryEngine_1.deduce)(state, 'C01', 'C05');
    const self = (0, StoryEngine_1.deduce)(state, 'C01', 'C01');
    const ok = !invalid.ok && !self.ok && (0, StoryEngine_1.deductionCount)(invalid.state) === 0;
    report('T08', '异常', '无效配对与重复配对被拒绝', ok, `无效=${invalid.message.slice(0, 14)}… 自我=${self.message}`);
}
// T09 正常：存档往返，关键字段一致
{
    const state = makeState('N15', ['C01', 'C02', 'C03', 'C08'], ['D01', 'D03'], '');
    const raw = (0, SaveCodec_1.encode)(state);
    const decoded = (0, SaveCodec_1.decode)(raw);
    const ok = decoded.ok && decoded.state.currentNodeId === 'N15' &&
        decoded.state.clues.length === 4 && decoded.state.deductions.length === 2 &&
        decoded.state.deductions.indexOf('D03') >= 0;
    report('T09', '正常', '存档序列化后原样恢复', ok, `字节=${raw.length} 节点=${decoded.state.currentNodeId} 线索=${decoded.state.clues.length} 结论=${decoded.state.deductions.length}`);
}
// T10 边界：存档里混入未知线索 id 时清洗并照常恢复
{
    const raw = '{"version":2,"currentNodeId":"N05","visited":["N05"],"clues":["C01","C99"],"flags":[],"deductions":["D77"],"steps":4,"startedAt":1,' +
        '"accusedId":""}';
    const decoded = (0, SaveCodec_1.decode)(raw);
    const ok = decoded.ok && decoded.state.clues.length === 1 &&
        decoded.state.deductions.length === 0 && decoded.message.indexOf('清理') >= 0;
    report('T10', '边界', '未知线索与结论被清洗后恢复', ok, `线索=${decoded.state.clues.length} 结论=${decoded.state.deductions.length} 消息=${decoded.message}`);
}
for (const line of lines) {
    console.log(line);
}
console.log(`---- 合计 ${passed + failed} 条，通过 ${passed} 条，失败 ${failed} 条 ----`);
if (failed > 0) {
    process.exitCode = 1;
}
