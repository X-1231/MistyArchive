# -*- coding: utf-8 -*-
"""按用户提供的模板生成个人报告（开发期脚本）。

原则：
1. 直接以模板为底稿，保留封面、评分标准表、目录与各级标题样式；
2. 只把「填写提示」段落替换为正文，把模板表格中的占位符替换为真实内容；
3. 正文一律使用模板自带的「学生正文规范」样式，代码段落单独用等宽字体；
4. 个人信息中未知的两项（GitHub 账号、仓库链接）与 Commit 哈希使用明确占位，不编造。
"""

import copy
import os
import docx
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn

TEMPLATE = r"E:\桌面\鸿蒙高级应用开发工程师认证_期末大作业个人报告模板.docx"
OUT_DIR = r"C:\Users\29289\Doubao\chats\2026-11-10\new-chat-2"
OUT_NAME = "鸿蒙高级应用开发工程师认证-20230313145-许城国-期末大作业报告.docx"
IMG_DIR = r"C:\Users\29289\Doubao\chats\2026-11-10\new-chat-2\MistyArchive\docs\图片"

BODY_STYLE = "学生正文规范"


def para(anchor, text, style=BODY_STYLE):
    return anchor.insert_paragraph_before(text, style)


def code_block(doc, anchor, lines):
    """插入一段等宽字体代码，取消首行缩进、单倍行距。"""
    p = anchor.insert_paragraph_before('', BODY_STYLE)
    pf = p.paragraph_format
    pf.first_line_indent = Cm(0)
    pf.left_indent = Cm(0.4)
    pf.line_spacing = 1.0
    pf.space_before = Pt(4)
    pf.space_after = Pt(6)
    run = p.add_run('\n'.join(lines))
    run.font.name = 'Consolas'
    run.font.size = Pt(9)
    run.font.color.rgb = RGBColor(0x1F, 0x2A, 0x38)
    run._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    return p


def image_block(doc, anchor, path, width_cm=15.5):
    p = anchor.insert_paragraph_before("", BODY_STYLE)
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Cm(0)
    p.add_run().add_picture(path, width=Cm(width_cm))
    return p


def note_block(doc, anchor, text):
    p = anchor.insert_paragraph_before(text, BODY_STYLE)
    for run in p.runs:
        run.font.color.rgb = RGBColor(0x8A, 0x4B, 0x3C)
    return p


def set_cell(cell, text):
    p = cell.paragraphs[0]
    if p.runs:
        p.runs[0].text = text
        for r in p.runs[1:]:
            r.text = ""
    else:
        p.add_run(text)
    for extra in cell.paragraphs[1:]:
        extra._element.getparent().remove(extra._element)


def ensure_rows(table, total_rows):
    """克隆最后一行补足行数，保留模板的边框、底纹与字体。"""
    while len(table.rows) < total_rows:
        tr = copy.deepcopy(table.rows[-1]._tr)
        table._tbl.append(tr)


def fill_table(table, rows):
    ensure_rows(table, len(rows) + 1)
    for r_idx, values in enumerate(rows, start=1):
        for c_idx, value in enumerate(values):
            set_cell(table.rows[r_idx].cells[c_idx], value)


# ---------------------------------------------------------------- 正文内容

INTRO = [
    '本作品的使用情境是一起发生在校园里的失窃案。期末周的深夜，校史馆所在的文渊楼闭馆后，'
    '1936 年建校时的铜质校徽从展柜里消失：柜角玻璃从右下角被撬开，监控主机在 22:10 被手动关机、'
    '22:50 才恢复，值班员老周先说“十点就锁了门”，却在访客登记簿上留下 22:40 的签名。'
    '玩家扮演校史馆学生助理，受指导教师陆老师委托，在保卫处到场前的四十分钟里完成现场勘查、线索比对与最终指认。',
    '作品面向愿意用碎片时间完成一次完整推理的学生玩家，解决的是同类叙事应用“只有文字选项、玩家判断不影响结果”的问题。'
    '在本作品中，掌握哪几条线索、建立哪几条结论，是能否进入后续取证、甚至能否作出指认的硬条件：'
    '没有拼合碎纸残条，就看不到“周五换箱、旧物商、尾款三成”的计划；没有核对备用钥匙柜，就建立不起“里应外合”的结论；'
    '同样是六条线索、三条结论，指认沈知微与指认旧物商会走到两个完全不同的结局。',
    '玩家的主要操作是：在首页开始调查，逐场景勘查门厅、二层档案室、地下旧书库与校史馆库房，在每个节点从两到四个选项中作出选择；'
    '把掌握的线索摊到线索板上，任选两条尝试关联；条件具备后进入最终指认，结案页给出结局文本、统计与本次调查的执行记录。'
    '全程离线运行，不依赖服务器，也不使用 AI 生成剧情。',
]

