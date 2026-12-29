# 凝聚镜 0.1.1 · 测试与验收

本版对照以 UniProtKB 2026_04 人和小鼠审阅主序列为准。适用范围、三个原始程序的安装、运行速度和资源见 [Windows 部署与计算验证](WINDOWS.md)。[首发版的独立验收记录](ARCHIVE-010.md)保留供版本对照。

## 从插件市场的公共目录安装

[凝聚镜中文条目](https://awesome-dsh-plugin.com/zh/p/gugewang76-ops/dsh-phaselens/) · [英文条目](https://awesome-dsh-plugin.com/p/gugewang76-ops/dsh-phaselens/) · [合并记录](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/27264) · [三轮安装记录](../research/qa/win32-011-default-market.json)

社区在 2026-12-28 19:49 UTC 合并申请。2026-12-29 00:30 UTC 从[公共目录](https://awesome-dsh-plugin.com/plugins.json)读取 18,103 条记录，按仓库地址和名称查到一条凝聚镜。核对发布包的完整 URL、开发者和八张图的预览链接。公开条目没有单独的 npm 版本号。可在安装前查看压缩包名，在安装后打开「数据与方法」核对版本。

1. 已有 DSH Market 时，进入「插件市场 → 发现」，[搜索“凝聚镜”](market/01-search.png)或“LLPS”。直接使用公共目录。
2. 核对 `gugewang76-ops` 和 `dsh-phaselens`，点「安装」。[展开安装命令](market/02-confirm.png)，确认来自本仓库的 `dsh-phaselens-0.1.1.tgz`，点「确认安装」。
3. 出现「已安装」后点右上方的[刷新页面](market/03-reload.png)。从左栏打开[凝聚镜](market/04-sidebar.png)。

三次使用独立临时配置，Windows DSH 0.3.0-rc.5 配合 dshmarket 1.89.1，使用无头 Edge 操作实际回环 Web 界面。均未添加作者索引或自定义目录。每次均命中 18 个检索词，包括凝聚镜、LLPS、IDR、液液相分离、无膜细胞器和 FASTA。从点击确认到检测到安装完成分别用时 8.939、8.910 和 8.906 秒，包含测试程序等待界面的时间。三轮均核对版本 0.1.1、人源 G3BP1 的 0.900 和卸载。第一轮主动重载，后两轮点「刷新页面」。首轮截取卡片时预览加载尚未完成，第二轮等待加载后截图。

第三轮在 1424 × 908 窗口里进一步核对 G3BP1 的两个无序区、55.4% 覆盖率和 0.3025 PSAP 参考值。点击右侧 140–342 区段，选区显示 203 aa，放大后恢复全长，再切换到 FUS 并核对 0.930。第二轮的附加选择测试通过文字找区段，图中的坐标和卡片同名，未能确认选中。第三轮明确使用区段按钮。

## 发行包与作者索引的复验

2026-12-27 UTC 发布 [0.1.1](https://github.com/gugewang76-ops/dsh-phaselens/releases/tag/v0.1.1)。实际安装提交为 [dcd9b6c005](https://github.com/gugewang76-ops/dsh-phaselens/commit/dcd9b6c0056d1f5cb65967091796d0e7e99adc02)。公开[安装包](https://github.com/gugewang76-ops/dsh-phaselens/releases/download/v0.1.1/dsh-phaselens-0.1.1.tgz)、[离线页](https://github.com/gugewang76-ops/dsh-phaselens/releases/download/v0.1.1/PhaseLens.html)和[校验文件](https://github.com/gugewang76-ops/dsh-phaselens/releases/download/v0.1.1/SHA256SUMS.txt)分别从 Windows 和 Linux 下载，均与已测构建一致。可使用[发布校验记录](../research/qa/public-011.json)核对哈希和大小。

- [Windows 原生「发现」](../research/qa/win32-011-market.json)中，添加[作者索引](https://raw.githubusercontent.com/gugewang76-ops/dsh-phaselens/main/index.json)，搜索 11 个词，确认完整 Git 提交后安装并立即启用。通过 Lhx3 分档、STX3 复核提示、FUS、刷新、G3BP1 和移除测试。发布后原始地址的部分缓存曾返回 0.1.0。首次检测到旧提交时中止，索引刷新后重新安装成功。[含 PNG 图标的复测](../research/qa/win32-011-market-icon.json)加载 512 像素图标，从确认到启用约 8.9 秒。该次浏览器记录的外部域名 raw.githubusercontent.com 用于市场图标。
- [插件市场的自定义目录](../research/qa/dshmarket-011.json)使用 Windows DSH 0.3.0-rc.5 配合 [dshmarket 1.89.1](https://www.npmjs.com/package/dshmarket/v/1.89.1)，在市场的「高级 → 插件目录」添加同一索引。12 个词全部命中，含「凝聚镜」「dsh-phaselens」「相分离」「无膜细胞器」「IDR」和「LLPS」。点击「确认安装」，约 10.9 秒后观察到完成状态，刷新后核对方法页 0.1.1 和人源 G3BP1 的 0.900。随后在临时配置分别卸载。此处的来源是用户添加的目录。未对外部市场的公共目录作本地修改。
- [Windows 发行网址](../research/qa/win32-011-public.json)和[不含 Git 的测试 PATH](../research/qa/win32-011-url-no-git.json)都用公开的 tgz 地址安装成功。前者还核对了跨库查询和四项工具往返。使用 tgz 无需配置作者索引。
- [Linux 发行网址](../research/qa/linux-011-public.json)首次尝试在 HEAD 请求重复失败后由 180 秒测试限制终止。匿名下载正常，随后同一 URL 重试通过安装、联网查询、模拟模型的工具协议和卸载。另有[先下载再本地安装](../research/qa/linux-011-downloaded.json)的检查。这两轮 Linux 启动均有短暂的 DSH 连接重试警告，最终完成。

### 公共目录尚未同步时的备用方法

1. 在 DSH 左侧打开「插件」，滚动到「已安装插件」，点列表里的「插件市场」。
2. 找到插件详情内的市场配置，展开「高级」，在「插件目录」点「添加目录」，填写 [index.json](https://raw.githubusercontent.com/gugewang76-ops/dsh-phaselens/main/index.json) 的完整地址并确认。
3. 返回左侧「插件市场 → 发现」，搜索“凝聚镜”。核对来源「凝聚镜 · 作者索引」、开发者 gugewang76-ops 和版本 0.1.1。展开安装命令核对固定提交。确认后按提示刷新。
4. 若没有 Git 或不能访问 GitHub，可使用已下载并校验的本地包。安装后选择侧栏即可。原生「插件 → 发现」是[独立入口](../README.md#安装)。

## 数值与证据

- Windows 原生环境完成 [metapredict](../research/qa/win32-011-reference-meta.json)、[catGRANULE 2.0 序列模型](../research/qa/win32-011-reference-cat.json)及 [PSAP](../research/qa/win32-011-reference-psap.json) 对照。前两项覆盖 37,608 条蛋白的 21,223,316 个残基。PSAP 使用固定的 20,372 条人蛋白集合。数据不同的输入没有沿用母序列的分数。
- [Windows 本地内核复核](../research/qa/win32-011-kernel-residues.json)的 V3、V2 分数与上游的最大绝对差为四位小数的一个末位，catGRANULE 整体分数全部一致。默认 V2 区段全部一致，V3 只有 STX3 的第 20 位改变区段边界。界面、导出与工具均提示差异。此处检验的是数值复现，不能据此估计实验准确率。
- Q96CX6 在严格大于 0.5 的判定下有 58 个无序残基。小鼠 Lhx3 有 203/400 个默认无序残基，参考档位为 0.508。两处均有回归用例。重新生成参考集时重新分析全部支持序列。
- [复核脚本、输入检查与验收范围](QA.md) · [解读限制](../METHODS.md) · [数据与授权](../SOURCES.md)

## 跨平台与完整目录

- 对照对象是固定的 Windows 上游程序输出，核对同一条记录的物种、主编号、序列版本、长度和序列 SHA-256。Windows 的 [DSH 侧栏](../research/qa/win32-011-census.json)通过真实多 FASTA 界面导入 314 批，读回 37,608 行 CSV。逐位浮点分数从工作线程消息取得，CSV 单独检查摘要、范围、分数、来源与身份隔离。计算时没有提交用户序列或发出额外请求。
- [Windows 侧栏逐位报告](../research/qa/win32-011-census-residues.json)、[Windows Node](../research/qa/win32-011-kernel-residues.json) 和 [Linux Node](../research/qa/linux-011-kernel-residues.json) 的输入指纹、差异统计和区段一致。人类集合含 11,409,645 个残基，小鼠含 9,813,671 个。V3 有 14,343 位、V2 有 10,863 位的四位小数分数差 0.0001。catGRANULE 局部值最大绝对差小于 7.10 × 10⁻¹⁴，整体值全部一致。该对照只适用于这个快照、安装包及上游运行环境。
- [工具逐条检查](../research/qa/all-proteins.json)覆盖 37,714 个主条目，其中 37,604 个可直接用对话分析工具，4 条超过 10,000 aa 需用侧栏，106 条不适合联合分析。核对 9,702 行定位证据，包括 66 条否定关系。按标识符逐项比对背景计算、分档和 20,372 项固定人源 PSAP 参考值。侧栏可处理 21–50,000 个标准氨基酸。
- 仓库下执行 `node scripts/check-reports.mjs` 可离线检查归档报告之间的一致性。将两个发行附件放在 build 目录后另加 `--artifacts` 对照文件大小和 SHA-256。复算原始结果请参阅[复测流程](QA.md)。

## 发行包与实际环境

- [安装包和独立 HTML](../research/qa/build-011.json) 由 Node 24.22.3、npm 11.16.0 构建。35 项自动化测试通过，79 个文件通过静态检查。核验 318 个包内文件及离线页中 301 份嵌入资源。发行物的 SHA-256 见发行页的 SHA256SUMS.txt。
- [Windows 桌面版命令行](../research/qa/win32-011-launcher.json)使用 0.3.0-rc.5 配套 dsh.cmd。在没有 Git 的测试 PATH 下，从含中文和空格的目录安装本地包，用时 1.044 秒。配置只含一份插件，卸载后清除。[无工作区测试](../research/qa/win32-011-no-git.json)在同样的 PATH 条件下直接点开侧栏，计算、缩放和选择通过。最初脚本尝试创建默认工作区时等待超时。无 Git 场景仅验证插件侧栏，不涵盖新建工作区或聊天。
- [升级测试](../research/qa/win32-011-upgrade.json)直接从 0.1.0 安装到 0.1.1，核对版本、Lhx3 与 STX3。未修改既有的个人 DSH 配置。将实验小鼠之家 0.2.0 和凝聚镜分别按[小鼠之家先安装](../research/qa/win32-011-coexist.json)和[凝聚镜先安装](../research/qa/win32-011-coexist-reverse.json)的顺序启用。1600 × 966、1160 × 784 两种窗口均能切换回 FUS 并保留深色模式，移除凝聚镜后仍保留另一插件。
- [Windows 综合验证](../research/qa/win32-011-host.json)中，侧栏基于 DSH 的实际回环服务，由无头 Edge 159 操作。使用本地模拟模型验证真实的草稿、技能、查找、分析、证据、图谱及返回侧栏。未评估真实模型的回答质量、桌面外壳全部菜单或 macOS。
- Linux 上以 DSH [0.3.0-rc.3](../research/qa/linux-011-rc3.json) 和 [0.3.0-rc.5](../research/qa/linux-011-smoke.json) 完成安装、分析、卸载。后者另跑[294 条样例](../research/qa/linux-011-parity.json)共 196,896 个残基。此轮主机有一次等待连接和一次重连警告，恢复后完成计算和导出。[Windows 同组样例](../research/qa/win32-011-parity.json)与 [HTML 同组样例](../research/qa/file-011-parity.json)均通过。

## 交互和性能

在 Windows 11、i7-14700KF 上，打开页面后才计时。资源已加载，每次清空会话、先显示 G3BP1，再切换至 FUS。从点击到结果更新后第一帧回调，取 5 次中位数。批量使用内置 16 条示例，缓存已有 1 条，新算 15 条。界面显示与纯计算测量范围不同。

| 入口 | FUS | 新算 15 条 |
|---|---:|---:|
| [DSH 侧栏](../research/qa/win32-011-benchmark-timings.json) | 30.3 ms | 218.9 ms |
| [独立 HTML](../research/qa/file-011-benchmark-timings.json) | 28.4 ms | 188.8 ms |

[离线交互](../research/qa/file-011-full.json)和[窄屏交互](../research/qa/file-011-mobile.json)覆盖主图 14 个宽度、其余视图各 9 个宽度、5 类弹窗、同坐标点切换、精确过滤、拖选、键盘、区间定位、6 种格式及导出回读。[24 个无障碍检查状态](../research/qa/file-011-axe.json)无检出项，自动扫描不能代替人工评审。[回退测试](../research/qa/file-011-fallback.json)在禁用 Web Worker 和 WebAssembly 后通过。[压力测试](../research/qa/file-011-stress.json)覆盖 120 条合计 200,000 aa、停止和恢复、单条 50,000 aa、快速切换与超限拒绝。离线分析未产生外部 HTTP 请求。

## 数据库和异常

[扩展联网测试](../research/qa/win32-011-remote.json)通过 DSH 主机向 8 个来源发出 14 次查询，按生产逻辑解析返回值。只用公开号、公开检索条件和参考文献编号。以下是当次提取结果，不能当作各库的固定总数。

| 入口 | 实测 |
|---|---|
| MLOsMetaDB | Q13283 提取 17 行。查询目录与应激颗粒人源驱动组，前两页各 25 条。第二页 P22626-2 提取 5 行 |
| UniProtKB | P22626-2 独立读取 341 aa，序列与 MLOsMetaDB 记录对应，没有沿用母序列 PSAP。另查到 P00549 |
| PhaSePro | G3BP1 没有对应条目，FUS 命中 1 条 |
| DisProt | TP53 提取 63 行，匹配 16 条无序记录，图上合并为 3 段 |
| MobiDB、InterPro、AlphaFold DB | G3BP1 分别提取 116、8、1 行 |
| Europe PMC | 本页 8 个 PMID 均有返回 |

[异常测试](../research/qa/win32-011-failure.json)在浏览器模拟编号不符、格式错误、超时、限流、离线、取消和过期响应。该轮包含预设的请求失败和 429 浏览器警告。没有在公共服务上制造故障。

## Windows 侧栏内存

三轮均重新启动 DSH 和测试用 Edge。统计各自进程树的专用字节之和，单位为 MiB。每次采样间隔约 100 ms 加枚举和测量耗时，累计 798 次。未强制垃圾回收。除标示最高的行，其余为各自稳定窗口中位数及其差值。

| 状态 | 第一轮 | 第二轮 | 第三轮 |
|---|---:|---:|---:|
| 尚未打开侧栏 | 936.31 | 935.19 | 943.14 |
| 已显示 G3BP1 | 1068.47 | 1081.91 | 1107.02 |
| 同轮打开后增加 | 132.16 | 146.72 | 163.88 |
| 16 条示例结果出现后 | 1094.85 | 1106.80 | 1136.66 |
| 四次 120 条批量期间最高 | 1256.46 | 1268.21 | 1278.96 |
| 单条 50,000 aa 期间最高 | 1192.47 | 1218.17 | 1276.54 |
| 全程采样最高 | 1256.46 | 1268.21 | 1278.96 |
| 清空后闲置 10 秒 | 934.70 | 947.81 | 943.29 |
| 闲置后相对初始差值 | -1.61 | 12.62 | 0.15 |

三轮中，打开 G3BP1 后增加 132.2 至 163.9 MiB。满批次运行与单条长序列测试结束，清空会话并闲置 10 秒后，相对初始差值为 -1.6 至 12.6 MiB。每个合成批次含 200,000 个残基，批次间清空会话。这一统计含宿主开销，与 Python 或 Node 单进程峰值工作集的口径不同。采样不能保证捕捉所有瞬时峰值，也不能排除长期使用的额外增长。

[第 1 轮](../research/qa/win32-011-memory-1-private.json) · [第 2 轮](../research/qa/win32-011-memory-2-private.json) · [第 3 轮](../research/qa/win32-011-memory-3-private.json)

## 两个检索入口的区别

DSH Market 的[公共市场](https://awesome-dsh-plugin.com/zh/p/gugewang76-ops/dsh-phaselens/)已收录凝聚镜。DSH 自带「发现」可以使用[作者索引](https://raw.githubusercontent.com/gugewang76-ops/dsh-phaselens/main/index.json)。检查当时，另一份供原生「发现」使用的[社区索引](https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json)有 9,339 个条目，未查到本插件。不同入口的收录范围与刷新时间可能不同。与 DSH Market 直装的压缩包相比，作者索引通过固定 Git 提交安装同一版本。
