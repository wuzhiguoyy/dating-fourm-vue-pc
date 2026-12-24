# GitHub publishing and discovery checklist

This repository is the public PC frontend source for `https://pc.soulmdo.com/`. Its documentation and search metadata are English-first for a global audience.

## Repository About

**Description**

```text
soulmdo PC — open-source social & dating app frontend built with Vue 3. Interest-based discovery, moments feed, private chat, publishing and WebRTC voice calls in a wide-screen desktop UI. MIT licensed.
```

**Website**

```text
https://pc.soulmdo.com/
```

**Topics**

```text
soulmdo, dating-app, open-source-dating-app, social-network, open-source-social-network, vue3, vue, desktop-app, web-app, chat-app, instant-messaging, webrtc, voice-chat, interest-based-dating, friendship-app, frontend, single-page-app, mit-license, javascript, html
```

Upload `og-cover.png` as the repository Social preview image.

## Push the prepared commit

The commit is prepared locally on `main`. Review it and push when ready:

```powershell
cd D:\sort\github\dating-fourm-vue-pc
git log -1 --stat
git push origin main
```

Keep `.idea/`, local backend configuration and production keys out of Git.

## Make the PC app discoverable

The repository is ready, but customers will find the PC app only after the updated files are published at `https://pc.soulmdo.com/` and search engines are asked to index it:

1. Deploy the updated repository to `https://pc.soulmdo.com/`.
2. Add the `pc.soulmdo.com` property in Google Search Console, submit `https://pc.soulmdo.com/sitemap.xml`, and request indexing for `/`.
3. Verify the site in Bing Webmaster Tools and submit the same sitemap.
4. Check that `https://pc.soulmdo.com/robots.txt` is reachable and references the sitemap.
5. Link to `https://pc.soulmdo.com/` from the official website, GitHub repositories, WeChat posts and public profiles. External mentions are what make the page visible beyond on-page metadata.
6. Use Search Console's Performance report after a few days to see which search terms are bringing people to the page.

## What is ready in this repository

- English `README.md` as the primary README, with Chinese documentation in `README.zh-CN.md`
- English metadata in `index.html`: title, description, keywords, Open Graph and Twitter Card
- 34 English route titles and descriptions in `src/router/index.js`
- JSON-LD `WebSite`, `Organization` and `WebApplication`, including `license`, `codeRepository` and feature list
- `canonical`, `en` / `x-default` alternates, a 1200×630 `og-cover.png`, sitemap, robots.txt, manifest and icons
- Local photos and compact WOFF2 font subsets (no external CDN or production-machine folder needed)
- GitHub URLs in `package.json` and docs; original Chinese README preserved as `README.zh-CN.md`

## Interface language

The existing PC interface strings are Simplified Chinese and do not have an i18n layer yet. That separate UI localization is not changed by this repository-only documentation pass; translating the form labels, toasts and page text would need a dedicated review on real device/browser flows.
