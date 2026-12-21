# Stalwart WebUI 简体中文社区版

这个项目为 [Stalwart](https://github.com/stalwartlabs/stalwart) 的管理后台（`/admin`）和个人账户页（`/account`）提供简体中文界面。已运行 Stalwart 1.x 的用户只需更换 WebUI 下载地址，无需重新编译或替换邮件服务器。

[下载最新中文包](https://github.com/ErzerLP/stalwart-webui-zh/releases/latest/download/webui.zip) · [查看所有版本](https://github.com/ErzerLP/stalwart-webui-zh/releases) · [上游 WebUI](https://github.com/stalwartlabs/webui)

## 安装中文版

1. 登录 Stalwart 管理后台，在 **Settings → Web Applications** 中打开当前使用的 WebUI 应用，记下原来的 `resourceUrl`，以便回退。
2. 将 `resourceUrl` 改为下面的地址，保留原有挂载路径并保存：

   ```text
   https://github.com/ErzerLP/stalwart-webui-zh/releases/latest/download/webui.zip
   ```

3. 等待 Stalwart 按该应用的更新周期加载新包，然后访问 `/admin` 或 `/account`。界面默认显示简体中文。

**切换语言：** 在界面地址后加 `?lang=en` 可切换为英文，例如 `/admin/?lang=en`；用 `?lang=zh-CN` 切回中文。浏览器会记住选择，服务器上的账户语言设置不受影响。

| 部署需求 | 做法 |
| --- | --- |
| 跟随中文版更新 | 保留上面的 `latest` 地址，后续发布无需再改配置。 |
| 固定版本 | 在[发行页](https://github.com/ErzerLP/stalwart-webui-zh/releases)复制指定版本的 `webui.zip` 链接；同一页提供 `webui.zip.sha256` 用于校验。 |
| 离线安装 | 将 ZIP 放在 Stalwart 服务进程可读取的位置，填写如 `file:///var/lib/stalwart/webui.zip`。Docker 部署应使用**容器内**的路径。 |
| 回退 | 恢复之前记录的 `resourceUrl`，或改用上一版中文包的固定链接。 |

## 汉化范围

除了登录、按钮和操作提示，管理菜单、表单与字段说明也会根据服务端下发的界面定义（schema）显示中文。翻译只替换展示文字，配置键、提交值、权限和路由保持原样；遇到尚未收录的文案时显示原文。发行包仅包含社区版界面，不含企业专属页面。

## 如何跟随官方更新

[同步工作流](https://github.com/ErzerLP/stalwart-webui-zh/actions/workflows/sync.yml)计划每天北京时间 **11:17** 检查官方 WebUI 2.x 和 Stalwart 1.x 的正式版。两者分别跟踪，因为服务端更新也可能带来新的设置项。当前采用的版本和提交见[上游版本记录](localization/upstream.json)。

发现新版本后，工作流会自动创建同步 PR。翻译检查、测试和构建全部通过后，才会合并并[发布中文包](https://github.com/ErzerLP/stalwart-webui-zh/actions/workflows/build.yml)。如果出现新词条、原文变更或合并冲突，PR 会列出待处理内容，现有下载地址继续提供上一次成功发布的版本。

## 参与翻译与本地构建

| 要修改的内容 | 对应文件 |
| --- | --- |
| 登录、按钮、提示等固定文案 | 对照[英文词条](src/i18n/en.json)修改[简体中文词条](src/i18n/zh-CN.json)，保留 `{{name}}` 等占位符。若英文有变动，校译后再更新[已审核的原文](tools/reviewed-en.json)。 |
| 服务端提供的菜单、表单与字段说明 | 修改 [schema 中文词典](src/i18n/schema-zh-CN.json)。检查失败时，报告会列出原文及其所在字段。 |

在仓库根目录运行以下命令。需要 Node.js 22.19 或更新版本、npm、Git、Bash、Python 3、jq 和 curl。

```bash
npm ci
bash tools/sync/check.sh   # 对照锁定版本的英文词条和服务端 schema 检查译文
bash tools/sync/test.sh    # 运行回归测试、类型检查和 ESLint
bash build.sh              # 生成可供 Stalwart 加载的 .ignore/webui.zip
```

<<<<<<< ours
本地调试可在 `.env.development.local` 中将 `VITE_API_BASE_URL` 指向测试服务器，再运行 `npm run dev`。如果你也 fork 了本仓库，需要在 GitHub 启用 Actions，并在 **Settings → Actions → General → Workflow permissions** 中允许工作流创建 PR，才能自动同步。

## 来源与许可
=======
| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | URL of the Stalwart server. Used for all API requests during development. In production builds (when empty or unset) requests are relative to the current origin. |
| `VITE_ACCESS_TOKEN` | When set, skips the OAuth flow entirely and uses this token for all requests. Useful for local development and testing. |
| `VITE_OAUTH_SCOPES` | Optional OAuth scopes. Omitted from the authorization request when empty. |

### OAuth client ID

The OAuth 2.0 client ID is not a build-time setting. It is read at runtime from a meta tag in `index.html`:

```html
<meta name="oauth-client-id" content="" />
```

The server rewrites the `content` attribute when it serves the page, so a single build works for any deployment. When no
client ID is configured the attribute is left empty and the panel falls back to `stalwart-webui`.

### Bypassing OAuth for development

Set `VITE_ACCESS_TOKEN` to a valid bearer token to skip the login page and go straight to the admin panel. You can obtain a token from the Stalwart server's token endpoint or use an API key:

```
VITE_ACCESS_TOKEN=your-bearer-token-here
```

### Running the dev server

```
npm run dev
```

This starts Vite's development server with hot module replacement, typically at `http://localhost:5173`.

## Testing

Unit and end-to-end tests are maintained in a separate repository.

## Building for production

```
npm run build
```

This runs the TypeScript compiler followed by Vite's production build. Output
goes to the `dist/` directory.

To preview the production build locally:

```
npm run preview
```

## Support

If you are having problems running Stalwart Mail Server, you found a bug or just have a question,
do not hesitate to reach us on [Github Discussions](https://github.com/stalwartlabs/mail-server/discussions),
[Reddit](https://www.reddit.com/r/stalwartlabs), [Discord](https://discord.gg/aVQr3jF8jd) or [Matrix](https://matrix.to/#/#stalwart:matrix.org).
Additionally you may purchase a subscription to obtain priority support from Stalwart Labs S.L.

## License

This project is dual-licensed under the **GNU Affero General Public License v3.0** (AGPL-3.0; as published by the Free Software Foundation) and the **Stalwart Enterprise License 3.0 (SELv3)**:

- The [GNU Affero General Public License v3.0](./LICENSES/AGPL-3.0-only.txt) is a free software license that ensures your freedom to use, modify, and distribute the software, with the condition that any modified versions of the software must also be distributed under the same license. 
- The [Stalwart Enterprise License 3.0 (SELv3)](https://stalw.art/legal/license) is a proprietary license designed for commercial use. It offers additional features and greater flexibility for businesses that do not wish to comply with the AGPL-3.0 license requirements. 
>>>>>>> theirs

原版 WebUI 由 Stalwart Labs LLC 开发。中文社区包附带对应源码、依赖锁文件、[AGPL-3.0 许可证](LICENSES/AGPL-3.0-only.txt)及第三方许可说明。服务端界面词典沿用了 woodchen-ink 等贡献者的译文，详见[词典来源与修改记录](src/i18n/NOTICE-schema.txt)。

Copyright (C) 2024, Stalwart Labs LLC
