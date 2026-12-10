# Solarium (`donhelios.com`)

Personal cloud portfolio and tech blog for **Don Helios**, built with **Astro + Tailwind CSS** and self-hosted on **AWS S3 + CloudFront** via **GitHub Actions OIDC**.

## Architecture

- **Site generator:** [Astro](https://astro.build/) (static HTML output in `dist/`)
- **Styling:** Tailwind CSS v4 (dark solar theme)
- **Content:** Markdown collections in `src/content/blog/` and `src/content/projects/` with optional `en` / `es` language tags and client-side filtering
- **CI/CD:** `.github/workflows/deploy.yml` builds on every PR/push and syncs `dist/` to S3 + invalidates CloudFront on `main` using keyless AWS OIDC
- **Browser CMS (both configured — keep whichever you prefer):**
  - **Pages CMS:** `.pages.yml` — log in at [app.pagescms.org](https://app.pagescms.org) with GitHub (zero AWS Lambda needed)
  - **Sveltia CMS:** `public/admin/` — live at `https://donhelios.com/admin/` using the hardened AWS Lambda OAuth proxy in `lambda/auth-oauth.mjs`

## Local Development

Requires Node.js 20+ (22 LTS recommended):

```bash
npm install
npm run dev      # http://localhost:4321
npm run check    # TypeScript & Astro checks
npm run build    # Outputs static site to dist/
npm run preview  # Preview built site locally
```

## Trying the Two CMS Options

### Option 1: Pages CMS (no AWS Lambda required)
1. Push this repo to `main`.
2. Visit [app.pagescms.org](https://app.pagescms.org) and sign in with GitHub.
3. Select `Don-Helios/donhelios-web` — `.pages.yml` is detected automatically.
4. If you stick with Pages CMS, you can delete `public/admin/`, `lambda/`, and retire your AWS Lambda + API Gateway (`auth.donhelios.com`).

### Option 2: Sveltia CMS (self-hosted at `donhelios.com/admin/`)
1. Replace your AWS Lambda function code with [`lambda/auth-oauth.mjs`](./lambda/auth-oauth.mjs) (uses Node.js 20/22 ESM runtime, zero npm dependencies).
2. Confirm these Lambda environment variables are set:
   - `GITHUB_CLIENT_ID`
   - `GITHUB_CLIENT_SECRET`
   - `ALLOWED_ORIGIN=https://donhelios.com`
3. Visit `https://donhelios.com/admin/` and sign in with GitHub.
4. If you stick with Sveltia CMS, you can delete `.pages.yml`.

## Required GitHub Repository Secrets

The deployment workflow expects these existing secrets:
- `AWS_ROLE_ARN` — IAM Role ARN configured for GitHub OIDC
- `S3_BUCKET_NAME` — Target S3 bucket name
- `CLOUDFRONT_DISTRIBUTION_ID` — CloudFront distribution ID for cache invalidation
- `EXCLUDE_FOLDER` *(optional)* — S3 prefix to preserve during `--delete` syncs
