"""Contract tests for the "Free and Private" local-server routes.

Real FastAPI TestClient against the real router, and a real OpenAI-compatible server on loopback
(a tiny ``http.server``) standing in for LM Studio / llama.cpp: nothing is stubbed and nothing
leaves the machine."""

from __future__ import annotations

import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import pytest
from fastapi.testclient import TestClient


class _ModelsHandler(BaseHTTPRequestHandler):
    models: list[str] = ["qwen3-8b", "gemma-3-4b"]

    def do_GET(self):
        if self.path.rstrip("/") != "/v1/models":
            self.send_response(404)
            self.end_headers()
            return
        body = json.dumps({"object": "list", "data": [{"id": m, "object": "model"} for m in self.models]})
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(body.encode())

    def log_message(self, *args):
        pass


@pytest.fixture
def model_server():
    server = ThreadingHTTPServer(("127.0.0.1", 0), _ModelsHandler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    yield f"http://127.0.0.1:{server.server_address[1]}"
    server.shutdown()
    server.server_close()


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("HERMES_HOME", str(tmp_path / ".hermes"))
    from hermes_cli import web_server

    test_client = TestClient(web_server.app)
    test_client.headers[web_server._SESSION_HEADER_NAME] = web_server._SESSION_TOKEN
    return test_client


def test_routes_require_auth(tmp_path, monkeypatch):
    monkeypatch.setenv("HERMES_HOME", str(tmp_path / ".hermes"))
    from hermes_cli import web_server

    assert TestClient(web_server.app).get("/api/local-servers/kinds").status_code == 401


def test_kinds_lead_with_lm_studio_on_its_default_port(client):
    kinds = client.get("/api/local-servers/kinds").json()["kinds"]
    assert kinds[0] == {
        "id": "lmstudio",
        "label": "LM Studio",
        "provider": "lmstudio",
        "default_base_url": "http://127.0.0.1:1234/v1",
    }


def test_probe_lists_models_of_a_running_server(client, model_server):
    # The address is typed the way people type it: no /v1.
    r = client.post("/api/local-servers/probe", json={"kind": "llamacpp", "base_url": model_server})
    assert r.status_code == 200
    data = r.json()
    assert data["ok"] is True
    assert data["base_url"] == f"{model_server}/v1"
    assert data["provider"] == "custom"
    assert data["models"] == ["qwen3-8b", "gemma-3-4b"]


def test_probe_reports_a_stopped_server_in_plain_words(client, model_server):
    stopped = model_server.rsplit(":", 1)[0] + ":9"  # discard port: nothing listens
    data = client.post("/api/local-servers/probe", json={"kind": "openai", "base_url": stopped}).json()
    assert data["ok"] is False
    assert data["models"] == []
    assert "Is the server started?" in data["error"]


def test_probe_refuses_addresses_outside_the_local_network(client):
    data = client.post("/api/local-servers/probe", json={"kind": "openai", "base_url": "http://8.8.8.8/v1"}).json()
    assert data["ok"] is False
    assert "local network" in data["error"]


def test_probe_rejects_unknown_kind(client):
    assert client.post("/api/local-servers/probe", json={"kind": "nope"}).status_code == 400
