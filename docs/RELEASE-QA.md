# 相分离实验室 · PhaseLab 0.2.0 验收

> 蛋白质无序区与生物分子相分离分析平台

[安装及更新方法](../README.md#从旧版升级) · [复测流程](QA.md) · [Windows 原程序基线](WINDOWS.md) · [0.1.1 归档](https://github.com/gugewang76-ops/dsh-phaselens/blob/d54fbf8582563d2961140c68cc008c6bd5bf1933/docs/RELEASE-QA.md)

[市场改名后的安装与升级实测](MARKET-TITLE.md)记录了「相分离实验室 · PhaseLab」的新卡片和旧版本升级结果。下文保留 0.2.0 最初发布时的截图，当时的市场标题为 `dsh-phaselens`。

## 版本核对

显示名称、帮助、技能说明、生成的报告和图片使用新名称。DSH 安装包 ID 为 `dsh-phaselens`，同一配置中只应有一次加载。安装时核对来源为 `gugewang76-ops/dsh-phaselens`。进入「数据与方法」核对 **PhaseLab 0.2.0**。

| 操作 | 核对项 |
|---|---|
| 打开人 G3BP1 | 466 aa，无序区 140–342、412–466，覆盖率 55.4%，倾向 0.900 |
| 选择人 FUS | 倾向 0.930 |
| 搜索小鼠 Lhx3 | 无序区覆盖率 50.8% |
| 查看人 STX3 | 保留第 20 位的原程序边界差异说明 |
| 打开帮助 | 显示中英文名称和完整副标题 |
| 导出摘要或图谱 | 使用 PhaseLab 文件名前缀，并保留数据来源与坐标 |

## 已安装用户如何升级

**先保存自定义序列并导出结果。** 页面重新加载会清空当前选区、输入与比较列表。保留原配置和原来的插件 ID `dsh-phaselens`，无需卸载。

1. 从公共市场安装的用户进入「插件市场 → 已安装」。找到 `gugewang76-ops/dsh-phaselens`，等待 [更新检查](market/05-check.png) 结束。
2. 核对目标版本，再点「更新 v0.2.0」。本次测试环境会[直接下载](market/06-updating.png)。等待下载与安装结束，暂时不要刷新页面。
3. 看到[重启提示](market/07-restart.png)后，保存其他工作，重启 DSH 并打开同一份配置。侧栏应只有一个新入口，在「数据与方法」中[核对 0.2.0](market/08-version.png)。
4. 从作者索引安装的用户在「插件 → 发现」刷新原索引，搜索 PhaseLab，选择「更新」。手动安装的用户可使用[固定版本包](../README.md#从旧版升级)。手动添加发行包会更改安装来源。

如果市场显示「无法检测更新」，展开「更新检查」，点击「立即检查」。已完成安装时，可先在「数据与方法」核对版本。若已显示 PhaseLab 0.2.0，无需反复安装。

## 公共市场与作者索引实测

2026-12-29（UTC）检查[市场详情](https://awesome-dsh-plugin.com/zh/p/gugewang76-ops/dsh-phaselens/)、[公共目录](https://awesome-dsh-plugin.com/plugins.json)和[条目更新记录](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/27755)。核对市场的图标和八张预览图，文件与本地发布稿逐一相同。同一仓库只有一个条目，中文介绍包含完整副标题，英文介绍使用 PhaseLab。图标固定到 v0.2.0，安装链接指向 GitHub Releases 中的 `dsh-phaselens.tgz`。

| 入口 | 核验操作和结果 |
|---|---|
| 公共市场全新安装 | 在独立 DSH 配置中使用市场默认公共目录，完成[搜索](market/01-search.png)、[核对来源](market/02-confirm.png)、[确认安装并刷新](market/03-reload.png)和[打开侧栏](market/04-sidebar.png)。磁盘版本为 0.2.0。 |
| 公共市场升级 | 保留更名前从公共目录安装的 0.1.1 配置，在目录同步后点击更新。重启后复查安装来源、唯一加载项、新图标校验值、侧栏、G3BP1 和 FUS。更新检查未再次推荐同一版本。 |
| 跨版本升级 | 在另一个独立配置中从原始 GitHub Release 安装 0.1.0，再用 1.89.2 的公共市场升级至 0.2.0。重启并点击「立即检查」后，该插件显示「已是最新」。 |
| DSH 自带的「发现」 | 使用原[作者索引](https://raw.githubusercontent.com/gugewang76-ops/dsh-phaselens/main/index.json)。检索 11 个关键词并从固定提交 `6a0c55807b` 安装。另以 0.1.1 配置从同一索引原位升级，重载后只有一个入口。 |
| 公开发行包 | Windows 与 Linux 分别从公开地址校验新版文件。带版本号的包与市场通用包内容相同，均可用下方 SHA-256 核对。 |

市场版本为 dshmarket@1.89.1 和 dshmarket@1.89.2，升级与新装均使用 Windows DSH Desktop 0.4.0-rc.1。两次独立新装分别检索的 18 个词中有 18 个在首屏找到条目，包括相分离实验室、LLPS、IDR、PhaseLab、metapredict、PSAP。目录中其他条目的数量和排序可能变化。

[检索与升级记录](../research/qa/win32-020-market.json)包含操作时间、安装来源、检索词和校验值。可在项目根目录运行 `node scripts/check-market-release.mjs` 离线核对这些记录与截图。该命令不发起网络请求。

## 测试口径

Windows 在独立的 DSH 0.3.0-rc.5 和 0.4.0-rc.1 临时配置中使用桌面版 CLI，实际操作其回环 Web 界面。无头浏览器使用 Edge。测试配置使用本机对话模拟服务，无须账户密钥。未覆盖所有桌面原生菜单或其他系统组合。公共市场、作者索引和发行包分别验证。下方的市场数据对应复核当天的在线状态。

本次更新保留历史数值基线。0.1.1 的全库参考对照、原程序计时、内存和许可证记录见上方归档。本版不对原程序的历史性能重新命名。

## 0.2.0 发布前复核

- Windows 上，DSH Desktop 0.4.0-rc.1 在独立配置下先装原始 0.1.0 或 0.1.1，再加入 0.2.0 安装包。两条路径都只加载一份插件。中文侧栏显示「相分离实验室」，英文侧栏显示 PhaseLab。版本、使用帮助、G3BP1、Lhx3、STX3 和卸载均通过。
- Windows 两种顺序分别与实验小鼠之家 0.2.0 一起安装。往返时保留 FUS 和深色主题。单独移除本插件后，另一个插件仍然存在。另在测试用 PATH 中不提供 Git，压缩包仍能安装并打开侧栏。
- Linux 上，DSH 0.3.0-rc.3、0.3.0-rc.5、0.4.0-rc.1 分别完成安装或升级测试。0.3.0-rc.5 和 0.4.0-rc.1 的测试均包含实际从 0.1.1 更新。Windows 和 Linux 上都经 DSH 回环界面确认了对话草稿、本地技能及四项工具的调用。
- 38 项单元测试全部通过。在 320–1600 像素范围内分别检查深浅两种主题和 40 个宽度，包括窄屏下的帮助标题、关闭按钮、导航与键盘返回。Windows Edge 的 24 组无障碍自动扫描未报告规则违规，不能替代人工读屏测试。
- Windows DSH 侧栏和离线页均复核 294 条序列共 196,896 个残基。V3 与 V2 逐位分数相对 Windows 原程序的最大绝对误差各为 0.0001。catGRANULE 局部曲线最大绝对误差小于 6 × 10⁻¹³。均满足既定判定标准。另覆盖 120 条共 200,000 aa 的批量上限和单条 50,000 aa。
- 压缩包共 318 个文件，其中 301 份数据与模型逐文件对比 0.1.1，字节完全相同。保留原插件 ID、补丁、调用名和包入口。新版本不改变打分方法。完整来源和已知误差仍见 [Windows 原程序基线](WINDOWS.md)。

## 下载校验

```text
5f6b4ad04dcb571e267aa4b43cbecc56c12a5f19c89200ff860074ca9c11ef3a  dsh-phaselens-0.2.0.tgz
5f6b4ad04dcb571e267aa4b43cbecc56c12a5f19c89200ff860074ca9c11ef3a  dsh-phaselens.tgz
3e3825b8a0291d1bbe423e8873fef25f97b79973ad87d22b4f70bea4df53dc0c  PhaseLab.html
```

[固定版本下载](https://github.com/gugewang76-ops/dsh-phaselens/releases/tag/v0.2.0) · [核对发行文件](https://github.com/gugewang76-ops/dsh-phaselens/releases/download/v0.2.0/SHA256SUMS.txt)
