# 设计、来源与验证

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
