# 来源、版本与引用

核查日期为 2026-12-27。以下给出生成发布包所用版本。在线查询返回访问当时的数据。数据库持续修订，使用时请同时记录查询日期、编号、版本、序列和坐标范围。建议为实际使用的方法、原始数据库和具体实验分别注明出处。

## 随包内容

| 内容 | 固定来源 | 处理与归属 |
|---|---|---|
| 蛋白基础目录与序列 | [UniProtKB](https://www.uniprot.org/) 2026_04，2026-11-04 发布，[API](https://www.uniprot.org/api-documentation/) | UniProt Consortium，[CC BY 4.0](https://www.uniprot.org/help/license)。筛选审阅的人和小鼠主条目，合并名称、序列版本、少量交叉引用和部分特征，转为分片。保留 37,714 条和 380,384 个位置特征，略去 1,637 个不确定位置或异构体特征 |
| 细胞组分 | Gene Ontology Consortium 和注释提供方，[2026-08-05](https://doi.org/10.5281/zenodo.21844811) 的 [GAF 归档](https://release.geneontology.org/2026-08-05/annotations/)，HUMAN-uniprot、MOUSE-uniprot | [CC BY 4.0](https://geneontology.org/docs/go-citation-policy/)。按物种、主编号及精确术语筛选，补充中文术语，去重后 9,702 条含 66 条 NOT。排除指向其他蛋白形式的 75 条。选择的 22 个术语中 21 个有正向记录。保留 Assigned By 及原始证据。未汇总其他注释机构的所有数据 |
| 角色与对照 | [PPMC-lab/llps-datasets 94728fa](https://github.com/PPMC-lab/llps-datasets/tree/94728fae084c1bc5e290c1e247993c3c34baf709)，[v1.1 归档](https://doi.org/10.5281/zenodo.15118996) | MIT。选取完整 2,876 条记录的分类、来源代码、编号、基因名和长度。674 条匹配本地主编号，其中 671 条序列全同，3 条有差异。其余 2,202 条仅有索引，不指定物种 |
| 无序预测 | [metapredict 3.1.1](https://pypi.org/project/metapredict/3.1.1/)，[代码](https://github.com/idptools/metapredict) | MIT。转换 V3 和 V2 的数值权重，移植序列处理和区段逻辑 |
| LLPS 倾向 | [catGRANULE 2.0 11f69a4](https://github.com/tartaglialabIIT/catGRANULE2.0/tree/11f69a43dc437da3d3bcb1c975cbb57a6c0cf2ec) | MIT。使用 ONLY_PHYSCHEM 分支的特征标度、标准化系数、树节点和局部响应 |
| PSAP 参考值 | [vanheeringen-lab/psap d44b551](https://github.com/vanheeringen-lab/psap/tree/d44b5516e6f63565c5d9e6424ea587780496ffa7) | MIT。由本项目用上游默认分类器生成 20,372 条人类主序列的固定参考值 |
| 界面 | [Lucide](https://lucide.dev/)，[React](https://react.dev/) | 见 [NOTICES.md](NOTICES.md) 中各个组件的原始声明。独立页面内嵌相同声明 |

本项目对参考数据作了筛选、转换、关联和统计，原作者不对本项目背书。适用的 [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/) 要求保留原作者、来源、许可及修改说明。数据哈希和计数见 [corpus.json](research/corpus.json)。原始完整许可见 [NOTICES.md](NOTICES.md)。

PPMC-lab 中的来源代码据[上游脚本](https://github.com/PPMC-lab/llps-datasets/blob/94728fae084c1bc5e290c1e247993c3c34baf709/scripts/generate_datasets.py)解释。D1 至 D5 分别对应 PhaSePro、PhaSepDB、LLPSDB、CD-CODE、DrLLPS，C1 和 C2 对应 CD-CODE 和 DrLLPS。仅据整理集代码提供筛选，没有打包这些原站的完整条目、相图或论文。角色组和对照组均须结合原文解释。

## 建议引用

- metapredict V3 和 V2。Emenecker、Griffith 与 Holehouse，[Biophysical Journal, 2021](https://doi.org/10.1016/j.bpj.2021.08.039)。另见 [V2 更新](https://doi.org/10.1101/2022.06.06.494887)、[V3 更新](https://doi.org/10.1101/2024.11.05.622168) 和[官方引用说明](https://metapredict.readthedocs.io/en/latest/how_to_cite.html)。
- catGRANULE 2.0 序列分支。Monti 等，[Genome Biology, 2025](https://doi.org/10.1186/s13059-025-03497-7)。
- PSAP。van Mierlo 等，[Cell Reports, 2021](https://doi.org/10.1016/j.celrep.2021.108705)。应同时声明本项目使用的参考集和归一化范围。
- LLPS Datasets。Pintado-Grima 等，[Genome Biology, 2025](https://doi.org/10.1186/s13059-025-03668-6)。
- UniProt Consortium，[UniProt 2027 版论文](https://doi.org/10.1093/nar/gkag1225)，2026-12-08 在线发表。随包数据使用上面标明的 2026_04 发布版。
- Gene Ontology。Ashburner 等，[Nature Genetics, 2000](https://doi.org/10.1038/75556) 和 Gene Ontology Consortium，[The Gene Ontology knowledgebase in 2026](https://doi.org/10.1093/nar/gkaf1292)。另列实际采用的 [GO 归档](https://doi.org/10.5281/zenodo.21844811) 和证据表中的提交方、PMID。
- 疏水性。Kyte 与 Doolittle，[Journal of Molecular Biology, 1982](https://doi.org/10.1016/0022-2836(82)90515-0)。

## 接入与授权核查表

共 33 项。「索引」只列检索或申请入口。「在线」由用户点击后访问。「实算」随包在设备端运行。「参考」随包提供固定筛选、统计或预计算结果。上游 API 和文件栏表示核查到的上游能力，即使接口可用，当前版本也可能没有集成。上游条款请以使用当日的正式文件为准。

「已读 JSON」表示以公开样例读到过结构化结果，不能据此推断有批量使用或再分发许可。「未确认」表示尚无可靠依据判断公开接口、额度或授权范围。部分站点可能需要机构登录、令牌、学术申请或人工操作。文章开放获取、软件许可、模型参数、附属数据和网站条款分别核对。各条目保留原始入口，访问时可能发生变更或地区限制。

| 资源 | 插件方式 | 上游文件 | 上游 API | 许可要点 | 说明与核查来源 |
|---|---|---|---|---|---|
| metapredict | 实算 | 程序包 | 仅本地接口 | MIT | 3.1.1 的 V3 和 V2 权重在设备端计算。V3 为主结果，V2 为同系列模型对照。默认划区沿用 3.1.1 参数。 [本地说明](https://metapredict.readthedocs.io/en/latest/getting_started.html) · [MIT 原文](https://github.com/idptools/metapredict/blob/master/LICENSE) · [系统说明](https://metapredict.readthedocs.io/en/latest/usage/troubleshooting.html) |
| IUPred3 | 索引 | 学术申请 | 按编号预测 | 限学术内部 | 官网有按登录号查询的 REST。本地包填表获取，不得转发或提供给他人，商用另洽。 [接口说明](https://iupred3.elte.hu/help_new) · [学术条款](https://iupred3.elte.hu/license_new) · [申请页](https://iupred3.elte.hu/download_new) |
| AIUPred | 索引 | 代码及权重 | 按编号预测 | 限学术内部 | GET 要求 UniProt 编号。本地包受学术许可约束，禁止转发。商业使用另洽 ELTE。 [接口说明](https://aiupred.elte.hu/help) · [学术条款](https://github.com/doszilab/AIUPred/blob/master/LICENSE.md) · [打包信息](https://github.com/doszilab/AIUPred/blob/master/pyproject.toml) |
| ANCHOR2 | 索引 | 宿主学术申请 | 宿主有接口 | 随宿主核实 | IUPred2A 和 IUPred3 有此预测选项。未确认独立 REST 或各包覆盖范围，与 AIUPred-binding 区分。 [宿主选项](https://iupred2a.elte.hu/help) · [学术条款](https://iupred2a.elte.hu/license_new) · [宿主下载](https://iupred2a.elte.hu/download) |
| MobiDB-lite 4 | 索引 | 程序包 | 仅本地接口 | 组件待核 | 有 Python、命令行和容器。代码 GPL v2，服务目录另标非商业禁止演绎。可从跨库检索查阅 MobiDB 注释。 [官方仓库](https://github.com/BioComputingUP/MobiDB-lite) · [代码许可](https://raw.githubusercontent.com/BioComputingUP/MobiDB-lite/main/LICENSE) · [服务目录](https://www.elixir-italy.org/services/mobidb-lite/) |
| catGRANULE 2.0 | 实算 | 模型及人源表 | 未确认 | 代码 MIT | 在本机执行 ONLY_PHYSCHEM 序列模型，提供全长分数和缩放后的局部曲线。未使用结构输入。 [作者仓库](https://github.com/tartaglialabIIT/catGRANULE2.0) · [模型目录](https://github.com/tartaglialabIIT/catGRANULE2.0/tree/main/src) · [方法论文](https://doi.org/10.1186/s13059-025-03497-7) |
| PSAP | 参考 | 代码及模型 | 未确认 | 代码 MIT | 插件作者将默认分类器一次用于 20,372 条人类参考序列。仅提供该次运算的分数及同分平均名次，避免批次变化。 [默认模型](https://github.com/vanheeringen-lab/psap) · [许可解释](https://opensource.org/license/mit) |
| ParSe 2.0 | 索引 | 源码及结果 | 未确认 | GPL v3 | Fortran 源码，网页批量结果可导 CSV。评估编译与分发义务，区段偏重无序相关机制。 [作者仓库](https://github.com/stevewhitten/ParSe_v2) · [结果导出](https://stevewhitten.github.io/Parse_v2_FASTA/) · [原始论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC10464302/) |
| PSPire | 索引 | 代码及多物种表 | 未确认 | GPL v3 | 结构输入和依赖较重。预计算人源表含磷酸化特征，鼠等不含，外部表重发另核。 [原仓库](https://github.com/houshuang2018/PSPire) · [预计算表](https://github.com/TongjiZhanglab/PSPire#pre-calculated-scores) · [论文](https://www.nature.com/articles/s41467-024-46445-y) |
| DeePhase | 索引 | 预测代码 | 未确认 | 学术及非商业 | 同型 LLPS。仓库同时标注学术专用和 CC BY-NC 4.0。公开服务或商业集成先取得许可。 [项目条款](https://github.com/kadiliissaar/DeePhase) · [原站](https://deephase.ch.cam.ac.uk/) |
| FuzDrop | 索引 | 单次结果及附表 | 未确认 | 重发待核 | 网页单条至少 45 aa，可导 TSV。八个物种有历史附表，不保证覆盖新序列或局部曲线。 [官网](https://fuzdrop.bio.unipd.it/predictor) · [导出说明](https://academic.oup.com/nar/article/50/W1/W337/6591523) · [论文附表](https://pmc.ncbi.nlm.nih.gov/articles/PMC7777240/) |
| PSPredictor | 索引 | 研究数据 | 未确认 | 重发待核 | 论文描述网页服务。公开仓库的数据和空许可文件不能证明有可分发的完整推理包。 [原始论文](https://pubmed.ncbi.nlm.nih.gov/35168563/) · [研究仓库](https://github.com/pkumdl/PSPredictor) · [许可文件](https://github.com/pkumdl/PSPredictor/blob/master/LICENSE) |
| AlphaFold 2 | 索引 | 代码及参数 | 未确认 | 代码与参数分开 | 代码 Apache 2.0，参数 CC BY 4.0，配套数据库另核。插件可读取 AlphaFold DB 已存的置信度。 [代码与参数](https://github.com/google-deepmind/alphafold) · [数据库](https://alphafold.ebi.ac.uk/download) |
| MLOsMetaDB v2 | 在线 | 整库及词表 | 已读 JSON | 重发待核 | 按公开编号查看上游角色和 PMID，或按凝聚体、物种和角色翻页检索。不内置网站整库。 [目录 API 示例](https://mlos.leloir.org.ar/api/mlos) · [数据下载](https://mlos.leloir.org.ar/data) · [来源范围](https://mlos.leloir.org.ar/about) · [网站首页](https://mlos.leloir.org.ar/) |
| PhaSePro | 在线 | 整库 | 已读 JSON | 重发待核 | 按主编号查看来源区段、体内或体外记录与文献。单列原站坐标。 [整库与接口](https://phasepro.elte.hu/download) · [使用说明](https://phasepro.elte.hu/help) |
| LLPS Datasets | 参考 | 版本数据集 | 未确认 | 数据集 MIT | PPMC-lab 整理集的 2,876 条角色与对照记录，674 条能按编号关联人鼠参考序列。来源标签可过滤，不能替代具体实验。 [作者说明](https://github.com/PPMC-lab/llps-datasets) · [版本存档](https://doi.org/10.5281/zenodo.15118996) · [原始论文](https://pubmed.ncbi.nlm.nih.gov/40629388/) |
| CD-CODE | 索引 | 版本归档 | 需申请令牌 | 非商业及相同共享 | 网站 CC BY-NC 4.0。Edmond V1 归档为 CC BY-NC-SA 4.0。下载免注册，API 需邮件申请。 [站点条款](https://cd-code.org/help) · [发布清单](https://cd-code.org/release) · [归档条款](https://doi.org/10.17617/3.WDM3PG) |
| PhaSepDB 3.0 | 索引 | 表格及历史版 | 未确认 | 重发待核 | 3.0 蛋白和条目页有导出按钮，范围待测。1.0、2.1 有 ZIP。保留 PS-self、PS-other 原标签。 [当前导出](https://db.phasep.pro/browse) · [历史版本](https://db.phasep.pro/about) · [分类规则](https://academic.oup.com/nar/article/54/D1/D445/8277916) |
| LLPSDB v2 | 索引 | 分类数据包 | 未确认 | 重发待核 | XLS 和 PNG 压缩包，结果可导 CSV。保留各体系的观察及未观察记录。相图使用另核。 [分类下载](https://bio-comp.org.cn/llpsdbv2/download.php) · [检索帮助](https://bio-comp.org.cn/llpsdbv2/help.html) |
| DrLLPS | 索引 | 表及物种包 | 未确认 | 重发待核 | 下载页标记 2019 年，已知蛋白 TXT 和分物种包。区分同源推断。HTTP 链接不做自动更新。 [原始论文](https://pubmed.ncbi.nlm.nih.gov/31691822/) |
| RNAgranuleDB | 索引 | 检索结果 | 未确认 | 重发待核 | 检索结果或 Tier 1 可导 CSV。未确认整库包，保留证据等级、原始物种及映射物种。 [导出说明](https://rnagranuledb.lunenfeld.ca/RNA/help.php) · [版本说明](https://rnagranuledb.lunenfeld.ca/RNA/about.php) |
| RPS 2.0 | 索引 | 分类数据包 | 未确认 | 重发待核 | 五类 ZIP。将人工整理、高通量富集、扰动、预测与过程记录分开，避免推断为直接作用。 [下载页](https://rps.renlab.cn/#/Download) · [帮助页](https://rps.renlab.cn/#/Help) · [原始论文](https://doi.org/10.1093/nar/gkae951) |
| UniProtKB | 内置与在线 | 整库及子集 | 已读 JSON | CC BY 4.0 | 内置人和小鼠审阅主条目、标准序列及部分位置注释。其他主编号可按需从 UniProtKB 在线读取。 [API 与许可](https://www.uniprot.org/api-documentation/) · [下载说明](https://www.uniprot.org/help/downloads) |
| DisProt | 在线 | 版本整库 | 已读 JSON | CC BY 4.0 | 用本地记录中的 DisProt 编号查询区段和方法。完整序列及物种匹配后可按原位置叠图。 [接口及下载](https://disprot.org/help) · [许可说明](https://disprot.org/about) · [相分离词条](https://disprot.org/idpo/IDPO%3A0000025) |
| MobiDB 7 | 在线 | 版本分集 | 已读 JSON | 目录标 CC BY | 按主编号读取无序、相分离、低复杂度等注释，保留方法标签。来源未提供完整序列，单列其原坐标。 [API 目录](https://mobidb.org/api/) · [数据清单](https://mobidb.org/api/v1/datasets) · [服务目录](https://www.elixir-italy.org/services/mobidb/) |
| GO 与 QuickGO | 参考 | 本体及物种包 | 已读 JSON | CC BY 4.0 | 内置 GO 2026-08-05 的人鼠 UniProt GAF 精确术语子集。术语链接指向 QuickGO，支持否定关系与证据码核对。 [接口文档](https://www.ebi.ac.uk/QuickGO/api/) · [注释下载](https://geneontology.org/docs/download-go-annotations/) · [许可说明](https://geneontology.org/docs/go-citation-policy/) |
| HPA | 索引 | 整表及子集 | 已读 JSON | 自有 CC BY | 官方自有内容 CC BY 4.0，第三方受原条款限制。 [数据接口](https://www.proteinatlas.org/about/help/dataaccess) · [下载页](https://www.proteinatlas.org/about/download) · [许可与引用](https://www.proteinatlas.org/about/licence) |
| AlphaFold DB | 在线 | 结构及物种包 | 已读 JSON | 分数据集 | 核对编号、物种、完整序列及残基顺序后读取 pLDDT。置信度与无序预测含义不同。 [API 文档](https://alphafold.ebi.ac.uk/api-docs) · [下载及许可](https://alphafold.ebi.ac.uk/download) · [字段变更](https://www.ebi.ac.uk/pdbe/news/breaking-changes-afdb-predictions-api) |
| PDB | 索引 | 归档文件 | 已读 JSON | 归档 CC0 | RCSB API 可查结构元数据。wwPDB 归档文件为 CC0，网站图片和第三方注释须分开核对。 [接口](https://data.rcsb.org/) · [归档条款](https://www.wwpdb.org/about/usage-policies) · [其他内容](https://www.rcsb.org/pages/policies) |
| PED | 索引 | 按构象集 | 文档可查 | CC BY 4.0 | 按构象集获取元数据与文件。区分实验约束和计算集合，尚未确认整库一键下载。 [接口文档](https://proteinensemble.org/api) · [许可说明](https://proteinensemble.org/about) · [原始论文](https://doi.org/10.1093/nar/gkag1048) |
| InterPro | 在线 | 注释与工具 | 已读 JSON | 指定数据 CC0 | 按主编号检索家族、结构域及区段，单列来源坐标。 [接口与下载](https://www.ebi.ac.uk/training/online/courses/interpro-quick-tour/getting-data-from-interpro/) · [许可原文](https://interpro-documentation.readthedocs.io/en/latest/license.html) |
| ELM | 索引 | 人工整理集 | 文档可查 | 非商业 | 官网列出预测 API。整理数据依协议可作非商业下载和分发，商业用途需另核。 [接口及许可](https://elm.eu.org/) · [原始论文](https://academic.oup.com/nar/article/42/D1/D259/1044828) |
| Europe PMC | 在线 | 开放子集 | 已读 JSON | 逐项判断 | 用户选择后按 PMID 检索文献题录，一次至多 8 篇。 [API 介绍](https://www.ebi.ac.uk/training/online/courses/embl-ebi-programmatically/europe-pmc-programmatically/) · [版权说明](https://europepmc.org/Copyright) · [示例记录](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:32302571%20AND%20SRC:MED&format=json) |

实际外查字段见 [PRIVACY.md](PRIVACY.md)。在线结果不会作为原站数据库快照随插件重发。
