from __future__ import annotations

import json
import sqlite3

from eth_account import Account
from eth_account.messages import encode_typed_data

from app.config import Settings
from tests.helpers import BACKEND_DIR, PROJECT_ROOT


def _make_intent(client) -> dict:
    response = client.post("/api/payments/intents", json={"scenario": "offer_ready"})
    assert response.status_code == 200, response.text
    return response.json()


def test_health_order_and_web3_config(client) -> None:
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert health.json()["web3"] is True

    order = client.get("/api/order")
    assert order.status_code == 200
    assert order.json()["order"]["number"] == "853933"
    assert len(order.json()["order"]["items"]) == 10

    config = client.get("/api/web3/config")
    assert config.status_code == 200
    assert config.json()["chainId"] == 11155111
    assert config.json()["standards"] == ["EIP-1193", "EIP-712", "EIP-155"]


def test_order_dataset_matches_frontend_copy() -> None:
    source = PROJECT_ROOT / "src" / "data" / "order.json"
    if not source.exists():
        return
    backend = json.loads((BACKEND_DIR / "data" / "order.json").read_text(encoding="utf-8"))
    assert backend == json.loads(source.read_text(encoding="utf-8"))


def test_payment_intent_is_available_only_for_final_offer(client) -> None:
    for scenario in ("sourcing", "in_progress", "completed"):
        response = client.post("/api/payments/intents", json={"scenario": scenario})
        assert response.status_code == 409


def test_payment_intent_amount_comes_from_server(client) -> None:
    intent = _make_intent(client)
    assert intent["amountKopecks"] == 13_934_600
    assert intent["currency"] == "RUB"
    assert intent["chainId"] == 11155111
    assert intent["typedData"]["primaryType"] == "PaymentAuthorization"
    assert intent["typedData"]["message"]["amountKopecks"] == "13934600"
    assert intent["typedData"]["message"]["orderNumber"] == "853933"
    assert intent["typedData"]["domain"]["chainId"] == 11155111


def test_confirm_payment_with_eip712_signature(client) -> None:
    intent = _make_intent(client)
    account = Account.create()
    message = encode_typed_data(full_message=intent["typedData"])
    signed = Account.sign_message(message, private_key=account.key)
    signature = "0x" + bytes(signed.signature).hex()

    response = client.post(
        f"/api/payments/intents/{intent['id']}/confirm",
        json={"address": account.address, "signature": signature},
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["status"] == "authorized"
    assert body["signerAddress"] == account.address
    assert body["signedAt"] is not None

    status_response = client.get(f"/api/payments/intents/{intent['id']}")
    assert status_response.status_code == 200
    assert status_response.json()["status"] == "authorized"

    replay = client.post(
        f"/api/payments/intents/{intent['id']}/confirm",
        json={"address": account.address, "signature": signature},
    )
    assert replay.status_code == 409


def test_confirm_rejects_wrong_address_and_bad_signature(client) -> None:
    intent = _make_intent(client)
    signer = Account.create()
    other = Account.create()
    message = encode_typed_data(full_message=intent["typedData"])
    signed = Account.sign_message(message, private_key=signer.key)
    signature = "0x" + bytes(signed.signature).hex()

    wrong_address = client.post(
        f"/api/payments/intents/{intent['id']}/confirm",
        json={"address": other.address, "signature": signature},
    )
    assert wrong_address.status_code == 422

    bad_signature = client.post(
        f"/api/payments/intents/{intent['id']}/confirm",
        json={"address": signer.address, "signature": "0x" + "00" * 65},
    )
    assert bad_signature.status_code == 422

    invalid_format = client.post(
        f"/api/payments/intents/{intent['id']}/confirm",
        json={"address": signer.address, "signature": "0x1234"},
    )
    assert invalid_format.status_code == 422
    assert client.get("/api/payments/intents/not-a-uuid").status_code == 404


def test_confirm_rejects_expired_intent(client, settings: Settings) -> None:
    intent = _make_intent(client)
    with sqlite3.connect(settings.database_path) as connection:
        connection.execute("UPDATE payments SET expires_at = 1 WHERE id = ?", (intent["id"],))
    account = Account.create()
    message = encode_typed_data(full_message=intent["typedData"])
    signed = Account.sign_message(message, private_key=account.key)
    response = client.post(
        f"/api/payments/intents/{intent['id']}/confirm",
        json={
            "address": account.address,
            "signature": "0x" + bytes(signed.signature).hex(),
        },
    )
    assert response.status_code == 409


def test_validation_and_trusted_host(client) -> None:
    bad_body = client.post(
        "/api/payments/intents",
        json={"scenario": "offer_ready", "amountKopecks": 1},
    )
    assert bad_body.status_code == 422
    assert bad_body.json() == {"detail": "Некорректные данные запроса"}

    bad_host = client.get("/api/health", headers={"host": "evil.example"})
    assert bad_host.status_code == 400
