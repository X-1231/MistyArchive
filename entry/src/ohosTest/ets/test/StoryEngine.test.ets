import { describe, expect, it } from '@ohos/hypium';
import { GameState, SAVE_VERSION, Stage } from '../../../main/ets/model/Types';
import {
  apply, checkNode, deductionCount, deduce, evaluateEnding, findNode, newGame, stageOf
} from '../../../main/ets/logic/StoryEngine';
import { decode, encode } from '../../../main/ets/logic/SaveCodec';

/** 构造测试状态：指定节点、线索、结论与指认对象 */
function makeState(nodeId: string, clues: Array<string>, deductions: Array<string>, accused: string): GameState {
  return new GameState(SAVE_VERSION, nodeId, [nodeId], clues, [], deductions, accused, 0, 0);
}

export default function storyEngineTest() {
  describe('StoryEngineTest', () => {
    // 正常：开局
    it('starts_new_game_at_lobby', 0, () => {
      const state: GameState = newGame(1000);
      expect(state.currentNodeId).assertEqual('N01');
      expect(state.clues.length).assertEqual(0);
      expect(stageOf(state)).assertEqual(Stage.COMMISSION);
    });

    // 正常：三级取证链
    it('collects_three_clues_in_chain', 0, () => {
      let state: GameState = newGame(1000);
      const first = apply(state, 'ch_n01_book');
      state = first.state;
      const second = apply(state, 'ch_n02_press');
      state = second.state;
      const third = apply(state, 'ch_n03_log');
      state = third.state;
      expect(first.ok).assertTrue();
      expect(second.ok).assertTrue();
      expect(third.ok).assertTrue();
      expect(state.clues.length).assertEqual(3);
      expect(state.currentNodeId).assertEqual('N04');
    });

    // 正常：乱序配对也能生成结论
    it('deduces_with_reversed_clue_order', 0, () => {
      const state: GameState = makeState('N12', ['C03', 'C06'], [], '');
      const outcome = deduce(state, 'C06', 'C03');
      expect(outcome.ok).assertTrue();
      expect(outcome.deductionId).assertEqual('D03');
      expect(deductionCount(outcome.state)).assertEqual(1);
    });

    // 边界：线索够、结论不够时指认节点锁定
    it('locks_accusation_when_deductions_missing', 0, () => {
      const state: GameState = makeState('N17', ['C01', 'C02', 'C03', 'C05', 'C06', 'C07'], ['D01', 'D02'], '');
      const node = findNode('N18');
      if (node === undefined) {
        expect(true).assertFalse();
        return;
      }
      const gate = checkNode(node, state);
      expect(gate.allowed).assertFalse();
      expect(gate.reason.indexOf('1 条推理结论') >= 0).assertTrue();
    });

    // 边界：同一组证据，不同指认触发不同结局
    it('branches_to_different_endings_by_accusation', 0, () => {
      const clues: Array<string> = ['C01', 'C02', 'C03', 'C04', 'C05', 'C06'];
      const deductions: Array<string> = ['D03', 'D04', 'D02'];
      expect(evaluateEnding(makeState('N19', clues, deductions, 'outsider')).id).assertEqual('E1');
      expect(evaluateEnding(makeState('N19', clues, deductions, 'shen')).id).assertEqual('E2');
      expect(evaluateEnding(makeState('N19', clues, deductions, 'zhou')).id).assertEqual('E3');
      expect(evaluateEnding(makeState('N19', clues, deductions, '')).id).assertEqual('E4');
    });

    // 异常：重复取证不重复计数
    it('ignores_duplicated_clue', 0, () => {
      const state: GameState = makeState('N01', ['C01'], [], '');
      const again = apply(state, 'ch_n01_book');
      expect(again.ok).assertTrue();
      expect(again.state.clues.length).assertEqual(1);
    });

    // 异常：空白、损坏、旧版本存档均被拒绝
    it('rejects_invalid_save', 0, () => {
      expect(decode('').ok).assertFalse();
      expect(decode('{"version": 2, "currentNodeId":').ok).assertFalse();
      expect(decode('{"version":1,"currentNodeId":"N01","visited":[],"clues":[],"flags":[],"deductions":[]}').ok)
        .assertFalse();
    });

    // 异常：无依据的配对与自我配对
    it('rejects_invalid_deduction', 0, () => {
      const state: GameState = makeState('N12', ['C01', 'C05'], [], '');
      expect(deduce(state, 'C01', 'C05').ok).assertFalse();
      expect(deduce(state, 'C01', 'C01').ok).assertFalse();
    });

    // 正常：存档往返一致
    it('round_trips_save_payload', 0, () => {
      const state: GameState = makeState('N15', ['C01', 'C02', 'C03', 'C08'], ['D01', 'D03'], '');
      const decoded = decode(encode(state));
      expect(decoded.ok).assertTrue();
      expect(decoded.state.currentNodeId).assertEqual('N15');
      expect(decoded.state.clues.length).assertEqual(4);
      expect(decoded.state.deductions.length).assertEqual(2);
    });

    // 边界：未知线索与结论被清洗
    it('cleans_unknown_ids', 0, () => {
      const raw: string = '{"version":2,"currentNodeId":"N05","visited":["N05"],"clues":["C01","C99"],' +
        '"flags":[],"deductions":["D77"],"steps":4,"startedAt":1,"accusedId":""}';
      const decoded = decode(raw);
      expect(decoded.ok).assertTrue();
      expect(decoded.state.clues.length).assertEqual(1);
      expect(decoded.state.deductions.length).assertEqual(0);
    });
  });
}
