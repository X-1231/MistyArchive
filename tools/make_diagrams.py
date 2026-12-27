"""生成报告用的架构图与业务流程图（开发期文档工具）。

输出：docs/图片/系统架构图.png、docs/图片/模块业务流程图.png
配色与作品主题一致：深色底 + 黄铜色强调，本人负责范围用黄铜色括注标出。
"""

import os
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch, Polygon

plt.rcParams["font.sans-serif"] = ["Microsoft YaHei", "SimHei", "SimSun"]
plt.rcParams["axes.unicode_minus"] = False

BG = "#0E1218"
PANEL = "#1A2431"
PANEL2 = "#243040"
BRASS = "#C8A464"
TEXT = "#E8E4DC"
SUB = "#9AA5B1"
LINE = "#33404F"


def box(ax, x, top, w, title, lines=(), fc=PANEL, ec=LINE, tc=TEXT, fs=9.5, lfs=7.2, h=None):
    """以 top 为上边界绘制圆角框；高度按内容行数自动计算，返回下边界 y。"""
    if h is None:
        h = 3.6 + 3.0 * len(lines) + 3.2
    patch = FancyBboxPatch((x, top - h), w, h, boxstyle="round,pad=0.35,rounding_size=1.0",
                           linewidth=1.0, edgecolor=ec, facecolor=fc, zorder=2)
    ax.add_patch(patch)
    ty = top - 2.8
    ax.text(x + w / 2, ty, title, ha="center", va="top", fontsize=fs, color=tc, zorder=3)
    ly = ty - 3.6
    for line in lines:
        ax.text(x + w / 2, ly, line, ha="center", va="top", fontsize=lfs, color=SUB, zorder=3)
        ly -= 2.9
    return top - h


def arrow(ax, start, end, color=BRASS, lw=1.3):
    ax.add_patch(FancyArrowPatch(start, end, arrowstyle="-|>", mutation_scale=11,
                                 linewidth=lw, color=color, zorder=4, shrinkA=1, shrinkB=1))