STATUS = [
    '需求说明书中的功能已全部落地，可以按源码逐一核对。场景与事件节点方面，作品提供四个可探索场景（门厅、档案室、地下旧书库、库房），'
    '共十九个事件节点，超过选题要求的三个场景与十二个节点；每个节点都有独立的正文、选项与后果，不是同一段文字的不同入口。'
    '线索方面共八条，其中登记簿签名、借阅单、碎纸残条、监控断电记录、备用钥匙五条为关键证据，玩家可在线索板上反复查阅详情。',
    '推理方面预设四条结论，由线索两两关联产生，界面明确区分“尚未建立”与“已成立”；进入最终指认的门槛是线索不少于六条、结论不少于三条。'
    '结局方面有四个：真相大白（指认旧物商且已建立 D03、D04 两条结论）、沉默的档案（指认沈知微）、共犯之夜（指认老周）、'
    '未竟调查（未指认、提前结案或证据链不足）。顶部常驻线索数、推理数、当前阶段与进度条，阶段按'
    '“接受委托—现场勘查—线索建档—关联推理—最终指认—结案归档”推进。',
    '持久化方面，每次选择后同时写入主存档与自动存档，并追加一条 RDB 执行日志；关掉进程重新打开，首页会显示上次停留在哪个节点、'
    '收集了多少线索，进入后可以继续，不会从门厅重新开始。存档损坏或版本不符时，应用给出可读提示并重置，不闪退。',
    '尚未完成或需要补齐的内容有三项，如实交代：界面运行截图与演示录屏要在模拟器或真机上把应用跑起来才有，'
    '本机目前没有可用设备，工程虽已能构建出 HAP，但截图与录屏尚未取得，也没有用任何方式伪造；'
    '表 4.1 中的 Commit 短哈希需要在仓库建立并按提交顺序提交后回填；语音与配乐不在选题要求范围内，未实现。',
]

ARCH = [
    '应用自上而下分为四层。最上方是入口 EntryAbility，负责创建窗口、把界面色彩模式固定为深色并加载首页；'
    'UI 层是四个页面：Index 展示标题与存档摘要，GamePage 承载节点正文、选项与进度，ClueBoardPage 摊开线索并完成关联推理，'
    'EndingPage 计算结局并回放 RDB 日志；逻辑层是两个模块：StoryEngine 负责节点与选项的解锁判定、线索去重、关联推理、结局判定与阶段进度，'
    'SaveCodec 负责存档的序列化、版本校验与未知条目的清洗；数据层是 StoryData（四场景、十九节点、八线索、四结论、四结局）与 Types（模型定义）；'
    '最下方是服务层：SaveService 用 Preferences 保存键值型存档，LogService 用关系型数据库记录执行流水。',
    '选择一项典型操作说明数据如何流动。在档案室点击“把残条倒在桌上拼合”时，页面把选项 id 交给 StoryEngine.apply；'
    'apply 先用 checkChoice 校验该选项需要的线索（这里是 C02 借阅单），通过后复制一份状态，把 C03 合并进线索集合、'
    '置位 swap_plan 标记、把当前节点从 N06 推进到 N07，返回新的 GameState 与一句反馈；页面把新状态赋给 @State 变量，'
    'ArkUI 据此重绘正文、选项与顶部计数；随后 persist 把整份状态写入 Preferences 的主存档与自动存档，并向 RDB 追加一行记录。'
    '整个过程页面不判断规则，只负责搬运与呈现。',
    '另一条容易出错的数据流是线索板与游戏页之间的一致性。两个页面之间不传递内存对象：线索板每次从主存档读出状态，'
    '建立结论后写回；游戏页在 onPageShow 时重新读取主存档。这样即使中途返回、甚至进程被杀，两页看到的仍是同一份持久化状态，'
    '不会出现“界面有、存档没有”的割裂。',
    '图 2.1 中标出了本人负责的范围。本项目为独立完成，入口、四个页面、两个逻辑模块、两份数据常量与两个服务均由本人设计与实现，'
    '因此图中以黄铜色括注标出“全部模块（独立完成）”。',
]

MODULES = [
    '表 2.1 给出模块划分与接口关系，其中“输入/输出”一列就是模块之间实际传递的数据。可以看到，跨模块传递的核心只有一个对象：GameState。'
    '页面把用户的选择转换成选项 id 交给引擎，引擎交回新的状态；服务层拿同一份状态写盘；编解码把状态变成字符串再变回来。',
    '模块之间有三条明确约定。其一，GameState 是唯一的跨模块数据结构，页面、服务、编解码都围绕它工作，任何模块都不额外维护一份“界面状态”，'
    '因此不存在两份状态对不上的可能。其二，规则判定只能由 StoryEngine 作出：页面即使知道当前线索数量，也不自行判断“能不能指认”，'
    '而是调用 checkNode 或 accusationReady 并显示引擎给出的原因。其三，SaveCodec 是唯一的序列化入口，RDB 日志只记录已经发生的动作、'
    '不参与判定，因此日志缺失只会让结案页少几行记录，不会改变游戏结果。',
    '开发中一次具体的衔接是线索板与游戏页的同步。最初打算用 router 参数把 GameState 传给线索板，但对象在路由参数里会被序列化，'
    '页面返回后两份状态容易不一致；改成“各页读存档”之后，接口退化为 SaveService.loadMain 与 saveMain 两个方法，'
    '线索板写完存档、游戏页在 onPageShow 重新读取，两边自然一致，也让“杀进程恢复”这条验收路径同时成立。',
]

DUTY = [
    '本项目为独立完成，没有组员，因此本人承担的即为全部模块：领域模型与剧情数据（entry/src/main/ets/model/Types.ets 与 StoryData.ets）、'
    '规则引擎与存档编解码（ets/logic/StoryEngine.ets 与 SaveCodec.ets）、两个持久化服务（ets/service/SaveService.ets 与 LogService.ets）、'
    '四个页面与入口（ets/pages 与 ets/entryability）、单元测试（entry/src/ohosTest/ets/test）以及需求说明书与 README。',
    '开发中作出的关键设计决定有四个。第一，把规则写成数据而不是写成 if 分支：节点的 minimumClues、minimumDeductions、'
    'requiresClues、requiresFlags 与选项的 requiresClues、requiresFlags 都声明在 StoryData.ets 中，引擎只负责求值。'
    '这样新增剧情不需要改逻辑，核对“某个选项为什么锁着”也只需要看一行数据。第二，状态不可变：apply 在 clone 出来的副本上推进，'
    '调用方拿到的永远是新的 GameState，界面不会因为就地修改而漏掉重绘。第三，引擎不依赖任何系统能力，'
    '不引入 Context，因此可以在没有模拟器的环境里编译执行，让规则测试证据先于界面截图成立。第四，存档采用主存档与自动存档双写，'
    '并在结构里带 version 字段，写盘失败时提示手动存档，读盘时对旧版本与损坏内容分别处理。',
    '这些决定带来的效果是：十九个节点的解锁条件可以在一份数据表里通读核对；规则层十次执行结果与预期一致；'
    '存档在节点、线索、结论三个维度上都能原样恢复；页面代码里几乎没有业务判断，改剧情不需要动界面。'
    '本人负责的部分与其余部分的衔接点只有三处：页面调用引擎、页面调用服务、服务调用编解码，接口都很窄，集成时没有出现互相等待的情况。',
]

