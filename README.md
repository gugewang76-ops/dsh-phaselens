# 相分离实验室 · PhaseLab

> 蛋白质无序区与生物分子相分离分析平台

在 DeepSeek Harness 中查看蛋白质序列、比较固有无序区和液液相分离倾向，并追查无膜细胞器与凝聚体的实验证据。模型和人鼠参考数据随包提供。在 Windows 上即可本地计算，无需另外安装 Python、GPU 运行环境或配置 API 密钥。

[在插件市场查看](https://awesome-dsh-plugin.com/zh/p/gugewang76-ops/dsh-phaselens/)　·　[下载 DSH 插件](https://github.com/gugewang76-ops/dsh-phaselens/releases/download/v0.2.0/dsh-phaselens-0.2.0.tgz)　·　[下载独立离线页](https://github.com/gugewang76-ops/dsh-phaselens/releases/download/v0.2.0/PhaseLab.html)　·　[校验值](https://github.com/gugewang76-ops/dsh-phaselens/releases/download/v0.2.0/SHA256SUMS.txt)　·　[Windows 实测](docs/WINDOWS.md)　·　[方法与局限](METHODS.md)　·　[33 项资源与许可](SOURCES.md)

![相分离实验室查看人源 G3BP1 的区段、相分离倾向和参考排名](screenshots/01-protein.png)

## 从旧版升级

**继续使用原来的安装入口。** 0.2.0 沿用包名 `dsh-phaselens` 和原有工具标识，升级前请先导出要保留的结果。当前输入、选区与比较列表只保留在当前会话，刷新页面会重置它们。之前保存到本机的文件可以照常使用。

- **通过插件市场安装的用户** 打开「插件市场 → 已安装」，等待更新检查完成，找到开发者 `gugewang76-ops` 的 `dsh-phaselens`。核对更新目标是 0.2.0，完成后按提示刷新页面。
- **通过 DSH 作者索引安装的用户** 在「插件 → 发现」切回原来的作者索引，刷新并查找“PhaseLab”。看到「有新版本」后点「更新」，核对仓库、提交和版本号。原索引地址保持不变。
- **未看到更新或之前使用本地压缩包** 可以直接在相同 DSH 配置中运行下方的安装命令。无需先卸载。手动安装会将更新来源切换到所用的发行包。

升级后应只有一个「相分离实验室」入口。在「数据与方法」中核对 **PhaseLab 0.2.0**。打开人 G3BP1 后应看到 466 aa、无序区覆盖率 55.4%、相分离倾向 0.900。英文宿主的侧栏名称是 PhaseLab，分析界面为中文。

## 安装

已在 DSH 0.3.0-rc.5 和 0.4.0-rc.1 验证。其他版本的适配范围见[验证记录](docs/QA.md)。任选一个入口。

**已有「插件市场」时，直接搜索。** 在「插件市场 → 发现」搜索“相分离实验室”“PhaseLab”或“LLPS”，选择开发者 `gugewang76-ops` 的 `dsh-phaselens`。点「安装」，展开「安装命令」，核对来源是本项目的 GitHub Releases，文件名为 `dsh-phaselens.tgz`。点「确认安装」，完成后按提示刷新页面，从左栏打开「相分离实验室」。[市场条目](https://awesome-dsh-plugin.com/zh/p/gugewang76-ops/dsh-phaselens/) · [验收记录](docs/RELEASE-QA.md)

**只有 DSH 自带的「发现」时，添加作者索引。** 在「插件」页找到「实验性插件」，开启「自定义插件索引」。进入「发现 → 添加索引源」，填写下方地址。在此索引内搜索“相分离实验室”“PhaseLab”或“LLPS”，核对来源及版本后点「安装」，安装完成后点「立即启用」。这是本项目的作者索引，与第三方公共目录分开维护。[DSH 官方索引指南](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/guide/plugin-market.zh.md)

```text
https://raw.githubusercontent.com/gugewang76-ops/dsh-phaselens/main/index.json
```

**直接装发行包。** 在 DSH 已加入 PATH 的终端中执行下面的命令，或先[下载压缩包](https://github.com/gugewang76-ops/dsh-phaselens/releases/download/v0.2.0/dsh-phaselens-0.2.0.tgz)，再将命令中的 URL 换成下载文件的完整路径。安装后打开侧栏的「相分离实验室」。若尚未出现，请完整退出 DSH 后重新打开，并确认使用同一配置。

```powershell
dsh plugin add https://github.com/gugewang76-ops/dsh-phaselens/releases/download/v0.2.0/dsh-phaselens-0.2.0.tgz
```

**直接试用。** 将 [PhaseLab.html](https://github.com/gugewang76-ops/dsh-phaselens/releases/download/v0.2.0/PhaseLab.html) 完整下载到本机，用新版 Edge 或 Chrome 打开。内置相同分析、图谱、批量比较和导出能力。在线专库查询和对话工具需要 DSH 版。

## 用三分钟试一遍

1. **读一条蛋白。** 打开人 G3BP1（Q13283）。点右侧的 140–342，观察同一区段的无序分数、局部倾向和电荷。点击「放大选区」，或在图下直接输入 140–342。方向键逐位移动，Shift 加方向键连续选取，Enter 选中当前位置，Esc 清除选区。
2. **看分数的参照。** 点紫色的相分离倾向卡片，分别看人和小鼠参考分布。人类集合 20,372 条记录中 1,433 条的分数达到或超过 0.900。点「轨道」叠加 V2、疏水性、熵、低复杂度或一条经逐位核对的外部分数。
3. **核对证据。** 在下方「定位证据」检查 GO 关系、证据码、提交方与 PMID。打开「跨库检索」，逐个选取 MLOsMetaDB、PhaSePro、MobiDB、InterPro、AlphaFold DB 或已有关联编号的 DisProt。选中 FUS 可查看 PhaSePro 的来源区段，选中 TP53 可核对 DisProt 无序证据。题录按需从 Europe PMC 读取。
4. **从无膜细胞器反查。** 到「凝聚体图谱」，在人类、全部依据下比较应激颗粒和 P 小体。内置精确 GO 术语分别有 98 和 95 个成员，交集 23 个。点交集、单侧或一个蛋白，查看成员、导出或加入批量比较。「LLPS 角色」可按分类及来源筛选。「在线专库」可按标签、物种、角色反查 MLOsMetaDB。
5. **比较一组蛋白。** 在「批量比较」载入 16 条示例或导入多个编号、FASTA。可在散点图空白处拖选，或点范围按钮输入上下限。明细、轨道对照与所选 CSV 同步更新。同坐标条目可在右侧切换。可随时停止并继续未完成的计算。

![人细胞应激颗粒与 P 小体的精确术语交集](screenshots/03-condensates.png)

![按相对长度并排对照八条蛋白的默认无序区与局部倾向](screenshots/05-profiles.png)

更多界面见[选区解读](screenshots/02-selection.png)、[可交互散点图](screenshots/04-scatter.png)、[参考集分布](screenshots/06-reference.png)、[LLPS 角色](screenshots/07-roles.png)和[深色轨道对照](screenshots/08-dark.png)。

**查看数值差异。** 搜索 STX3（Q13277）。展开「Windows 原程序对照」，点击「V3 · 第 20 位」。本插件的默认区段是 1–19，原程序在这台 Windows 电脑上为 1–20。该处平滑分数非常接近 0.5。两套结果都保留在摘要里。提示只针对已核对的内置序列。

## 覆盖范围与限制

| 功能 | 当前版本 |
|---|---|
| 本地逐位分析 | metapredict 3.1.1 V3 与 V2，catGRANULE 2.0 的 ONLY_PHYSCHEM 序列模型，组成、电荷、疏水性、Shannon 熵和低复杂度 |
| PSAP | 20,372 条人类参考序列同批预计算。小鼠、外查序列及自定义输入不套用参考分数 |
| 本地资料 | UniProtKB 2026_04 的 37,714 条审阅人鼠主条目、380,384 个位置注释。37,608 条可联合计算。GO 2026-08-05 的 9,702 条注释和 21 个有成员的精确术语 |
| LLPS 角色 | PPMC-lab 的 2,876 条角色与对照记录。674 条关联本地人鼠编号，其余按历史索引查阅。可按五个原始整理来源筛选 |
| 输入及导出 | 标准氨基酸，21–50,000 aa，单批最多 120 条、200,000 aa。导出 SVG、PNG、逐残基 TSV、GO 或成员 TSV、CSV、FASTA 和 Markdown。位置从 1 开始，首尾均计入 |
| DSH 对话 | 附带相分离实验室技能（调用名 `phaselens`）与四个只读工具。可请求“用相分离实验室分析人 G3BP1（Q13283），分开说明预测、角色和 GO 证据”，或“比较人类应激颗粒和 P 小体的共同成员” |

**不要把模型分数当作细胞内发生概率。** 预测的固有无序、定位、被招募到凝聚体、在特定条件下形成液滴和独立驱动作用应分别判断。空记录也不能证明阴性。角色整理集的对照不代表已证实不发生相分离。实施细节、数据范围、训练重叠风险和坐标处理见[方法说明](METHODS.md)。

用户输入的序列在面板的浏览器内计算。在线按钮只请求所选公共编号或筛选条件。导出的文件、用户主动发出的对话和外部链接有各自的数据边界，详见[隐私说明](PRIVACY.md)。本插件用于科研参考。

## 版本记录

**0.2.0** 统一使用「相分离实验室 · PhaseLab」名称、烧瓶与液滴图标和新版说明。下载的报告、图谱及表格使用 `PhaseLab-` 前缀。固定版本与市场通用文件名下的安装包内容一致。算法、数据与参考分布沿用 0.1.1。[发布验收](docs/RELEASE-QA.md)

0.1.1 修正无序区覆盖率恰好在分档中点时的显示和查询。小鼠 Lhx3（P50481）有 203 / 400 个残基位于默认无序区。原始覆盖率为 50.75%，按 50.8% 比较时，参考集中达到或超过该档的有 3,824 条。平滑步骤改用整数权重处理四位小数分数，避免等于 0.5 的位置因浮点误差被归入无序区。重新计算两物种参考分布。对于原程序复算中仍有边界差异的记录，新增可定位的对照面板。模型权重和序列保持不变。

## 维护与引用

- [设计与验收依据](docs/设计与验收.md) · [测试和复现](docs/QA.md) · [Windows 原程序结果](research/windows/results/scores.tsv)
- [算法、数据库、版本和授权](SOURCES.md) · [完整第三方声明](NOTICES.md) · [发行说明](LICENSE.md)
- 卸载命令为 `dsh plugin remove dsh-phaselens`。卸载不删除已导出的文件。
- 收录用位图见 [icon.png](assets/icon.png)，[screenshots.json](screenshots.json) 指向 8 张真实界面截图。无需 npm 运行时依赖或安装脚本。

## English

**PhaseLab · Protein disorder and biomolecular phase separation analysis platform**

PhaseLab is a Chinese-language protein analysis sidebar for DeepSeek Harness. Search for “PhaseLab” or “LLPS” in [DSH Market](https://awesome-dsh-plugin.com/p/gugewang76-ops/dsh-phaselens/) and select `gugewang76-ops/dsh-phaselens`. Version 0.2.0 retains the same package ID and tool names. Save your results before updating in the same profile. Use a UniProt accession or local FASTA to view intrinsic disorder, sequence-based LLPS propensity, evidence and comparative residue plots. The sequence models run locally. PSAP is available only for its frozen human cohort. Optional database calls use public identifiers or filters. A standalone offline HTML build is available on the [release page](https://github.com/gugewang76-ops/dsh-phaselens/releases/tag/v0.2.0). The scores are research aids and do not establish phase separation in a given biological setting.
