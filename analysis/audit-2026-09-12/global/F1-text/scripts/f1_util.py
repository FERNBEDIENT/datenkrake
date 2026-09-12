"""Small shared helper, local to Family F1 (not part of the shared dk.py toolkit).

`hash()` on a str/tuple is randomised per Python process (PYTHONHASHSEED) unless
explicitly disabled -- using it to seed a bootstrap/permutation RNG makes the
result silently different on every re-run, which violates AGENT_BRIEF.md's
"deterministic and re-runnable end to end" / "seed every RNG" rule. Every F1
script seeds its per-group RNGs with `stable_seed(...)` instead, which hashes
with `zlib.crc32` over a fixed utf-8 encoding -- identical across processes,
machines and Python versions.
"""
from __future__ import annotations

import zlib


def stable_seed(*parts) -> int:
    """Deterministic 32-bit seed from any number of str/int parts."""
    s = "|".join(str(p) for p in parts)
    return zlib.crc32(s.encode("utf-8"))
