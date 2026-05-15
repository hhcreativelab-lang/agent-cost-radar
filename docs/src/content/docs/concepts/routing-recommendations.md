---
title: Routing recommendations
description: How ACR detects model overspend and suggests when Haiku, Sonnet, or Opus is the right tier.
---

## The big idea

Most teams pick one model and use it for everything. That's almost always wrong: classification doesn't need Opus, summarization doesn't need it either, and even some agentic flows can split into Haiku-handled steps.

ACR analyzes your event stream and surfaces patterns like:

> 78% of `classifier` agent calls use `claude-opus-4-5` for outputs averaging 12 tokens. Haiku would suffice. Estimated savings: **$89.50/month**.

## The model price ladder

For Anthropic, roughly (rates as of writing — see provider docs for current):

| Model | Per 1M input tokens | Per 1M output tokens | Best for |
|---|---|---|---|
| `claude-haiku-4-5` | ~$1 | ~$5 | Classification, scoring, template fill |
| `claude-sonnet-4-5` | ~$3 | ~$15 | Standard reasoning, code review, content |
| `claude-opus-4-5` | ~$15 | ~$75 | Strategic, multi-step critical reasoning |

A factor of **15x** between Haiku and Opus on output. Picking the wrong tier is one of the highest-leverage cost decisions you make.

## What we look for

The recommendation engine flags four patterns:

### 1. Overpaid classification

**Symptom:** the model returns a yes/no, a category, or a number. Output token count is small (usually under 50).

**Recommendation:** drop to Haiku. Almost always works for closed-set classification.

### 2. Cache-miss spam

**Symptom:** repeated calls with the same system prompt that aren't hitting the prompt cache (cache TTL: 5 minutes for Anthropic).

**Recommendation:** reorder prompt blocks (static first, dynamic last), batch closer in time, or check that you're not regenerating the system prompt per call.

### 3. Length-runaway output

**Symptom:** average completion is 3,000+ tokens but the user only reads the first paragraph.

**Recommendation:** add `max_tokens` ceiling, or move to a "draft + summarize" two-step where the draft is in Haiku.

### 4. Agent-tier mismatch

**Symptom:** agents tagged with low-stakes work (e.g. `formatter`, `tagger`) running on Opus.

**Recommendation:** route by agent role. The dashboard suggests a model per agent.

## Format of a recommendation

Every recommendation is a JSON object with:

```json
{
  "kind": "model_downgrade",
  "agent_id": "classifier",
  "current_model": "claude-opus-4-5",
  "suggested_model": "claude-haiku-4-5",
  "sample_size": 1240,
  "savings_usd_per_month": 89.50,
  "confidence": "high",
  "rationale": "78% of calls have output ≤50 tokens; closed-set classification pattern."
}
```

You get them via `GET /v1/insights` — see [API reference](/api-reference/) — or in the dashboard.

## False positives

We try hard to avoid bad advice. The engine only suggests a downgrade when:

- Sample size ≥ 100 calls in the analyzed window
- Pattern matches a known-safe workload (we have a list of "Haiku-safe" tasks)
- Confidence threshold is met (we report confidence: low / medium / high)

If you get a recommendation that's clearly wrong for your workload, file an issue with the `agent_id` — we'll inspect and refine the heuristic.

## What we don't recommend

- We don't suggest **upgrades** to a more expensive model. Quality is your call, not ours.
- We don't auto-route. Suggestions are advisory; you decide whether to apply them.
- We don't tune your prompts. We just point at the spend.

## Next

- **[API reference](/api-reference/)** — `GET /v1/insights` schema
- **[Cost attribution](/concepts/cost-attribution/)** — the data model that feeds recommendations
