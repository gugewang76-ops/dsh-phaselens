# 凝聚镜 0.1.0 · 首发归档

> 本文保留首发测试日期、数据和版本。0.1.0 在覆盖率分档中点和无序区阈值处存在已知数值问题。建议日常使用[最新修订版](https://github.com/gugewang76-ops/dsh-phaselens/releases/latest)。

发行版本为 [v0.1.0](https://github.com/gugewang76-ops/dsh-phaselens/releases/tag/v0.1.0)。本报告记录 2026 年 12 月 27 日 UTC 的检查。测试使用公开蛋白和独立临时配置，不读取个人 DSH 配置。Windows 原始三套 Python 程序的环境与逐蛋白结果见 [WINDOWS.md](WINDOWS.md)。方法边界见 [METHODS.md](../METHODS.md)。

## 安装与启用

| 路径 | 实际操作与结果 |
|---|---|
| [Windows 作者索引](../research/qa/win32-0.3.0-rc.5-market.json) | 在 Windows Desktop 0.3.0-rc.5 内置 CLI 启动的 DSH 页面中开启「自定义插件索引」。在「发现」添加[索引地址](https://raw.githubusercontent.com/gugewang76-ops/dsh-phaselens/main/index.json)。11 个搜索词均命中，核对确认框中的仓库和完整提交，点「安装」及「立即启用」。验证 G3BP1、FUS、重新加载后再打开与移除。一次从确认到启用约 10.5 秒，包含下载和界面响应，随网络变化 |
| [Windows 下载链接](../research/qa/win32-public-release.json) | 直接用发行页的 .tgz 地址安装，在侧栏运行 G3BP1、按公共编号查库、核对 4 项工具和技能并卸载。独立下载的 .tgz、HTML、校验文件、图标和作者索引均与预期文件一致 |
| [Linux 下载链接](../research/qa/linux-public-link.json) | 从相同公开地址安装到 DSH 0.3.0-rc.5。初期 GitHub 连接超时，网络恢复后重新安装、数据库查询、工具调用及卸载均通过。另将 Windows 下载到的原包传至 Linux，完成[跨平台安装复测](../research/qa/linux-windows-download.json) |
| [Linux 兼容性](../research/qa/linux-0.3.0-rc.3-smoke.json) | 0.3.0-rc.3 完成基础安装、计算、选区与卸载。完整集成测试以 0.3.0-rc.5 为准 |
| 离线页 | 在 Edge 中使用本机 HTML。批量和单条上限、窄栏、主题、对话框、导出回读、无工作线程与无 WebAssembly 回退通过。普通离线分析无外部 HTTP 请求 |

检索词为「凝聚镜」「PhaseLens」「LLPS」「PSAP」「metapredict」「catGRANULE」「无膜细胞器」「IDR」「相分离」「蛋白质」「固有无序区」。第三方社区目录有独立的[收录审核](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/27264)。作者索引的搜索结果仅代表当前配置启用的索引。

测试通过无头 Edge 操作 DSH 的回环网页界面。未覆盖桌面原生窗口的全部菜单。对话在本机使用确定性模型替身，检查真实工具协议和输入输出。外部数据库测试使用真实公共服务。[跨库测试](../research/qa/win32-0.3.0-rc.5-remote.json)的 14 次请求包括 8 个来源、第二页和异构体。PhaSePro 查询 Q13283 为空，查询 FUS 命中。P22626-2 按 341 个残基分别读取，无母序列 PSAP 分数。数据可能随上游更新。

## 三次独立的 Windows 内存测量

每轮启动新的 DSH 0.3.0-rc.5 测试主机和无头 Edge。采样范围是这个主机及其子进程，以及本次 UI 测试启动的 Edge 子进程。通过 psutil 7.2.2 读取 Windows 进程专用字节数，按进程求和再除以 1,048,576。下表单位均为 MiB。采样循环等待 100 ms 再加枚举和测量开销，共 784 个采样点。未强制垃圾回收。

| 测量点 | 第 1 轮 | 第 2 轮 | 第 3 轮 |
|---|---:|---:|---:|
| 已安装，尚未打开侧栏 | 947.24 | 949.61 | 928.25 |
| 已显示 G3BP1 | 1,104.10 | 1,101.67 | 1,084.82 |
| 同轮打开后的差值 | +156.86 | +152.06 | +156.57 |
| 16 条示例显示后 | 1,121.52 | 1,115.53 | 1,100.08 |
| 四次大批量范围内最高采样 | 1,278.11 | 1,266.16 | 1,278.91 |
| 单条 50,000 aa 期间最高采样 | 1,242.05 | 1,274.20 | 1,201.60 |
| 最后清空会话，重开示例并闲置 10 秒后 | 940.89 | 958.57 | 932.81 |

除最高采样和差值外均为对应时间窗中位数。每轮完整分析四个 120 条、合计各 200,000 个残基的合成批次，批次间清空会话。另做单条 50,000 aa 测试。显示 G3BP1 后比打开前增加约 152–157 MiB。最后闲置后的差值约为 −6 至 +9 MiB。运行时内存回收和主机启动阶段都能影响占用，跨进程的总差值不能精确归因到某个模型。有限采样无法排除瞬时更高峰值或更长时间运行后的资源增长。

[第一轮](../research/qa/win32-memory-1-private.json) · [第二轮](../research/qa/win32-memory-2-private.json) · [第三轮](../research/qa/win32-memory-3-private.json)。各数组依次为最小值、中位数、最大值和最后一次采样。edgeCount 和 dshCount 是采样进程数。CPU 原程序报告使用主进程工作集峰值，与这里的多进程专用字节数口径不同。

## 发布包核对

| 文件 | 字节数 | SHA-256 |
|---|---:|---|
| dsh-phaselens-0.1.0.tgz | 20,653,824 | `49f5c6fd7078d307a41f5889b9b642ff22fbf822471312a99436cb3d1e410831` |
| PhaseLens.html | 27,613,172 | `24d6b551ebcbac3cca338db592e6bb9dcf442bccedb4052f5d4cceb8519309bd` |

- 主程序固定在 [7a64516340](https://github.com/gugewang76-ops/dsh-phaselens/tree/7a645163401ef5e47225e235c7dc61a6643174aa)。用该版本的文件从干净目录构建，两个附件字节均一致。安装包检查了全部 318 个文件，离线页中的 301 份压缩数据或数值文件与安装包相同。安装时无运行依赖下载或安装脚本。
- [Windows 侧栏](../research/qa/win32-0.3.0-rc.5-parity.json)和 [Linux 侧栏](../research/qa/linux-0.3.0-rc.5-parity.json)分别将 294 个样例分成 100、100、94 条，核对工作线程计算与 CSV 区段。V3、V2 默认边界和 catGRANULE 全长分数一致。逐残基的舍入差异见 [Windows 报告](WINDOWS.md)。
- [批量与长序列测试](../research/qa/file-stress.json)覆盖快速切换、不适用序列、文件上限、停止和继续、批量合计上限、TTN 和单条长度上限。
- 首版 DSH 全库验收在第 23,044 条小鼠 Lhx3（P50481）发现分档不一致。203 / 400 的原始覆盖率是 50.75%，参考表选择 50.8%，本版查询按 50.7% 统计，达到或超过该值的条数多计 11 条。对 37,608 个计算结果复查，默认同物种查询仅此一条受该分档误差影响。首版全库测试在此中断，不将本次记录当作首版全库通过。
- 扩大 Windows 原程序比较后，还发现 Q96CX6 的平滑分数正好等于 0.5，首版浮点运算造成一个残基的边界差。Q13277 则有两个四位小数分数出现末位差异，影响一处区段边界。请参考[最新验收记录](https://github.com/gugewang76-ops/dsh-phaselens/blob/main/docs/RELEASE-QA.md)。

## 复测方法

以下流程对应首版测试时的开发环境。本地「使用资料」留存说明、原始报告和部分脚本，完整代码见[发行仓库](https://github.com/gugewang76-ops/dsh-phaselens/tree/v0.1.0)。作者索引中的推荐版本可能已更新。普通用户安装时不需要以下 Python 环境或 Node 工具。请只运行已审核的代码。

- Windows 使用上述 DSH Desktop 内置 CLI 和 Edge，配置见 [QA.md](QA.md)。运行 `npm run host -- market` 测试真实发布索引。仅当弹窗给出的仓库、版本和完整提交与脚本中锁定的值一致时，才继续安装。该测试使用网络。
- 运行 `npm run host -- review https://github.com/gugewang76-ops/dsh-phaselens/releases/download/v0.1.0/dsh-phaselens-0.1.0.tgz` 测试公开 URL、外查和回环对话。DSH 工具与浏览器在临时环境中执行，测试结束后移除插件。
- 在 Windows 设置 PL_PYTHON 为带 psutil 的 Python 解释器完整路径。设置 PL_LABEL 为每轮不同的结果前缀，连续执行三次 `npm run host -- resources`。采样脚本会核实采样器和被测宿主的测试父进程关系。结果位于 W 指定的测试目录下的 reports 中。
- 运行 `node scripts/verify-tools.mjs` 完整遍历本地目录。默认读取构建的 lib/server.js，可用 PL_CHECK_PACKAGE 指定已核验的发行包解压目录。设置 PL_PRIOR_RESULTS 指向 scripts/background.mjs 生成的 pop.json 可按编号核对前次计算。
- 早期测试中，开发副本的 package.json 与插件同名却缺少入口文件。将临时配置放在该副本下时，热启用误解析到了上层目录。相同长度独立目录、较短目录及原路径增加独立包边界后的测试均成功。测试脚本已隔离解析范围，无需修改日常配置。
