from __future__ import annotations

import re
from typing import Any

from eth_account import Account
from eth_account.messages import encode_typed_data
from eth_utils import is_address, to_checksum_address

from .config import Settings

ADDRESS_PATTERN = re.compile(r"^0x[0-9a-fA-F]{40}$")
SIGNATURE_PATTERN = re.compile(r"^0x[0-9a-fA-F]{130}$")

PAYMENT_TYPES: dict[str, list[dict[str, str]]] = {
    "PaymentAuthorization": [
        {"name": "intentId", "type": "string"},
        {"name": "orderNumber", "type": "string"},
        {"name": "amountKopecks", "type": "uint256"},
        {"name": "currency", "type": "string"},
        {"name": "nonce", "type": "bytes32"},
        {"name": "expiresAt", "type": "uint256"},
    ]
}


class Web3SignatureError(ValueError):
    """Raised when a typed-data signature cannot be verified."""


def normalize_address(value: str) -> str:
    if not ADDRESS_PATTERN.fullmatch(value) or not is_address(value):
        raise Web3SignatureError("invalid EVM address")
    return to_checksum_address(value)


def build_eip712_typed_data(settings: Settings, intent: dict[str, Any]) -> dict[str, Any]:
    """Build EIP-712 typed data for a payment authorization (EIP-155 chain id)."""
    domain = {
        "name": settings.domain_name,
        "version": settings.domain_version,
        "chainId": settings.chain_id,
    }
    types = {
        "EIP712Domain": [
            {"name": "name", "type": "string"},
            {"name": "version", "type": "string"},
            {"name": "chainId", "type": "uint256"},
        ],
        **PAYMENT_TYPES,
    }
    message = {
        "intentId": intent["id"],
        "orderNumber": intent["order_number"],
        "amountKopecks": str(intent["amount_kopecks"]),
        "currency": intent["currency"],
        "nonce": intent["nonce"],
        "expiresAt": str(intent["expires_at"]),
    }
    return {
        "types": types,
        "primaryType": "PaymentAuthorization",
        "domain": domain,
        "message": message,
    }


def recover_signer(settings: Settings, intent: dict[str, Any], signature: str) -> str:
    """Recover the checksummed address that signed the EIP-712 authorization."""
    if not SIGNATURE_PATTERN.fullmatch(signature):
        raise Web3SignatureError("invalid signature format")
    typed_data = build_eip712_typed_data(settings, intent)
    try:
        message = encode_typed_data(full_message=typed_data)
        recovered = Account.recover_message(message, signature=signature)
    except Exception as exc:  # eth-account raises several libraries' errors
        raise Web3SignatureError("signature verification failed") from exc
    if not is_address(recovered):
        raise Web3SignatureError("recovered signer is not an address")
    return to_checksum_address(recovered)
