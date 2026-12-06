"""Installs seeded before the Bear rebrand upgrade their untouched SOUL.md to the Bear identity."""

from hermes_cli.config import ensure_hermes_home
from hermes_cli.default_soul import DEFAULT_SOUL_MD


def test_upgrades_the_untouched_upstream_default_to_the_bear_identity(tmp_path, monkeypatch):
    # The upstream default was auto-written, not user-authored: it upgrades so the agent stops
    # introducing itself as Bear by Nous Research.
    upstream = DEFAULT_SOUL_MD.replace(
        "You are Bear Agent, a personal AI agent.", "You are Bear Agent, built by Nous Research."
    )
    assert upstream != DEFAULT_SOUL_MD
    monkeypatch.setenv("HERMES_HOME", str(tmp_path))
    soul_path = tmp_path / "SOUL.md"
    soul_path.write_text(upstream + "\n", encoding="utf-8")
    ensure_hermes_home()
    assert soul_path.read_text(encoding="utf-8") == DEFAULT_SOUL_MD
    assert DEFAULT_SOUL_MD.startswith("You are Bear Agent")
