/**
 * 线索板：把已收集线索摊开查阅，并在任意两条之间建立关联。
 *
 * 关联规则来自数据层的 DEDUCTIONS 表，界面只负责"选两条 → 请求引擎配对"，
 * 因此新增一条结论只需要在数据里加一行，不需要改这里的代码。
 */

import { common } from '@kit.AbilityKit';
import { promptAction, router } from '@kit.ArkUI';
import { Theme } from '../common/Theme';
import { DecodeResult } from '../logic/SaveCodec';
import {
  accusationGap, accusationReady, deduce, DeduceOutcome, findClue, sceneName, sortedClues
} from '../logic/StoryEngine';
import { CLUES, DEDUCTIONS } from '../model/StoryData';
import { Clue, GameState } from '../model/Types';
import { SaveService } from '../service/SaveService';

/** 线索板上一个格位的展示模型 */
class ClueSlot {
  id: string;
  title: string;
  brief: string;
  scene: string;
  weight: number;
  collected: boolean;
  selected: boolean;

  constructor(id: string, title: string, brief: string, scene: string, weight: number,
    collected: boolean, selected: boolean) {
    this.id = id;
    this.title = title;
    this.brief = brief;
    this.scene = scene;
    this.weight = weight;
    this.collected = collected;
    this.selected = selected;
  }
}

/** 结论的展示模型 */
class DeductionSlot {
  id: string;
  index: string;
  text: string;
  done: boolean;

  constructor(id: string, index: string, text: string, done: boolean) {
    this.id = id;
    this.index = index;
    this.text = text;
    this.done = done;
  }
}

@Entry
@Component
struct ClueBoardPage {
  @State game: GameState = new GameState(2, 'N01', [], [], [], [], '', 0, 0);
  @State slots: Array<ClueSlot> = [];
  @State deductionSlots: Array<DeductionSlot> = [];
  @State selected: Array<string> = [];
  @State message: string = '';
  @State gapText: string = '';
  @State ready: boolean = false;
  @State loaded: boolean = false;

  aboutToAppear(): void {
    this.load();
  }

  async load(): Promise<void> {
    const context = getContext(this) as common.UIAbilityContext;
    const result: DecodeResult = await SaveService.loadMain(context);
    if (!result.ok) {
      promptAction.showToast({ message: result.message, duration: 1500 });
      this.loaded = true;
      return;
    }
    this.game = result.state;
    this.loaded = true;
    this.refresh();
  }

  /** 依据当前状态重建线索格位与结论列表 */
  refresh(): void {
    const list: Array<ClueSlot> = [];
    for (const clue of CLUES) {
      const collected: boolean = this.game.clues.indexOf(clue.id) >= 0;
      list.push(new ClueSlot(clue.id, collected ? clue.title : '未发现的条目', collected ? clue.brief : '这一格还空着',
        sceneName(clue.sceneId), clue.weight, collected, this.selected.indexOf(clue.id) >= 0));
    }
    this.slots = list;

    const deductions: Array<DeductionSlot> = [];
    let order: number = 1;
    for (const item of DEDUCTIONS) {
      const done: boolean = this.game.deductions.indexOf(item.id) >= 0;
      deductions.push(new DeductionSlot(item.id, `${order}`, done ? item.conclusion : '尚未建立这条关联', done));
      order = order + 1;
    }
    this.deductionSlots = deductions;
    this.gapText = accusationGap(this.game);
    this.ready = accusationReady(this.game);
  }

  /** 点击线索：最多同时选中两条 */
  tapClue(slot: ClueSlot): void {
    if (!slot.collected) {
      promptAction.showToast({ message: '这条线索还没有被发现', duration: 1200 });
      return;
    }
    const index: number = this.selected.indexOf(slot.id);
    if (index >= 0) {
      this.selected.splice(index, 1);
    } else {
      if (this.selected.length >= 2) {
        promptAction.showToast({ message: '一次只能关联两条线索', duration: 1200 });
        return;
      }
      this.selected.push(slot.id);
    }
    this.refresh();
  }

  /** 请求引擎配对并立即存档 */
  async buildDeduction(): Promise<void> {
    if (this.selected.length !== 2) {
      this.message = '请先选中两条已掌握的线索';
      return;
    }
    const outcome: DeduceOutcome = deduce(this.game, this.selected[0], this.selected[1]);
    if (!outcome.ok) {
      this.message = outcome.message;
      return;
    }
    this.game = outcome.state;
    this.selected = [];
    this.message = outcome.message;
    const context = getContext(this) as common.UIAbilityContext;
    await SaveService.saveMain(context, this.game);
    await SaveService.saveAuto(context, this.game);
    this.refresh();
  }