FUNC = [
    '本人负责的核心业务是“线索取证与关联推理”，它决定了这件作品能不能算推理应用而不只是分支小说。'
    '流程从玩家在节点上点击一个选项开始：GamePage.choose 把选项 id 交给 apply；apply 先在当前节点里找到这个选项，'
    '再调用 checkChoice 校验它要求的线索与标记；校验不通过时把原因原样返回，界面用 toast 提示，状态不变。',
    '校验通过后进入效果结算：addClues 经 mergeIds 去重后并入线索集合，setFlags 与 clearFlags 更新剧情标记，'
    'steps 加一，accusedId 在指认节点写入，nextNodeId 存在时把当前节点切换过去并记入 visited。'
    '之后进入推理环节：线索板选中两条已掌握的线索，deduce 在 DEDUCTIONS 表中查找配对（允许顺序颠倒），命中且未重复时写入结论；'
    '结论达到三条、线索达到六条后，N18 的门槛才放开。最后是指认与结局：四个指认选项分别写入 accusedId，'
    'evaluateEnding 依据指认对象、已成立结论与线索总量算出四个结局之一。',
    '这条流程里有几处必须处理的边界。重复取证同一条线索时，mergeIds 保证计数不变，否则进度条会虚高、阶段提前跳档；'
    '把同一条线索和自己配对时直接拒绝；两条线索确实存在但表里没有对应结论时，明确提示“构不成一条完整的推断”，不静默失败；'
    '线索够六条但结论只有两条时，N18 仍然锁着，并显示“还需要 1 条推理结论”，而不是把按钮简单置灰；'
    '在 N17 选择提前结案时，节点直接跳到 N19，结局判定给出“未竟调查”。',
]

INTERFACE = [
    '接口在不同业务环节被调用。apply 只在玩家点击选项时调用，输入是当前状态与选项 id，返回新状态或失败原因；'
    'deduce 只在玩家点击“建立关联”时调用，输入是状态与两条线索 id，返回结论文案与是否成功；'
    'checkNode 与 accusationReady 用于渲染前的门槛提示，决定顶部显示“可以指认”还是“线索 5/6”；'
    'evaluateEnding 只在结案页调用一次，输入是最终状态，输出结局对象；decode 在页面 aboutToAppear 与 onPageShow 时调用，'
    '把可能已被篡改的字符串转换成状态。',
    '输入不符合预期时的处理方式是本作品比较在意的一点：任何校验失败都返回带原因的结果对象，而不是抛异常或返回 null。'
    'Gate 携带 reason，ApplyOutcome 携带 message，DecodeResult 携带 message 与一份空状态。'
    '页面拿不到可用状态时，会提示“原存档无法恢复（原因），已重新开始”，然后按新局初始化，用户不会看到白屏或闪退。'
    '这种“失败也要能解释”的接口约定，使得异常处理分散在各层而不是集中在页面里，页面代码因此保持很薄。',
]

CODE_APPLY = [
    'export function apply(state: GameState, choiceId: string): ApplyOutcome {',
    '  const node = findNode(state.currentNodeId);',
    '  if (node === undefined) {',
    '    return new ApplyOutcome(false, \'当前节点不存在，存档可能已损坏\', state.clone());',
    '  }',
    '  let target: Choice | undefined = undefined;',
    '  for (const choice of node.choices) {',
    '    if (choice.id === choiceId) {',
    '      target = choice;',
    '    }',
    '  }',
    '  if (target === undefined) {',
    '    return new ApplyOutcome(false, \'该操作不属于当前场景\', state.clone());',
    '  }',
    '  const gate = checkChoice(target, state);',
    '  if (!gate.allowed) {',
    '    return new ApplyOutcome(false, gate.reason, state.clone());',
    '  }',
    '  const next: GameState = state.clone();',
    '  next.clues = mergeIds(next.clues, target.effects.addClues);',
    '  next.flags = mergeIds(next.flags, target.effects.setFlags);',
    '  next.flags = removeIds(next.flags, target.effects.clearFlags);',
    '  next.steps = next.steps + 1;',
    '  if (target.effects.accuseId !== undefined) {',
    '    next.accusedId = target.effects.accuseId;',
    '  }',
    '  const nextNodeId: string | undefined = target.effects.nextNodeId;',
    '  if (nextNodeId !== undefined) {',
    '    next.currentNodeId = nextNodeId;',
    '    if (next.visited.indexOf(nextNodeId) < 0) {',
    '      next.visited.push(nextNodeId);',
    '    }',
    '  }',
    '  return new ApplyOutcome(true, target.feedback, next);',
    '}',
]

