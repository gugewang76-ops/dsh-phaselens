# 相分离实验室 · PhaseLab

> 蛋白质无序区与生物分子相分离分析平台

在「插件市场 → 发现」搜索 **相分离实验室**、**PhaseLab** 或 **LLPS**，选择开发者 `gugewang76-ops` 的 **相分离实验室 · PhaseLab**。[查看市场详情](https://awesome-dsh-plugin.com/zh/p/gugewang76-ops/dsh-phaselens/) · [查看安装确认框](market-title/02-confirm.png)

![社区市场中的相分离实验室 · PhaseLab](market-title/01-search.png)

## 原来的安装可以继续用

- **已安装 0.2.0** 的用户无需重新安装。新卡片应显示「已安装」。[查看原有安装](market-title/05-existing.png)
- **仍在使用 0.1.0 或 0.1.1** 的用户先导出结果，另存自定义序列。在原配置的「插件市场 → 已安装」中，找到 `dsh-phaselens` 并选择「更新 v0.2.0」。等下载、安装结束，再按提示重启 DSH。[检查更新](market-title/07-update.png) · [重启后核对](market-title/08-upgraded.png)
- **从作者索引安装** 的用户继续用原来的[作者索引](https://raw.githubusercontent.com/gugewang76-ops/dsh-phaselens/main/index.json)。在「插件 → 发现」刷新索引，已有最新版时无需处理。

管理页和安装命令中仍可能看到包名 `dsh-phaselens`。保留这个标识、原仓库和下载地址后，市场能沿用原安装和更新记录。要确认版本，打开侧栏的「相分离实验室 → 数据与方法」，查看 **PhaseLab 0.2.0**。

如果仍看到旧卡片标题，可以搜索 `PhaseLab`，核对作者和安装来源。[备用目录的发布周期](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/0577c4146922162a1d0017886bb3c832ed145ce1/.github/workflows/build-site.yml)与网站不同。目录或缓存更新后再刷新市场即可，不必卸载插件。

## 公开目录复核

2026-12-30（UTC）核对[公共目录](https://awesome-dsh-plugin.com/plugins.json)、[中文详情](https://awesome-dsh-plugin.com/zh/p/gugewang76-ops/dsh-phaselens/)和[英文详情](https://awesome-dsh-plugin.com/p/gugewang76-ops/dsh-phaselens/)。同一仓库只有一条记录，卡片标题与两种语言的详情页名称一致。[市场变更 #28095](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/28095) 保留了安装命令、下载地址和图标地址，并在英文说明中保留旧包名以便检索。

| Windows 实测路径 | 结果 |
| --- | --- |
| 市场 1.89.3，全新配置 | 19/19 个检索词在首屏命中，包括完整新标题及旧包名。通过默认目录下载，按提示[刷新](market-title/03-reload.png)后[打开侧栏](market-title/04-sidebar.png)。 |
| 市场 1.89.2，0.1.0 → 0.2.0 | 在原配置更新，重启后保留一个入口。新卡片识别为已安装。 |
| 市场 1.89.3，0.1.1 → 0.2.0 | 在原配置更新，重启后更新检查显示已是最新。 |
| 市场 1.89.1，原有 0.2.0 | 改名前后使用同一份配置，下载来源、版本不变，只有一个侧栏入口。[检查结果](market-title/06-latest.png) |
| DSH 自带的「发现」 | 已安装配置切换简体中文和英文后，作者索引均显示完整新标题，保留同一来源提交。 |

改名前使用 Windows DSH Desktop 0.4.0-rc.1，改名后使用 0.4.0-rc.2。两次均使用桌面版的命令行入口与本机回环界面。Edge 在隔离配置里操作，公共市场路径使用默认目录。标题更新后仍使用原来的 0.2.0 发行包，两份公开安装包的 SHA-256 均与改名前一致。升级前的 0.1.0 和 0.1.1 由原始版本发布地址安装。升级后确认插件只加载一次，并复核版本、图标以及 G3BP1 和 FUS 示例。测试范围限于上表中的环境。

[完整核对记录与截图校验值](../research/qa/win32-020-title.json) · [原始发布验收](RELEASE-QA.md) · [发行包与校验值](https://github.com/gugewang76-ops/dsh-phaselens/releases/tag/v0.2.0)
