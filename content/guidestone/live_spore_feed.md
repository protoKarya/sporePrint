+++
title = "Live Spore Feed"
description = "Automated provenance feed from guideStone deployment artifacts. Each liveSpore.json records every machine that ran a validated artifact, building a reproducibility chain across substrates."
date = 2026-05-15
weight = 3

[taxonomies]
primals = ["nestgate", "sweetgrass", "loamspine"]
springs = ["hotspring", "groundspring", "wetspring"]
+++

## What This Is

The Live Spore Feed is the automated pipeline that ingests
`liveSpore.json` provenance records from {{ entity(name="guidestone") }}
deployment artifacts and publishes them to primals.eco.

Each time a {{ entity(name="guidestone") }} artifact runs on a new machine,
it appends a provenance record: hostname hash, architecture, GPU, check
counts, wall time. This data feeds into {{ entity(name="sweetgrass") }}
attribution chains and {{ entity(name="loamspine") }} permanence ledgers.

---

## Data Endpoint

The latest `liveSpore.json` is served as raw JSON:

```
https://sporeprint.primals.eco/lab/guidestone/liveSpore.json
```

This endpoint updates automatically when upstream guideStone repos push
new validation runs.

---

## Pipeline

The feed follows sporePrint's standard dispatch pipeline with a
guideStone-specific extension:

1. A guideStone repo pushes `liveSpore.json` after validation runs complete.
2. The repo's `notify-sporeprint.yml` dispatches a `source-updated` event
   with `type: "guidestone"` and `content: "true"`.
3. sporePrint's `auto-refresh.yml` content job clones the source and
   copies `liveSpore.json` to `static/lab/guidestone/`.
4. If `litho verify` is available in CI, it runs as a defense-in-depth
   check (non-blocking — the producing repo is the verification authority).
5. A PR is created. On merge, `deploy.yml` publishes to primals.eco.

### Active GuideStone Feeds

| Artifact | Repository | Modules | Checks |
|----------|-----------|---------|--------|
| hotSpring-guideStone | syntheticChemistry/hotSpring | 3 physics papers | 59/59 |
| {{ entity(name="lithospore") }} | sporeGarden/lithoSpore | 7 LTEE modules | 75/75 |

---

## Schema

Each `liveSpore.json` contains an array of run records:

```json
{
  "runs": [
    {
      "timestamp": "2026-03-15T14:22:00Z",
      "hostname_hash": "a3b8...",
      "arch": "x86_64",
      "gpu": "NVIDIA RTX 3090",
      "checks_passed": 59,
      "checks_total": 59,
      "wall_time_seconds": 47.2
    }
  ]
}
```

Fields are documented in [Deployment Artifacts](@/guidestone/deployment_artifacts.md).

---

## Local receipt · 2026-12-14

This note is a public record of checks run against published methods. It is not a certified result, and a passing numerical check does not establish a new biological claim.

A microbial diversity rehearsal on a public-style OTU table matched uniform Shannon diversity to ln(4) within 1e-12. Bootstrap intervals used seed 42 and 2000 resamples. Repeating the interval at seeds 42, 43, and 44 moved the lower bound and left the point estimate unchanged. That movement is sampling variation. An earlier FASTQ fixture pack, 20 of 20 cases, includes a small DADA2-style denoise (18 reads, 4 ASVs) and a UniFrac distance. That is fixture validation, not DADA2 or QIIME2 parity, and no new public FASTQ was fetched.

The published SLy4 semi-empirical mass formula, run as a CPU sweep, gave Fe-56 at 501.86 MeV, inside the 450–520 MeV window, and Pb-208 at 1576.73 MeV, outside the 1600–1700 MeV window used by the hotSpring parity scenario. The failed lead check is kept. That 1576.73 MeV is 3.65% below the experimental 1636.43 MeV printed in the reference script, which accepts a 10% band, and it sits inside the crate's 1400–1800 order-of-magnitude test. The coded effective mass uses a divisor of 4 and returns m*/m = 0.532. The isoscalar identity uses a divisor of 8 and returns 0.695, near the published SLy4 value 0.69, but the symmetry energy then falls from 30.38 MeV to 24.99 MeV. The formula was not changed. A 32-process spawn of the short sweep was slower than one core. A later held pool of 8 workers, timed after the processes existed, reached about 5.2 million nuclei per second against 1.9 million on one thread.

The same four binding energies were submitted as a matrix product to the running Barracuda server. The fp32 readback matched the fp64 CPU dot product within 1e-4 MeV. The call took 0.62 s, which is dispatch cost, not a faster kernel. GPU utilization touched 15% on a larger follow-up and the memory counter did not move, so this is not an acceleration claim.

The committed FAO-56 benchmark was executed: 64/64 PASS, covering Examples 17, 18, and 20 plus the printed rows of Tables 2.3 and 2.4. Bangkok, Uccle, and Lyon are 5.7161, 3.8803, and 4.5604 mm/day against 5.72, 3.88, and 4.56. An Akida device is present on one gate and absent on the host that ran the nuclear and ET₀ checks. No neuromorphic model was executed.

## For GuideStone Producers

To wire your guideStone repo into this feed:

1. **Add `notify-sporeprint.yml`** to `.github/workflows/` (template in
   `plasmidBin/templates/notify-sporeprint.yml`). Set `content: "true"`
   and `type: "guidestone"` in the payload.

2. **Ensure `liveSpore.json` is at repo root** — the pipeline looks for
   it at `/tmp/source-repo/liveSpore.json` after clone.

3. **Optionally add `sporeprint/` directory** with Zola-compatible markdown
   pages that will be imported as lab content alongside the JSON feed.
