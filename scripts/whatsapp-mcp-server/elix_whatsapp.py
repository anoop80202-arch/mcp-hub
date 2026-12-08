"""Fixed loopback client for the ELIX-managed WhatsApp bridge."""
import requests

_URL = "http://127.0.0.1:8080/api/elix"
_SESSION = requests.Session()
_SESSION.trust_env = False


def call(action: str, **params):
    response = _SESSION.post(_URL, json={"action": action, **params}, timeout=45)
    try:
        payload = response.json()
    except ValueError as exc:
        raise RuntimeError("The local WhatsApp bridge returned an invalid response") from exc
    if not response.ok or not payload.get("success"):
        raise RuntimeError(payload.get("error") or "The WhatsApp operation failed")
    return payload.get("data")
