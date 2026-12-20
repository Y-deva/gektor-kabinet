from __future__ import annotations

import json
from pathlib import Path
from typing import Any

PAYABLE_SCENARIO = "offer_ready"
SCENARIO_IDS = frozenset({"sourcing", "offer_ready", "in_progress", "completed"})


class OrderDataError(ValueError):
    """Raised when the server-side order document does not satisfy its invariants."""


class PaymentUnavailableError(ValueError):
    """Raised when a requested demo scenario is not payable."""


def _is_int(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def validate_order(raw: Any, demo_pending_unit_price_kopecks: int) -> dict[str, Any]:
    """Validate the trusted seed document and return it unchanged.

    The seed is versioned with the server, but it is still parsed defensively:
    amounts are integer kopecks, line totals are recomputed and the pending line
    is isolated so the payment amount cannot be supplied by the client.
    """
    if not isinstance(raw, dict):
        raise OrderDataError("order must be an object")
    if not isinstance(raw.get("number"), str) or not raw["number"].strip():
        raise OrderDataError("order.number must be a non-empty string")
    if raw.get("currency") != "RUB":
        raise OrderDataError("only RUB is supported")
    items = raw.get("items")
    if not isinstance(items, list) or not items:
        raise OrderDataError("order.items must be a non-empty list")
    if not _is_int(raw.get("totalKopecks")) or raw["totalKopecks"] < 0:
        raise OrderDataError("order.totalKopecks must be a non-negative integer")
    if not _is_int(raw.get("processedCount")) or not _is_int(raw.get("totalCount")):
        raise OrderDataError("order counts must be integers")

    seen_ids: set[int] = set()
    matched_total = 0
    matched_count = 0
    pending_count = 0

    for index, item in enumerate(items):
        path = f"items[{index}]"
        if not isinstance(item, dict):
            raise OrderDataError(f"{path} must be an object")
        item_id = item.get("id")
        if not _is_int(item_id) or item_id <= 0 or item_id in seen_ids:
            raise OrderDataError(f"{path}.id must be a unique positive integer")
        seen_ids.add(item_id)

        quantity = item.get("quantity")
        if not _is_int(quantity) or quantity <= 0:
            raise OrderDataError(f"{path}.quantity must be a positive integer")
        if not isinstance(item.get("clientName"), str) or not item["clientName"].strip():
            raise OrderDataError(f"{path}.clientName must be a non-empty string")
        status = item.get("status")
        if status == "matched":
            unit_price = item.get("unitPriceKopecks")
            line_total = item.get("lineTotalKopecks")
            if not _is_int(unit_price) or unit_price < 0:
                raise OrderDataError(f"{path}.unitPriceKopecks must be a non-negative integer")
            if not _is_int(line_total) or line_total != unit_price * quantity:
                raise OrderDataError(f"{path}.lineTotalKopecks is inconsistent")
            matched_total += line_total
            matched_count += 1
        elif status == "pending":
            if any(
                item.get(key) is not None
                for key in (
                    "supplierName",
                    "supplierSku",
                    "unitPriceKopecks",
                    "lineTotalKopecks",
                    "shippingEta",
                )
            ):
                raise OrderDataError(f"{path} must not have supplier data while pending")
            pending_count += 1
        else:
            raise OrderDataError(f"{path}.status must be matched or pending")

    if raw["totalCount"] != len(items):
        raise OrderDataError("order.totalCount does not match items")
    if raw["processedCount"] != matched_count:
        raise OrderDataError("order.processedCount does not match items")
    if raw["totalKopecks"] != matched_total:
        raise OrderDataError("order.totalKopecks does not match items")
    if pending_count != 1:
        raise OrderDataError("the demo dataset must contain exactly one pending item")
    if not _is_int(demo_pending_unit_price_kopecks) or demo_pending_unit_price_kopecks <= 0:
        raise OrderDataError("demo pending price must be a positive integer")

    return raw


def load_order(path: Path, demo_pending_unit_price_kopecks: int) -> dict[str, Any]:
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise OrderDataError(f"cannot load order data: {exc}") from exc
    return validate_order(raw, demo_pending_unit_price_kopecks)


def calculate_payment_amount_kopecks(
    order: dict[str, Any],
    scenario: str,
    demo_pending_unit_price_kopecks: int,
) -> int:
    """Return the server-authoritative amount for a payable scenario."""
    if scenario not in SCENARIO_IDS:
        raise PaymentUnavailableError("unknown scenario")
    if scenario != PAYABLE_SCENARIO:
        raise PaymentUnavailableError("payment is available only for the final offer")
    matched_total = sum(
        int(item["lineTotalKopecks"]) for item in order["items"] if item["status"] == "matched"
    )
    pending = next(item for item in order["items"] if item["status"] == "pending")
    amount = matched_total + demo_pending_unit_price_kopecks * int(pending["quantity"])
    if not isinstance(amount, int) or amount <= 0:
        raise OrderDataError("payment amount must be positive")
    return amount
