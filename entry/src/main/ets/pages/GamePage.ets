/**
 * 调查页：展示当前节点、可执行选项、阶段进度，并把每次推进写回存档。
 *
 * 数据流：选项点击 → StoryEngine.apply（纯函数，返回新状态）→ 更新 @State
 * → 界面重绘 → 主存档 + 自动存档写入 → RDB 追加一行执行日志。
 * 界面本身不持有"规则"，只负责把引擎的结论呈现出来。
 */

import { common } from '@kit.AbilityKit';
import { promptAction, router } from '@kit.ArkUI';
import { Theme } from '../common/Theme';
import { DecodeResult } from '../logic/SaveCodec';
import {
  apply, ApplyOutcome, availableChoices, checkNode, ChoiceView, findNode, newGame,
  nodeTypeLabel, progressOf, sceneName, sceneTint, stageText
} from '../logic/StoryEngine';
import { GameState, NodeType, StoryNode } from '../model/Types';
import { LogService } from '../service/LogService';
import { SaveService } from '../service/SaveService';

@Entry
@Component
struct GamePage {
  @State game: GameState = newGame(0);
  @State nodeTitle: string = '';
  @State nodeBody: string = '';
  @State scene: string = '';
  @State tint: string = Theme.PANEL;
  @State typeLabel: string = '';
  @State paragraphs: Array<string> = [];
  @State choices: Array<ChoiceView> = [];
  @State feedback: string = '';
  @State progress: number = 0;
  @State stageName: string = '接受委托';
  @State clueCount: number = 0;
  @State deductionCount: number = 0;
  @State isEndingNode: boolean = false;
  @State nodeLocked: string = '';

  aboutToAppear(): void {
    this.load();
  }

  onPageShow(): void {
    this.load();
  }

  /** 读主存档；没有存档时开新局并立即落盘 */
  async load(): Promise<void> {
    const context = getContext(this) as common.UIAbilityContext;
    const result: DecodeResult = await SaveService.loadMain(context);
    if (result.ok) {
      this.present(result.state);
      return;
    }
    const fresh: GameState = newGame(Date.now());
    await SaveService.saveMain(context, fresh);
    await SaveService.saveAuto(context, fresh);
    this.present(fresh);
    if (result.message !== '没有找到存档') {
      promptAction.showToast({ message: `原存档无法恢复（${result.message}），已重新开始`, duration: 2000 });
    }
  }

  /** 把状态映射成界面可直接使用的字段 */
  present(state: GameState): void {
    this.game = state;
    const node: StoryNode | undefined = findNode(state.currentNodeId);
    if (node === undefined) {
      return;
    }
    this.nodeTitle = node.title;
    this.nodeBody = node.body;
    this.scene = sceneName(node.sceneId);
    this.tint = sceneTint(node.sceneId);
    this.typeLabel = nodeTypeLabel(node.type);
    this.paragraphs = node.body.split('\n\n');
    this.choices = availableChoices(node, state);
    this.isEndingNode = node.type === NodeType.ENDING;
    this.choices = availableChoices(node, state);
    this.progress = progressOf(state);
    this.stageName = stageText(state);
    this.clueCount = state.clues.length;
    this.deductionCount = state.deductions.length;
    const gate = checkNode(node, state);
    this.nodeLocked = gate.allowed ? '' : gate.reason;
  }

  /** 执行一个选项 */
  choose(view: ChoiceView): void {
    if (!view.enabled) {
      promptAction.showToast({ message: view.lockedReason, duration: 1500 });
      return;
    }
    const outcome: ApplyOutcome = apply(this.game, view.choice.id);
    if (!outcome.ok) {
      this.feedback = outcome.message;
      return;
    }
    this.feedback = outcome.message;
    this.present(outcome.state);
    this.persist(this.nodeTitle, view.choice.label, outcome.state);
  }

  /** 存档 + 写日志，失败不打断调查 */
  async persist(nodeTitle: string, choiceLabel: string, state: GameState): Promise<void> {
    const context = getContext(this) as common.UIAbilityContext;
    try {
      await SaveService.saveMain(context, state);
      await SaveService.saveAuto(context, state);
      await LogService.append(context, state.currentNodeId, nodeTitle, choiceLabel, '', Date.now());
    } catch (error) {
      console.error(`[GamePage] 持久化失败: ${error}`);
      promptAction.showToast({ message: '进度保存失败，建议手动存档', duration: 1500 });
    }
  }

  /** 手动存档 */
  async saveNow(): Promise<void> {
    const context = getContext(this) as common.UIAbilityContext;
    const ok: boolean = await SaveService.saveMain(context, this.game);
    await SaveService.saveAuto(context, this.game);
    promptAction.showToast({ message: ok ? '调查进度已保存' : '保存失败，请检查存储空间', duration: 1200 });
  }

  /** 重开：清空存档与日志 */
  async restart(): Promise<void> {
    const context = getContext(this) as common.UIAbilityContext;
    await SaveService.clear(context);
    await LogService.clear(context);
    const fresh: GameState = newGame(Date.now());
    this.feedback = '';
    this.present(fresh);
    await SaveService.saveMain(context, fresh);
    promptAction.showToast({ message: '已重新开始调查', duration: 1200 });
  }

