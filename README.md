# Devraj Bhatta: Portfolio & Blog

Source for [devrajbhatta.com.np](https://devrajbhatta.com.np): a static, lightweight portfolio and blog hosted on GitHub Pages.

## How it works

| Part | Where |
| --- | --- |
| Homepage | `index.html` |
| Blog list / post template | `blog.html`, `post.html` |
| Legal pages | `privacy-policy.html`, `terms.html` |
| Styles | `assets/css/style.css`, `assets/css/blog.css` |
| Scripts (no libraries) | `assets/js/main.js`, `posts.js`, `progress.js`, `ads.js` |
| Blog posts | `blog/posts/<slug>.json` (written in the editor) |

## Writing posts

1. Open `/admin/` and sign in with a GitHub token (Contents: read & write on this repo).
2. Write and save a post. It is committed to `blog/posts/`.
3. The **Build & deploy site** GitHub Action runs automatically and publishes it in about a minute.

The build (`scripts/build-blog.mjs --prerender`) creates:

- a static, SEO-ready page for every post at `/blog/<slug>.html`
- `blog/index.json`, `feed.xml` (RSS) and `sitemap.xml`
- the latest post cards inside `blog.html` and `index.html`

## Deploying

GitHub → **Settings → Pages → Source: GitHub Actions**. Every push to `main` deploys the site.

## Google AdSense

Verification is already in place (`ads.txt` and the `google-adsense-account` meta tag).
After approval, set `enabled: true` in `assets/js/ads.js`, and optionally add ad-unit IDs.