def architecture(path):
    fig, ax = plt.subplots(figsize=(10.4, 7.4), dpi=200)
    ax.set_xlim(0, 132)
    ax.set_ylim(0, 132)
    ax.axis("off")
    fig.patch.set_facecolor(BG)
    ax.set_facecolor(BG)

    ax.text(59, 131, "迷雾档案 · 系统架构", ha="center", va="top", fontsize=14, color=TEXT)
    ax.text(59, 123.5, "ArkUI 声明式界面 → 纯函数规则引擎 → Preferences / RDB 持久化",
            ha="center", va="top", fontsize=8.5, color=SUB)

    entry_bottom = box(ax, 38, 114, 36, "EntryAbility", ["固定深色模式 · loadContent(pages/Index)"], ec=BRASS)
    arrow(ax, (56, entry_bottom), (56, 103.4))

    # UI 层容器
    ui_bottom = 79
    ax.add_patch(FancyBboxPatch((6, ui_bottom), 100, 102 - ui_bottom, boxstyle="round,pad=0.35,rounding_size=1.1",
                                linewidth=1.0, edgecolor="#3C4A5A", facecolor=PANEL2, zorder=1))
    ax.text(56, 99.4, "UI 层（ArkUI 组件 + @State 驱动重绘）", ha="center", va="top", fontsize=10, color=TEXT, zorder=3)
    pages = [("Index", ["首页 · 存档摘要"]), ("GamePage", ["节点 · 选项 · 进度"]),
             ("ClueBoardPage", ["线索板 · 关联推理"]), ("EndingPage", ["结局 · RDB 回放"])]
    for i, (name, desc) in enumerate(pages):
        box(ax, 8.5 + i * 24.6, 94, 22, name, desc, fc=PANEL, fs=9.5, lfs=7.4, h=11.5)

    arrow(ax, (56, ui_bottom), (56, 72.4))

    # 逻辑层容器
    logic_bottom = 49
    ax.add_patch(FancyBboxPatch((6, logic_bottom), 100, 71 - logic_bottom, boxstyle="round,pad=0.35,rounding_size=1.1",
                                linewidth=1.0, edgecolor="#3C4A5A", facecolor=PANEL2, zorder=1))
    ax.text(56, 68.4, "逻辑层（纯函数，无系统依赖，可脱离设备测试）", ha="center", va="top", fontsize=10,
            color=TEXT, zorder=3)
    box(ax, 10, 63.5, 42, "StoryEngine", ["节点解锁 · 选项解锁 · 线索去重", "关联推理 · 结局判定 · 阶段进度"],
        fc=PANEL, fs=9.5, lfs=7.4, h=13.2)
    box(ax, 54, 63.5, 42, "SaveCodec", ["encode / decode", "版本校验 · 未知 id 清洗"],
        fc=PANEL, fs=9.5, lfs=7.4, h=13.2)

    arrow(ax, (56, logic_bottom), (56, 43.4))

    # 数据层容器
    data_bottom = 21
    ax.add_patch(FancyBboxPatch((6, data_bottom), 100, 42 - data_bottom, boxstyle="round,pad=0.35,rounding_size=1.1",
                                linewidth=1.0, edgecolor="#3C4A5A", facecolor=PANEL2, zorder=1))
    ax.text(56, 39.4, "数据层（编译期常量 + 模型定义）", ha="center", va="top", fontsize=10, color=TEXT, zorder=3)
    box(ax, 10, 34.5, 42, "StoryData", ["4 场景 · 19 节点 · 8 线索", "4 结论 · 4 结局"],
        fc=PANEL, fs=9.5, lfs=7.4, h=12.4)
    box(ax, 54, 34.5, 42, "Types", ["Clue / StoryNode / Choice", "Deduction / GameState"],
        fc=PANEL, fs=9.5, lfs=7.4, h=12.4)

    arrow(ax, (31, data_bottom), (31, 16.4))
    arrow(ax, (75, data_bottom), (75, 16.4))

    box(ax, 10, 15.5, 42, "SaveService（Preferences）", ["slot_main / slot_auto · JSON 快照"],
        fc="#141C25", ec="#2C3846", fs=9.2, lfs=7.2, h=10.4)
    box(ax, 54, 15.5, 42, "LogService（RDB）", ["event_log · 追加写 · 倒序查询"],
        fc="#141C25", ec="#2C3846", fs=9.2, lfs=7.2, h=10.4)
    ax.text(31, 1.6, "本机键值存储", ha="center", va="bottom", fontsize=7.2, color="#5A6672")
    ax.text(75, 1.6, "本机关系型数据库", ha="center", va="bottom", fontsize=7.2, color="#5A6672")

    # 本人负责标注
    ax.plot([109.5, 109.5], [14, 103], color=BRASS, linewidth=2.2, solid_capstyle="butt")
    ax.text(115.0, 58, "本人负责\n（独立完成：\n全部模块）", rotation=90, ha="center", va="center",
            fontsize=8.8, color=BRASS, linespacing=1.6)

    fig.savefig(path, facecolor=BG, bbox_inches="tight", pad_inches=0.3)
    plt.close(fig)
    print("written", path)


