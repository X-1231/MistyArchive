/**
 * 结案页：根据存档中的指认对象与推理结论判定结局，并回放 RDB 里的执行日志。
 *
 * 结局不是写死的分支跳转，而是由 evaluateEnding() 依据条件计算得出，
 * 因此同一份存档在不同指认下会得到不同结局，这也是本作品"多结局"的实现方式。
 */

import { common } from '@kit.AbilityKit';
import { promptAction, router } from '@kit.ArkUI';
import { Theme } from '../common/Theme';
import { DecodeResult } from '../logic/SaveCodec';
import { accuseLabel } from '../model/StoryData';
import { evaluateEnding, deductionTexts } from '../logic/StoryEngine';
import { EndingDef, GameState } from '../model/Types';
import { ENDINGS } from '../model/StoryData';
import { LogEntry, LogService } from '../service/LogService';
import { SaveService } from '../service/SaveService';

@Entry
@Component
struct EndingPage {
  @State title: string = '';
  @State subtitle: string = '';
  @State epilogue: Array<string> = [];
  @State grade: string = '';
  @State accuseText: string = '未指认';
  @State clueTotal: number = 0;
  @State deductionTotal: number = 0;
  @State steps: number = 0;
  @State conclusions: Array<string> = [];
  @State logs: Array<LogEntry> = [];
  @State loaded: boolean = false;

  aboutToAppear(): void {
    this.load();
  }

  async load(): Promise<void> {
    const context = getContext(this) as common.UIAbilityContext;
    const result: DecodeResult = await SaveService.loadMain(context);
    if (!result.ok) {
      promptAction.showToast({ message: `读取结案材料失败：${result.message}`, duration: 2000 });
      this.loaded = true;
      return;
    }
    const state: GameState = result.state;
    const ending: EndingDef = evaluateEnding(state);
    this.title = ending.title;
    this.subtitle = ending.subtitle;
    this.epilogue = ending.epilogue.split('\n\n');
    this.grade = ending.grade;
    this.accuseText = accuseLabel(state.accusedId);
    this.clueTotal = state.clues.length;
    this.deductionTotal = state.deductions.length;
    this.steps = state.steps;
    this.conclusions = deductionTexts(state);
    this.logs = await LogService.recent(context, 8);
    this.loaded = true;
  }

  /** 回到首页并保留存档，便于回看 */
  backHome(): void {
    router.clear();
    router.replaceUrl({ url: 'pages/Index' });
  }

  /** 重新调查：清空存档与日志 */
  async restart(): Promise<void> {
    const context = getContext(this) as common.UIAbilityContext;
    await SaveService.clear(context);
    await LogService.clear(context);
    router.clear();
    router.replaceUrl({ url: 'pages/Index' });
  }

  build() {
    Column() {
      Scroll() {
        Column() {
          Text('结案报告')
            .fontSize(11)
            .fontColor(Theme.SUB_TEXT)
            .letterSpacing(4)
            .width('100%')
            .margin({ top: 30 })

          Row() {
            Text(this.title)
              .fontSize(30)
              .fontWeight(FontWeight.Bold)
              .fontColor(Theme.TEXT)
            Blank()
            Text(this.grade)
              .fontSize(22)
              .fontColor(Theme.ACCENT)
              .border({ width: 1, color: Theme.ACCENT })
              .borderRadius(6)
              .padding({ left: 10, right: 10, top: 2, bottom: 2 })
          }
          .width('100%')
          .margin({ top: 10 })

          Text(this.subtitle)
            .fontSize(13)
            .fontColor(Theme.ACCENT)
            .width('100%')
            .margin({ top: 8, bottom: 18 })

          Divider()
            .color('#28323E')

          ForEach(this.epilogue, (para: string, index: number) => {
            Text(para)
              .fontSize(15)
              .lineHeight(27)
              .fontColor('#C6CAD2')
              .width('100%')
              .margin({ top: 18 })
          }, (para: string, index: number) => `${index}_${para.length}`)

          // 统计
          Row() {
            Column() {
              Text(`${this.clueTotal}`).fontSize(20).fontColor(Theme.TEXT)
              Text('线索').fontSize(10).fontColor(Theme.SUB_TEXT).margin({ top: 4 })
            }
            .layoutWeight(1)
            Column() {
              Text(`${this.deductionTotal}`).fontSize(20).fontColor(Theme.TEXT)
              Text('推理').fontSize(10).fontColor(Theme.SUB_TEXT).margin({ top: 4 })
            }
            .layoutWeight(1)
            Column() {
              Text(`${this.steps}`).fontSize(20).fontColor(Theme.TEXT)
              Text('操作步数').fontSize(10).fontColor(Theme.SUB_TEXT).margin({ top: 4 })
            }
            .layoutWeight(1)
          }
          .width('100%')
          .padding({ top: 18, bottom: 18 })
          .margin({ top: 22 })
          .backgroundColor(Theme.PANEL)
          .borderRadius(12)

          Text(`指认对象：${this.accuseText}`)
            .fontSize(13)
            .fontColor(Theme.SUB_TEXT)
            .width('100%')
            .margin({ top: 14 })

          if (this.conclusions.length > 0) {
            Text('已成立的结论')
              .fontSize(13)
              .fontColor(Theme.TEXT)
              .width('100%')
              .margin({ top: 20, bottom: 8 })
            Column({ space: 8 }) {
              ForEach(this.conclusions, (text: string, index: number) => {
                Text(`${index + 1}. ${text}`)
                  .fontSize(12)
                  .lineHeight(20)
                  .fontColor('#B9B2A3')
                  .width('100%')
                  .padding(10)
                  .backgroundColor('#151D26')
                  .borderRadius(8)
              }, (text: string, index: number) => `${index}_${text.length}`)
            }
            .width('100%')
          }

          if (this.logs.length > 0) {
            Text('执行记录（RDB）')
              .fontSize(13)
              .fontColor(Theme.TEXT)
              .width('100%')
              .margin({ top: 22, bottom: 8 })
            Column({ space: 6 }) {
              ForEach(this.logs, (entry: LogEntry) => {
                Row() {
                  Text(`#${entry.id}`)
                    .fontSize(10)
                    .fontColor('#5A6672')
                    .width(38)
                  Text(`${entry.nodeTitle} · ${entry.choiceLabel}`)
                    .fontSize(11)
                    .fontColor('#93A0AD')
                    .layoutWeight(1)
                    .maxLines(2)
                    .textOverflow({ overflow: TextOverflow.Ellipsis })
                }
                .width('100%')
                .padding({ top: 6, bottom: 6 })
              }, (entry: LogEntry) => `${entry.id}_${entry.createdAt}`)
            }
            .width('100%')
          }

          Row({ space: 12 }) {
            Button('返回首页')
              .layoutWeight(1)
              .height(46)
              .fontSize(14)
              .fontColor(Theme.TEXT)
              .backgroundColor('#1E2935')
              .borderRadius(23)
              .onClick(() => {
                this.backHome();
              })
            Button('重新调查')
              .layoutWeight(1)
              .height(46)
              .fontSize(14)
              .fontColor('#12181F')
              .backgroundColor(Theme.ACCENT)
              .borderRadius(23)
              .onClick(() => {
                this.restart();
              })
          }
          .width('100%')
          .margin({ top: 30, bottom: 40 })
        }
        .width('100%')
        .padding({ left: 22, right: 22 })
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
