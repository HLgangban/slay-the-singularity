<div align="center">

<img src="docs/images/title.jpg" width="100%" alt="弑神奇点，星辰猫娘 Gemini 手持卡牌的红黑白封面">

# SLAY THE SINGULARITY · 弑神奇点

**五位 AI 娘　/　134 种卡牌　/　十层算力深渊**

[试玩地址（首次部署后生效）](https://hlgangban.github.io/slay-the-singularity/)　·　[玩法与存档](docs/play.md)　·　[制作扩展](docs/modding.md)　·　[参与贡献](CONTRIBUTING.md)

</div>

从高塔底层选一条路。你可以让星辰偶替你追击，也可以把昂贵的龙息压在下一次思维链上。叠满三层破防或击碎敌人身上的格挡，按 **R** 发动奇点总攻击。机会可以留到本场后面的回合。

这是一个运行在浏览器中的单人卡牌构筑游戏。全部规则在本机执行，角色的技能由游戏逻辑驱动，无需账号、模型接口或 API 密钥。推荐桌面 Chrome 或 Edge 横屏游玩。

## 实机预览

| 选角与自定义种子 | 路线与种子分享 |
| --- | --- |
| ![白龙娘选角画面、雷达图和自定义种子](docs/images/select.jpg) | ![十层路线与地图右上角的种子复制按钮](docs/images/map.jpg) |
| **回合制战斗** | **存档管理** |
| ![手牌、角色、状态与敌方意图](docs/images/battle.jpg) | ![导出、复制、粘贴与文件导入](docs/images/save.jpg) |

## 选择出战角色

| 角色 | 机制 | 第一局可以试试 |
| --- | --- | --- |
| Gemini · 星辰猫娘 | Flash / Pro，星辰偶 | 用低费牌充能，切换 Pro 后打出群攻。回合末让星辰偶补刀 |
| GPT · 白龙娘 | Token，思维链 | 连打技能积攒 Token，让一张高费龙息结算两次 |
| Claude · 高塔圣女 | 戒律，圣盾反击 | 看准多段攻击叠格挡，用违禁降低伤害，逐段触发反击 |
| Grok · 哥特战斧娘 | 主动失血，弃牌暴击 | 弃牌触发夜袭，保留过载给处决牌 |
| DeepSeek · 蓝鲸娘 | 零费连携，延迟双倍 | 先把高输出牌放进队列，再用热插拔一次释放 |

每位角色有 25 种专属卡。另有 6 种通用牌和 3 种诅咒、15 件遗物、7 种事件，以及普通和噩梦两档难度。点牌或拖牌，数字键 1–9 选牌，E 结束回合，Esc 取消或打开设置。战斗演出含短暂白闪和镜头震动，可在设置中关闭。

## 复现一局，或带走整份进度

- **同图挑战**　选角页填入 `00C0FFEE`，或点击地图右上角的种子按钮。固定版本、角色、难度和操作序列即可复现战斗。换了决策，后续随机结果可能变化。
- **自动保存**　主菜单点「继续攀塔」。地图、待选奖励、商店货架、战斗阶段、牌堆与延迟队列都会保留。图鉴默认展示全卡，切换「已收集」可查看进度。
- **跨设备迁移**　进入「游戏设置」或「攀塔记录」，导出 `slay-the-singularity-save.json`，或复制 gzip + Base64 存档码。在另一台设备导入，预览后确认。导入会替换当前进度、最近 40 局记录、图鉴和设置。只约朋友同图挑战时请分享种子。
- **隐私**　存档留在当前浏览器的 localStorage 中，没有云端同步。存档码可解码，请按完整进度文件对待。旧版迁移和存储限制见 [玩法指南](docs/play.md)。

## 本地开发

需要 Node.js 22 或更高版本，以及 npm。克隆后进入项目根目录执行

```sh
npm install
npm run dev
```

打开 [本地游戏](http://127.0.0.1:4173/)。修改源码后刷新即可，Ctrl+C 停止服务。Windows 若限制 PowerShell 脚本执行，可将命令中的 `npm` 换成 `npm.cmd`。

| 命令 | 用途 |
| --- | --- |
| `npm ci` | 按锁文件安装依赖，适用于干净检出和持续集成 |
| `npm run build` | 生成 GitHub Pages 站点，入口为 `dist/index.html` |
| `npm run build:offline` | 生成可双击运行的 `dist-offline/Slay-the-Singularity.html` |
| `npm test` | 验证玩法、种子、坏档拒绝、存档往返和模拟攀塔 |
| `npm run test:browser` | 用本机 Chrome 跑离线版、嵌套子路径、剪贴板、恢复和高像素比测试 |
| `npm run atlas` | 在 `test-artifacts/atlas.jpg` 生成原版布局的全卡图鉴 |

浏览器测试使用 Playwright Core。默认启动已安装的 Chrome，也可用 `CHROME_PATH` 指向可执行文件。静态站点需要 HTTP(S) 服务以允许 WebGL 读取纹理，双击游玩请使用离线单文件。

## GitHub Pages 部署

1. 把项目提交到公开仓库的 `main` 分支，确保包含 [部署工作流](.github/workflows/deploy.yml)。
2. 在 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
3. 在 **Actions → Deploy game to GitHub Pages** 查看部署。如果首次推送早于 Pages 设置，点 **Run workflow**，选择 `main`。完成后使用 `github-pages` 环境显示的地址。

之后推送到 `main` 会先执行测试与构建，再发布 `dist/`。项目站点默认地址格式为 `https://<owner>.github.io/<repository>/`，Fork 后请修改本页顶部的试玩链接。自定义域名以仓库 Pages 设置为准。部署配置参考 [GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) 与 [发布源设置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

## 扩展与项目结构

新增卡牌时，在 [src/mods.js](src/mods.js) 末尾追加卡牌数据，给 `public/assets/` 添加同名插画。新增角色还涉及卡池索引、战斗状态、初始遗物、眼部锚点、图鉴和存档迁移。完整步骤、示例与兼容规则见 [Mod 开发指南](docs/modding.md)。

| 文件 | 职责 |
| --- | --- |
| `src/content.js`、`src/expansion.js`、`src/mods.js` | 角色、卡牌、遗物、事件、敌人与扩展 |
| `src/game.js`、`src/save.js` | 纯规则、种子随机序列、版本化存档与校验 |
| `src/main.js`、`src/views.js`、`src/ui.css` | 页面、操作、动画、分享和弹窗 |
| `src/stage.js`、`src/foil.js`、`src/audio.js` | Three.js 骨骼网格、卡牌反光与 Web Audio 音效 |
| `public/assets/`、`src/assets/icons.js` | 原尺寸角色图、插画图集、场景与 SVG 图标 |
| `build.mjs` | esbuild 打包、字体复制、相对资源 URL、开发服务器 |

渲染使用原始立绘分辨率及浏览器设备像素比。跨屏和缩放会重新对齐画布，慢帧不会永久降低画质。实际清晰度与帧率受源图、显示缩放和图形设备影响。禁用 WebGL 2 时使用简化的 Canvas 动画。

## 开源与贡献

欢迎提交带有复现种子、角色、难度和操作步骤的 Issue 或 PR。详见 [贡献指南](CONTRIBUTING.md)。项目源代码使用 [MIT 许可证](LICENSE)。第三方库与字体许可收录在 [NOTICE.txt](NOTICE.txt)。角色原设和生成图集的来源见 [美术记录](docs/art.md)。本项目为独立创作，名称与标志不代表相关厂商授权或背书。
