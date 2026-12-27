/**
 * 首页：作品标题、继续调查入口、存档摘要与重开。
 *
 * 首页只负责"读存档讲清楚现在到哪一步"，真正的推进在 GamePage。
 * 这样关闭进程再打开时，首页就能直接给出上次的阶段与线索数量。
 */

import { common } from '@kit.AbilityKit';
import { promptAction, router } from '@kit.ArkUI';
import { SaveSummary, Theme } from '../common/Theme';
import { findNode, clueCount, deductionCount, stageText } from '../logic/StoryEngine';
import { DecodeResult } from '../logic/SaveCodec';
import { LogService } from '../service/LogService';
import { SaveService } from '../service/SaveService';

@Entry
@Component
struct Index {
  @State summary: SaveSummary = new SaveSummary(false, '', 0, 0, '');
  @State busy: boolean = false;

  aboutToAppear(): void {
    this.refresh();
  }

  /** 读取主存档并生成首页摘要 */
  async refresh(): Promise<void> {
    const context = getContext(this) as common.UIAbilityContext;
    const result: DecodeResult = await SaveService.loadMain(context);
    if (!result.ok) {
      this.summary = new SaveSummary(false, '', 0, 0, '');
      return;
    }
    const node = findNode(result.state.currentNodeId);
    const title: string = node === undefined ? '未知位置' : node.title;
    this.summary = new SaveSummary(true, stageText(result.state), clueCount(result.state),
      deductionCount(result.state), title);
  }

  /** 开始新的调查：清空存档与日志后进入游戏页 */
  async startNew(): Promise<void> {
    if (this.busy) {
      return;
    }
    this.busy = true;
    const context = getContext(this) as common.UIAbilityContext;
    try {
      await SaveService.clear(context);
      await LogService.clear(context);
      router.pushUrl({ url: 'pages/GamePage' });
    } catch (error) {
      promptAction.showToast({ message: '无法开始调查，请稍后重试', duration: 1500 });
    } finally {
      this.busy = false;
    }
  }

  /** 继续上次的调查 */
  continueGame(): void {
    router.pushUrl({ url: 'pages/GamePage' });
  }

  build() {
    Column() {
      Column() {
        Text('迷雾档案')
          .fontSize(38)
          .fontWeight(FontWeight.Bold)
          .fontColor(Theme.TEXT)
          .letterSpacing(6)
        Text('文 渊 楼 失 窃 夜')
          .fontSize(14)
          .fontColor(Theme.ACCENT)
          .letterSpacing(4)
          .margin({ top: 14 })
        Text('校园线索推理与多结局探索')
          .fontSize(12)
          .fontColor(Theme.SUB_TEXT)
          .margin({ top: 8 })
      }
      .margin({ top: 96 })

      Blank()

      if (this.summary.exists) {
        Column() {
          Row() {
            Text('上次调查')
              .fontSize(13)
              .fontColor(Theme.SUB_TEXT)
            Blank()
            Text(this.summary.stageText)
              .fontSize(13)
              .fontColor(Theme.ACCENT)
          }
          .width('100%')

          Text(this.summary.currentNodeTitle)
            .fontSize(18)
            .fontColor(Theme.TEXT)
            .margin({ top: 10 })
            .width('100%')
            .textAlign(TextAlign.Start)

          Row() {
            Text(`线索 ${this.summary.clueCount}/8`)
              .fontSize(12)
              .fontColor(Theme.SUB_TEXT)
            Text('·')
              .fontSize(12)
              .fontColor(Theme.SUB_TEXT)
              .margin({ left: 8, right: 8 })
            Text(`推理 ${this.summary.deductionCount}/4`)
              .fontSize(12)
              .fontColor(Theme.SUB_TEXT)
          }
          .width('100%')
          .margin({ top: 10 })
        }
        .width('86%')
        .padding(20)
        .backgroundColor(Theme.PANEL)
        .borderRadius(14)
        .border({ width: 1, color: '#2A3644' })
        .margin({ bottom: 24 })
      }

      Column({ space: 14 }) {
        Button(this.summary.exists ? '继续调查' : '开始调查')
          .width('86%')
          .height(52)
          .fontSize(17)
          .fontColor('#12181F')
          .backgroundColor(Theme.ACCENT)
          .borderRadius(26)
          .onClick(() => {
            if (this.summary.exists) {
              this.continueGame();
            } else {
              this.startNew();
            }
          })

        Text('重新调查（清空存档与日志）')
          .fontSize(13)
          .fontColor(Theme.SUB_TEXT)
          .decoration({ type: TextDecorationType.Underline, color: Theme.SUB_TEXT })
          .onClick(() => {
            this.startNew();
          })
      }
      .width('100%')
      .alignItems(HorizontalAlign.Center)
      .margin({ bottom: 24 })

      Text('八条线索 · 四条结论 · 四种结局')
        .fontSize(11)
        .fontColor('#5A6672')
        .margin({ bottom: 40 })
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Theme.BG)
    .alignItems(HorizontalAlign.Center)
  }
}
