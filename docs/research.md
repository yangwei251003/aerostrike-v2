# 设计、来源与验证

## 2.4 双打、触屏与接球

双打对角发球、左右区、轮换发球员与回合中的自由接球顺序参照[羽毛球规则第 11 节](https://www.worldbadminton.com/rules/)。游戏保留自有的快速局分、回合速度和绝技，分别判断双打后发球线与正常回合的底线。球托压线延用游戏原有的半径容差。

从 [open-source-games](https://github.com/bobeff/open-source-games) 查找运动与多人玩法。除下文记录的 Blobby Volley 2 外，本次还阅读了 [SuperTuxKart 的 d9801c6 版本](https://github.com/supertuxkart/stk-code/blob/d9801c670f13b46e3d522c476ba5550123b03eff/README.md) 及下列原文件。

| 文件 | 观察与本作验证 |
|---|---|
| [multitouch_device.cpp](https://github.com/supertuxkart/stk-code/blob/d9801c670f13b46e3d522c476ba5550123b03eff/src/input/multitouch_device.cpp)、[race_gui_multitouch.cpp](https://github.com/supertuxkart/stk-code/blob/d9801c670f13b46e3d522c476ba5550123b03eff/src/states_screens/race_gui_multitouch.cpp) | 上游分别维护触点、轴和出招区域。这里用浏览器 pointerId 与指针捕获区分两个摇杆和按钮，移动归零，落点保留。用三触点同时移动、瞄准和发球，再取消触点核对状态 |
| [soccer_ai.cpp](https://github.com/supertuxkart/stk-code/blob/d9801c670f13b46e3d522c476ba5550123b03eff/src/karts/controller/soccer_ai.cpp) 的 SoccerAI::findTarget | 团队对球的分工与补位。这里以羽毛球的实际可达高度、剩余飞行时间和收拍状态选择一人，按每拍锁定，搭档补空当。测试对角接发、主动截击、四人同场及各自视角 |
| [main.cpp](https://github.com/supertuxkart/stk-code/blob/d9801c670f13b46e3d522c476ba5550123b03eff/src/main.cpp)、[COPYING](https://github.com/supertuxkart/stk-code/blob/d9801c670f13b46e3d522c476ba5550123b03eff/COPYING) | 确认代码使用 GPL 第 3 版或更新版，媒体按各自许可处理。只读源码，未执行上游工程，也未引入上游代码、球员、图像或声音 |

镜头追踪和松键微调的角度、距离与速度是本作的交互参数。见[对照方法和实战记录](verification-24.md)。

## 2.3 反手和鱼跃

沿用下方的实战与教学取样，另对照 [Badminton Insight 反手高远、吊球和杀球的图解](https://badminton-insight.com/how-to-play-a-backhand-clear-drop-and-smash/)。转身留出挥拍空间，肘先收低，再由肩髋转动配合前臂加速，触球后转回防守。游戏里用相对触球时间控制手和拍杆的不同轨迹，避免让手腕独自承担整个转体幅度。

对照 [Badminton Justin 鱼跃分解](https://www.badmintonjustin.com/badminton-advice/a-quick-guide-on-badminton-dives-when-how-to-reasons-to-use)中的非持拍手支撑、短挥拍、屈臂缓冲和腿部回位。游戏以非持拍掌为固定支点，持拍侧保留出拍空间，再收膝、抬髋和落脚。它简化了双手的载荷分配。文中的教学动作只用于检查姿势先后，所用位移、角度上限与恢复时间由游戏测定。镜头和模型测试见[2.3 复测](verification-23.md)。

## 2.2 动作取材与验证

先读[世界羽联 Shuttle Time 教师手册，第 5 至 7 模块](https://www.badminton.org.au/wp-content/uploads/2022/11/1.-BWF-ST-Teachers-Manual_Inclusivity_ENGLISH.pdf)，分别核对 V 形握拍、反手拇指参与、前场跨步、后场侧身和非持拍臂的作用。再用以下公开演示确定动作先后。时间是视频播放位置，慢放片段不能直接当作真实用时。

| 参考片段 | 观察与实现 |
|---|---|
| [BWF 教练课程的正手长发](https://www.bilibili.com/video/BV1qt411B7DM/?p=3)，50 至 54 秒 | 先侧身、移重心，持球手伸出，松手后球下落，持拍手从身侧加速并向前上方随挥 |
| [BWF 教练课程的反手网前发球](https://www.bilibili.com/video/BV1qt411B7DM/?p=4)，43 至 45 秒及 66 秒附近 | 前置、短引拍、小幅推送。与长发共用待发姿势，输入后区分弧线 |
| [Badminton Insight 反手发球图解](https://badminton-insight.com/how-to-do-a-backhand-flick-serve-in-badminton/) 和[握拍与手腕图解](https://badminton-insight.com/how-to-use-your-wrist-in-badminton/) | 以拇指和食指接触羽裙边缘，握柄时手腕延续前臂方向，手指放松到收紧 |
| [Badminton Insight 头顶剪式杀球视频](https://www.bilibili.com/video/BV1Twq6YsE8P/) 45、77、92 秒和 149.7 至 152.65 秒及[分解图](https://badminton-insight.com/learn-the-scissor-kick-footwork-in-badminton/) | 方向性分腿、支点转身、持拍腿蹬离、空中换腿和落地。结合[不同杀球的使用场景](https://badminton-insight.com/the-5-types-of-smashes-in-badminton/)，本作起跳动作用剪式跳转，不把所有下压都演成跳杀 |

实战对照选自 [TrackNet-Badminton 的视频样本，固定在 4c88a65](https://github.com/AI-Dev-Learning/TrackNet-Badminton/tree/4c88a65b25e45777eef1ed3f920eb085c515b047)。分别读了 professional_match/video 下的 1_02_01.mp4、1_06_06.mp4 和 demo/video 下的 1_03_04.mp4。共 492 帧，约 29.97 帧每秒。在本机用 [OpenCV Zoo 的 MediaPipe 人体姿态估计模型](https://github.com/opencv/opencv_zoo/tree/main/models/pose_estimation_mediapipe) 读取近端球员的二维肩、肘、腕、髋、膝、踝位置。490 帧人体置信值超过 0.6，这个数只表示检出情况。遮挡时手指和单个关节仍有误差。

- 第一段第 48 至 80 帧观察跨步、低位触球与回位，第 112 至 144 帧观察非持拍臂上举、转髋和落地缓冲。
- 第二段第 48 至 104 帧核对持拍侧跨步、反侧手臂后伸与回收。
- 第三段第 34 至 76 帧核对分腿、肘部准备、击球伸展、屈膝吸收与重新站稳。

游戏用原创角色的关节约束、关键姿势和轨迹插值重新实现，受可操作窗口和视野影响，部分引拍时间有压缩。没有将二维图像当作精确三维动捕数据。比赛片段、教学画面、识别模型及人物特征均不随游戏分发。

本轮重新检查了[开源游戏目录](https://github.com/bobeff/open-source-games)及 [Blobby Volley 2 的 DuelMatch.cpp，版本 c28c5fa](https://github.com/danielknobe/blobbyvolley2/blob/c28c5fa87872b7592f34f5f86196e93d127b6cf9/src/DuelMatch.cpp#L77)。参考每步推进输入、规则和事件的顺序。凌空独立实现 144 Hz 逻辑、击球窗口和两端共用时钟，并用双端事件和落地判定交叉检验。未引入该项目的代码或素材。

## 2.1 视觉与体力

封面选用网前拦截，按握柄、虎口与食指位置、挥拍方向检查画面。V 形握拍的参考见 [BWF 一级教练手册](https://www.badminton-israel.co.il/newsNdata/General/CoachEducationBWF/BWF_Coach_Manual_Level_1.pdf#page=107)。原创生成图和三维角色未使用赛事选手肖像。

疲劳同时影响速度和精度的设计参考[羽毛球扣杀疲劳研究](https://pubmed.ncbi.nlm.nih.gov/30958057/)。运动员恢复数值、移动成本和衰减曲线由游戏平衡测试确定，只描述本游戏。详见[本次验证](verification-21.md)。

## 球路与操控

以米、秒为单位，场地纵向为 Z 轴，正方向朝向玩家。球网位于 Z = 0。双打边线外宽 6.10 米，单打外宽 5.18 米，全长 13.40 米。网高由中央 1.524 米逐渐升至两侧 1.55 米。参阅 [Laws of Badminton 2025](https://worldbadminton.com/laws/rules_2025.htm)。本版按策划采用标准 15 分三局两胜和单机短局。发球高度、过网、压线和重发均有简化。

[羽毛球飞行轨迹研究](https://pmc.ncbi.nlm.nih.gov/articles/PMC3761540/) 和 [The physics of badminton](https://doi.org/10.1088/1367-2630/17/6/063001) 为速度衰减与末端陡降提供依据。实现选用重力加速度 9.81 m/s²，简化空气阻力加速度为 −k|v|v，其中 k = 0.192 m⁻¹ 是游戏调校值。用水平距离作自变量，按目标落点、速度上限和过网高度迭代求发射角与速度。极限角度先搜索可行解，再适当收短超出射程的目标。省略风、湿度、球裙变形和复杂翻滚。球速为模拟初速。专项练习使用 0.8 倍速，标准赛不因难度改变时间倍率。

比赛逻辑按 144 Hz 推进。每拍预估拦截位置，角色通过加速度、体力及反应时间约束到位。选手挥拍时间相对触球时刻对齐。近场手部按动作曲线驱动，拍头受触球位置约束。远端对手以骨骼蒙皮、支撑脚相位和逆运动学求姿势。极端跨步会出现短暂臂长修正，拍面和球心也可能在两次显示刷新之间相遇。判定采用几何可达窗口，未逐根模拟拍线或用真人动捕复原某一场比赛。

## 参考与实现取舍

在 [开源游戏目录](https://github.com/bobeff/open-source-games) 检索体育类实现后，阅读 [Open Golf](https://github.com/mgerdes/Open-Golf/tree/b9029f1e80c3110ae3d4fc9300854bdaeef96508) 的两处源码。

- [src/golf/main.c](https://github.com/mgerdes/Open-Golf/blob/b9029f1e80c3110ae3d4fc9300854bdaeef96508/src/golf/main.c) 提供画面刷新与游戏更新的入口。
- [src/golf/game.c](https://github.com/mgerdes/Open-Golf/blob/b9029f1e80c3110ae3d4fc9300854bdaeef96508/src/golf/game.c) 中关于瞄准、击球、物理时间累计与插值的处理启发了这里的输入与时间分离。本作的羽毛球轨迹、拦截计划和双方连续回球逻辑独立实现。阅读了该仓库的 MIT 许可与 Nature Kit 中的 CC0 说明，未运行该游戏，未移植代码或资源。

[2K 的玩法介绍](https://newsroom.2k.com/news/topspin-2k25-gameplay-showcase-and-full-list-of-tournaments-and-venues-revealed-including-all-four-grand-slamr-tournaments)和[训练模式说明](https://newsroom.2k.com/news/topspin-2k25-game-mode-details-revealed)介绍了球类游戏的时机指导与分项教学。这里用收缩环、可选辅助跑位与三种陪练线路分开练习时机、方向、跑位。所有界面独立设计。

## 第二版联机与双方判定

第二版沿用 [原游戏](https://github.com/yangwei251003/aerostrike-badminton/tree/bc043ea86fda3ecc260075711b1f1b8fca60b354) 的渲染、素材和单机交互基础。开发前复查开源游戏目录后，还读了 [Blobby Volley 2](https://github.com/danielknobe/blobbyvolley2/tree/c28c5fa87872b7592f34f5f86196e93d127b6cf9) 的入口和以下模块。

- [DuelMatch.cpp](https://github.com/danielknobe/blobbyvolley2/blob/c28c5fa87872b7592f34f5f86196e93d127b6cf9/src/DuelMatch.cpp) 的双方输入、物理和规则顺序，为这里同一固定刻度消费两个席位的意图提供参考。
- [NetworkGame.cpp](https://github.com/danielknobe/blobbyvolley2/blob/c28c5fa87872b7592f34f5f86196e93d127b6cf9/src/server/NetworkGame.cpp) 对不同玩家的坐标处理和事件广播启发了本作的双视角同步。羽毛球同时翻转横纵坐标，双方都处于各自的近端，交换场区只旋转场景。
- [RulesTest.cpp](https://github.com/danielknobe/blobbyvolley2/blob/c28c5fa87872b7592f34f5f86196e93d127b6cf9/test/RulesTest.cpp) 提示将规则测试与画面分离，本项目另测三局赛、单分提交、装备和掉线重连。

只阅读了参考实现，未执行上游项目，未复制其 GPL 代码或资源。开发、测试和图像输出均来自本项目的独立实现。

## 验证

运行 `npm test` 可重复以下无画面测试。

1. 比分、平分加分与封顶，双方的奇偶发球区及长短发球。
2. 固定随机种子的 7,000 条轨迹，检查时间单调、数值有限、触网和地面终点。
3. 同起点、同目标下高远和杀球的速度差，手动移动与失分。
4. 训练蓄力、回放隔离，以及三档共 12 场从 0 比 0 开始的完整模拟比赛。

第二版增加真人房、引拍、倒地、逐分复盘、训练可达性和外观几何检查。浏览器试玩和测试限制见[测试记录](verification.md)。
