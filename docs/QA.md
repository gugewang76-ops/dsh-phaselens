# 验收、复现与维护

## 已检查范围

日常运行无需开发依赖。开发和回归验证使用 Node 24.22.3。Windows 使用 DSH Desktop 0.3.0-rc.5 的内置 CLI 与本机回环 Web 服务，通过无头 Edge 执行真实页面交互。Linux 验证 0.3.0-rc.5，并以 0.3.0-rc.3 做基础安装和侧栏检查。未测试所有版本、浏览器、远程主机或 macOS。自动化驱动的是 DSH 实际网页界面，没有覆盖桌面原生窗口的所有菜单。

| 核查项目 | 方法和判定 |
|---|---|
| 目录及数据 | 对所有人和小鼠条目核对索引、主编号、分片、序列长度和坐标。抽查版本、证据、否定、分类、PSAP 同分名次与参考分布 |
| 确定性计算 | 以 Windows 上游实现为基准，核对 294 条序列、196,896 个残基。V2、V3、全长分数、局部曲线与 CSV 区段均参与检查。阈值与实际差异见 [Windows 报告](WINDOWS.md) |
| 蛋白分析 | 覆盖同名候选、物种、键盘、框选、缩放、选区解释、自定义规则、导入曲线与错位拒绝 |
| 凝聚体图谱 | 人应激颗粒和 P 小体交集 23，覆盖集合差集、导出、GO 否定关系、角色来源筛选及跨页加入比较 |
| 批量分析 | 多 FASTA、重复标签、无效行、取消、继续、切页、同坐标选择、双轴范围、选择性导出、轨道对照与排序。覆盖 120 条合计 200,000 aa 以及单条 50,000 aa |
| 图形与表格 | 读回 SVG、PNG、TSV、CSV、FASTA、Markdown，核对 Q13283 的选区 140–342 和两端相邻位置以及完整序列。表格对可能被电子表格识别为公式的输入名加前缀 |
| 隐私与故障 | 确认离线模式没有外部 HTTP 请求，自定义序列不进入数据库请求。模拟超时、限流、错误格式、错序列、取消和过期响应。在一次 Windows 联调中，Europe PMC 题录请求约 10.5 秒后失败，其他来源正常。已增加同一总时限内的单次连接重试，单测覆盖连接异常、HTTP 错误与取消。测试断开 Worker 和 WebAssembly 的回退 |
| 页面 | 在 320–1440 px 内抽取 14 个主视图宽度、其他视图各 9 个宽度及 5 类弹窗检查越界。浅色、深色、对话框、批量等状态用 axe-core 检查。自动扫描不能代替完整无障碍评审 |
| DSH | 使用独立 HOME、DSH_HOME 和临时配置。在侧栏打开、创建草稿，核对技能和四项工具往返，移除后核对配置恢复。对话由本机确定性测试服务回答，验证工具调用协议，不评价大模型生成效果 |
| 外查 | 真实请求公开的 MLOsMetaDB、UniProtKB、PhaSePro、MobiDB、DisProt、AlphaFold DB、InterPro 和 Europe PMC，另做错误响应回放。服务实时内容可变 |
| 打包 | 校验 npm 包允许文件列表、压缩块、图标、第三方声明、离线页面数据和仓库链接。比对 SHA-256 后再分发 |

## 快速验证

从已发布仓库根目录开始。前端构建还需已安装的 Chrome 或 Edge。Linux 默认读取 /usr/bin/google-chrome。Windows PowerShell 示例见下。请按实际安装位置设置 CHROME_BIN。

```powershell
$env:CHROME_BIN = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
npm ci --ignore-scripts
npm run build
npm run lint
npm test
npm run parity
npm run ui -- full
npm run ui -- parity
npm run ui -- stress
npm run ui -- mobile
npm run ui -- fallback
npm run accessibility
npm pack --ignore-scripts --pack-destination build
npm run check-release
```

