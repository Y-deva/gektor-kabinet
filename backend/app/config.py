from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

DEFAULT_ALLOWED_HOSTS = (
    "kabinet.155-212-143-141.sslip.io",
    "localhost",
    "127.0.0.1",
    "testserver",
)


@dataclass(frozen=True)
class Settings:
    """Runtime configuration loaded from environment variables."""

    database_path: Path
    order_path: Path
    allowed_hosts: tuple[str, ...]
    chain_id: int = 11155111
    chain_name: str = "Sepolia"
    domain_name: str = "HectorProcurement"
    domain_version: str = "1"
    intent_ttl_seconds: int = 900
    demo_pending_unit_price_kopecks: int = 189_000

    @classmethod
    def from_env(cls) -> Settings:
        database_path = Path(os.getenv("DATABASE_PATH", str(BASE_DIR / "data" / "app.db")))
        order_path = Path(os.getenv("ORDER_PATH", str(BASE_DIR / "data" / "order.json")))
        raw_hosts = os.getenv("ALLOWED_HOSTS", ",".join(DEFAULT_ALLOWED_HOSTS))
        allowed_hosts = tuple(host.strip() for host in raw_hosts.split(",") if host.strip())
        if not allowed_hosts:
            raise ValueError("ALLOWED_HOSTS must contain at least one host")

        chain_id = int(os.getenv("WEB3_CHAIN_ID", "11155111"))
        if chain_id <= 0:
            raise ValueError("WEB3_CHAIN_ID must be a positive integer")
        chain_name = os.getenv("WEB3_CHAIN_NAME", "Sepolia").strip() or "Sepolia"
        ttl = int(os.getenv("PAYMENT_INTENT_TTL_SECONDS", "900"))
        if ttl < 60 or ttl > 86_400:
            raise ValueError("PAYMENT_INTENT_TTL_SECONDS must be between 60 and 86400")

        return cls(
            database_path=database_path.expanduser().resolve(),
            order_path=order_path.expanduser().resolve(),
            allowed_hosts=allowed_hosts,
            chain_id=chain_id,
            chain_name=chain_name,
            intent_ttl_seconds=ttl,
        )
