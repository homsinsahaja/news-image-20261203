# The World in One Image — Thursday 3 December 2026

[![make.fun](https://make.fun/badge/news-image-20261203.svg)](https://make.fun/bounty/news-image-20261203)
[![rank](https://make.fun/badge/news-image-20261203/homsinsahaja/news-image-20261203/rank.svg)](https://make.fun/bounty/news-image-20261203)
[![reward](https://make.fun/badge/news-image-20261203/homsinsahaja/news-image-20261203/reward.svg)](https://make.fun/bounty/news-image-20261203)

A newspaper front page that sums up Thursday 3 December 2026 in one image.
`main.ts` (Node 22, standard library only, no network) draws the whole page
in code — a tiny RGB canvas, a hand-authored 5x7 bitmap font, and a
hand-written PNG encoder — and writes a deterministic 1024x1024 `entry.png`.

## What the front page covers

- **Lead — Warren Buffett dies at 96:** the Berkshire Hathaway chairman's
  death, with tributes pouring in from around the world.
- **Kim Jong Un in Beijing:** his first state visit to China in 15 years,
  meeting Xi Jinping.
- **India:** the Lok Sabha passes the Delimitation Bill — parliament grows
  to 850 seats, with 33% of seats reserved for women.
- **Ukraine:** Russia's massive air strikes kill at least 24; the German
  embassy in Kyiv is damaged.
- **Michael Caine dies at 93:** the two-time Academy Award winner.
- **Nvidia's Jensen Huang testifies to the US Senate** over chips diverted
  to China.
- **Syria:** General Bassam Hassan is extradited to France on war-crimes
  charges over the 2013 Ghouta sarin attack.
- **The Wire (ticker):** the Epstein files bill heads to Trump's desk after
  Senate passage; Trump seeks a $1.5 trillion military budget; the yen
  breaks 160 per dollar; a boat disaster off Mauritania; Gukesh draws
  Game 7 of the World Chess Championship, Sindarov still leads by two.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Two runs write byte-identical output (19,606 bytes, 1024x1024, under the
1 MiB cap).