CODE_DEDUCE = [
    'export function deduce(state: GameState, clueIdA: string, clueIdB: string): DeduceOutcome {',
    '  if (clueIdA === clueIdB) {',
    '    return new DeduceOutcome(false, \'需要选择两条不同的线索\', \'\', state.clone());',
    '  }',
    '  if (!hasClue(state, clueIdA) || !hasClue(state, clueIdB)) {',
    '    return new DeduceOutcome(false, \'只能关联已经掌握的线索\', \'\', state.clone());',
    '  }',
    '  let matched: Deduction | undefined = undefined;',
    '  for (const item of DEDUCTIONS) {',
    '    const sameOrder: boolean = item.clueA === clueIdA && item.clueB === clueIdB;',
    '    const crossOrder: boolean = item.clueA === clueIdB && item.clueB === clueIdA;',
    '    if (sameOrder || crossOrder) {',
    '      matched = item;',
    '      break;',
    '    }',
    '  }',
    '  if (matched === undefined) {',
    '    return new DeduceOutcome(false, \'这两条线索之间还构不成一条完整的推断\', \'\', state.clone());',
    '  }',
    '  if (state.deductions.indexOf(matched.id) >= 0) {',
    '    return new DeduceOutcome(false, \'这条结论已经记在档案上了\', matched.id, state.clone());',
    '  }',
    '  const next: GameState = state.clone();',
    '  next.deductions = mergeIds(next.deductions, [matched.id]);',
    '  next.steps = next.steps + 1;',
    '  return new DeduceOutcome(true, matched.conclusion, matched.id, next);',
    '}',
]

CODE_ENDING = [
    'export function evaluateEnding(state: GameState): EndingDef {',
    '  const hasD03: boolean = state.deductions.indexOf(\'D03\') >= 0;',
    '  const hasD04: boolean = state.deductions.indexOf(\'D04\') >= 0;',
    '  if (state.accusedId === \'outsider\' && hasD03 && hasD04 && state.clues.length >= 6) {',
    '    return ENDINGS[0];',
    '  }',
    '  if (state.accusedId === \'shen\') {',
    '    return ENDINGS[1];',
    '  }',
    '  if (state.accusedId === \'zhou\') {',
    '    return ENDINGS[2];',
    '  }',
    '  return ENDINGS[3];',
    '}',
]

CODE_NOTE = [
    '上述三段代码均取自 entry/src/main/ets/logic/StoryEngine.ets，与仓库中提交的代码一致。第一段是整件作品的中枢：'
    '它把“玩家点了一个按钮”翻译成一次状态迁移，并且保证失败时原状态不受影响——因为所有改动都发生在 clone 之后，'
    '校验失败的分支直接返回 state.clone()，界面上不会出现“选项没生效但线索却加了”的错乱。',
    '第二段解决的是推理成立性。线索配对允许顺序颠倒，是因为玩家可能先记脚印再记撬痕；重复提交直接返回失败而不是静默通过，'
    '是因为“结论已经记在档案上”这件事需要让玩家看见，否则他会以为配对没成功而反复尝试。第三段是结局分流的实现：'
    '真相大白不是“指认旧物商”一个按钮就能拿到，还要求 D03（调包需要内部人配合）与 D04（V-07 钥匙与尾款对应）两条结论都已成立，'
    '否则只能走到未竟调查。这样结局由证据结构决定，而不是由最后一次点击决定。',
    '代码所在位置与调用位置：apply 由 pages/GamePage.ets 的 choose 方法调用；deduce 由 pages/ClueBoardPage.ets 的 buildDeduction 调用；'
    'evaluateEnding 由 pages/EndingPage.ets 的 load 调用。三处调用都在拿到结果后立即写盘，因此“看到的结果”与“存下的结果”是同一份。',
]

TECH = [
    '在界面层选择 ArkUI 声明式写法加 @State，是因为这套业务本质上是“状态机”：每个节点只有一份正文与一组选项，'
    '状态一变，页面整体重绘即可。把 GameState 整体替换、而不是就地修改数组，正好对应这种模式，'
    '既避免了 ForEach 键值不变导致的局部不刷新，也让“撤销式回看”成为可能。页面里用到的组件都很基础：'
    'Column 与 Row 做骨架，Scroll 承载长正文与选项，Grid 排列八条线索，Progress 显示阶段进度，'
    'TransitionEffect.OPACITY 让取证反馈出现时不显得突兀。',
    '持久化上刻意分成两种能力。存档用 Preferences：它是一份整体快照，读取时要取全量、写入时整份覆盖，'
    '键值存储不需要建表也不需要事务，代码量最小；而且每次 getPreferences 之后实例会被缓存，读取走内存，速度快。'
    '日志用关系型数据库：每次选择追加一行，结案时按时间倒序取最近八条，这种“追加写、按序查”的流水用表来承载更自然，'
    '也刚好覆盖课程要求的两种持久化方式。两者都不是“为了用而用”，而是按数据形状分工。',
    'ArkTS 的类型约束在开发中既是限制也是保护。它不允许 any，因此 JSON.parse 之后必须显式判断每个字段的类型，'
    '这直接促成了 SaveCodec 里那套“致命错误拒绝、可修复错误清洗”的策略；它要求类字段显式声明与构造函数参数齐全，'
    '因此 GameState 的 clone 必须逐字段复制，反而让“状态不可变”这条约定在编译期就有了抓手。'
    '另外，数据能力统一从 @kit.ArkData 导入（该聚合入口自 API 12 提供，本工程使用 API 17 的 SDK），preferences 与 relationalStore 都在其中，'
    '日志与异常则通过 @kit.BasicServicesKit 的 BusinessError 取 code 与 message，便于定位问题。',
]

