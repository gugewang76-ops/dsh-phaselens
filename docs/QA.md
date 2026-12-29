# 相分离实验室 · PhaseLab · 验收与维护

[DSH 插件市场、自定义目录、公开下载和 Windows 内存验收](RELEASE-QA.md) · [安装指南](../README.md#安装)

## 检查范围与历史基线

下表涵盖历次测试。0.2.0 的实际执行记录见[新版验收](RELEASE-QA.md)，未重新运行的上游全库实验请按 0.1.1 归档解读。

日常运行无需开发依赖。开发和回归验证使用 Node 24.22.3。Windows 使用 DSH Desktop 0.3.0-rc.5 和 0.4.0-rc.1 的内置 CLI 与本机回环 Web 服务，通过无头 Edge 执行真实页面交互。Linux 验证 0.3.0-rc.5 和 0.4.0-rc.1，并以 0.3.0-rc.3 做基础安装和侧栏检查。未测试所有版本、浏览器、远程主机或 macOS。自动化驱动的是 DSH 实际网页界面，没有覆盖桌面原生窗口的所有菜单。

| 核查项目 | 方法和判定 |
|---|---|
| 目录及数据 | 对所有人和小鼠条目核对索引、主编号、分片、序列长度和坐标。抽查版本、证据、否定、分类、PSAP 同分名次与参考分布 |
| 确定性计算 | 以 Windows 上游实现为基准，核对 37,608 条人鼠序列的全部 21,223,316 个残基，并另保留 294 条固定回归样例。V2、V3、全长分数、局部曲线与 CSV 区段均参与检查。阈值与实际差异见 [Windows 报告](WINDOWS.md) |
| 蛋白分析 | 覆盖同名候选、物种、键盘、框选、缩放、选区解释、自定义规则、导入曲线与错位拒绝 |
| 凝聚体图谱 | 人应激颗粒和 P 小体交集 23，覆盖集合差集、导出、GO 否定关系、角色来源筛选及跨页加入比较 |
| 批量分析 | 多 FASTA、重复标签、无效行、取消、继续、切页、同坐标选择、双轴范围、选择性导出、轨道对照与排序。覆盖 120 条合计 200,000 aa 以及单条 50,000 aa |
| 图形与表格 | 读回 SVG、PNG、TSV、CSV、FASTA、Markdown，核对 Q13283 的选区 140–342 和两端相邻位置以及完整序列。表格对可能被电子表格识别为公式的输入名加前缀 |
| 隐私与故障 | 确认离线模式没有外部 HTTP 请求，自定义序列不进入数据库请求。模拟超时、限流、错误格式、错序列、取消和过期响应。在一次 Windows 联调中，Europe PMC 题录请求约 10.5 秒后失败，其他来源正常。已增加同一总时限内的单次连接重试，单测覆盖连接异常、HTTP 错误与取消。测试断开 Worker 和 WebAssembly 的回退 |
| 页面 | 在 320–1440 px 内抽取 14 个主视图宽度、其他视图各 9 个宽度及 5 类弹窗检查越界。浅色、深色、320 像素窄屏、复核面板、对话框、批量等 24 个状态用 axe-core 检查。自动扫描不能代替完整无障碍评审 |
| DSH | 使用独立 HOME、DSH_HOME 和临时配置。在侧栏打开、创建草稿，核对技能和四项工具往返，移除后核对配置恢复。对话由本机确定性测试服务回答，验证工具调用协议，不评价大模型生成效果 |
| 外查 | 真实请求公开的 MLOsMetaDB、UniProtKB、PhaSePro、MobiDB、DisProt、AlphaFold DB、InterPro 和 Europe PMC，另做错误响应回放。服务实时内容可变 |
| 打包 | 校验 npm 包允许文件列表、压缩块、图标、第三方声明、离线页面数据和仓库链接。比对 SHA-256 后再分发 |

## 名称及更新的专项检查

`node scripts/brand-check.mjs` 在 320–1600 像素范围检查 40 种宽度的两种主题。验证页面标题、图标、完整副标题、按钮重叠和溢出、帮助窗口、版本与键盘返回。兼容范围沿用包内的 `>=0.3.0-rc.3 <0.4.0`。DSH 宿主校验时包含预发行版，因此 0.4.0-rc.1 在此范围内。本次未验证 0.4.0 正式版。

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
node scripts/brand-check.mjs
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

## 0.2.0 的复测流程

### 先检查发布结果

`npm test` 核对显示名称、图标、技能、服务工具标识和下载文件前缀。`npm run check-release` 对比 0.2.0 安装包和当前目录。要复查 0.1.1 历史记录，可另行运行 `node scripts/check-reports.mjs`，其 `--artifacts` 选项专用于旧版发布文件。

1. 运行 `node scripts/verify-tools.mjs` 逐条检查离线查询、GO 正负关系、适用性、区段、分位计数和 PSAP 对应关系。程序会读取构建的 lib/server.js。可指定 PL_CHECK_PACKAGE 为已核对 SHA-256 且解压完成的可信发布包根目录。PL_PRIOR_RESULTS 可指向同版本参考集计算得到的 pop.json，额外比对 37,608 行全长和区段结果。
2. 运行 `node scripts/freeze-reviews.mjs research/qa/win32-011-kernel-residues.json`，确认已知的边界差异提示和独立 Windows 数值结果一致。脚本在默认模式下只比对，不修改数据。仅在重建显示用的 data/windows.json 时才加 `--write`。此文件不参与推理。
3. 在临时配置执行 `npm run host -- upgrade` 前，将原版 v0.1.1 的 tgz 和待验收的 0.2.0 安装包放到 build 目录，保留带版本的文件名。设置 `PL_FROM_VERSION=0.1.0` 并放入 v0.1.0 安装包可复核跨版本更新。脚本校验历史包 SHA-256，先装旧版，再在相同配置下更新。核对唯一配置、标题、帮助和版本，检查 G3BP1、Lhx3 的 50.8% 分档及 STX3 提示，再移除。
4. 需要验证作者索引时，在已同步索引的主分支运行 `npm run host -- market`。在确认仓库和完整的固定提交与本地已审阅的 index.json 一致后，才会在独立配置中继续安装。此项会访问公开索引与 GitHub。用发行 URL 安装和对话工具回环测试的命令见下文。
5. 内存测量仅用于 Windows 上的独立测试。把 PL_PYTHON 指向安装了 psutil 的 Python 完整路径，逐轮设置不同的 PL_LABEL。运行 `npm run host -- resources`。核对宿主父子关系后，汇总本轮 Edge 和 DSH 进程树专用字节数。输出中的四个值依次是最小值、中位数、最大值和末次采样值。
6. Windows 可以为这一轮进程设置 PL_NO_GIT=1，测试脚本会收窄独立主机的 PATH 并用 where.exe 确认找不到 git。运行 `npm run host -- smoke "包所在的完整路径.tgz"` 或把路径替换为下面的 tgz 网址。此模式只验证无工作区的侧栏，不创建对话。作者索引按 Git 提交安装。测试结束后删除当前测试会话里的 PL_NO_GIT 设置即可。
7. 如已持有可信的实验小鼠之家 0.2.0 包，将 PL_COMPANION 指向它的本机绝对路径，在两个独立会话分别设置 PL_SECOND=0 和 1 并运行 `npm run host -- coexist`。脚本仅接受 SHA-256 为 `ddc5a3bce139b1d2430e844cedde7aa38b5603167321955b3fbfeeca0d9cb8c5` 的版本。检查两种加载顺序、切换、视图保留和分别卸载。插件本身不依赖该包。

```powershell
npm run host -- review https://github.com/gugewang76-ops/dsh-phaselens/releases/download/v0.2.0/dsh-phaselens-0.2.0.tgz
```

### 复算原程序

以下是开发用选项。插件运行、安装和离线页面均不需要它们。请单独核验上游代码、模型来源及使用条款，旧版 Python 依赖只用于隔离复核。对于已归档的模型，避免从未知来源加载 pickle。完整上游链接见 [SOURCES.md](../SOURCES.md)。

- 在独立工作目录中创建 bench、vendor、logs、cache 和三个虚拟环境。将 [research/windows](../research/windows/reference.py) 内的 Python 脚本复制到 bench，使 `reference.py` 的 BASE 指向工作目录。源目录按 vendor/metapredict-3.1.1、vendor/cat、vendor/psap 放置。输入为固定 UniProtKB 2026_04 公共快照，不能混入较新的同名序列。
- metapredict 3.1.1 发布源码包 SHA-256 为 `537198f53ab5ed3a3c2fb43a038f5bf217bfa3d0d2c348fbef53f803887f350f`。按[环境快照](../research/windows/results/meta-requirements.txt)准备 env-meta，使用 Python 3.11.18 和 PyTorch CPU 轮子。此机直接使用上游 Python 备用路径。
- catGRANULE 2.0 使用提交 [11f69a4](https://github.com/tartaglialabIIT/catGRANULE2.0/tree/11f69a43dc437da3d3bcb1c975cbb57a6c0cf2ec)、Python 3.10.22 和[这组依赖](../research/windows/results/cat-requirements.txt)，环境名 env-cat。脚本核对模型哈希、修正 Windows 标度目录读取，并限定为单工作线程。原版 StandardScaler 可能报告训练时未附特征列名。对照同时逐条核对树投票和逐位曲线。
- PSAP 使用 [d44b551](https://github.com/vanheeringen-lab/psap/tree/d44b5516e6f63565c5d9e6424ea587780496ffa7)、Python 3.9.25 和[这组依赖](../research/windows/results/ps39-requirements.txt)，环境名 env-ps39。原始人类 9606.tsv 应包含主编号、条目名称、基因、蛋白名、长度、序列和序列版本，SHA-256 为 `cf20553177310c4fcfbe15cd917acd5ad361c44a1de53201cee92d6dbcba8837`。脚本 human_psap.py 同批推理得到 results.tsv，按上游名次与同分规则核查。跨环境重新生成的数据若哈希不同，先核查换行符、行序和数值，保留原始记录。
- [全库脚本](../research/windows/census.py)按 295 个分片并行支持独立的 meta 和 cat 进程。meta 结果保留四位小数和零起始半开区段。cat 保存全长投票和不预先舍入的浮点曲线。psap 模式仅核对上面一次完整计算得到的 TSV。命令在独立工作目录运行，下面假设插件源码位于其下的 dsh-phaselens 子目录。

```powershell
$env:OMP_NUM_THREADS = '1'
$env:MKL_NUM_THREADS = '1'
$env:OPENBLAS_NUM_THREADS = '1'
$env:NUMEXPR_NUM_THREADS = '1'
$env:PYTHONUTF8 = '1'
$env:MPLBACKEND = 'Agg'
$env:PL_CENSUS = Join-Path $PWD 'census'
$corpus = Join-Path $PWD 'dsh-phaselens/assets/corpus'
& ./env-meta/Scripts/python.exe -B ./bench/census.py meta $corpus $env:PL_CENSUS
& ./env-cat/Scripts/python.exe -B ./bench/census.py cat $corpus $env:PL_CENSUS
& ./env-ps39/Scripts/python.exe -B ./bench/human_psap.py
& ./env-ps39/Scripts/python.exe -B ./bench/census.py psap $corpus $env:PL_CENSUS
Set-Location -LiteralPath dsh-phaselens
$env:PL_LABEL = 'kernel'
node scripts/residues.mjs
$env:PL_LABEL = 'browser'
npm run host -- census
```

后两项需要前文所述环境、已构建并打包的项目。脚本将逐条比对四位小数分数、原始区段和 catGRANULE 的双精度曲线。侧栏测试还经真实文件选择器导入 FASTA、执行 314 个批次、逐批下载并验证 CSV。保留工作线程实际输出与上游结果的差异，另核对它与 CSV 的一致性。报告中 boundaries 的 original 与 actual 是从 0 起算、右端不含的区间。面板和结果表从 1 开始且两端计入。两种表示法都用在各自文件中，不要混读。

浏览器在测试时运行一个只观察本插件计算消息的脚本，正式插件没有测试观察器。真实网页请求只在可联网的 DSH 测试中发起，自定义 FASTA 内容不走这些接口。临时输入、运行配置和浏览器缓存不进入源码仓库或插件包。

## 数据与版本维护

原始 Python 验证程序、上游版本和依赖快照位于 research/windows，记录原实验环境供审计。它们使用独立的 bench、vendor、logs 和虚拟环境目录，需要人工准备对应上游版本。普通编译与上述一致性复核不依赖这些环境。

构建目录用固定 UniProt 响应版本和序列哈希匹配 PSAP。数据处理脚本分别为 scripts/corpus.py、scripts/role-index.py、scripts/background.mjs 和 scripts/distributions.mjs。它们从独立工作目录读取原始公开资料。更新基准数据时应同步重算评分池、全长排名、背景分布及测试，保留各来源许可、发布日期和输入摘要。固定版本的输入哈希见 [corpus.json](../research/corpus.json)。

发布索引使用 DSH 的 parseMarketIndex 和 marketInstallTarget 检查格式、引擎范围和固定提交。生成索引在 release 提交之后执行，避免索引指向可变分支。对于第三方公共市场，应另外核对收录请求是否已合并和市场索引是否已更新。
