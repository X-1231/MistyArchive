"use strict";
/**
 * 剧情数据：场景 / 线索 / 事件节点 / 推理结论 / 结局。
 *
 * 所有业务规则由数据驱动：节点是否可进入、选项是否解锁，全部由
 * requiresClues、requiresFlags、minimumClues 等字段声明，
 * 引擎只负责求值，因此增删剧情不需要改动逻辑代码。
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.accuseLabel = exports.NODES = exports.ENDINGS = exports.DEDUCTIONS = exports.CLUES = exports.SCENES = void 0;
const Types_1 = require("./Types");
/** 四个可探索场景 */
exports.SCENES = [
    {
        id: 'S1',
        name: '一层门厅',
        subtitle: '22:52 · 自动门已经落锁',
        tint: '#1F2A38'
    },
    {
        id: 'S2',
        name: '二层档案室',
        subtitle: '23:06 · 借阅柜与碎纸机',
        tint: '#232B33'
    },
    {
        id: 'S3',
        name: '地下旧书库',
        subtitle: '23:18 · 消防通道尽头',
        tint: '#20222A'
    },
    {
        id: 'S4',
        name: '校史馆库房',
        subtitle: '23:31 · 展柜与备用钥匙柜',
        tint: '#1B2430'
    }
];
/** 八条可查阅线索 */
exports.CLUES = [
    {
        id: 'C01',
        title: '登记簿上的签名',
        brief: '22:40 有人签下“沈”，字迹收敛而急',
        detail: '访客登记簿最后一页被撕掉了一半，只剩 22:40 那一行。签名是一个“沈”字，起笔很重、收笔很快，' +
            '和借阅单上的字迹是同一个人。门禁系统 22:00 之后没有任何刷卡记录，也就是说，这个人是被里面的人放进来的。',
        sceneId: 'S1',
        weight: 3
    },
    {
        id: 'C02',
        title: 'C-1936 借阅单',
        brief: '申请人是沈知微，批准人一栏空着',
        detail: '借阅单编号 A-2271，藏品号 C-1936，正是失踪的 1936 年铜质校徽。申请人沈知微，历史系研究生，' +
            '事由写“材质比对”。批准人一栏空白，馆员签名处却有一道后来补上的横线——这张单子是先取件、后补手续。',
        sceneId: 'S2',
        weight: 3
    },
    {
        id: 'C03',
        title: '碎纸机残条',
        brief: '“周五换箱”“旧物商”“尾款三成”',
        detail: '在碎纸机集屑盒里拼出三截残条：“周五换箱”“旧物商”“尾款三成”。纸张是校史馆专用的防潮档案纸，' +
            '这种纸只有库房和档案室两处领用。碎纸时间是今晚 22:5X 前后——有人在你到达之前处理过这批纸。',
        sceneId: 'S2',
        weight: 3
    },
    {
        id: 'C04',
        title: '消防通道撬痕',
        brief: '门锁从内侧撬开，金属屑还是新的',
        detail: '地下旧书库通往围墙外的消防通道，门锁锁舌上有新鲜的撬痕，方向是从内侧往外。' +
            '地上散着还没被踩散的金属屑，说明撬动发生在半小时以内。这条通道的钥匙只有两把：值班室一把，库房一把。',
        sceneId: 'S3',
        weight: 2
    },
    {
        id: 'C05',
        title: '42 码布鞋脚印',
        brief: '鞋底纹样是校史馆库房专用布鞋',
        detail: '旧书箱之间留下三枚完整脚印，42 码，鞋底有“文渊楼库房”字样的压纹。这类布鞋只发给库房整理组，' +
            '共七双，编号登记在册。脚印方向朝向消防通道，间距均匀，走的人不慌。',
        sceneId: 'S3',
        weight: 3
    },
    {
        id: 'C06',
        title: '监控断电记录',
        brief: '22:10 手动关机，不是跳闸',
        detail: '主机日志显示 22:10 有一次正常的软关机指令，22:50 由值班员重新开机。配电箱没有跳闸记录。' +
            '能在主机上执行关机的人只有值班员，或者是拿到值班室钥匙的人。',
        sceneId: 'S1',
        weight: 3
    },
    {
        id: 'C07',
        title: '老周的口供矛盾',
        brief: '他说 22:00 锁了门，可 22:40 有人签了名',
        detail: '老周先说“十点就锁了门，一个人都没进来”，被追问登记簿后又改成“我下去巡了一圈”。' +
            '他巡夜的路线要穿过库房，空档大约二十分钟——正好覆盖 22:10 到 22:30。',
        sceneId: 'S1',
        weight: 2
    },
    {
        id: 'C08',
        title: '缺失的 V-07 钥匙',
        brief: '钥匙柜里 V-07 的挂位空着，登记没销',
        detail: '备用钥匙柜按编号挂放，V-07 对应库房侧门。挂位空着，借用登记簿上最后一次记录是三天前，' +
            '归还栏同样空着。按规程，未归还的钥匙要在交接班时上报，但今晚的交接单上没有这一条。',
        sceneId: 'S4',
        weight: 2
    }
];
/** 四条推理结论，由线索板上的两两关联产生 */
exports.DEDUCTIONS = [
    {
        id: 'D01',
        clueA: 'C01',
        clueB: 'C02',
        conclusion: '闭馆之后有人持真实签名进入档案室，并与借阅单上的申请人是同一人：沈知微。'
    },
    {
        id: 'D02',
        clueA: 'C04',
        clueB: 'C05',
        conclusion: '搬运通道是消防通道，留下的鞋印属于库房专用布鞋，出入者是库房这条线上的人。'
    },
    {
        id: 'D03',
        clueA: 'C03',
        clueB: 'C06',
        conclusion: '换成“旧物商”的计划不是临时起意：必须有人手动关掉监控、提前准备好替换箱。'
    },
    {
        id: 'D04',
        clueA: 'C08',
        clueB: 'C03',
        conclusion: 'V-07 备用钥匙能打开库房侧门，它和“尾款三成”的字条对得上，有人在里应外合。'
    }
];
/** 四个结局 */
exports.ENDINGS = [
    {
        id: 'E1',
        title: '真相大白',
        subtitle: '校徽在围墙外的旧物箱里被追回',
        epilogue: '你把三条结论按顺序摆到陆老师面前：签名、断掉的监控、缺失的 V-07。\n\n' +
            '凌晨一点，保卫处在那辆停在围墙外的面包车里找到了裹在旧报纸里的铜质校徽。沈知微的拓印纸还夹在她的论文初稿里，' +
            '她没打算偷走它，只是有人替她“处理”了这件藏品。\n\n' +
            '结案报告的最后一页，你写下：内部有人配合外部收购，闭馆后的二十分钟被卖掉了。',
        grade: 'S'
    },
    {
        id: 'E2',
        title: '沉默的档案',
        subtitle: '你指认了沈知微，但证据只够证明她进过门',
        epilogue: '沈知微承认自己进了档案室，也承认拓印过校徽，但她把校徽放回了展柜。\n\n' +
            '没有人能证明她在 22:30 之后再次进入库房，你手里的结论还差一条。学院给了她一次记过，' +
            '校徽被登记为“遗失”，展柜空着，标签没换。\n\n' +
            '此后每次路过文渊楼，你都会想起那条没有拼完的碎纸。',
        grade: 'B'
    },
    {
        id: 'E3',
        title: '共犯之夜',
        subtitle: '老周认了，可他认的不是全部',
        epilogue: '老周在问询室里坐了很久，最后说“是我没看住”。\n\n' +
            '他认了离岗、认了关机，但没有认那把 V-07。三天后他办了内退，交接单上空着的那一栏再没人补。' +
            '校徽的去向随他的离开一起沉了下去。\n\n' +
            '你在档案里写下“值班人员失职”，笔尖在纸上停了两次。',
        grade: 'C'
    },
    {
        id: 'E4',
        title: '未竟调查',
        subtitle: '档案封存，案子被定性为失窃',
        epilogue: '你在结案前交回了钥匙。\n\n' +
            '线索还不够串成一条完整的链：脚印没有比对，碎纸没有拼完，钥匙柜你只打开过一次。' +
            '保卫处把它定性为“闭馆期间失窃”，展柜贴上了封条。\n\n' +
            '雨停在凌晨三点。文渊楼的灯一盏一盏灭掉，那份档案被推进了最里面的一格。',
        grade: 'D'
    }
];
/** 十九个事件节点 */
exports.NODES = [
    {
        id: 'N01',
        sceneId: 'S1',
        type: Types_1.NodeType.INSPECT,
        title: '值班台',
        body: '22:52。文渊楼的自动门在你身后合拢，锁舌落下的声音比平时响。\n\n' +
            '值班台上摊着一本翻开的访客登记簿，墨水瓶的盖子没盖。老周在值班室里没有出来，' +
            '只有台灯把他的影子压在磨旧的登记簿上。',
        choices: [
            {
                id: 'ch_n01_book',
                label: '翻看访客登记簿',
                feedback: '最后一页被撕掉了一半，只剩一行：22:40，来访人签名一个“沈”字。',
                effects: { addClues: ['C01'], nextNodeId: 'N02' }
            },
            {
                id: 'ch_n01_zhou',
                label: '先去问老周',
                feedback: '老周从值班室探出头，没敢看你的眼睛，只说“我十点就锁门了”。',
                effects: { nextNodeId: 'N02' }
            }
        ]
    },
    {
        id: 'N02',
        sceneId: 'S1',
        type: Types_1.NodeType.DIALOGUE,
        title: '老周的第一句话',
        body: '老周，五十八岁，在文渊楼守了二十一年。他把你让进值班室，却把椅子挪到离门最近的位置。\n\n' +
            '“十点就锁了门，一个人都没进来。”他说完，手指在桌面上敲了三下。',
        choices: [
            {
                id: 'ch_n02_press',
                label: '把登记簿推到他面前，追问 22:40 的访客',
                feedback: '他盯着那个“沈”字看了很久，改口说“我下去巡了一圈”。口供对不上了。',
                requiresClues: ['C01'],
                effects: { addClues: ['C07'], setFlags: ['zhou_evasive'], nextNodeId: 'N03' }
            },
            {
                id: 'ch_n02_soothe',
                label: '先稳住他，说只是例行核对',
                feedback: '他松了口气，把一串钥匙摊在桌上，说“要用哪把跟我说”。',
                effects: { setFlags: ['zhou_helpful'], nextNodeId: 'N03' }
            },
            {
                id: 'ch_n02_leave',
                label: '不再追问，先去监控室',
                feedback: '你退出来，值班室的门在你身后轻轻掩上。',
                effects: { nextNodeId: 'N03' }
            }
        ]
    },
    {
        id: 'N03',
        sceneId: 'S1',
        type: Types_1.NodeType.INSPECT,
        title: '监控主机',
        body: '监控室在值班台后面，三块屏幕都亮着，只有二层的画面停在 22:10，像被人剪断的一段胶片。',
        minimumClues: 1,
        choices: [
            {
                id: 'ch_n03_log',
                label: '调取主机断电记录',
                feedback: '日志显示 22:10 有一条软关机指令，配电箱没有跳闸——不是故障，是有人手动关的。',
                effects: { addClues: ['C06'], setFlags: ['power_cut'], nextNodeId: 'N04' }
            },
            {
                id: 'ch_n03_skip',
                label: '先上二楼，监控回来再看',
                feedback: '你把屏幕的亮度调低，转身走向楼梯。',
                effects: { nextNodeId: 'N04' }
            }
        ]
    },
    {
        id: 'N04',
        sceneId: 'S1',
        type: Types_1.NodeType.MOVE,
        title: '楼梯间',
        body: '楼梯间的声控灯一层一层亮起来，旧木扶手上有刚落下的灰尘。往上是档案室，往下是封了三年的旧书库。',
        choices: [
            {
                id: 'ch_n04_up',
                label: '上二楼，去档案室',
                feedback: '二楼的走廊灯只亮了一半，档案室的门虚掩着。',
                effects: { nextNodeId: 'N05' }
            },
            {
                id: 'ch_n04_down',
                label: '先去地下旧书库',
                feedback: '往下走了十七级台阶，空气突然变得潮湿。',
                effects: { nextNodeId: 'N10' }
            }
        ]
    },
    {
        id: 'N05',
        sceneId: 'S2',
        type: Types_1.NodeType.INSPECT,
        title: '借阅柜',
        body: '借阅柜的玻璃没有锁，第二层空出一个卡片位。旁边压着一张还没归档的借阅单，纸角翘着。',
        choices: [
            {
                id: 'ch_n05_slip',
                label: '抽出借阅单核对',
                feedback: 'C-1936，申请人沈知微，批准人一栏空着，签名处有一道后来补的横线。',
                effects: { addClues: ['C02'], setFlags: ['slip_read'], nextNodeId: 'N06' }
            },
            {
                id: 'ch_n05_catalog',
                label: '先查馆藏目录',
                feedback: '目录上 C-1936 的状态还是“在展”，最后更新时间是上周五。',
                effects: { nextNodeId: 'N06' }
            }
        ]
    },
    {
        id: 'N06',
        sceneId: 'S2',
        type: Types_1.NodeType.INSPECT,
        title: '碎纸机',
        body: '碎纸机的集屑盒是满的，最上面一层纸屑还带着棱角，说明刚碎不久。',
        requiresClues: ['C02'],
        choices: [
            {
                id: 'ch_n06_shred',
                label: '把残条倒在桌上拼合',
                feedback: '拼出三截：“周五换箱”“旧物商”“尾款三成”。这是校史馆专用的防潮档案纸。',
                effects: { addClues: ['C03'], setFlags: ['swap_plan'], nextNodeId: 'N07' }
            },
            {
                id: 'ch_n06_ignore',
                label: '先不动，记下位置',
                feedback: '你用手套把集屑盒盖好，贴上标记。',
                effects: { nextNodeId: 'N07' }
            }
        ]
    },
    {
        id: 'N07',
        sceneId: 'S2',
        type: Types_1.NodeType.INSPECT,
        title: '检索台',
        body: '检索台的屏幕没关，还停留在最后一次检索的页面。光标在借阅人一栏闪。',
        requiresFlags: ['swap_plan'],
        choices: [
            {
                id: 'ch_n07_thesis',
                label: '查沈知微的检索记录',
                feedback: '一周内她检索了十七次 C-1936，全部是“材质比对”“拓印工艺”。她不是来偷东西的。',
                effects: { setFlags: ['thesis_motive'], nextNodeId: 'N08' }
            }
        ]
    },
    {
        id: 'N08',
        sceneId: 'S2',
        type: Types_1.NodeType.DIALOGUE,
        title: '沈知微',
        body: '她站在档案室尽头，手里还拿着一支铅笔。看见你，她把铅笔放进外套口袋，动作很慢。\n\n' +
            '“我只是来核对一处铭文。”她说，“校徽我已经放回去了。”',
        requiresFlags: ['thesis_motive'],
        choices: [
            {
                id: 'ch_n08_slip',
                label: '出示借阅单，问她为什么批准人栏是空的',
                feedback: '她沉默了几秒，说“是老周让我先进去的，手续他后补”。',
                requiresClues: ['C02'],
                effects: { setFlags: ['shen_admits'], nextNodeId: 'N09' }
            },
            {
                id: 'ch_n08_bluff',
                label: '诈她说监控已经拍到了',
                feedback: '她抬头看了一眼天花板上的半球罩，笑了笑：“那台机器今晚十点十分就关了。”',
                requiresClues: ['C06'],
                effects: { setFlags: ['shen_hostile'], nextNodeId: 'N09' }
            },
            {
                id: 'ch_n08_quiet',
                label: '什么都不问，只记下她的鞋',
                feedback: '她穿的是平底皮鞋，不是布鞋——脚印不是她的。',
                effects: { setFlags: ['shen_shoe_clear'], nextNodeId: 'N09' }
            }
        ]
    },
    {
        id: 'N09',
        sceneId: 'S2',
        type: Types_1.NodeType.MOVE,
        title: '通往地下',
        body: '档案室的尽头有一道窄门，门轴上有新油。门后是通往旧书库的十七级台阶。',
        choices: [
            {
                id: 'ch_n09_down',
                label: '推门下去',
                feedback: '台阶尽头有风，风是从外面进来的。',
                effects: { nextNodeId: 'N10' }
            }
        ]
    },
    {
        id: 'N10',
        sceneId: 'S3',
        type: Types_1.NodeType.INSPECT,
        title: '消防通道',
        body: '旧书库最里面是通往围墙外的消防通道。门虚掩着，锁舌上有一道新的撬痕，方向从内向外。',
        choices: [
            {
                id: 'ch_n10_door',
                label: '检查门锁与地面金属屑',
                feedback: '金属屑还没被踩散，撬动就在半小时内。这道门的钥匙只有值班室和库房有。',
                effects: { addClues: ['C04'], setFlags: ['forced_entry'], nextNodeId: 'N11' }
            },
            {
                id: 'ch_n10_light',
                label: '先打开通道里的应急灯',
                feedback: '灯亮了，地上三枚脚印一下子显出来。',
                effects: { nextNodeId: 'N11' }
            }
        ]
    },
    {
        id: 'N11',
        sceneId: 'S3',
        type: Types_1.NodeType.INSPECT,
        title: '旧书箱',
        body: '十几个旧书箱码在通道口，箱盖都被掀开过一半，最上面那只压着一张旧报纸。',
        requiresClues: ['C04'],
        choices: [
            {
                id: 'ch_n11_print',
                label: '扫描地面脚印',
                feedback: '三枚完整脚印，42 码，鞋底压纹是“文渊楼库房”——库房整理组的布鞋。',
                effects: { addClues: ['C05'], setFlags: ['shoe_print'], nextNodeId: 'N12' }
            },
            {
                id: 'ch_n11_zhou',
                label: '把老周叫下来一起看',
                feedback: '老周蹲下去看了很久，说“库房组七双鞋，都在册”。',
                requiresFlags: ['zhou_helpful'],
                effects: { setFlags: ['zhou_present'], nextNodeId: 'N12' }
            }
        ]
    },
    {
        id: 'N12',
        sceneId: 'S3',
        type: Types_1.NodeType.DECISION,
        title: '脚印比对',
        body: '脚印停在通道门口，没有再往外走。搬运的人是从这里把箱子递出去的，或者，是从外面接过去的。',
        requiresClues: ['C05'],
        choices: [
            {
                id: 'ch_n12_compare',
                label: '与库房布鞋样鞋比对',
                feedback: '纹路、尺码、后跟磨痕全部吻合。脚印属于库房整理组的人。',
                effects: { setFlags: ['print_matched'], nextNodeId: 'N13' }
            },
            {
                id: 'ch_n12_skip',
                label: '先上库房，比对回头再做',
                feedback: '你把脚印的位置画在记录本上。',
                effects: { nextNodeId: 'N14' }
            }
        ]
    },
    {
        id: 'N13',
        sceneId: 'S3',
        type: Types_1.NodeType.DIALOGUE,
        title: '老周巡夜',
        body: '老周提着应急灯下来，灯光在墙上晃。他说他巡夜时会“顺手把通道门推一推”，这是二十年的习惯。',
        choices: [
            {
                id: 'ch_n13_ask',
                label: '问他今晚谁借过布鞋',
                feedback: '“七双都在册。今晚值班的只有我和库房组的小许，小许二十二点就下班了。”',
                requiresClues: ['C05'],
                effects: { setFlags: ['shoe_owner'], nextNodeId: 'N14' }
            },
            {
                id: 'ch_n13_go',
                label: '不多说，直接上库房',
                feedback: '你从通道退回来，脚步比下去时快。',
                effects: { nextNodeId: 'N14' }
            }
        ]
    },
    {
        id: 'N14',
        sceneId: 'S4',
        type: Types_1.NodeType.MOVE,
        title: '库房门口',
        body: '库房门口贴着封条，封条完好。侧门的锁孔边缘有一道很细的划痕，像是钥匙插偏过一次。',
        choices: [
            {
                id: 'ch_n14_enter',
                label: '用值班室钥匙开正门',
                feedback: '门开了，展柜的灯还亮着，空的。',
                effects: { nextNodeId: 'N15' }
            }
        ]
    },
    {
        id: 'N15',
        sceneId: 'S4',
        type: Types_1.NodeType.INSPECT,
        title: '展柜',
        body: 'C-1936 的展位上只剩一圈绒布压痕。玻璃是从右下角撬开的，撬点干净，没有多余的碎裂纹。',
        minimumClues: 4,
        choices: [
            {
                id: 'ch_n15_glass',
                label: '观察撬点与玻璃裂纹',
                feedback: '下手的人懂玻璃，也懂这把锁——不是第一次开这种柜子。',
                effects: { setFlags: ['vault_skill'], nextNodeId: 'N16' }
            },
            {
                id: 'ch_n15_quick',
                label: '先去看钥匙柜',
                feedback: '你把展柜的灯关掉，绒布上的压痕在暗处更明显。',
                effects: { nextNodeId: 'N16' }
            }
        ]
    },
    {
        id: 'N16',
        sceneId: 'S4',
        type: Types_1.NodeType.INSPECT,
        title: '备用钥匙柜',
        body: '钥匙柜挂在墙上，编号牌排得整齐。V-07 的位置空着，挂钩上还留着一小段红绳。',
        requiresFlags: ['vault_skill'],
        choices: [
            {
                id: 'ch_n16_gap',
                label: '核对钥匙编号与借用登记',
                feedback: 'V-07 对应库房侧门，三天前借出未归还，交接单上没写。',
                effects: { addClues: ['C08'], setFlags: ['key_missing'], nextNodeId: 'N17' }
            },
            {
                id: 'ch_n16_leave',
                label: '先合上柜门',
                feedback: '柜门合上时，红绳晃了一下。',
                effects: { nextNodeId: 'N17' }
            }
        ]
    },
    {
        id: 'N17',
        sceneId: 'S4',
        type: Types_1.NodeType.DIALOGUE,
        title: '陆老师的电话',
        body: '手机在口袋里震。陆老师的声音很轻：“保卫处四十分钟后到，你还有多少没做完？”',
        choices: [
            {
                id: 'ch_n17_extend',
                label: '申请延长调查，把碎纸拼完',
                feedback: '“再给你二十分钟。别一个人待在库房里。”',
                requiresClues: ['C03'],
                effects: { nextNodeId: 'N18' }
            },
            {
                id: 'ch_n17_close',
                label: '现在结案，把手上的东西交上去',
                feedback: '你把记录本合上。走廊尽头的门被风顶开一条缝。',
                effects: { setFlags: ['closed_early'], nextNodeId: 'N19' }
            }
        ]
    },
    {
        id: 'N18',
        sceneId: 'S4',
        type: Types_1.NodeType.ACCUSATION,
        title: '最终指认',
        body: '保卫处的人到了。陆老师把记录本推到你面前：“你写结论。”\n\n' +
            '桌上摊着八条线索、四条结论，签字笔的笔帽没有盖。你要指认的只有一个名字。',
        minimumClues: 6,
        minimumDeductions: 3,
        choices: [
            {
                id: 'ch_n18_shen',
                label: '指认沈知微：她进入档案室并取走了校徽',
                feedback: '“签名是她的，动机是她的，钥匙不是她的。”',
                effects: { accuseId: 'shen', nextNodeId: 'N19' }
            },
            {
                id: 'ch_n18_zhou',
                label: '指认老周：他离岗、关机，是唯一能开所有门的人',
                feedback: '“他能开所有的门，但他没有把箱子递出去的路。”',
                effects: { accuseId: 'zhou', nextNodeId: 'N19' }
            },
            {
                id: 'ch_n18_outsider',
                label: '指认校内人员配合的旧物商：里应外合调包',
                feedback: '“碎纸、钥匙、监控、脚印，四条线指向同一次搬运。”',
                effects: { accuseId: 'outsider', nextNodeId: 'N19' }
            },
            {
                id: 'ch_n18_none',
                label: '放弃指认，把材料原样交回',
                feedback: '“我还没有把握。”签字笔放回笔筒。',
                effects: { nextNodeId: 'N19' }
            }
        ]
    },
    {
        id: 'N19',
        sceneId: 'S4',
        type: Types_1.NodeType.ENDING,
        title: '结案',
        body: '记录本合上了。档案袋上写着“文渊楼 · 闭馆失窃”，编号等保卫处来填。',
        choices: [
            {
                id: 'ch_n19_read',
                label: '查看结案陈词',
                feedback: '档案袋的线扣被绕了三圈。',
                effects: { nextNodeId: 'N19' }
            }
        ]
    }
];
/** 指认对象的中文名，结局与日志复用 */
function accuseLabel(id) {
    if (id === 'shen') {
        return '沈知微';
    }
    if (id === 'zhou') {
        return '老周';
    }
    if (id === 'outsider') {
        return '旧物商（里应外合）';
    }
    return '未指认';
}
exports.accuseLabel = accuseLabel;