def flow(path):
    fig, ax = plt.subplots(figsize=(8.2, 10.4), dpi=200)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 212)
    ax.axis("off")
    fig.patch.set_facecolor(BG)
    ax.set_facecolor(BG)

    ax.text(50, 209, "模块业务流程：取证 → 推理 → 指认 → 结局", ha="center", va="top", fontsize=13, color=TEXT)
    ax.text(50, 203, "线索与结论的数量决定能否进入指认，指认对象决定进入哪个结局",
            ha="center", va="top", fontsize=7.8, color=SUB)

    steps = [
        ("接受委托（N01）", "翻看登记簿 → 线索 C01 登记簿签名"),
        ("门厅取证（N02–N03）", "追问老周得 C07 · 调监控得 C06"),
        ("二层档案室（N05–N09）", "借阅单 C02 · 碎纸残条 C03 · 检索台动机"),
        ("地下旧书库（N10–N13）", "撬痕 C04 · 脚印 C05 · 与老周核对布鞋"),
        ("校史馆库房（N14–N17）", "展柜撬法 · 钥匙柜 C08 · 陆老师来电"),
    ]
    top = 196
    prev_bottom = None
    for title, sub in steps:
        bottom = box(ax, 15, top, 62, title, [sub], fc=PANEL, fs=9.5, lfs=7.4, h=12.6)
        if prev_bottom is not None:
            arrow(ax, (46, prev_bottom), (46, top + 0.4))
        prev_bottom = bottom
        top = bottom - 6.4

    clue_bottom = box(ax, 15, top, 62, "线索板：两两关联（ClueBoardPage）",
                      ["命中结论表才生成结论：D01 签名·借阅单 / D02 撬痕·脚印",
                       "D03 碎纸·断电 / D04 钥匙·尾款"], fc=PANEL2, ec=BRASS, fs=9.5, lfs=7.2, h=14.4)
    arrow(ax, (46, prev_bottom), (46, top + 0.4))

    # 判定菱形
    d_top = clue_bottom - 6.0
    d_bottom = d_top - 21
    cy = (d_top + d_bottom) / 2
    ax.add_patch(Polygon([[46, d_top], [74, cy], [46, d_bottom], [18, cy]], closed=True,
                         facecolor="#2A3644", edgecolor=BRASS, linewidth=1.2, zorder=2))
    ax.text(46, cy + 2.2, "线索 ≥6 且结论 ≥3？", ha="center", va="center", fontsize=8.8, color=TEXT, zorder=3)
    ax.text(46, cy - 2.6, "N18 的进入门槛", ha="center", va="center", fontsize=7.0, color=SUB, zorder=3)
    arrow(ax, (46, clue_bottom), (46, d_top + 0.4))

    # 分支
    branch_top = d_bottom - 6.0
    left_bottom = box(ax, 4, branch_top, 40, "最终指认（N18）",
                      ["指认 沈知微 / 老周 / 旧物商", "或放弃指认"], fc=PANEL, ec=BRASS,
                      fs=9.2, lfs=7.0, h=13.2)
    right_bottom = box(ax, 56, branch_top, 40, "提前结案（N17→N19）",
                       ["交回钥匙，档案封存"], fc=PANEL, fs=9.2, lfs=7.0, h=13.2)
    arrow(ax, (30, cy - 6.0), (24, branch_top + 0.4), color="#54657A")
    ax.text(22, cy - 8.2, "否", fontsize=8, color="#8FA0B2", ha="center")
    arrow(ax, (62, cy - 6.0), (76, branch_top + 0.4), color="#54657A")
    ax.text(80, cy - 8.2, "是", fontsize=8, color="#8FA0B2", ha="center")

    # 结局判定
    calc_top = branch_top - 13.2 - 6.0
    calc_bottom = box(ax, 15, calc_top, 70, "结局判定 evaluateEnding",
                      ["指认对象 + 已成立结论集合 + 线索总量"], fc=PANEL2, ec=BRASS,
                      fs=9.2, lfs=7.2, h=12.0)
    arrow(ax, (24, left_bottom), (24, calc_top + 2.0))
    arrow(ax, (76, right_bottom), (76, calc_top + 2.0))

    # 四个结局
    ends = [("E1 真相大白", ["旧物商 + D03/D04"]), ("E2 沉默的档案", ["指认沈知微"]),
            ("E3 共犯之夜", ["指认老周"]), ("E4 未竟调查", ["未指认 / 证据不足"])]
    top_end = calc_bottom - 7.0
    for i, (title, lines) in enumerate(ends):
        x = 3 + i * 24.0
        box(ax, x, top_end, 20, title, lines, fc="#2A3644", fs=7.6, lfs=6.4, h=11.6)
        arrow(ax, (50, calc_bottom), (x + 10, top_end + 0.4), color="#54657A")

    fig.savefig(path, facecolor=BG, bbox_inches="tight", pad_inches=0.3)
    plt.close(fig)
    print("written", path)


if __name__ == "__main__":
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out = os.path.join(root, "docs", "图片")
    os.makedirs(out, exist_ok=True)
    architecture(os.path.join(out, "系统架构图.png"))
    flow(os.path.join(out, "模块业务流程图.png"))