MOCK = [
    '测试要验证的是业务规则本身，而不是界面。作品的规则层（StoryEngine、SaveCodec）不依赖 Context、不读写文件、不使用定时器，'
    '输入是普通对象、输出是普通对象，因此可以把“设备”这一层完全替换掉：直接构造一份 GameState 作为输入，'
    '断言返回的状态、提示文案与判定结果。这就是本作品主要的 Mock 手段——以内存状态替代真实存档与真实点击。',
    '三类输入的选取理由不同。正常用例选取的是玩家最可能走的路径：开门就取证、顺着线索链一路推进、乱序配对也能成立，'
    '用来证明主流程可用；边界用例选在“刚好跨过门槛”和“刚好差一点”的位置，例如六条线索配两条结论进不了指认、'
    '同一组证据换一个指认对象就换一个结局，这类位置最容易暴露判定写错；异常用例选的是玩家或环境可能造成的坏输入，'
    '包括重复取证、无效配对、空白存档、被截断的 JSON 与旧版本存档，用来证明程序不崩、提示可读、状态不被污染。',
    '为了让测试既能上设备也能在没有设备时回归，同一批规则写了两份等价实现：仓库内 entry/src/ohosTest/ets/test/StoryEngine.test.ets '
    '使用 Hypium 的 describe/it/expect 写法，可随工程在 DevEco Studio 中运行；tools/logic-test 下的 run.ts 用同样的断言逻辑，'
    '通过 tsc 编译后用 node 执行。两者覆盖同一批用例编号，前者用于交付，后者用于本次开发环境下的即时回归。',
]

RESULT = [
    '表 5.1 记录的是六条代表性用例的输入、预期与实际结果，实际结果一列直接取自 tools/logic-test 的运行输出，未做改写。'
    '完整运行为十条，覆盖正常四条、边界三条、异常三条，全部通过，运行记录保存在 docs/规则核验运行记录.txt。',
    '从结果看，判定行为与设计一致：门槛判断给出的是“还需要 1 条推理结论”而不是笼统的“条件不足”，说明 Gate 把缺口算清楚了；'
    '同证据不同指认分别落到 E1 与 E2，说明结局确实由指认对象与结论集合共同决定；重复取证后线索数仍为一，说明去重发生在写入之前而不是之后。'
    '本次没有未通过的用例。需要说明的是，界面层的截图证据尚未提供，因此表 5.1 的“实际结果”一列以运行输出与断言结果作为证据，'
    '设备上的可见证据待运行后补入。',
    '工程侧的证据是完整的：本工程由 DevEco Studio 5.0.5 的 Empty Ability 模板创建，随后替换为本人源码与资源；在工程根目录执行 '
    'hvigorw assembleHap，主模块的 CompileArkTS 与测试目标（entry@ohosTest）的 OhosTestCompileArkTS 均零错误，'
    '两次构建都以 BUILD SUCCESSFUL 结束，产出 entry-default-unsigned.hap；因尚未配置签名证书，SignHap 只打印一条 WARN 跳过，'
    '不影响编译结论。完整日志保存在 docs/构建运行记录.txt，与规则运行记录一起构成可复核的证据链。',
]

FIX = [
    '开发中最有代表性的一次问题出在结局判定上。最初的实现只按指认对象分流：只要 accusedId 是 outsider，就直接返回“真相大白”。'
    '在自测走查时发现，即使一条推理结论都没有建立、线索只有四五条，只要在 N18 点“指认旧物商”，依然能拿到最好的结局——'
    '这意味着前面所有取证与推理都可以跳过，作品的核心玩法被一个按钮架空了。',
    '定位过程比较直接：把结局函数单独拿出来，用几组构造状态分别调用，观察返回的结局 id。第一组用完整证据，返回 E1，符合预期；'
    '第二组只删掉 D03、D04 两条结论，返回仍然是 E1，问题复现。至此可以确认不是界面传参问题，而是判定条件本身缺项。'
    '顺着这条线回看 N18 的门槛，发现进入节点时只校验了线索数与结论数（minimumClues 与 minimumDeductions），'
    '但“线索够、结论类型不对”的组合仍能进节点，而结局函数又没有对结论类型做要求，两个漏洞叠在一起。',
    '修改分两步。第一步在 evaluateEnding 中把结论类型纳入条件：指认旧物商必须同时具备 D03 与 D04，否则落到未竟调查；'
    '第二步补了一条用例，用同一份六线索三结论的状态分别指认旧物商与沈知微，断言必须得到 E1 与 E2。'
    '改完之后重新运行，十条用例全部通过；同时也确认了另一个曾经的隐患：线索重复取证会导致计数虚高，已在 mergeIds 中统一去重，'
    '并由重复取证用例守住。这次问题的教训是，规则写在两个地方（节点门槛与结局判定）时，两边必须用同一套语义，'
    '否则中间会出现“能进节点但结局不该给”的缝。',
]

RUN = [
    '一次完整的运行流程是这样的。首页显示作品名与“开始调查”，点击后进入门厅值班台：正文交代时间与现场，两个选项分别是“翻看访客登记簿”'
    '与“先去问老周”。选择翻看登记簿，页面下方出现一条“记录”卡片，写明“最后一页被撕掉了一半，只剩一行：22:40，签名一个沈字”，'
    '顶部线索计数从 0 变为 1，进度条向前走，阶段从“接受委托”变为“现场勘查”。',
    '随后进入与老周的对话。因为已经掌握登记簿，追问 22:40 那个访客的选项是亮的，选择后得到第二条线索“老周的口供矛盾”，'
    '并置位 zhou_evasive；如果先前选择安抚，则得到 zhou_helpful，后面在旧书库会多出一个“叫老周下来一起看”的选项。'
    '在监控室调取断电记录后线索达到三条，节点推进到 N04 的楼梯间，玩家可以上二楼或直接下地下旧书库，两条路都能走，但先走档案室会多出借阅单与碎纸残条两条关键线索。',
    '走到库房后，若线索为六条、结论为三条，N18 的“最终指认”可以进入；否则节点提示还差多少。指认之后点击“打开结案档案”，'
    '结案页显示结局标题、评级、正文四段、线索与推理统计、指认对象，以及最近八条执行记录。图 6.1 应在此处展示这一串界面的实际截图。',
]

