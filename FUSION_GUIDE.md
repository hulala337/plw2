# Pelican Workbench × KuroCat 深度融合与全链路升级指南

本分支（`feat/pelican-kurocat-fusion`）基于 `Pelican Workbench V3.6.0` 与 `KuroCat v5.1.9` 完成全量融合、母版 `B01_v01.png` 画风统一重绘，以及四大架构方向与性能/内容深度升级。

## 1. 四大核心升级方向

### 方向一：单源键鼠采集与密码防偷窥共享
- 当桌面伴侣 `PelicanPet` 运行并通过 `/api/pet/input-pulse` 发送 6s 保活/增量脉冲时，Python 端自动挂起本地 `pynput` 键盘与鼠标双全局钩子（`listeners_suspend_for_pet()`），彻底消除双钩子重复监听的系统开销。
- `PelicanPet` 端在本地完成键位分类计数、左右中键点击、滚轮像素与光标欧氏位移汇总，仅同步脱敏数字增量；当检测到密码框输入触发 `privacy_active=true` 时，小鹈鹕双翅遮眼且两端同时暂停按键计数。
- 若 `PelicanPet` 退出或超过 12 秒未发送脉冲，`listener_watchdog` 自动无缝恢复 Python `pynput` 本地钩子兜底。

### 方向二：仓库瘦身与前后端模块化收敛
- 从 Git 索引清理 `.venv-mcp`、`.venv-pipeline`、`build/smoke-*`、`build/PelicanWorkbench` 及旧版 `.exe` 安装包共 **11,265 个冗余追踪文件（约 800 MB）**，并固化 `.gitignore` 规则。
- 后端拆分职责清晰的子模块：`workbench/database.py`（可重入线程本地 WAL 连接池）、`workbench/catalog.py`（Lv.1–20 解锁与鱼获联动配置）、`workbench/pomodoro.py`（专注番茄钟状态机）、`workbench/sse.py`（SSE 实时事件广播总线），同时完整保留 P0/P1/P2 验收契约。
- 前端移除 18 个历史碎片化 `visual-*` 补丁文件，收敛为单一 `web/assets/scene-unified.css` 与 `web/assets/scene-director.js`。

### 方向三：双向装扮联动与稀有鱼获反向解锁
- 工作台 `/api/pet/status` 与 `/api/events` 实时同步当前装备的 `pelican`、`outfit`、`accessory`、`effect` 与 `pomodoro` 状态。
- 桌面伴侣 `PelicanRenderer` 支持按需懒加载 4 套新增鹈鹕插画造型，并实时绘制已装备的金丝圆框眼镜、降噪耳机、暖橙条纹围巾、航海船长帽、渔夫黄金王冠，以及专注星光、海风气泡、轻音音符、极光流萤特效。
- 在桌面伴侣出海捕鱼中捕获稀有鱼获可提前跨级解锁工作台专属藏品：
  - `lobster`（稀有龙虾）→ 解锁 `coral_aquarium`（深海珊瑚生态缸）
  - `golden_koi`（黄金锦鲤）→ 解锁 `golden_crown`（渔夫黄金王冠）+ `golden_rod_trophy`（黄金渔夫奖杯）
  - `deep_pearl`（深海珍珠）→ 解锁 `deep_pearl_shell`（深海夜明珠贝）

### 方向四：SSE 实时推送 + 专注番茄钟陪学 + MCP AI 协同编码时间轴
- 新增 `GET /api/events` Server-Sent Events 实时流，任务勾选、装扮切换、捕鱼收获、番茄钟状态与活跃脉冲均毫秒级推送到前端与桌宠，替代高频轮询。
- 内置专注番茄钟（`/api/pomodoro/status`、`/api/pomodoro/start`、`/api/pomodoro/stop`），支持 25m 专注 / 45m 深潜 / 5m 小憩，完成专注自动奖励 +45 XP、解锁桌面番茄钟摆件，并联动桌宠戴耳机陪学或举牌提醒休息。
- 新增 `ai_coding`（`AI 协同编码`）工作分类：当 MCP AI 编程伴侣处于 `working`/`coding` 状态时，自动归入 24h 时间轴、环形分布图、一天回放与 CSV/Excel 报表，累计满 5 分钟解锁 `AI 结对先锋` 成就。

## 2. 本地资源占用与性能优化
- **SQLite 可重入线程连接池**：复用线程内 WAL 连接并开启 `synchronous=NORMAL`、`temp_store=MEMORY`、`cache_size=-4000` 与复合时间轴索引，消除每秒频繁开关数据库文件句柄开销；空闲无输入时合并为 5 秒批量落盘，磁盘写入减少约 80%。
- **前端后台零轮询与降频动效**：窗口最小化至托盘或标签页不可见（`document.hidden`）时，自动暂停全部 CSS 动画、时钟刷新与微动效计算；微动效由双 60fps 循环收敛为单观察器 120ms 轻量节流。
- **桌宠 Vite 按需分包**：通过 `manualChunks` 将 `three`、`catEngine3d`、`fishing3d`、`fishing2d` 独立拆包，2D 鹈鹕桌宠首屏入口仅 `81.9 kB`，不加载任何闲置 3D 资产。

## 3. Lv.1–Lv.24 可解锁场景与道具总览（共 50 项解锁 + 12 枚成就徽章）
- **9 套 B01 原画工作室场景**：基础工作室、双屏工作室、听雨咖啡窗台、黄昏工作室（真实落日画卷）、暖木书屋工作室、海景甲板工作室、雪霁暖窗工作室、极光夜航工作室、晨雾海湾工作室。
- **8 款鹈鹕主角造型 & 8 套服装**：基础鹈鹕、咖啡鹈鹕、听雨风衣鹈鹕、探索侦探鹈鹕、书屋学者鹈鹕、航海船长鹈鹕、极光星航鹈鹕、星耀庆典鹈鹕及配套服饰（工作台与桌面伴侣双向同步）。
- **6 款双向同步配饰**：金丝圆框眼镜、耳机、暖橙条纹围巾、航海船长帽、渔夫黄金王冠、银羽领航徽章。
- **16 件工作室桌面摆件**：龟背竹植物、护眼台灯、手作咖啡站、灵感彩色便签组、多肉盆栽组、专注番茄钟、澄澈生态鱼缸、手冲咖啡壶组、新芽成长陶盆、精装参考书摞、航海地球仪、复古黑胶唱机、深海珊瑚生态缸、深海夜明珠贝、鹈鹕白羽纪念瓶、黄金渔夫奖杯。
- **6 种环境与桌宠粒子特效**：晨光微尘光束、专注星光、海风浮光气泡、轻音律动音符、瑞雪轻舞粒子、极光流萤灯效。
- **工作室一键抛竿与大喉囊鱼篓**：除桌面伴侣出海捕鱼外，主界面内置 `/api/pet/fishing/cast` 一键抛竿与可视化鱼获图鉴抽屉，捕获黄金锦鲤、红龙虾、深海珍珠、银羽飞鱼可直接跨级解锁专属藏品。

## 4. 本地验证与推送命令
```bash
# 运行后端全套测试与契约门禁
python app.py --self-test --headless
python -m unittest discover -s tests -v
python tools/p0_p1_integration.py

# 构建桌面伴侣前端（及完整 Tauri 安装包）
cd desktop-pet
npm install
npm run build
# 如需编译原生桌面端：npm run tauri:build
```
