from __future__ import annotations

import hashlib
import logging
import secrets
import uuid
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse

from . import __version__
from .config import Settings
from .db import PaymentStore, now_seconds
from .order import (
    SCENARIO_IDS,
    OrderDataError,
    PaymentUnavailableError,
    calculate_payment_amount_kopecks,
    load_order,
)
from .schemas import (
    PaymentConfirmRequest,
    PaymentIntentRequest,
    PaymentIntentResponse,
    PaymentRecordResponse,
    Web3ConfigResponse,
)
from .web3 import (
    Web3SignatureError,
    build_eip712_typed_data,
    normalize_address,
    recover_signer,
)

LOGGER = logging.getLogger("testwork.api")
UUID_PATTERN = r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$"


def _intent_to_response(intent: dict[str, Any], settings: Settings) -> dict[str, Any]:
    return {
        "id": intent["id"],
        "status": intent["status"],
        "scenario": intent["scenario"],
        "orderNumber": intent["order_number"],
        "amountKopecks": intent["amount_kopecks"],
        "currency": intent["currency"],
        "chainId": intent["chain_id"],
        "chainName": settings.chain_name,
        "expiresAt": intent["expires_at"],
        "createdAt": intent["created_at"],
        "typedData": build_eip712_typed_data(settings, intent),
    }


def _record_to_response(record: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": record["id"],
        "status": record["status"],
        "scenario": record["scenario"],
        "orderNumber": record["order_number"],
        "amountKopecks": record["amount_kopecks"],
        "currency": record["currency"],
        "chainId": record["chain_id"],
        "expiresAt": record["expires_at"],
        "createdAt": record["created_at"],
        "signerAddress": record.get("signer_address"),
        "signedAt": record.get("signed_at"),
    }


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings.from_env()

    @asynccontextmanager
    async def lifespan(application: FastAPI):
        application.state.settings = settings
        application.state.order = load_order(
            settings.order_path, settings.demo_pending_unit_price_kopecks
        )
        store = PaymentStore(settings.database_path)
        store.initialize()
        application.state.store = store
        LOGGER.info(
            "API started: chain_id=%s allowed_hosts=%s",
            settings.chain_id,
            ",".join(settings.allowed_hosts),
        )
        yield

    application = FastAPI(
        title="Hector Procurement API",
        version=__version__,
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
        lifespan=lifespan,
    )
    application.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=list(settings.allowed_hosts),
        www_redirect=False,
    )

    @application.exception_handler(RequestValidationError)
    async def validation_error_handler(_request: Request, _exc: RequestValidationError):
        return JSONResponse(status_code=422, content={"detail": "Некорректные данные запроса"})

    @application.exception_handler(Exception)
    async def unhandled_error_handler(_request: Request, exc: Exception):
        LOGGER.exception("Unhandled API error: %s", type(exc).__name__)
        return JSONResponse(status_code=500, content={"detail": "Внутренняя ошибка сервера"})

    @application.get("/api/health")
    def health(request: Request) -> dict[str, Any]:
        store: PaymentStore = request.app.state.store
        try:
            store.get_intent("00000000-0000-0000-0000-000000000000")
            database_ok = True
        except Exception:
            database_ok = False
        return {
            "status": "ok" if database_ok else "degraded",
            "version": __version__,
            "database": "ok" if database_ok else "unavailable",
            "web3": True,
            "chainId": settings.chain_id,
        }

    @application.get("/api/order")
    def order(request: Request) -> dict[str, Any]:
        return {"order": request.app.state.order}

    @application.get("/api/web3/config", response_model=Web3ConfigResponse)
    def web3_config() -> dict[str, Any]:
        return {
            "enabled": True,
            "chainId": settings.chain_id,
            "chainName": settings.chain_name,
            "standards": ["EIP-1193", "EIP-712", "EIP-155"],
            "domain": {
                "name": settings.domain_name,
                "version": settings.domain_version,
            },
            "verifyingContract": None,
        }

    @application.post("/api/payments/intents", response_model=PaymentIntentResponse)
    def create_payment_intent(payload: PaymentIntentRequest, request: Request) -> dict[str, Any]:
        if payload.scenario not in SCENARIO_IDS:
            raise HTTPException(status_code=422, detail="Неизвестное состояние заявки")
        try:
            amount = calculate_payment_amount_kopecks(
                request.app.state.order,
                payload.scenario,
                settings.demo_pending_unit_price_kopecks,
            )
        except PaymentUnavailableError as exc:
            raise HTTPException(
                status_code=409,
                detail="Оплата доступна только в состоянии «Предложение готово»",
            ) from exc
        except OrderDataError as exc:
            LOGGER.error("Order configuration error: %s", exc)
            raise HTTPException(status_code=500, detail="Ошибка конфигурации заявки") from exc

        created_at = now_seconds()
        intent_id = str(uuid.uuid4())
        nonce = "0x" + secrets.token_bytes(32).hex()
        intent = request.app.state.store.create_intent(
            intent_id=intent_id,
            order_number=request.app.state.order["number"],
            scenario=payload.scenario,
            amount_kopecks=amount,
            currency=request.app.state.order["currency"],
            chain_id=settings.chain_id,
            nonce=nonce,
            created_at=created_at,
            expires_at=created_at + settings.intent_ttl_seconds,
        )
        return _intent_to_response(intent, settings)

    @application.get(
        "/api/payments/intents/{intent_id}",
        response_model=PaymentRecordResponse,
    )
    def get_payment_intent(intent_id: str, request: Request) -> dict[str, Any]:
        if len(intent_id) != 36:
            raise HTTPException(status_code=404, detail="Платёж не найден")
        record = request.app.state.store.get_intent(intent_id)
        if record is None:
            raise HTTPException(status_code=404, detail="Платёж не найден")
        return _record_to_response(record)

    @application.post(
        "/api/payments/intents/{intent_id}/confirm",
        response_model=PaymentRecordResponse,
    )
    def confirm_payment_intent(
        intent_id: str, payload: PaymentConfirmRequest, request: Request
    ) -> dict[str, Any]:
        store: PaymentStore = request.app.state.store
        record = store.get_intent(intent_id) if len(intent_id) == 36 else None
        if record is None:
            raise HTTPException(status_code=404, detail="Платёж не найден")
        if record["status"] != "pending":
            raise HTTPException(status_code=409, detail="Платёж уже подтверждён")
        now = now_seconds()
        if record["expires_at"] <= now:
            raise HTTPException(status_code=409, detail="Срок действия платежа истёк")
        try:
            signer = recover_signer(settings, record, payload.signature)
            submitted_address = normalize_address(payload.address)
        except Web3SignatureError as exc:
            raise HTTPException(status_code=422, detail="Некорректная подпись") from exc
        if signer.lower() != submitted_address.lower():
            raise HTTPException(
                status_code=422, detail="Подпись не соответствует указанному адресу"
            )
        signature_hash = hashlib.sha256(payload.signature.lower().encode()).hexdigest()
        if not store.authorize(intent_id, signer, signature_hash, now):
            current = store.get_intent(intent_id)
            if current is None:
                raise HTTPException(status_code=404, detail="Платёж не найден")
            if current["status"] != "pending":
                raise HTTPException(status_code=409, detail="Платёж уже подтверждён")
            raise HTTPException(status_code=409, detail="Срок действия платежа истёк")
        updated = store.get_intent(intent_id)
        assert updated is not None
        return _record_to_response(updated)

    return application


app = create_app()
