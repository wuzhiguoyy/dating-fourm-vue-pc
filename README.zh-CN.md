<div align="center">

# soulmdo · PC

**同频社交与交友聊天平台的 PC 桌面端 · 运行中的生产项目源码**

[在线体验](https://pc.soulmdo.com/) · [GitHub 仓库](https://github.com/wuzhiguoyy/dating-fourm-vue-pc) · [官网](https://soulmdo.com/) · [English README](README.md)

![Vue](https://img.shields.io/badge/Vue-3.4.38-42b883?style=flat-square&logo=vue.js&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A518-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-4c6b60?style=flat-square)

</div>

---

## 开源引流 / 合作

> ### 想要社交、交友软件的联系我：微信 `wxgsdc`
>
> 社交 / 交友软件定制、相似产品开发、部署咨询与开源交流  
> 添加微信请备注 **soulmdo**，也欢迎在 GitHub 提 Issue 或 Pull Request。
>
> 英文 README 与英文页面标题/摘要为主入口；PC 原有表单与界面控件文案目前仍为简体中文，尚未接入独立语言切换。

这不是一份只有登录页的演示模板。**`https://pc.soulmdo.com` 是正在运行的生产站点**，本仓库就是它使用的 PC 前端源码：从发现同频的人、动态广场、私信聊天，到发布、通知、个人主页、隐私和账号安全，覆盖了完整的 PC 使用链路。

源码公开用于学习、交流、技术展示和开源获客；生产域名、品牌、后端、私密凭据和用户数据不随仓库分发。

## 界面预览

| PC 欢迎页 | PC 聊天工作区 |
| :---: | :---: |
| ![PC 欢迎页](docs/screenshots/welcome.jpg) | ![PC 聊天工作区](docs/screenshots/chat.jpg) |

**PC 动态广场 · 居中单列信息流**

![PC 动态广场](docs/screenshots/moments.jpg)

## 可以做什么

- **同频发现**：共同兴趣、年龄、地区筛选，以及同频推荐与在线优先。
- **动态广场**：推荐 / 最新 / 同城，图片、文字和视频动态，点赞、评论、分享。
- **即时私信**：最近对话、在线状态、未读提醒、图片消息、撤回与本地会话记录。
- **语音通话**：WebRTC 语音通话信令、来电 / 去电 / 通话中状态，不做云端录音存储。
- **发布内容**：图片、文章、视频，最多 9 图，支持分片和断点续传。
- **通知中心**：私信、互动、系统消息与已读状态。
- **个人主页与我**：资料、兴趣、动态、获赞和浏览数据。
- **账号与隐私**：隐私开关、账号安全、登录设备、黑名单、举报与申诉。
- **完整 PC 视觉体系**：深绿窄导航、1680px 大工作区、聊天三栏、900px 动态信息流、宽屏认证与资料引导。
- **英文主搜索入口基础**：独立标题与描述、Canonical、Open Graph、Twitter Card、JSON-LD、robots.txt、sitemap.xml、站点图标与 manifest。

## 技术结构

- **Vue 3.4.38**，无打包器的浏览器端单文件组件加载器（`.vue` 即源码）
- 原生 ES Modules、基于 hash 的轻量路由、Vue 响应式状态
- 本地私信存储、上传、加密请求、Google 登录与 WebRTC 信令的浏览器端实现
- 零构建依赖即可运行，Vue 浏览器运行时已固定收录在 `vendor/`，不依赖外部 CDN
- PC 样式全部在本仓库中维护；宽屏页面由 `pc.css` 统一承接

```text
dating-fourm-vue-pc/
├─ src/
│  ├─ pages/         34 个 PC 页面：发现、动态、聊天、我、发布、认证等
│  ├─ components/    BottomNav / SelectField / GoogleSignIn
│  ├─ router/        hash 路由、登录态守卫、英文页面标题与描述
│  ├─ api/           请求、加密、上传
│  ├─ store/         会话状态、本地私信（IndexedDB）
│  ├─ realtime/      信令与语音通话
│  ├─ styles/        基础视觉与响应式样式
│  └─ utils/
├─ docs/screenshots/ README 展示图
├─ vendor/           Vue 3.4.38 浏览器运行时与 MIT 许可
├─ icons/            PWA / Apple Touch 图标
├─ pc.css            PC 宽屏设计系统
├─ index.html        搜索入口与元数据
├─ robots.txt / sitemap.xml / site.webmanifest
└─ server.mjs        独立本地服务：静态资源、/api 代理、上传代理
```

## 本地运行

环境要求：**Node.js 18+**。仓库只包含前端；完整功能需要可访问的后端 API。

```powershell
git clone https://github.com/wuzhiguoyy/dating-fourm-vue-pc.git
cd dating-fourm-vue-pc
npm install
npm run dev
```

打开 `http://127.0.0.1:5174`。生产入口是 `https://pc.soulmdo.com/`。

常用环境变量：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `5174` | PC 本地服务端口 |
| `BACKEND_URL` | `http://127.0.0.1:8383` | Spring API 地址 |
| `MINIO_ENDPOINT` | 本机配置 | MinIO 预签名上传的允许域名，必须与后端一致 |
| `PRODUCT_ASSET_ROOT` | 仓库根目录 | 包含 `assets/photos`、`assets/fonts` 的素材目录，部署时可按实际路径设置 |
| `AUDIO_ROOT` | `D:/MP3` | 语音素材目录，部署时按实际路径设置 |

> 默认路径是按生产工作环境写的；开源部署请通过环境变量改为自己的目录，生产密钥和后台配置不要提交到仓库。

## 参与贡献

1. Fork 仓库并创建 `feat/xxx` 分支。
2. 保持页面风格一致，提交前在 `1536×900` 与 `1905×960` 宽度检查。
3. 提交变更并发起 Pull Request；Issue 中请说明复现步骤或截图。

## License

本项目以 **MIT License** 开源，详见 [LICENSE](LICENSE)。  
如需社交 / 交友软件定制或商业合作，请联系微信 **wxgsdc**。
