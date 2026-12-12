# Solarium (`donhelios.com`)

Personal cloud portfolio and tech blog for **Don Helios**, built with **Astro + Tailwind CSS** and self-hosted on **AWS S3 + CloudFront** via **GitHub Actions OIDC**, with **Sveltia CMS** at `/admin/`.

## Architecture

- **Site generator:** [Astro](https://astro.build/) (static HTML output in `dist/`)
- **Styling:** Tailwind CSS v4 (dark & light solar theme)
- **Content:** Markdown collections in `src/content/blog/` and `src/content/projects/` with optional `en` / `es` language tags and client-side filtering
- **CI/CD:** `.github/workflows/deploy.yml` builds and type-checks on every PR/push, and syncs `dist/` to S3 + invalidates CloudFront on `main` using keyless AWS OIDC
- **Browser CMS:** [Sveltia CMS](https://github.com/sveltia/sveltia-cms) at `https://donhelios.com/admin/` (`public/admin/`), authenticated via the hardened AWS Lambda GitHub OAuth proxy in `lambda/auth-oauth.mjs` (`https://auth.donhelios.com`)

## Local Development

Requires Node.js 22+ (24 LTS recommended):

```bash
npm install
npm run dev      # http://localhost:4321
npm run check    # TypeScript & Astro checks
npm run build    # Outputs static site to dist/
npm run preview  # Preview built site locally
```

## Updating the AWS Lambda OAuth Proxy (`decap-oauth-proxy`)

The Lambda source is version-controlled in [`lambda/auth-oauth.mjs`](./lambda/auth-oauth.mjs) (Node.js 22+ ESM runtime, zero npm dependencies):

```bash
export AWS_PROFILE=personal
cp lambda/auth-oauth.mjs /tmp/index.mjs
zip -j /tmp/auth-oauth.zip /tmp/index.mjs
aws lambda update-function-code \
  --function-name decap-oauth-proxy \
  --zip-file fileb:///tmp/auth-oauth.zip \
  --region us-east-2
rm -f /tmp/index.mjs /tmp/auth-oauth.zip
```

Required Lambda environment variables:
- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`
- `ALLOWED_ORIGIN=https://donhelios.com`

## Required GitHub Repository Secrets

- `AWS_ROLE_ARN` — IAM Role ARN configured for GitHub OIDC
- `S3_BUCKET_NAME` — Target S3 bucket name
- `CLOUDFRONT_DISTRIBUTION_ID` — CloudFront distribution ID for cache invalidation
- `EXCLUDE_FOLDER` *(optional)* — S3 prefix to preserve during `--delete` syncs (e.g. `bel`)
