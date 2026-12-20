from __future__ import annotations

import sqlite3
import time
from pathlib import Path
from typing import Any


class PaymentStore:
    """Small SQLite store for payment intents and their signed authorizations."""

    def __init__(self, path: Path) -> None:
        self.path = path

    def _connect(self) -> sqlite3.Connection:
        connection = sqlite3.connect(self.path, timeout=5.0)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA busy_timeout = 5000")
        connection.execute("PRAGMA foreign_keys = ON")
        return connection

    def initialize(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self._connect() as connection:
            connection.execute("PRAGMA journal_mode = WAL")
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS payments (
                    id TEXT PRIMARY KEY,
                    order_number TEXT NOT NULL,
                    scenario TEXT NOT NULL CHECK (scenario = 'offer_ready'),
                    amount_kopecks INTEGER NOT NULL CHECK (amount_kopecks > 0),
                    currency TEXT NOT NULL CHECK (currency = 'RUB'),
                    chain_id INTEGER NOT NULL CHECK (chain_id > 0),
                    nonce TEXT NOT NULL UNIQUE,
                    status TEXT NOT NULL CHECK (status IN ('pending', 'authorized')),
                    created_at INTEGER NOT NULL,
                    expires_at INTEGER NOT NULL,
                    signer_address TEXT,
                    signature_hash TEXT,
                    signed_at INTEGER
                )
                """
            )
            connection.execute("CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status)")

    @staticmethod
    def _row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
        return dict(row)

    def create_intent(
        self,
        *,
        intent_id: str,
        order_number: str,
        scenario: str,
        amount_kopecks: int,
        currency: str,
        chain_id: int,
        nonce: str,
        created_at: int,
        expires_at: int,
    ) -> dict[str, Any]:
        with self._connect() as connection:
            connection.execute(
                """
                INSERT INTO payments (
                    id, order_number, scenario, amount_kopecks, currency, chain_id,
                    nonce, status, created_at, expires_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
                """,
                (
                    intent_id,
                    order_number,
                    scenario,
                    amount_kopecks,
                    currency,
                    chain_id,
                    nonce,
                    created_at,
                    expires_at,
                ),
            )
        return self.get_intent(intent_id)  # type: ignore[return-value]

    def get_intent(self, intent_id: str) -> dict[str, Any] | None:
        with self._connect() as connection:
            row = connection.execute("SELECT * FROM payments WHERE id = ?", (intent_id,)).fetchone()
        return self._row_to_dict(row) if row is not None else None

    def authorize(
        self,
        intent_id: str,
        signer_address: str,
        signature_hash: str,
        signed_at: int,
    ) -> bool:
        """Atomically move a pending, unexpired intent to authorized exactly once."""
        with self._connect() as connection:
            cursor = connection.execute(
                """
                UPDATE payments
                SET status = 'authorized', signer_address = ?, signature_hash = ?, signed_at = ?
                WHERE id = ? AND status = 'pending' AND expires_at > ?
                """,
                (signer_address, signature_hash, signed_at, intent_id, signed_at),
            )
            return cursor.rowcount == 1


def now_seconds() -> int:
    return int(time.time())
