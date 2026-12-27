# License Analysis

**Project:** ULTRON AI  
**Phase:** Phase 0  
**Date:** 2026-12-28

| Upstream Repository | Commit Hash | License | Copyright Holder | Commercial / Reuse Status |
| --- | --- | --- | --- | --- |
| `ThinkFlowLab/openSkydive` | `72e0fb1affbb0944f5c43f1f26550bbf0537a46c` | **Apache-2.0** | ThinkFlowLab / openSkydive contributors | Permissive; allows modification, distribution, and private/commercial use with attribution |
| `openai/openai-cua-sample-app` | `6dd34b40acc1d002696ccd41aaf0a1f2f2be290c` | **MIT** | Copyright (c) 2025 OpenAI | Permissive; allows reuse with copyright and license notice |

## Compliance Requirements for ULTRON AI

1. **Preserve license texts:** Include Apache-2.0 license notice (and `NOTICE` file if present) for any code adapted from `openSkydive`.
2. **State changes:** Per Apache-2.0 Section 4(b), any modified files taken from `openSkydive` should carry prominent notices stating they were modified for ULTRON AI.
3. **No trademark / branding copying:** Do not reuse OpenAI, Skydive, or ThinkFlowLab names, logos, or icons as ULTRON AI branding.
4. **MIT notice:** If any reference snippets or lab templates from `openai-cua-sample-app` are included, retain the MIT copyright header (`Copyright (c) 2025 OpenAI`).
5. **No GPL/AGPL copyleft dependencies** were identified in `openSkydive`'s frontend `package.json` or top-level `Cargo.toml`. Full transitive license audit (`cargo-license` / `license-checker`) should be run in Phase 1.
