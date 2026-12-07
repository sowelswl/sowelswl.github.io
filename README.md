# Weili Song · 交易手记与实盘记录

This repository powers [weilisong.com](https://weilisong.com/), Weili Song’s personal trading journal.

首页从一篇已经发表的交易手记开始，读者可以回到原文，也可以直接打开自营账户的实盘报告。文章归档收录交易、AI 与日常选择。量化研究经历和 AlphaForge 论文放在个人简介里。

The Chinese edition at `/` is the canonical, full homepage. The English edition at `/en/` is intentionally concise. Research exchange remains available at `/connect/research/`; the former private-research membership page at `/connect/private-research/` is closed and excluded from search indexing. Historical results are personal-account evidence, not investment advice, fundraising, managed-money solicitation, or a promise of future performance.

## Operating model

- Monthly: one portfolio or risk observation based on the live report.
- Quarterly: one durable research note connecting a question, evidence, limitations, and implementation.
- Annually: one transparent letter covering process, results, mistakes, and priorities.

The full editorial system and publishing checks are documented in [CONTENT_OPERATIONS.md](./CONTENT_OPERATIONS.md). Investor-site benchmarks and the design rationale are recorded in [BENCHMARK_RESEARCH.md](./BENCHMARK_RESEARCH.md).

## Local preview and verification

```bash
python3 -m http.server 4173
node --test tests/*.test.mjs
```

Then open `http://127.0.0.1:4173/`.

After both the personal site and Investment API have been deployed, verify the live cross-site component without printing portfolio records:

```bash
node scripts/verify-production-integration.mjs
```

The command checks the exact CORS origin, required public response fields, observation count, and absence of browser-visible identity fields.

## Public contact

- Email: [weilisong@hnu.edu.cn](mailto:weilisong@hnu.edu.cn)
- GitHub: [sowelswl](https://github.com/sowelswl)
- Live portfolio report: [Suya Investments](https://www.suyainvestments.com/)

Hosted with [GitHub Pages](https://pages.github.com/) and the custom domain `weilisong.com`.
