#!/usr/bin/env python3
"""Regression tests for the compiled Crusades pilot (KAN-388, KAN-508)."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build  # noqa: E402


def test_the_committed_release_is_what_the_generator_writes():
    """Hashes catch an edited table; this catches an edited generator."""
    outputs = build.build_outputs()
    outputs[build.RELEASE_DIR / "manifest.json"] = build.build_manifest(outputs)
    stale = [path.name for path, payload in outputs.items() if path.read_bytes() != payload]
    assert stale == []