  build() {
    Column() {
      Row() {
        Text('线索板')
          .fontSize(22)
          .fontWeight(FontWeight.Bold)
          .fontColor(Theme.TEXT)
        Blank()
        Text('返回')
          .fontSize(14)
          .fontColor(Theme.ACCENT)
          .onClick(() => {
            router.back();
          })
      }
      .width('100%')
      .padding({ left: 20, right: 20, top: 20, bottom: 10 })

      Row() {
        Text(`线索 ${this.game.clues.length}/8`)
          .fontSize(12)
          .fontColor(Theme.SUB_TEXT)
        Text('·')
          .fontSize(12)
          .fontColor(Theme.SUB_TEXT)
          .margin({ left: 8, right: 8 })
        Text(`推理 ${this.game.deductions.length}/4`)
          .fontSize(12)
          .fontColor(Theme.SUB_TEXT)
        Blank()
        Text(this.ready ? '可以指认' : this.gapText)
          .fontSize(12)
          .fontColor(this.ready ? Theme.OK : Theme.WARN)
      }
      .width('100%')
      .padding({ left: 20, right: 20, bottom: 12 })

      Scroll() {
        Column() {
          Grid() {
            ForEach(this.slots, (slot: ClueSlot) => {
              GridItem() {
                Column() {
                  Row() {
                    Text(slot.collected ? slot.title : '未发现')
                      .fontSize(14)
                      .fontColor(slot.collected ? Theme.TEXT : '#5B6672')
                      .layoutWeight(1)
                      .maxLines(2)
                      .textOverflow({ overflow: TextOverflow.Ellipsis })
                    if (slot.weight >= 3) {
                      Text('关键')
                        .fontSize(9)
                        .fontColor(Theme.ACCENT)
                    }
                  }
                  .width('100%')

                  Text(slot.brief)
                    .fontSize(11)
                    .fontColor(slot.collected ? '#9AA5B1' : '#49525C')
                    .lineHeight(18)
                    .width('100%')
                    .margin({ top: 8 })
                    .maxLines(3)
                    .textOverflow({ overflow: TextOverflow.Ellipsis })

                  Text(slot.scene)
                    .fontSize(9)
                    .fontColor('#5A6672')
                    .width('100%')
                    .margin({ top: 8 })
                }
                .width('100%')
                .height(118)
                .padding(12)
                .backgroundColor(slot.selected ? '#2A3644' : (slot.collected ? Theme.PANEL : '#12181F'))
                .borderRadius(10)
                .border({ width: 1, color: slot.selected ? Theme.ACCENT : '#232C36' })
                .scale({ x: slot.selected ? 0.97 : 1, y: slot.selected ? 0.97 : 1 })
                .animation({ duration: 180, curve: Curve.EaseOut })
                .onClick(() => {
                  this.tapClue(slot);
                })
              }
            }, (slot: ClueSlot) => `${slot.id}_${slot.collected}_${slot.selected}`)
          }
          .columnsTemplate('1fr 1fr')
          .columnsGap(10)
          .rowsGap(10)
          .width('100%')
          .height(4 * 128)

          if (this.message !== '') {
            Text(this.message)
              .fontSize(12)
              .fontColor('#D8CDB4')
              .lineHeight(20)
              .width('100%')
              .padding(12)
              .backgroundColor('#1B2430')
              .borderRadius(8)
              .margin({ top: 14 })
          }

          Button(this.selected.length === 2 ? '把这两条线索关联起来' : '选择两条线索建立关联')
            .width('100%')
            .height(46)
            .fontSize(14)
            .fontColor(this.selected.length === 2 ? '#12181F' : '#6B7684')
            .backgroundColor(this.selected.length === 2 ? Theme.ACCENT : '#1B232C')
            .borderRadius(23)
            .margin({ top: 14, bottom: 22 })
            .onClick(() => {
              this.buildDeduction();
            })

          Text('推理结论')
            .fontSize(16)
            .fontWeight(FontWeight.Medium)
            .fontColor(Theme.TEXT)
            .width('100%')
            .margin({ bottom: 10 })

          Column({ space: 10 }) {
            ForEach(this.deductionSlots, (item: DeductionSlot) => {
              Row() {
                Text(item.index)
                  .fontSize(12)
                  .fontColor(item.done ? Theme.ACCENT : '#4A555F')
                  .width(26)
                Text(item.text)
                  .fontSize(12)
                  .lineHeight(20)
                  .fontColor(item.done ? '#CFC7B8' : '#4A555F')
                  .layoutWeight(1)
              }
              .width('100%')
              .padding(12)
              .backgroundColor(Theme.PANEL)
              .borderRadius(8)
            }, (item: DeductionSlot) => `${item.id}_${item.done}`)
          }
          .width('100%')
          .margin({ bottom: 30 })
        }
        .width('100%')
        .padding({ left: 20, right: 20 })
      }
      .layoutWeight(1)
      .scrollBar(BarState.Off)
      .align(Alignment.Top)
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Theme.BG)
  }
}