项目保留构建产物，以便 DSH 从 Git 固定提交直接安装。不要单独覆盖 lib、assets/corpus 或 data 下某个快照。只修改配套说明或测试脚本时也应复查发布包。请避免在用户常用的 DSH profile 上做自动化安装验证。

### 有 DSH 运行时的验证

- 先构建并打包。设置 PL_DSH_CLI 指向已安装 DSH 的 Node CLI 入口。使用桌面发行版时，PL_DSH_DESKTOP 指向其可执行文件，PL_DSH_CLI 指向它配套的 dsh-desktop-host CLI。否则默认在 W 指定的测试目录下查找 runtime/node_modules/@deepseek-ai/dsh/lib/bin.js。
- 运行 `npm run host -- smoke` 检查安装、打开、示例计算与卸载。`npm run host -- parity` 在安装后的页面核对固定样本。`npm run host -- failure` 仅为浏览器模拟数据源错误。
- `npm run host -- host` 包含重新安装、联网样例与本地对话测试。`npm run host -- remote` 检查外部查询及第二页。启用前确认能联网并理解 [数据流向](../PRIVACY.md)。设置 PL_STRICT_LIVE=1 可要求联网样例均命中预期状态。数据库更新后请先人工核对新记录，不能把动态变化直接认定为生物学错误。
- 临时目录可以通过环境变量 W 分离于源码。自动化仅在新建临时目录中使用模拟模型配置。读取实际线上数据库仅由带外查步骤的测试触发。不要上传临时目录或个人配置。

## 如何读测试输出

[参考文件目录](../research/reference/meta.json.gz) 是受版本控制的 Windows 样本。meta.json.gz 保存序列、四位小数的 V3/V2 分数和内部半开区段。cat.json.gz 保存全长与保留 12 位小数的局部值。raw.json.gz 仅覆盖原始 16 条未舍入的 V3。样本来自 UniProtKB 2026_04，按 [SOURCES.md](../SOURCES.md) 的来源说明截取和转换，数据遵循 CC BY 4.0。脚本不会把测试样本随正式安装包发给用户。

- `node scripts/portable.mjs` 测试独立计算内核，先计时和读取峰值，再载入参考数据做逐位检查。编译浏览器工作线程的验证从正常上传入口分析 100、100、94 条，并逐批回读导出表。测试观察器只在验收页面启动。
- `node scripts/ui.mjs benchmark` 测量界面从点击到结果更新后的第一帧。每次清空会话，切换至 FUS，另以已缓存 1 条的 16 条示例测量批量耗时。内存数据须与测量范围一起阅读。
- `node scripts/profile.mjs` 记录加载、图谱出现和绘制等待。服务器新启动的无头 Chrome 偶有首帧延迟。一次图谱约 0.94 秒进入页面，等完两帧却用了约 30.6 秒。独立对照中，仅单行文字的页面同样观察到约 2–11.7 秒首帧等待。Windows Edge 测试未复现此长延迟。无法保证任意虚拟机或无头环境下的显示速度。

## 数据与版本维护

原始 Python 验证程序、上游版本和依赖快照位于 research/windows，记录原实验环境供审计。它们使用独立的 bench、vendor、logs 和虚拟环境目录，需要人工准备对应上游版本。普通编译与上述一致性复核不依赖这些环境。

构建目录用固定 UniProt 响应版本和序列哈希匹配 PSAP。数据处理脚本分别为 scripts/corpus.py、scripts/role-index.py、scripts/background.mjs 和 scripts/distributions.mjs。它们从独立工作目录读取原始公开资料。更新基准数据时应同步重算评分池、全长排名、背景分布及测试，保留各来源许可、发布日期和输入摘要。固定版本的输入哈希见 [corpus.json](../research/corpus.json)。

发布索引使用 DSH 的 parseMarketIndex 和 marketInstallTarget 检查格式、引擎范围和固定提交。生成索引在 release 提交之后执行，避免索引指向可变分支。对于第三方公共市场，应另外核对收录请求是否已合并和市场索引是否已更新。
