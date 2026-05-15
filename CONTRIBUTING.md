# Contributing to Agent Cost Radar

Thanks for considering a contribution. ACR is open source under MIT and we welcome PRs of any size — from a typo fix to a new instrumentation backend.

## 1. Setup

Clone and pick the SDK you want to work on:

```bash
git clone https://github.com/hhcreativelab-lang/agent-cost-radar.git
cd agent-cost-radar
```

### Python SDK

```bash
cd sdk/python
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev,anthropic,openai]"
```

Requires Python 3.9+. The SDK itself has zero runtime deps (uses stdlib `urllib`); the `anthropic` and `openai` extras are only needed if you're testing instrumentation against those providers.

### JavaScript SDK

```bash
cd sdk/javascript
npm ci
```

Requires Node 18+.

### Landing site

The landing is a single static `index.html` plus a Cloudflare Worker for the waitlist endpoint. To preview locally:

```bash
cd landing
npx wrangler pages dev .
```

You will need a free Cloudflare account if you want to deploy your own preview.

## 2. Test

Always run tests before opening a PR. CI will run the full matrix (Python 3.9-3.12, Node 18/20/22) but a local pass on one version is enough for review.

### Python

```bash
cd sdk/python
pytest                       # all tests
pytest --cov=acr             # with coverage
pytest tests/test_client.py::test_track_enriches_event  # one test
```

### JavaScript

```bash
cd sdk/javascript
npm run lint                 # tsc --noEmit
npm test                     # vitest run
npm run test:watch           # vitest watch
npm run build                # tsc → dist/
```

### Security checks (optional, CI runs them automatically)

```bash
pip install bandit
bandit -r sdk/python/acr -ll

cd sdk/javascript && npm audit --audit-level=high --omit=dev
```

## 3. PR flow

1. Open or pick an issue first if the change is non-trivial — saves rework.
2. Fork and branch from `main` using a descriptive name: `fix/anthropic-stream-tracking`, `feat/openai-batch`, `docs/clarify-init`.
3. Make the change. Keep PRs focused — one logical change per PR.
4. Add or update tests that cover the change. A bug fix should include a regression test.
5. Run the relevant test suite locally and confirm it passes.
6. Commit using Conventional Commits style:
   - `feat(python): add cache_read_input_tokens enrichment`
   - `fix(javascript): handle non-async messages.create overload`
   - `docs: clarify auto-flush behavior`
   - `chore(deps): bump vitest to 2.1.x`
7. Push and open a PR against `main`. Fill in the PR template — the checklist matters.
8. CI will run Python tests, JS tests, security scans, and CodeQL. All required checks must pass.
9. A maintainer will review. We aim for a first response within 3 business days.

## What we won't merge

- Anything that breaks the zero-runtime-deps invariant for the Python SDK core (extras are fine).
- API changes without a clear migration path or `BREAKING CHANGE:` footer.
- New dependencies without justification — every dep is a supply-chain surface.
- Changes that lower test coverage of the public surface.

## Getting help

Open a discussion or issue. For sensitive reports (security vulnerabilities, exposed secrets) email the maintainer privately rather than filing a public issue.

Project status: beta. APIs may shift in `0.x` minor versions; semver kicks in at `1.0`.
