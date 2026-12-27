/**
 * 界面主题常量。集中管理颜色与尺寸，避免各页面硬编码导致风格漂移。
 */

export class Theme {
  /** 页面底色 */
  static readonly BG: string = '#0E1218';
  /** 卡片底色 */
  static readonly PANEL: string = '#17202B';
  /** 更浅一层的卡片 */
  static readonly PANEL_LIGHT: string = '#1E2935';
  /** 主强调色，黄铜色，呼应旧档案与铜质校徽 */
  static readonly ACCENT: string = '#C8A464';
  /** 正文文字 */
  static readonly TEXT: string = '#E8E4DC';
  /** 次要文字 */
  static readonly SUB_TEXT: string = '#8C97A5';
  /** 警示 */
  static readonly WARN: string = '#B4574E';
  /** 通过 */
  static readonly OK: string = '#6E9E7B';
}

/** 存档状态摘要，供首页展示 */
export class SaveSummary {
  exists: boolean;
  stageText: string;
  clueCount: number;
  deductionCount: number;
  currentNodeTitle: string;

  constructor(exists: boolean, stageText: string, clueCount: number, deductionCount: number, currentNodeTitle: string) {
    this.exists = exists;
    this.stageText = stageText;
    this.clueCount = clueCount;
    this.deductionCount = deductionCount;
    this.currentNodeTitle = currentNodeTitle;
  }
}
