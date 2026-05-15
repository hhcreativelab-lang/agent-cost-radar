---
name: Bug report
about: Report a defect in the ACR SDK or landing
title: '[bug] '
labels: ['bug', 'triage']
assignees: ''
---

## What happened

<!-- Clear, concise description of the bug. -->

## What you expected

<!-- What should have happened instead. -->

## Steps to reproduce

1.
2.
3.

## Minimal reproduction

```python
# Python — paste the smallest snippet that reproduces the issue
import acr
acr.init(api_key="acr_...", project="repro")
```

```javascript
// JavaScript — same idea
import { ACR } from '@aimayak/acr-sdk';
```

## Environment

- ACR SDK version (Python): `pip show agent-cost-radar | grep Version`
- ACR SDK version (JS): `npm list @aimayak/acr-sdk`
- OS:
- Python version (if applicable):
- Node version (if applicable):
- Anthropic SDK / OpenAI SDK version (if applicable):

## Logs / stack trace

<details>
<summary>Click to expand</summary>

```
paste output here
```

</details>

## Additional context

<!-- Anything else helpful — screenshots, related issues, workaround you tried. -->
