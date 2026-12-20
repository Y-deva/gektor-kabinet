from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from . import web3

Scenario = Literal["sourcing", "offer_ready", "in_progress", "completed"]


class PaymentIntentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    scenario: Scenario


class PaymentConfirmRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    address: str = Field(min_length=42, max_length=42)
    signature: str = Field(min_length=132, max_length=132)

    @field_validator("address")
    @classmethod
    def validate_address(cls, value: str) -> str:
        return web3.normalize_address(value)

    @field_validator("signature")
    @classmethod
    def validate_signature(cls, value: str) -> str:
        if not web3.SIGNATURE_PATTERN.fullmatch(value):
            raise ValueError("invalid signature format")
        return value


class PaymentIntentResponse(BaseModel):
    id: str
    status: str
    scenario: str
    orderNumber: str
    amountKopecks: int
    currency: str
    chainId: int
    chainName: str
    expiresAt: int
    createdAt: int
    typedData: dict[str, Any]


class PaymentRecordResponse(BaseModel):
    id: str
    status: str
    scenario: str
    orderNumber: str
    amountKopecks: int
    currency: str
    chainId: int
    expiresAt: int
    createdAt: int
    signerAddress: str | None = None
    signedAt: int | None = None


class Web3ConfigResponse(BaseModel):
    enabled: bool
    chainId: int
    chainName: str
    standards: list[str]
    domain: dict[str, Any]
    verifyingContract: None = None
