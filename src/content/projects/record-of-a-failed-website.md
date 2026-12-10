---
title: "Record of a Failed Website [IT IS OKAY TO FAIL]"
description: "Lessons learned from my first attempt self-hosting Solarium on AWS S3, CloudFront, Jekyll, and Decap CMS."
pubDate: 2025-07-20
lang: en
category: Cloud & DevOps
tags:
  - aws
  - s3
  - cloudfront
  - github-actions
image: /images/danist-soh-8gg2ne_utcm-unsplash.jpg
repoUrl: https://github.com/Don-Helios/donhelios-web
liveUrl: https://donhelios.com
featured: true
draft: false
---

## Initial Assessment and Path Forward

**Problem Identified**: The original Jekyll theme was cloned instead of properly installed as a gem, creating a "Frankenstein" setup.

**Decision Made**: Clean up the repo and move toward a maintainable static architecture while keeping the AWS self-hosting foundation.

**Rationale**:
- Keep existing AWS S3 / CloudFront integration
- Avoid unnecessary platform lock-in
- Maintain full control over the GitHub Actions OIDC deployment pipeline
- Learn cloud engineering, Git workflows, and serverless auth by doing

## Summary of Early Iterations

### Infrastructure
- Hosted static assets on Amazon S3 behind Amazon CloudFront
- Set up keyless AWS authentication from GitHub Actions using OIDC (`aws-actions/configure-aws-credentials`)
- Built a lightweight AWS Lambda OAuth proxy behind `auth.donhelios.com` for Git-based CMS login

### Lessons Learned
- Fighting a rigid third-party theme costs more time than building a clean custom frontend
- Always keep CI/CD workflows clean (no leftover legacy deploy files running in parallel!)
- Never log OAuth tokens to CloudWatch or use wildcard `postMessage('*', ...)` targets
- It really is okay to fail on v1 — every broken deploy taught something useful for v2.
