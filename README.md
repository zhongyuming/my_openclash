# OpenClash + Mihomo 自定义规则

这是一套适合长期维护的 OpenClash + Mihomo 配置模板。个人域名分别保存在 `rules/*.list` 中；无论使用配置订阅还是完整 YAML，最终都由路由器上的 Mihomo `rule-providers` 每 86400 秒检查更新。以后通常只需要修改规则文件，无需反复编辑整份配置。

## 目录结构

```text
custom-openclash-rules/
├─ README.md
├─ config/
│  ├─ mihomo.yaml
│  ├─ base.yaml
│  └─ subconverter.ini
└─ rules/
   ├─ my-proxy.list
   ├─ my-direct.list
   ├─ my-ai.list
   ├─ my-dev.list
   └─ my-reject.list
```

文件用途：

- `config/mihomo.yaml`：OpenClash/Mihomo 主配置模板，包含订阅提供器、策略组、远程规则提供器和规则顺序。
- `config/subconverter.ini`：OpenClash“配置订阅”页面使用的远程自定义转换模板。
- `config/base.yaml`：subconverter 生成 Mihomo 配置时使用的基础配置。
- `rules/my-proxy.list`：交给“我的代理网站”策略组。
- `rules/my-direct.list`：交给“我的直连网站”策略组。
- `rules/my-ai.list`：交给“AI”策略组。
- `rules/my-dev.list`：交给“编程开发”策略组，补充公共开发分类。
- `rules/my-reject.list`：交给“我的拒绝网站”策略组，默认拒绝连接。

## 首次使用前替换占位符

在 `config/mihomo.yaml` 中替换：

```text
YOUR_GITHUB_USERNAME   -> 你的 GitHub 用户名
YOUR_GITHUB_REPOSITORY -> 你的仓库名
```

例如仓库地址是 `https://github.com/alice/openclash-rules`，对应规则地址应为：

```text
https://raw.githubusercontent.com/alice/openclash-rules/main/rules/my-proxy.list
```

`YOUR_SUBSCRIPTION_URL` 只应在路由器上的本地配置副本中替换。不要把真实机场订阅地址、Token、密码、节点或其他凭据提交到 GitHub。建议先把模板上传，再下载/复制到路由器，最后只在路由器上填写订阅地址。

订阅地址必须返回 Clash/Mihomo 可识别的代理节点提供器内容。如果机场只提供“完整配置订阅”而不是节点订阅，需要先使用机场提供的 Clash 订阅地址或可信的本地转换方式。

## 添加自定义规则

五个规则文件均使用 Mihomo `classical + text` 格式，每行一条规则，不需要 `payload:`：

```text
DOMAIN-SUFFIX,example.com
DOMAIN,login.example.com
DOMAIN-KEYWORD,example
```

按用途编辑对应文件：

- 需要代理：`rules/my-proxy.list`
- 需要直连：`rules/my-direct.list`
- AI 服务：`rules/my-ai.list`
- 编程语言、开发文档与工具：`rules/my-dev.list`
- 需要拒绝：`rules/my-reject.list`

当前仍为空的直连和拒绝列表保留了 `DOMAIN-SUFFIX,placeholder.invalid`。这是无害的保留域名占位规则，用来避免某些旧版核心拒绝加载完全空白的规则集；添加真实规则后可以保留，也可以删除。

规则按“拒绝 > 直连 > AI > 开发 > 代理”的顺序匹配。新增域名尽量不要重复放入多个文件；如果重复，排在前面的规则生效。GitHub、npm 等少量预置开发规则在 `my-proxy.list` 保留兼容条目，供尚未更新配置的设备继续使用；新配置优先命中 `MyDev`。所有自定义规则均放在 `ChinaDomain`、`GEOIP` 和 `MATCH` 之前，防止被大范围规则提前命中。

## 公共境外数据库

配置采用“默认直连、命中规则才分流”的黑名单模式：

