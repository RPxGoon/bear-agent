"""Local model servers — the "Free and Private" setup in the panel.

Lets the dashboard find a model server the person already runs on their own machine or LAN
(LM Studio, Ollama, llama.cpp, Jan, vLLM, any OpenAI-compatible server) and list the models it has
loaded. Choosing one goes through the ordinary ``POST /api/model/set`` (provider ``lmstudio`` for
LM Studio, ``custom`` + ``base_url`` for the rest), so nothing here writes config.

Probes are limited to loopback and private-network addresses: this is a way to reach the person's
own hardware, not a general URL fetcher.
"""

from __future__ import annotations

import ipaddress
import logging
import socket
import urllib.parse
from dataclasses import dataclass
from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from starlette.concurrency import run_in_threadpool

logger = logging.getLogger(__name__)

router = APIRouter()

_PROBE_TIMEOUT_S = 3.0


@dataclass(frozen=True)
class ServerKind:
    id: str
    label: str
    provider: str          # what POST /api/model/set receives
    default_base_url: str


SERVER_KINDS: dict[str, ServerKind] = {
    kind.id: kind
    for kind in (
        ServerKind("lmstudio", "LM Studio", "lmstudio", "http://127.0.0.1:1234/v1"),
        ServerKind("ollama", "Ollama", "custom", "http://127.0.0.1:11434/v1"),
        ServerKind("llamacpp", "llama.cpp server", "custom", "http://127.0.0.1:8080/v1"),
        ServerKind("jan", "Jan", "custom", "http://127.0.0.1:1337/v1"),
        ServerKind("vllm", "vLLM", "custom", "http://127.0.0.1:8000/v1"),
        ServerKind("openai", "Other OpenAI-compatible server", "custom", ""),
    )
}


class ProbeBody(BaseModel):
    kind: str = "lmstudio"
    base_url: Optional[str] = None


def _normalized_base_url(raw: str) -> str:
    url = (raw or "").strip().rstrip("/")
    if not url:
        raise HTTPException(status_code=400, detail="Enter the server address, e.g. http://127.0.0.1:1234/v1")
    if "://" not in url:
        url = "http://" + url
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        raise HTTPException(status_code=400, detail="The address must look like http://host:port/v1")
    if not parsed.path or parsed.path == "/":
        url += "/v1"
    return url


def _is_local_host(host: str) -> bool:
    """True when every address ``host`` resolves to is loopback, private (LAN) or link-local."""
    try:
        infos = socket.getaddrinfo(host, None)
    except OSError:
        return False
    addresses = {str(info[4][0]) for info in infos}
    return bool(addresses) and all(
        (ip := ipaddress.ip_address(addr.split("%", 1)[0])).is_loopback or ip.is_private or ip.is_link_local
        for addr in addresses
    )


def _list_models(kind: ServerKind, base_url: str) -> list[str]:
    """Model ids the server offers; raises ``ConnectionError`` when it does not answer."""
    from hermes_cli.models import fetch_api_models
    from hermes_cli.models_local import probe_lmstudio_models

    if kind.id == "lmstudio":
        try:
            models = probe_lmstudio_models(base_url=base_url, timeout=_PROBE_TIMEOUT_S)
        except Exception as exc:  # AuthError: LM Studio has "Require API key" switched on
            raise ConnectionError(
                "LM Studio is asking for an API key. Turn off 'Require API Key' in LM Studio's "
                "Developer tab, or add LM_API_KEY under Keys.") from exc
        if models is not None:
            return models
    models = fetch_api_models(None, base_url, timeout=_PROBE_TIMEOUT_S)
    if models is None:
        raise ConnectionError(f"Nothing answered at {base_url}. Is the server started?")
    return list(models)


def _probe(kind: ServerKind, base_url: str) -> dict:
    host = urllib.parse.urlparse(base_url).hostname or ""
    if not _is_local_host(host):
        return {"ok": False, "kind": kind.id, "base_url": base_url, "provider": kind.provider, "models": [],
                "error": "Only servers on this computer or your local network can be connected here."}
    try:
        models = _list_models(kind, base_url)
    except ConnectionError as exc:
        return {"ok": False, "kind": kind.id, "base_url": base_url, "provider": kind.provider, "models": [],
                "error": str(exc)}
    return {"ok": True, "kind": kind.id, "base_url": base_url, "provider": kind.provider, "models": models,
            "error": None if models else "The server is running but has no model loaded yet."}


@router.get("/api/local-servers/kinds")
def local_server_kinds():
    """The servers the panel knows how to connect, with their default addresses."""
    return {"kinds": [vars(kind) for kind in SERVER_KINDS.values()]}


@router.post("/api/local-servers/probe")
async def probe_local_server(body: ProbeBody):
    """Check one server and list the models it serves."""
    kind = SERVER_KINDS.get(body.kind)
    if kind is None:
        raise HTTPException(status_code=400, detail=f"Unknown server kind {body.kind!r}")
    base_url = _normalized_base_url(body.base_url or kind.default_base_url)
    return await run_in_threadpool(_probe, kind, base_url)


@router.post("/api/local-servers/scan")
async def scan_local_servers():
    """Look for every known server on its default port on this computer."""
    kinds = [kind for kind in SERVER_KINDS.values() if kind.default_base_url]
    results = [await run_in_threadpool(_probe, kind, kind.default_base_url) for kind in kinds]
    return {"found": [result for result in results if result["ok"]]}