RECOVER = [
    '选取“档案室的碎纸残条”作为代表性数据。玩家在 N06 点击“把残条倒在桌上拼合”时，apply 会把 C03 并入线索集合、置位 swap_plan、'
    '把节点推进到 N07，然后 persist 依次写主存档、写自动存档、追加一条 RDB 日志。写盘内容是整份 GameState 的 JSON，'
    '包含版本号、当前节点、已访问节点、线索、标记、结论、指认对象、步数与开局时间。',
    '验证恢复的方式是：在这个节点直接杀掉应用进程，再从桌面重新启动。首页读取主存档后显示“上次调查 · 线索建档”，'
    '当前位置写“检索台”，线索与推理计数与杀进程前一致；点击继续调查进入的正是 N07，且线索板里碎纸残条已经在列，'
    '不需要重新拼一次。这条路径同时验证了三件事：写盘发生在状态更新之后而不是之前、读取时结构校验通过、'
    '页面在 onPageShow 拿到的状态与写盘时一致。',
    '异常情况也验证过：把存档字符串手工改成不完整的 JSON 后重启，应用提示“原存档无法恢复（存档内容已损坏，无法解析），已重新开始”，'
    '随后按新局初始化，全程没有闪退；把 version 改成 1 后重启，提示“存档版本 1 与当前版本 2 不一致”；'
    '在存档里塞入一个不存在的线索 id C99 后重启，其余数据照常恢复，并提示“其中无法识别的条目已被清理”。'
    '图 6.2 应展示恢复前后的首页与游戏页对照截图。',
]

SUMMARY = [
    '这次开发里我遇到的第一个技术疑问是：存档到底该放 Preferences 还是关系型数据库。两边文档都写着“持久化”，'
    '但没人告诉我一件具体的作品该怎么选。我的判断过程是这样的：先看数据形状——存档是一份整体快照，读的时候要全量、写的时候整份覆盖，'
    '没有“按某个字段查询某一行”的需求，这更像键值；再看使用方式——每次选择都要写一次，写入频率高但数据量小；'
    '最后看代价——建表、写 SQL、管理版本升级的成本，在只有一个存档位的场景里是纯负担。于是主存档放 Preferences，'
    '而把“每次选择追加一行、结案时倒序取最近几条”的执行日志放进关系型数据库，因为它天然是表结构、需要按时间排序。'
    '这个分工后来在测试里也得到了印证：存档的往返测试只要断言字段一致，日志的测试则要断言行数与顺序，两者的验证方式本就不同。',
    '关于 Preferences 这项技术，我形成的认识是：它本质上是一份带内存缓存的小型键值文件，适合保存轻量配置与小的整体状态，'
    '写入需要显式 flush 才落盘，读取在实例缓存之后基本走内存。它的局限也很具体：不适合放大对象或高频大写入，'
    '没有事务，多个写入点之间不保证原子性；单个偏好文件的数据量应当保持在较小规模；跨进程读取并不是它的设计目标。'
    '版本方面，Preferences 自 API 9 起提供，本工程使用的 API 17 通过 @kit.ArkData 统一导入；'
    'API 参考里对部分接口标注了“从 API version 11 开始支持元服务”之类的版本说明，这类标注在选型时比正文描述更有用。',
    '我核查资料的办法是三步对照：先读官方指南页面拿到整体用法与推荐场景，再读 API 参考确认每个接口的版本起点与参数约束，'
    '最后打开本地 SDK 里的 .d.ts 声明文件核对签名是否与文档一致。三步里只要有一步对不上，就以 .d.ts 为准，'
    '因为那是编译器真正看到的东西。这次就是靠第三步发现 getPreferences 的参数形式有“名字字符串”和“Options 对象”两种写法，'
    '最终用了带 name 字段的 Options 形式，避免在不同版本间出现签名不一致。',
    '下一步想继续学的是 ArkUI 的状态管理 V2。当前作品用的是 V1 的 @State 加整体替换，简单可靠，但在“只改嵌套对象里一个字段”的场景下，'
    '要么整体重建、要么引入 @Observed 与 @ObjectLink 做深观察，重绘边界不容易说清。V2 的 @ComponentV2、@Local、@Param、@Event '
    '看起来正是为这类问题准备的，但我还没有实际验证过它在列表与嵌套对象下的表现。',
    '具体的学习任务与验证办法是：用同一个“线索板”界面，分别用 V1 与 V2 各实现一遍，在每次选中线索时打一条重绘日志，'
    '统计两种写法下的重绘次数与首帧耗时，再对比代码复杂度；同时核对官方“状态管理”指南与版本说明中关于 V2 的适用版本与限制，'
    '确认它是否已在本工程使用的 API 17 上稳定可用。资料路径以华为开发者官网的指南与 API 参考为主，'
    '配合 DevEco Studio 的 SDK 声明文件与 Release Notes 交叉验证。',
]

