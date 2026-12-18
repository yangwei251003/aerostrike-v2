# 海风过网

两位选手在落日下的海边球馆争最后一分。蓝衣选手先挑高球，红衣选手起跳重杀。蓝方挡回，红方变线切短。蓝方抢到前场，最后一勾擦过网带。红方的拍框差一点就够到球。两人隔网碰拍，一起笑了。

[游戏内视频](../../src/art/sea-breeze.mp4) · [首页静帧](../../src/art/cover.jpg) · [逐拍时码](timing.json) · [游戏菜单](../../docs/menu-231.jpg)

## 画面和声音

时长 18 秒，1920 × 1080，24 帧每秒，15 个独立镜头，无文字、无对白。短片内不重复使用镜头。菜单循环播放时，结尾和开头共用夕阳的颜色衔接。关闭菜单后视频解码暂停。

| 时段 | 镜头与节奏 |
| --- | --- |
| 0–2.75 秒 | 眼睛捕捉来球。前景球划过面部，切全景交代蓝方在右、红方在左 |
| 2.75–5.29 秒 | 红方起跳，挥拍加速。第 99 帧击中球头，镜头跟球疾行 |
| 5.29–8.13 秒 | 眼中倒影、鞋底急停、正面挡回。脚下和腕部先后卸力 |
| 8.13–11.96 秒 | 红方切短，蓝方前冲，低位捞起。第 267 帧触球 |
| 11.96–15.29 秒 | 球裙擦带，网带下沉后回弹。拍框扫空，球托落地、弹起、停稳 |
| 15.29–18 秒 | 碰拍、笑脸、夕阳 |

本片由原创人物、程序绘制的二维运动和特写原画组成。五张原画通过 ImageGen 生成，分别是 [球馆](hall.png)、[凝神](focus.png)、[引拍](wind.png)、[冲刺](sprint.png)、[笑脸](friends.png)。这些特写采用有限动画，用镜头、汗珠、发丝、光照或前景动作传达情绪。身体动作由 [角色绘制](actors.js)、[动作关键帧](rally.js)、[画笔与球拍](ink.js)、[特写](close.js)和[镜头调度](scene.js)实时算出。坐标以髋部为根，脚踝为支点，腿部两段解算，肩、肘和拍杆逐级随动。五次击球在拍面坐标系求触球点。

钢琴、拨奏感短弓、长弓和打击乐组成 12 小节的原创配乐，速度每分钟 160 拍。球场音效与音乐各有一条同起点、同长度的 48 kHz 双声道 WAV。声音来源见[实录说明](../../src/audio/CREDITS.md)及[单音清单](instruments.json)。[VSCO 2 社区版](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e)单音按 CC0 使用，在本地校验 Git 文件对象摘要后参与混音。

## 重新生成

从项目根目录运行。需要 Python 3.12、Playwright、NumPy、SciPy、Edge、带 libx264 和 AAC 编码器的 FFmpeg、ffprobe 和项目的 Node 依赖。只需联网获取一次单音，已经下载的文件会校验后复用。

```sh
npm ci
python -m pip install playwright numpy scipy
python scripts/sky/orchestra.py
python scripts/sky/sound.py
python scripts/sky/render.py --width 2560
python scripts/sky/encode.py
node build.mjs
python scripts/sky/check.py
python scripts/check-menu.py
npm test
```

渲染目录为 `.cache/sky`。母版 `film.mp4` 使用 H.264 CRF 13、AAC 256 kb/s。游戏内版本使用 H.264 CRF 19、AAC 224 kb/s，带快速启动索引。配乐、动作音效、总混和时码分别为 `music.wav`、`effects.wav`、`mix.wav`、`markers.csv`。缓存、单音和独立母版不纳入 Git。仓库保留原画、制作程序、网页成品、封面及游戏播放版。要快速检查特定镜头，可运行 `python scripts/sky/render.py --width 960 --folder proof --frames 99 174 267 304 346 379`。

## 制作参考和验证

对照了旧版开场实片的覆盖范围和混音，检索了 [MotionGit 目录](https://github.com/motiontemplates/all)。另参考 video-shotcraft 仓库的[击中反馈](https://github.com/Vincentwei1021/video-shotcraft/blob/43bd349a136651865ecfa6ea1cf012f6e957d304/references/shots/effects/impact-feedback.md)和[速度变化](https://github.com/Vincentwei1021/video-shotcraft/blob/43bd349a136651865ecfa6ea1cf012f6e957d304/references/shots/rhythm/speed-ramp-freeze.md)，借鉴击球前加速、触球处收住和短促高光的节奏。未引入第三方动画镜头、模板代码或现成曲目。

首轮修正了擦网高度、挥空时拍沿和羽毛的重叠、抢网时手臂挡脸、背景边缘和拍框碰触间隔。试听后减轻了擦网、挥空和回弹。默认设置下本机 Edge 在 VP9 测试版本第 2 帧解码失败，游戏内改为 H.264。重新测试了静音播放、暂停、从头带声观看、完整循环、退出和进场发球。

验证覆盖 432 帧连续缩略图和重点大图，声音分段听完，独立检查混音和 19 个动作时码。原分辨率下的浏览器整段播放使用自动化计数，未作真人原速全屏声画联审。
