+++
title = "pseudoSpore Gallery"
description = "Hosted pseudoSpore artifacts — reproducible science packages with provenance"
template = "spore_section.html"
sort_by = "date"

[extra]
domain = "Lab"
+++

The pseudoSpore gallery hosts self-contained, reproducible computation packages
emitted by validated springs. Each pseudoSpore contains raw data, derivation
commands, configuration files, provenance braids, and integrity checksums.

**Verification protocol:** Download the lithoSpore archive, run the derivation
commands in `TRANSLATE.md`, compare outputs against `receipts/checksums.blake3`.
No trust required — every result is independently derivable from raw data.

## Available pseudoSpores

Browse the gallery below. Each page shows the domain profile, module validation
status, provenance chain, and a link to download the lithoSpore archive.

**See also:** [lithoSpore Product Page](@/products/lithoSpore.md) — deployment taxonomy,
operating modes, three-tier validation, and the pseudoSpore lifecycle.

The ingest list is `gardens/spore/lithoSpore/pseudospores/registry.toml`
(`total_ingested = 8`, `last_updated = 2026-08-08`). It is not a second catalog.
On 14 Dec 2026 the only archive file in that lithoSpore directory was
`pseudoSpore_hotSpring-QCD-Lattice_v1.0.0-rung1.tar.gz` (6,912 bytes).
Its unpacked `validation_results.json` records three PASS groups:
`su3_beta_scan` 6/6, `su3_dual_gpu_cross_vendor` 3/3, and
`su3_performance_scaling` 6/6. That package is a hotSpring lattice receipt.
It is not a browser run, and it does not make the CompChem gallery complete.