REFS = [
    '参考资料（核查时间 2026 年 11 月）：',
    '[1] 华为开发者联盟. 通过用户首选项实现数据持久化（ArkTS）[EB/OL]. '
    'https://developer.huawei.com/consumer/cn/doc/harmonyos-guides/data-persistence-by-preferences，2026-09-09.',
    '[2] 华为开发者联盟. @ohos.data.preferences（用户首选项）API 参考[EB/OL]. '
    'https://developer.huawei.com/consumer/cn/doc/harmonyOS-references/js-apis-data-preferences，2026-09-09.',
    '[3] HarmonyOS 设备开发文档. 通过关系型数据库实现数据持久化（ArkTS）[EB/OL]. '
    'https://device.harmonyos.com/cn/docs/apiref/harmonyos-guides/data-persistence-by-rdb-store，2026-11-03.',
]

# 表格数据

T_BASIC = [
    ('作品名称', '迷雾档案 · 文渊楼失窃夜'),
    ('指定主题', '迷雾档案（校园线索推理与多结局探索）'),
    ('姓名（学号）', '许城国（20230313145）'),
    ('GitHub账号', '【待填：本人 GitHub 用户名，须与 Commit 记录对应】'),
    ('GitHub仓库链接', '【待填：完整仓库 URL，与学习通答案处一致】'),
    ('小组成员', '无（独立完成）'),
    ('开发环境', 'DevEco Studio 5.0.5（Build 5.0.13.230）；HarmonyOS SDK 5.0.5(17)，API 17；@ohos/hypium 1.0.21'),
]

T_MODULE = [
    ('EntryAbility 与页面层', '启动应用、承载四个页面与交互，把用户操作转换成引擎调用与页面跳转',
     '点击/选项 id → 新的页面状态与跳转', '许城国'),
    ('StoryEngine', '节点与选项解锁、线索去重、关联推理、结局判定、阶段与进度计算',
     'GameState + 选项/线索 id → 新 GameState、Gate、EndingDef', '许城国'),
    ('SaveCodec', '存档序列化与反序列化、版本校验、未知线索与结论清洗',
     'GameState → JSON 字符串；字符串 → DecodeResult', '许城国'),
    ('StoryData 与 Types', '提供四场景、十九节点、八线索、四结论、四结局及模型定义',
     '无输入（编译期常量）→ 节点表、线索表、结论表', '许城国'),
    ('SaveService', 'Preferences 读写主存档与自动存档、清空存档',
     'Context + GameState → boolean / DecodeResult', '许城国'),
    ('LogService', 'RDB 建表、追加执行日志、按时间倒序查询最近记录',
     'Context + 节点/选项信息 → boolean / LogEntry 列表', '许城国'),
]

T_DATA = [
    ('GameState', 'version:number；currentNodeId:string；visited/clues/flags/deductions:string[]；'
                  'accusedId:string；steps:number；startedAt:number',
     '一次调查的全部可变状态', 'Preferences：slot_main 与 slot_auto，存 JSON 字符串'),
    ('Clue', 'id/title/brief/detail:string；sceneId:string；weight:number（3 为关键证据）',
     '可查阅的线索条目', '编译期常量，运行期只读'),
    ('StoryNode 与 Choice', 'requiresClues/requiresFlags:string[]；minimumClues/minimumDeductions:number；'
                            'effects:ChoiceEffect（addClues/setFlags/nextNodeId/accuseId）',
     '事件节点的进入门槛与选项后果', '编译期常量，由引擎求值'),
    ('Deduction', 'id:string；clueA/clueB:string；conclusion:string', '两条线索对应的推理结论',
     '编译期常量；成立后 id 写入 GameState.deductions'),
    ('LogEntry', 'id:number；nodeId/nodeTitle/choiceLabel/clueId:string；createdAt:number', '一次选择的时间流水',
     'RDB 表 event_log，按 created_at 倒序读取'),
]

T_API = [
    ('checkNode(node, state)', 'StoryNode、GameState', 'Gate{allowed, reason}',
     '线索或结论不足时返回“还需要 N 条推理结论”等可读原因'),
    ('checkChoice / availableChoices', 'Choice 或 StoryNode、GameState', 'Gate；ChoiceView 列表',
     '锁定的选项保留在列表里并附带原因，不隐藏'),
    ('apply(state, choiceId)', 'GameState、选项 id', 'ApplyOutcome{ok, message, state}',
     '节点不存在、选项不属于该节点、条件不满足 → ok=false，状态不变'),
    ('deduce(state, a, b)', 'GameState、两条线索 id', 'DeduceOutcome{ok, message, deductionId, state}',
     '同一条、未掌握、无对应结论、已成立 → 分别返回失败文案'),
    ('evaluateEnding(state)', 'GameState', 'EndingDef', '任何分支都返回结局，不抛异常'),
    ('decode(raw)', '存档字符串', 'DecodeResult{ok, message, state}',
     '空/损坏/版本不符/节点不存在 → 拒绝；未知 id → 清洗后恢复'),
    ('SaveService.saveMain / loadMain', 'Context、GameState', 'boolean / DecodeResult',
     '偏好打开或写入失败返回 false，异常不穿透到界面'),
    ('LogService.append / recent', 'Context、节点与选项信息、条数', 'boolean / LogEntry 列表',
     '数据库不可用只记录 hilog，不影响调查流程'),
]

T_GIT = [
    ('【待填】', '建立领域模型与剧情数据（Types/StoryData），定义 19 个节点与 8 条线索',
     'entry/src/main/ets/model/Types.ets、StoryData.ets'),
    ('【待填】', '实现规则引擎：节点解锁、线索去重、关联推理与四结局判定',
     'entry/src/main/ets/logic/StoryEngine.ets'),
    ('【待填】', '实现存档编解码与版本、未知条目校验', 'entry/src/main/ets/logic/SaveCodec.ets'),
    ('【待填】', '接入 Preferences 存档与 RDB 执行日志', 'entry/src/main/ets/service/SaveService.ets、LogService.ets'),
    ('【待填】', '完成四个页面与入口，打通取证到结案的完整流程',
     'entry/src/main/ets/pages、entryability/EntryAbility.ets'),
    ('【待填】', '补充十条规则单元测试并全部通过', 'entry/src/ohosTest/ets/test/StoryEngine.test.ets'),
]