1. `rules/*.list`：你可以直接维护的高优先级规则；其中代理、AI 和开发列表预置了一组常用核心域名。
2. Mihomo GEOSITE：使用 `gfw`、`category-scholar-!cn`、`category-social-media-!cn`、`category-browser-!cn`、`category-anticensorship` 和 `category-vpnservices` 等精确分类。
3. 未命中前面个人或服务分类的中国域名和中国 IP 直连，最终 `MATCH/FINAL` 也是 `DIRECT`。未列入任何规则的境外网站同样直连；若需要代理，将域名加入 `my-proxy.list`，开发站点则加入 `my-dev.list`。

GEOSITE 分类主要来自 [v2fly/domain-list-community](https://github.com/v2fly/domain-list-community)，Mihomo 数据由 [MetaCubeX/meta-rules-dat](https://github.com/MetaCubeX/meta-rules-dat) 提供。没有直接引入 blackmatrix7 的完整 Global 列表，因为它规模较大，而且会让大量未明确指定的网站自动走代理；在 R2S 上使用精确分类更符合按需分流模式。

## 编程开发独立策略组

“编程开发”默认跟随“主代理”，可独立切换六个地区的自动组、手动节点组或 `DIRECT`。如果只是跟随相同节点，创建分类本身不会提高网速；可在此组选择不同地区/节点，对访问慢的具体站点比较效果。

公共 `GEOSITE,category-dev` 覆盖 Python、Go、Rust、Java、Node.js、GitHub、包仓库、文档以及部分开发工具、软件源和建站平台，范围比“语言官网”更广。内容由已有的 Mihomo geodata 更新，无需额外引入第三方规则提供器。已标注为国内的 `category-dev@cn` 优先直连，减少这些域名及 CDN 绕路；其他需要直连的例外放到 `my-direct.list`。公共分类仍可能遗漏域名或使用过期记录，实际范围以当前 geodata 为准。

`my-dev.list` 明确收录 Node.js（含子域名和下载地址）、常见语言官网、MDN、Microsoft Learn、前后端框架及构建工具；并补充 Stack Overflow、Stack Exchange、Dev.to、Hashnode、Hacker News、V2EX、FreeCodeCamp、各语言技术论坛和国际编程练习站。Python、Rust 等语言域名的子域名已包含其官方论坛。公共开发分类会继续补充此列表以外的网站；尚未收录的站点直接加到 `my-dev.list`。

GitHub、npm、Stack Overflow 等规则在 `MyDev` 中优先归组，`my-proxy.list` 同时保留兼容条目，避免设备尚未更新配置时失去旧有分流。个人拒绝、直连和 AI 规则优先于开发列表；未命中个人规则的开发分类放在微软、GFW、国内和兜底规则之前，避免开发站先被这些规则接管。CSDN、博客园、掘金、SegmentFault、开源中国及力扣中国等国内站点沿用原有直连分流；如需改动可以放入相应个人列表。规则按域名匹配，无法仅根据路径识别 Reddit 的编程版块，Reddit 仍按原来的“我的代理网站”分流。

首次使用此功能，需先将 `config/subconverter.ini`、`config/base.yaml`、`config/mihomo.yaml` 和规则文件一并推送，再由你在 OpenClash“配置订阅”点击“更新配置”并重新载入，确认面板中出现“编程开发”及规则提供器 `MyDev`。之后只修改 `my-dev.list` 时，推送后刷新 `MyDev` 或等待每日自动更新即可。

验证时重新访问目标站，在连接记录中检查命中 `MyDev` 或 `GEOSITE,category-dev`，代理链应包含“编程开发”。若换节点仍慢，需结合具体域名排查节点链路、DNS 或目标服务器；仅凭“访问慢”无法确定是哪一项。

## Steam 独立策略组

Steam 使用独立的 `select` 策略组，默认选择 `DIRECT`，也可以选择“主代理”、六个地区的自动组或手动节点组。选择某地区手动组后，再进入该组选择具体节点。

`GEOSITE,steam,Steam` 覆盖当前 geodata 已收录的 Steam 商店、社区、内容分发和下载域名，放在微软、国内游戏、通用游戏及中国域名等规则之前。个人 `rules/*.list` 仍拥有更高优先级；Steam 域名若已写入个人规则，会先执行个人规则。使用相同的 Steam/CDN 域名时，下载也会跟随该组选择；其他游戏独立的服务器 IP 或未收录域名不保证被此规则覆盖。

添加策略组后，需在 OpenClash“配置订阅”中点击“更新配置”，再由你手动重新载入生成的配置；只刷新 MyProxy 等规则提供器不会新增策略组。之后在 Dashboard 选择 Steam 的出口，并在连接记录中确认目标命中 `GEOSITE,steam`、代理链显示 Steam。已有连接可能沿用旧出口，重新连接 Steam 后再验证。

## 导入 OpenClash

### 方式一：配置订阅自动更新（推荐）

在 OpenClash 的“配置订阅”页面添加或编辑订阅：

1. “订阅地址”填写机场订阅地址；不要把机场地址写入 GitHub。
2. “订阅转换模板”选择“自定义模板”。
3. 自定义模板地址填写：

   ```text
   https://raw.githubusercontent.com/zhongyuming/my_openclash/main/config/subconverter.ini
   ```

4. 配置文件名可填写 `my`，目标格式选择 Clash/Mihomo（Meta）。
5. 建议把自动更新设为“每天”，选择低使用时段。
6. 将 OpenClash 的“使用规则集”设为“启用”，否则 `MyProxy` 等 Rule Provider 可能不会被加载。
7. 保存后点击“更新配置”，完成后切换到生成的配置并启动 OpenClash。

首次更新配置订阅时，subconverter 会读取 `subconverter.ini` 和 `base.yaml`，生成个人规则和 Telegram IP 规则的 `RULE-SET` 引用。之后个人 `rules/*.list` 与 Telegram IP 数据由路由器上的 Mihomo 直接下载，不再依赖第三方转换服务器缓存。

五个个人 Rule Provider 均设置了 `proxy: 主代理`，规则更新通过代理下载 GitHub Raw。建议关闭 OpenClash 的“GitHub 地址修改”，避免 Raw 地址被改写成可能存在旧缓存的 jsDelivr 地址；临时更新失败时，Mihomo 会继续使用已经下载到路由器的本地规则文件。

> 首次应用这套新模板后，应在 Dashboard 的规则提供器页面看到 `MyProxy`、`MyDirect`、`MyAI`、`MyDev`、`MyReject` 和 `TelegramIP`。

### 方式二：本地导入完整 Mihomo YAML

1. 先把本仓库设为公开仓库，并确认五个个人规则的 `raw.githubusercontent.com` 地址能直接打开纯文本内容。
2. 下载 `config/mihomo.yaml`，替换 GitHub 用户名、仓库名。
3. 在这份本地副本中替换 `YOUR_SUBSCRIPTION_URL`，不要把替换后的文件重新提交到公开仓库。
4. 在 OpenClash 的“配置文件订阅/配置文件管理”页面上传本地 YAML；不同 OpenClash 版本菜单名称可能略有差异。
5. 也可以通过 SSH 把文件放到 `/etc/openclash/config/mihomo.yaml`，然后在 OpenClash 中选择并启用该配置。
6. 运行模式选择规则模式，核心选择 Mihomo/Meta 内核，保存并启动 OpenClash。
7. 首次启动后检查“代理集”和“规则集”页面，确认机场订阅和七个远程规则提供器都已成功加载。

OpenClash 可能接管或改写端口、DNS、控制器地址及 provider 本地路径；最终生效内容应以 OpenClash 运行时配置为准。

## 更新规则

配置订阅模式（推荐）的更新流程：

1. 修改相应的 `rules/*.list`。
2. 提交并推送到 GitHub 的 `main` 分支。
3. 等待 Mihomo 的 86400 秒更新周期，或在 Dashboard 的 Rules/规则提供器页面手动刷新相应 provider。
4. 规则提供器更新后无需重新生成机场节点配置；已有连接可能仍沿用旧策略，可断开连接或重启 OpenClash 后测试。

只有 `subconverter.ini` 或 `base.yaml` 本身发生变化时，才需要在“配置订阅”页面点击“更新配置”并重新载入生成配置。

## 查看规则是否命中

- 在 OpenClash Dashboard 的 Connections/连接页面查看目标域名、命中的规则和最终策略组。
- 把 OpenClash 日志级别临时调为 `debug`，访问目标网站后搜索域名、`RULE-SET` 名称或策略组名称。
- 在 Rules/规则提供器页面确认 `MyProxy`、`MyDirect`、`MyAI`、`MyDev`、`MyReject`、`TelegramIP` 已加载，更新时间和规则数量符合预期。
- 可通过 SSH 检查生成配置是否包含 provider 和引用：`grep -nE 'MyProxy|TelegramIP|RULE-SET' /etc/openclash/config/my.yaml /etc/openclash/my.yaml 2>/dev/null`。
- 可检查本地缓存是否含目标域名：`grep -R -n "example.com" /etc/openclash/rule_provider 2>/dev/null`。
- 测试结束后把日志级别改回 `info`，减少 R2S 的日志和存储开销。

## 外部规则下载失败排查

按以下顺序检查：

1. 仓库是否公开，默认分支是否确实叫 `main`。
2. `YOUR_GITHUB_USERNAME` 和 `YOUR_GITHUB_REPOSITORY` 是否已完全替换，大小写及路径是否正确。
3. 在浏览器中直接打开 raw URL，确认 HTTP 状态为 200，内容是纯文本而不是 GitHub 登录页或 404 页面。
4. 路由器的系统时间、DNS、默认网关和 HTTPS 证书是否正常。
5. OpenClash 日志中是否出现超时、TLS、路径权限、`format: text` 或规则解析错误。
6. Mihomo 核心是否足够新；`classical + text` 必须显式配置 `format: text`。
7. 如果只有 `raw.githubusercontent.com` 无法访问，可检查 OpenClash 的 GitHub 地址修改/CDN 设置；修改后再次刷新 provider。
8. `ChinaDomain` 和 `TelegramIP` 来自 MetaCubeX。若自定义规则正常而它们加载失败，重点检查 MetaCubeX URL、MRS 支持和核心版本。

## 隐私与公开仓库提醒

GitHub 公开仓库中的域名列表任何人都可以查看，也可能被搜索引擎、镜像或历史提交长期保存。不要提交私人内网域名、设备名称、公司内部地址、邮箱、Token、密码或任何不希望公开的信息。

一旦订阅地址或 Token 被提交，即使随后删除文件，仍可能留在 Git 历史中。发现泄漏时应立即在服务商处重置订阅链接或 Token，而不是只删除最新提交。

## 依赖与兼容性说明

- 五份个人规则完全由本仓库维护。
- 大范围规则只保留一个 MetaCubeX MRS provider：`ChinaDomain`（中国域名）；另有一个 Telegram 专用 IP CIDR provider：`TelegramIP`。不加载 `ProxyLite/geolocation-!cn`，避免所有境外域名自动走代理。
- Microsoft、Netflix、YouTube、Steam、Telegram 域名、AI、编程开发和游戏使用 Mihomo 内置 `GEOSITE` 数据；Telegram IP 由 `TelegramIP` 覆盖。`GEOIP` 只用于 `private` 和 `CN`。
- `category-dev`、`category-dev@cn`、`category-ai-!cn`、`category-games@cn` 等 GEOSITE 标签依赖当前 Mihomo geodata。若所用 OpenClash/Mihomo 版本的数据集不包含某标签，需升级 geodata/核心，或删除对应规则后改用自己的 classical 规则。
- 部分机场节点名称不含国家/地区关键词，会被地区正则漏掉；这属于节点命名兼容性问题，可按机场实际节点名调整 `filter`。
- 如果某地区没有匹配节点，相关自动/手动组可能为空。可修改正则，或从上层策略组中暂时移除该地区组。
- DNS、TProxy、redir-port 是否由 OpenClash 接管取决于插件版本及覆写设置。R2S 上应以 OpenClash 生成的运行时配置和启动日志为准。

## 上传到 GitHub

配置中的 raw URL 假定 `rules/` 位于 GitHub 仓库根目录。当前项目已经按这一结构组织；如果复制到其他仓库，也不要把整个项目再嵌套一层。

目标仓库根目录应当看到：

```text
README.md
config/mihomo.yaml
config/base.yaml
config/subconverter.ini
rules/my-proxy.list
rules/my-direct.list
rules/my-ai.list
rules/my-dev.list
rules/my-reject.list
```

确认文件中仍然没有真实订阅地址或凭据后，在目标仓库根目录执行：

```bash
git status
git add README.md config rules
git diff --cached
git commit -m "Add maintainable OpenClash rules"
git push origin main
```

如果选择把本目录原样放进另一个仓库的 `custom-openclash-rules/` 子目录，五个个人 provider URL 必须相应改成 `.../main/custom-openclash-rules/rules/文件名`；否则 GitHub 会返回 404。为了保持模板中约定的统一 URL，推荐把本目录内容作为仓库根目录发布。

执行 `git diff --cached` 时再次搜索 `YOUR_SUBSCRIPTION_URL` 的替换位置，确认没有意外提交真实链接。

## Windows Clash Verge Rev 订阅

Windows 订阅由 `windows/` 下的 Cloudflare Worker 提供。构建时直接读取
`config/mihomo.yaml` 的规则顺序和规则提供器。Windows 和 OpenClash 的五个个人
规则集都引用本仓库 `main` 分支的 `rules/*.list`。日常添加域名只改对应的
`.list` 并推送一次，两端各自按 86400 秒更新，也可以手动刷新规则提供器。
如果修改规则顺序或增删规则提供器，需要重新部署 Worker，并按 OpenClash
当前的配置方式更新路由器。使用 subconverter 时，策略定义仍由
`config/subconverter.ini` 管理。

### 部署 Cloudflare Worker

在已有 Cloudflare 账号的情况下，Workers 免费计划和自带 HTTPS 的
`workers.dev` 地址适合个人订阅，无需购买域名或维护服务器。
先确保 Windows 能访问实际的 `workers.dev` 地址，并且 Worker 能访问供应商
订阅。若本地访问该域名不稳定，可绑定自己已有且可达的域名。

在仓库根目录运行以下 PowerShell 命令。Wrangler 登录时会打开浏览器：

```powershell
Set-Location windows
npm ci
npx wrangler login
npm run deploy
npx wrangler secret put ACCESS_TOKEN
npx wrangler secret put PRIMARY_SUB_URL
# 已有短期订阅时再设置
npx wrangler secret put BACKUP_SUB_URL
```

`ACCESS_TOKEN` 使用下面命令生成的 64 位小写十六进制字符串。请保存它，
并在 Wrangler 提示时粘贴。两个上游地址使用供应商提供的 HTTPS
Clash/Mihomo 订阅，响应需包含实际节点组成的 `proxies` 列表。

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

在 Clash Verge Rev 的「订阅」中导入部署输出的域名对应的完整地址，
将下方的 `ACCESS_TOKEN` 换成刚才设置的值，然后启用该配置。

```text
https://my-clash-subscription.<你的子域名>.workers.dev/profile/ACCESS_TOKEN.yaml
```

这个链接可以下载你的节点，应像密码一样保存。供应商地址保存在 Worker
Secrets 中。Worker 只转发供应商响应中的节点，分流和策略组由仓库配置决定。

### 日常切换与换供应商

- 新配置中的「主代理」默认选「长期主用」。需要临时补充流量时手动选择
  「短期备用」，用完后手动切回。默认直连和拒绝的规则仍由各自的策略处理。
- 第一次添加备用订阅后，刷新一次 Windows 的主订阅，「短期备用」就会出现。
- 以后换短期供应商，在 `windows/` 执行
  `npx wrangler secret put BACKUP_SUB_URL`，然后在 Clash Verge Rev 刷新备用
  节点提供器，或等待每小时自动更新。主订阅链接和长期节点提供器地址无需更改。
- 暂停备用时，先切回长期，再执行
  `npx wrangler secret delete BACKUP_SUB_URL`，并刷新主订阅。
