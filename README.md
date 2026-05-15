# Agent Cost Radar (ACR)

[![Python tests](https://github.com/hhcreativelab-lang/agent-cost-radar/actions/workflows/python-test.yml/badge.svg)](https://github.com/hhcreativelab-lang/agent-cost-radar/actions/workflows/python-test.yml)
[![JavaScript tests](https://github.com/hhcreativelab-lang/agent-cost-radar/actions/workflows/javascript-test.yml/badge.svg)](https://github.com/hhcreativelab-lang/agent-cost-radar/actions/workflows/javascript-test.yml)
[![Security scan](https://github.com/hhcreativelab-lang/agent-cost-radar/actions/workflows/security-scan.yml/badge.svg)](https://github.com/hhcreativelab-lang/agent-cost-radar/actions/workflows/security-scan.yml)
[![CodeQL](https://github.com/hhcreativelab-lang/agent-cost-radar/actions/workflows/codeql.yml/badge.svg)](https://github.com/hhcreativelab-lang/agent-cost-radar/actions/workflows/codeql.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![PyPI version](https://img.shields.io/pypi/v/agent-cost-radar.svg?label=PyPI)](https://pypi.org/project/agent-cost-radar/)
[![npm version](https://img.shields.io/npm/v/@aimayak/acr-sdk.svg?label=npm)](https://www.npmjs.com/package/@aimayak/acr-sdk)
[![GitHub stars](https://img.shields.io/github/stars/hhcreativelab-lang/agent-cost-radar?style=social)](https://github.com/hhcreativelab-lang/agent-cost-radar/stargazers)

Open source observability + routing recommendations for LLM agents.

**Stop guessing what your AI costs.**

- Real-time per-agent cost tracking
- Anthropic + OpenAI auto-instrumentation (3 lines of code)
- Routing recommendations (Haiku vs Sonnet vs Opus)
- Free tier: 1K events/month
- Pro: $29/mo (3x cheaper than Helicone)

## Quick start

### Python
```python
import acr
acr.init(api_key="acr_...", project="my-app")
# любой anthropic.messages.create() auto-tracked
```

### JavaScript
```javascript
import { ACR } from '@aimayak/acr-sdk';
const acr = new ACR({ apiKey: 'acr_...', project: 'my-app' });
const anthropic = acr.instrument(new Anthropic());
```

## Status

🟡 Beta — Week 1 of public development. Show HN coming Day 16.

## Contributing

Contributions welcome — see [CONTRIBUTING.md](./CONTRIBUTING.md) for setup, test, and PR flow.

[Landing](https://aimayak-acr.pages.dev) | [Docs](./sdk/API.md) | [License: MIT](./LICENSE)
