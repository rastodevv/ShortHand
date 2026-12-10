"""Token cost estimates, so every real run can be checked against the $8 budget."""

# -------- Prices in USD per 1M tokens --------
# Source: openai.com/api/pricing, checked 2026-12-10. Update here when prices change.
PRICES = {"gpt-6-luna": {"input": 0.10, "cached": 0.01, "output": 0.50}}


def estimate_cost(usage: dict) -> float | None:
    """`usage` is LangChain's usage_metadata: {model: {input_tokens, output_tokens, ...}}.

    Returns None if a model has no known price, rather than guessing.
    """
    total = 0.0
    for model, u in usage.items():
        price = next((p for name, p in PRICES.items() if model.startswith(name)), None)
        if price is None:
            return None
        cached = (u.get("input_token_details") or {}).get("cache_read", 0)
        total += (u.get("input_tokens", 0) - cached) * price["input"]
        total += cached * price["cached"] + u.get("output_tokens", 0) * price["output"]
    return total / 1_000_000
