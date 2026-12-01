# Stalwart WebUI 简体中文社区版

这是 [Stalwart WebUI](https://github.com/stalwartlabs/webui) 的社区维护分支，供 Stalwart 1.x 使用。默认中文，后台和个人账户页共用一个包。登录前、登录后均可用 `?lang=en` 切到英语，用 `?lang=zh-CN` 切回中文；选择保存在当前浏览器，不会修改服务器的账号语言。企业专属页面未纳入发行包。

## 安装与回退

在 Stalwart 的 **Settings → Web Applications** 找到当前 WebUI Application，先记下原有的 `resourceUrl`。首次发布后，可选以下来源：

- 随本仓库更新：`https://github.com/ErzerLP/stalwart-webui-zh/releases/latest/download/webui.zip`。
- 固定版本：从[发行页](https://github.com/ErzerLP/stalwart-webui-zh/releases)复制指定版本的 `webui.zip` 下载地址，同时提供 `webui.zip.sha256`。
- 离线安装：将包放到**服务进程或容器能够读取**的位置，例如 `file:///var/lib/stalwart/webui.zip`。

把地址填入 `resourceUrl`，保持原有挂载路径；在应用的更新周期后打开 `/admin` 或 `/account`。回退时改回之前记录的地址，或固定到上一版中文包。[上游的应用和更新说明](https://stalw.art/docs/management/webui/)。

## 翻译与同步

- `src/i18n/zh-CN.json` 对应固定 UI 词条。若英文键的原意改变，先校译，再更新 `tools/reviewed-en.json` 中**已审过的条目**。占位符须与英文一致。
- `src/i18n/schema-zh-CN.json` 对应服务端下发的菜单、列表、表单和字段说明。按展示属性替换，协议标识、表单值和路由保持原样。未知文案显示原文。词典的来源和修改记录见 [NOTICE](src/i18n/NOTICE-schema.txt)。
- `localization/upstream.json` 锁定 WebUI 和服务端正式版的提交。Actions 每天 03:17 UTC（北京时间 11:17）及手动运行时检查两个项目，同一主版本内选择版本号最高的正式 Release，排除草稿、预发布和滚动标签。
- 有更新时开同步 PR。只有翻译、测试、类型检查、ESLint 和社区版构建都通过后才自动合并。冲突及上游工作流变更会生成 `localization/REVIEW_REQUIRED.md`；需人工核对、修复并删除标记。缺失词条会列在检查报告，解决后可重新运行同步。关闭 PR 表示跳过该组合；可重新打开。
- `main` 上的推送或“发布中文社区版”的手动运行会验证和发布。每个正式包绑定到源码提交；草稿补齐两个附件后才设为 latest，失败不会替换现有正式包。发布工作流默认只支持 WebUI 2.x / Stalwart 1.x；升级主版本前需核对服务端兼容性。
- Fork 上需在 Actions 页面启用工作流，并在 Actions → General → Workflow permissions 允许 Actions 创建 PR。无需额外 PAT；检查任务只读，推送、合并和发布分别授权。GitHub 可能暂停长期无活动的公共仓库定时任务，届时可在 Actions 中重新启用。

## 本地验证与构建

需要 Node.js 22.19 或更新版本、npm、Git、Bash、Python 3、jq 和 curl。

```bash
npm ci
bash tools/sync/check.sh   # 获取锁定提交的社区 schema 并核对两份词典
bash tools/sync/test.sh    # 本地回归、类型检查及 ESLint
bash build.sh             # 输出 .ignore/webui.zip
```

发版入口仅在临时目录内构建社区代码，保留上游协议和权限检查。包内附实际构建所用源码、依赖锁、AGPL 和第三方许可说明。原项目说明见 [README](README.md)。