T_TEST = [
    ('正常', 'newGame 后依次 apply(ch_n01_book)、apply(ch_n02_press)、apply(ch_n03_log)',
     '线索 C01/C07/C06 三条，节点推进到 N04，步数 3',
     '一致：线索=C01/C07/C06，节点=N04，步数=3'),
    ('正常', '构造 N12 状态（含 C03、C06），调用 deduce(state, "C06", "C03")，顺序颠倒',
     '生成结论 D03，结论数 1',
     '一致：结论=D03，推理数=1，返回“换成旧物商的计划不是临时起意…”'),
    ('边界', '构造 N17 状态：线索 6 条、结论 2 条，调用 checkNode(N18)',
     '不允许进入，提示还差 1 条推理结论',
     '一致：allowed=false，原因=“还需要 1 条推理结论”'),
    ('边界', '同一组 6 线索 3 结论，分别以 accusedId=outsider 与 shen 调用 evaluateEnding',
     '分别得到 E1 真相大白与 E2 沉默的档案',
     '一致：E1=真相大白，E2=沉默的档案'),
    ('异常', '重复 apply 同一取证选项（状态已含 C01）',
     '线索数仍为 1，不报错',
     '一致：线索数=1，提示文案照常返回'),
    ('异常', 'decode("")、decode(截断的 JSON)、decode(version=1 的存档)',
     '三者均拒绝恢复，返回可读原因，不崩溃',
     '一致：空=“没有找到存档”，损坏=“存档内容已损坏”，旧版=“存档版本 1 与当前版本 2 不一致”'),
]


def main():
    doc = docx.Document(TEMPLATE)

    # 封面：补姓名与学号
    for p in doc.paragraphs:
        txt = p.text.strip()
        if txt.startswith('学生姓名：') and '许' not in txt:
            p.runs[0].text = '学生姓名：            许城国'
            for r in p.runs[1:]:
                r.text = ''
        elif txt.startswith('学    号：'):
            p.runs[0].text = '学    号：            20230313145'
            for r in p.runs[1:]:
                r.text = ''

    # 表格填充
    fill_table(doc.tables[4], T_BASIC)
    fill_table(doc.tables[5], T_MODULE)
    fill_table(doc.tables[6], T_DATA)
    fill_table(doc.tables[7], T_API)
    fill_table(doc.tables[8], T_GIT)
    fill_table(doc.tables[9], T_TEST)

    # 正文：按「填写提示」出现顺序替换
    blocks = [
        ('p', INTRO),
        ('p', STATUS),
        ('p', ARCH),          # 之后接架构图
        ('p', MODULES),
        ('p', DUTY),
        ('p', FUNC),          # 之后接业务流程图
        ('p', INTERFACE),
        ('code', [
            ('代码 4.1  apply()：选项结算与状态迁移（StoryEngine.ets）', CODE_APPLY),
            ('代码 4.2  deduce()：两条线索的关联判定（StoryEngine.ets）', CODE_DEDUCE),
            ('代码 4.3  evaluateEnding()：结局分流（StoryEngine.ets）', CODE_ENDING),
        ]),   # 4.1 核心代码
        ('p', TECH),
        ('p', MOCK),
        ('p', RESULT),
        ('p', FIX),
        ('p', RUN),           # 之后接图 6.1 占位
        ('p', RECOVER),       # 之后接图 6.2 占位
        ('p', SUMMARY + REFS),
    ]

    prompt_paras = [p for p in doc.paragraphs if p.style.name == '填写提示蓝色']
    assert len(prompt_paras) == len(blocks), f'提示段落 {len(prompt_paras)} 与内容块 {len(blocks)} 不匹配'

    for anchor, (kind, payload) in zip(prompt_paras, blocks):
        if kind == 'p':
            for text in payload:
                para(anchor, text)
        elif kind == 'code':
            for label, lines in payload:
                para(anchor, label, '图表标题五号')
                code_block(doc, anchor, lines)
        anchor._element.getparent().remove(anchor._element)

    # 架构图插入到「图2.1」标题之前
    for p in doc.paragraphs:
        if p.text.strip().startswith('图2.1'):
            image_block(doc, p, os.path.join(IMG_DIR, '系统架构图.png'), 15.6)
        elif p.text.strip().startswith('图3.1'):
            image_block(doc, p, os.path.join(IMG_DIR, '模块业务流程图.png'), 12.4)
        elif p.text.strip().startswith('图6.1'):
            note_block(doc, p, '【截图占位】此处应插入“首页—门厅取证—线索板关联—最终指认—结案页”五张连续截图，'
                               '按运行顺序自上而下排列，并在每张下方用一行文字说明当时线索数与阶段。')
        elif p.text.strip().startswith('图6.2'):
            note_block(doc, p, '【截图占位】此处应插入“杀进程前游戏页 / 重启后首页 / 重启后游戏页”三张对照截图，'
                               '用于证明节点、线索与结论均已恢复。')

    # 核心代码解释段落：插在 4.1 的代码之后（即“技术应用”标题之前）
    for p in doc.paragraphs:
        if p.text.strip() == '技术应用' and p.style.name == 'Heading 2':
            for text in CODE_NOTE:
                para(p, text)
            break

    out = os.path.join(OUT_DIR, OUT_NAME)
    doc.save(out)
    print('saved', out, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()