  build() {
    Column() {
      // 顶部：场景、阶段与进度
      Column() {
        Row() {
          Text(this.scene)
            .fontSize(13)
            .fontColor(Theme.TEXT)
          Blank()
          Text(this.stageName)
            .fontSize(11)
            .fontColor(Theme.ACCENT)
            .padding({ left: 10, right: 10, top: 3, bottom: 3 })
            .borderRadius(10)
            .border({ width: 1, color: Theme.ACCENT })
        }
        .width('100%')

        Row() {
          Text(`线索 ${this.clueCount}/8`)
            .fontSize(11)
            .fontColor(Theme.SUB_TEXT)
          Text('·')
            .fontSize(11)
            .fontColor(Theme.SUB_TEXT)
            .margin({ left: 6, right: 6 })
          Text(`推理 ${this.deductionCount}/4`)
            .fontSize(11)
            .fontColor(Theme.SUB_TEXT)
          Blank()
          Text(this.typeLabel)
            .fontSize(11)
            .fontColor(Theme.SUB_TEXT)
        }
        .width('100%')
        .margin({ top: 8 })

        Progress({ value: this.progress, total: 100, type: ProgressType.Linear })
          .width('100%')
          .height(3)
          .color(Theme.ACCENT)
          .backgroundColor('#243040')
          .margin({ top: 10 })
      }
      .width('100%')
      .padding({ left: 20, right: 20, top: 16, bottom: 14 })
      .backgroundColor(this.tint)

      // 正文与选项
      Scroll() {
        Column() {
          Text(this.nodeTitle)
            .fontSize(24)
            .fontWeight(FontWeight.Bold)
            .fontColor(Theme.TEXT)
            .width('100%')
            .margin({ top: 22, bottom: 14 })

          ForEach(this.paragraphs, (para: string) => {
            Text(para)
              .fontSize(15)
              .lineHeight(26)
              .fontColor('#C6CAD2')
              .width('100%')
              .margin({ bottom: 12 })
          }, (para: string, index: number) => `${index}_${para.length}`)

          if (this.feedback !== '') {
            Column() {
              Text('记录')
                .fontSize(10)
                .fontColor(Theme.ACCENT)
                .letterSpacing(2)
                .width('100%')
              Text(this.feedback)
                .fontSize(13)
                .fontColor('#D8CDB4')
                .lineHeight(22)
                .width('100%')
                .margin({ top: 6 })
            }
            .width('100%')
            .padding(14)
            .backgroundColor('#1B2430')
            .borderRadius(10)
            .border({ width: 1, color: '#333F4E' })
            .margin({ top: 4, bottom: 18 })
            .transition(TransitionEffect.OPACITY.animation({ duration: 240 }))
          }

          Column({ space: 12 }) {
            ForEach(this.choices, (view: ChoiceView) => {
              Column() {
                Row() {
                  Text(view.choice.label)
                    .fontSize(15)
                    .fontColor(view.enabled ? Theme.TEXT : '#61707E')
                    .lineHeight(22)
                    .layoutWeight(1)
                    .textAlign(TextAlign.Start)
                  if (!view.enabled) {
                    Text('锁定')
                      .fontSize(10)
                      .fontColor(Theme.WARN)
                      .border({ width: 1, color: '#5B3A36' })
                      .borderRadius(8)
                      .padding({ left: 6, right: 6, top: 2, bottom: 2 })
                  }
                }
                .width('100%')

                if (!view.enabled) {
                  Text(view.lockedReason)
                    .fontSize(11)
                    .fontColor('#7A615C')
                    .width('100%')
                    .margin({ top: 6 })
                    .textAlign(TextAlign.Start)
                }
              }
              .width('100%')
              .padding({ left: 16, right: 16, top: 14, bottom: 14 })
              .backgroundColor(view.enabled ? Theme.PANEL : '#141B24')
              .borderRadius(12)
              .border({ width: 1, color: view.enabled ? '#2C3846' : '#1B232C' })
              .onClick(() => {
                this.choose(view);
              })
            }, (view: ChoiceView) => view.choice.id)
          }
          .width('100%')

          if (this.isEndingNode) {
            Button('打开结案档案')
              .width('100%')
              .height(50)
              .fontSize(16)
              .fontColor('#12181F')
              .backgroundColor(Theme.ACCENT)
              .borderRadius(25)
              .margin({ top: 22, bottom: 10 })
              .onClick(() => {
                router.pushUrl({ url: 'pages/EndingPage' });
              })
          }
        }
        .width('100%')
        .padding({ left: 20, right: 20, bottom: 20 })
      }
      .layoutWeight(1)
      .scrollBar(BarState.Off)
      .align(Alignment.Top)

      // 底部操作
      Row() {
        Text('线索板')
          .fontSize(14)
          .fontColor(Theme.ACCENT)
          .onClick(() => {
            router.pushUrl({ url: 'pages/ClueBoardPage' });
          })
        Blank()
        Text('存档')
          .fontSize(14)
          .fontColor(Theme.TEXT)
          .onClick(() => {
            this.saveNow();
          })
        Blank()
        Text('重开')
          .fontSize(14)
          .fontColor(Theme.SUB_TEXT)
          .onClick(() => {
            this.restart();
          })
      }
      .width('100%')
      .padding({ left: 26, right: 26, top: 16, bottom: 26 })
      .backgroundColor('#101720')
      .border({ width: { top: 1 }, color: '#1C2530' })
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Theme.BG)
  }
}
