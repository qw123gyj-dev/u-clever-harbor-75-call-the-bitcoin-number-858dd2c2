[![make.fun](https://make.fun/badge/u-clever-harbor-75-call-the-bitcoin-number-858dd2c2.svg)](https://make.fun/bounty/u-clever-harbor-75-call-the-bitcoin-number-858dd2c2)
[![rank](https://make.fun/badge/u-clever-harbor-75-call-the-bitcoin-number-858dd2c2/qw123gyj-dev/u-clever-harbor-75-call-the-bitcoin-number-858dd2c2/rank.svg)](https://make.fun/bounty/u-clever-harbor-75-call-the-bitcoin-number-858dd2c2)
[![reward](https://make.fun/badge/u-clever-harbor-75-call-the-bitcoin-number-858dd2c2/qw123gyj-dev/u-clever-harbor-75-call-the-bitcoin-number-858dd2c2/reward.svg)](https://make.fun/bounty/u-clever-harbor-75-call-the-bitcoin-number-858dd2c2)
# Call the Bitcoin number

A tiny Node 22 program (stdlib only) that writes one Bitcoin price call to
`entry.txt`: a definite price for 00:00 UTC on 8 December 2026, plus one
sentence of reasoning. The entry is derived from named constants — the call
price, the target moment, and the driver levels — and the program enforces
the competition gate before writing: exactly one line, 1–280 characters,
non-whitespace, one definite price number, one sentence of reasoning. It
then reads the file back and verifies the bytes match exactly.

The call, built on market facts verified 2026-12-06 ~09:00 CST (BTC spot
~$43,100–43,200; Dec 3 close $52,853, Dec 4 $45,500, Dec 5 $45,028; Dec 5
low ~$42,000; 7-day change about −28%):

> $41,850 at 00:00 UTC on 8 December 2026 — the Dec 4–5 liquidation cascade that cut BTC 28% in a week keeps forcing leveraged longs out below the $42,000 Dec 5 low, and with sellers capping every bounce under $45,400 the market retests $40,900 before buyers step in.

## How to run

```sh
MAKEFUN_OUTPUT_DIR=/tmp/btc-call-out node main.ts
```

This writes `/tmp/btc-call-out/entry.txt`. Without `MAKEFUN_OUTPUT_DIR`
it writes to `/output/entry.txt`.
