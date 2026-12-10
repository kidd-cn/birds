# 本地优先 + 云开关 与 头像素材规范 — 最终决议

> 状态:已采纳(2026-12)
> 适用范围:`miniprogram/` 云初始化与数据加载、`miniprogram/images/avatars/` 头像素材及其生成脚本
> 关联决议:图片显示见 `docs/decisions/image-display.md`

## 决议一:本地优先 + 云开关

### 1. 最终方案(权威实现)

- **云开关唯一入口**:`miniprogram/utils/config.js` 中 `CONFIG = { cloudEnabled: false, cloudEnvId: '' }`;`isCloudEnabled()` 要求**开关与环境 ID 同时满足**才算开启。
- **`miniprogram/app.js` 只在 `isCloudEnabled()` 为真时调用 `wx.cloud.init()`**;默认 `cloudEnabled: false`,即**本地优先**。
- **本地模式离线零错误**:不触发云初始化与云调用,页面数据全部来自 `miniprogram/utils/` 下的本地数据模块,离线打开即可完整体验。
- 云函数本体仍在 `cloudfunctions/`(8 个),仅在云开关开启并部署后才参与数据链路。

### 2. 开启云开发的条件

- 必须同时满足两个字段:`cloudEnabled: true` **且** 填入真实 `cloudEnvId`;只改开关不填 ID 时 `isCloudEnabled()` 仍为假,保持本地模式。
- **环境 ID 不再写在 `project.config.json`**:根目录配置文件只保留 `miniprogramRoot` / `cloudfunctionRoot` / `appid` 等工具配置,云环境归属应用代码侧的 `config.js`。
- 云函数部署与数据库权限步骤见 `CLOUD_DEPLOY_GUIDE.md`。

### 3. 后续约束

- 不要把云环境 ID 或云初始化判断散落到页面代码;一切云能力入口统一走 `config.js` 的 `isCloudEnabled()` / `getCloudEnvId()`。
- 新增云端能力时必须保持本地回退路径可用:云不可用不阻塞页面、不产生用户可见报错。

## 决议二:头像素材规范

### 1. 最终方案(权威实现)

- **路径与命名**:`miniprogram/images/avatars/<id>.png`,`<id>` 与 `miniprogram/utils/avatar-system.js` 的 `AVATARS` 一一对应(当前 13 张)。
- **规格**:200×200、徽章外透明底、单张 ≤ 8KB(8192 B)。
- **格式**:仅 PNG,**禁用 WebP**——本地 WebP 在部分基础库上的渲染兼容性不可靠(marker 图片翻车史见 `image-display.md`),头像经 `<image>` 标签渲染,统一用 PNG 规避。

### 2. 生成方式(确定性)

- 全部头像由 `scripts/generate-avatars.js` **确定性生成**:纯字符串模板拼 SVG、无随机数,重复运行输出一致;经 sharp 以 `compressionLevel: 9` 输出 PNG,脚本对单张超 8192 B 直接标记警告。
- **同名覆盖升级**:调整造型/配色 = 修改脚本后重跑 `node scripts/generate-avatars.js`,按 `<id>` 同名覆盖输出;文件名不变,则 `avatar-system.js` 里的引用与用户已解锁数据(`ownedAvatars` 按 `<id>` 记录)均无需改动。

### 3. 后续约束

- 不要向 `miniprogram/images/avatars/` 手工投放外部图片或改用其他命名;新头像先在 `avatar-system.js` 登记新 `<id>`,再用脚本生成同名 PNG。
- 单张超 8KB 时优先简化色块/细节压体积,不要改用 WebP 或放大尺寸。
