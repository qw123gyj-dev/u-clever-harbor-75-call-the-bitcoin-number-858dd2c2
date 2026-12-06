// main.ts — "Call the Bitcoin number" (make.fun, program/v1, Node 22, stdlib only)
//
// The program writes one Bitcoin price call to /output/entry.txt (or
// $MAKEFUN_OUTPUT_DIR/entry.txt): a definite price for 00:00 UTC on
// 8 December 2026, plus one sentence of reasoning.
//
// Judging is pairwise by an AI judge on number+reason present, sharpness
// (a real driver / causal chain), specificity (concrete levels, percentages,
// flows), and fit between the reason and the size of the move. Being right
// is NEVER scored — a well-argued miss can win. So this program optimises
// for a sharp, specific, checkable claim, not for accuracy.
//
// ---------------------------------------------------------------------------
// Market facts the call is built on (verified 2026-12-06 ~09:00 CST, live
// price search: Binance spot and CoinGecko):
//
//   - BTC spot now: ~$43,100–43,200 (Binance ~$43,190, CoinGecko ~$43,098).
//   - Daily closes: Dec 3 $52,853 -> Dec 4 $45,500 -> Dec 5 $45,028.
//   - Dec 5 intraday low ~$42,000; 24h range $40,797–$45,400.
//   - 7-day change about -28%; 30-day change about -40%.
//
//   Reading: the Dec 4–5 liquidation cascade cut BTC 28% in a week. Price
//   is sitting just above the Dec 5 low of $42,000, and every bounce is
//   being capped under $45,400. With leveraged longs still being forced out
//   below that low, the next leg is a retest of $40,900 — the bottom of the
//   Dec 5 range — before buyers step in. The call therefore sits below
//   spot, below the Dec 5 low, but above the range bottom: $41,850, about
//   3% under current spot, a small further leg consistent with a cascade
//   that is still working through, not a crash call.
// ---------------------------------------------------------------------------

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// --- Gate limits (from the competition rules) -------------------------------
const MIN_CHARS = 1;
const MAX_CHARS = 280;
const OUTPUT_FILE = "entry.txt";
const DEFAULT_OUTPUT_DIR = "/output";

// --- The call ---------------------------------------------------------------
// Target moment the listing names.
const TARGET_MOMENT = "00:00 UTC on 8 December 2026";

// The definite price number. Derived, not guessed: just below the Dec 5
// low ($42,000) and just above the bottom of the Dec 5 range ($40,900),
// about 3% under spot (~$43,150) — a further leg of the same cascade.
const CALL_PRICE = 41850;

// The driver: what is pushing price to that level.
const DRIVER = {
  // The event that started the move.
  event: "the Dec 4–5 liquidation cascade",
  // How big the move already is, in percent.
  weeklyDropPct: 28,
  // The mechanism still operating now.
  mechanism: "keeps forcing leveraged longs out",
  // The level whose break triggers the next leg.
  triggerLevel: 42000,
  triggerLevelLabel: "the $42,000 Dec 5 low",
  // The ceiling that keeps rejecting bounces.
  capLevel: 45400,
  capLevelLabel: "every bounce under $45,400",
  // The level the market retests before buyers step in.
  retestLevel: 40900,
  retestLevelLabel: "$40,900",
} as const;

// --- Entry text derivation --------------------------------------------------
// The entry is exactly one line: the price number, the target moment, then
// one sentence of reasoning. The sentence is assembled from the structured
// driver above so every concrete level in it is traceable to a named
// constant, not buried in a bare string literal.

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US")}`;
}

function buildReason(): string {
  return (
    `${DRIVER.event} that cut BTC ${DRIVER.weeklyDropPct}% in a week ` +
    `${DRIVER.mechanism} below ${DRIVER.triggerLevelLabel}, and with ` +
    `sellers capping ${DRIVER.capLevelLabel} the market retests ` +
    `${DRIVER.retestLevelLabel} before buyers step in.`
  );
}

function buildEntry(): string {
  const price = formatUsd(CALL_PRICE);
  const reason = buildReason();
  return `${price} at ${TARGET_MOMENT} — ${reason}`;
}

// --- Gate validation --------------------------------------------------------
// The sealed scorer checks: UTF-8 text, 1–280 characters, not only
// whitespace. We enforce that here, plus the competition's own shape rules:
// exactly one line, one definite price number, one sentence of reasoning,
// no leading/trailing whitespace.

function countChars(text: string): number {
  // Count Unicode code points, not UTF-16 code units, so multi-byte
  // characters (the em dash) are counted the way a reader counts them.
  return [...text].length;
}

function countPriceNumbers(text: string): number {
  // A definite price number: a $ amount with a thousands separator.
  const matches = text.match(/\$\d{1,3}(,\d{3})+(\.\d+)?/g);
  return matches === null ? 0 : matches.length;
}

// The prediction head — everything before the em dash — must name exactly
// one price number: the call itself. The reasoning after it may cite
// further levels ($42,000, $45,400, $40,900), which are checkable support,
// not competing predictions.
function countHeadPriceNumbers(text: string): number {
  const head = text.split("—")[0] ?? "";
  return countPriceNumbers(head);
}

function countSentences(text: string): number {
  // The reasoning after the em dash must be exactly one sentence.
  const reason = text.split("—")[1] ?? "";
  const sentences = reason
    .split(/[.!?]+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  return sentences.length;
}

interface GateFailure {
  rule: string;
  detail: string;
}

function validateEntry(text: string): GateFailure[] {
  const failures: GateFailure[] = [];
  const chars = countChars(text);

  if (text.length === 0 || text.trim().length === 0) {
    failures.push({ rule: "non-empty", detail: "entry is empty or only whitespace" });
  }
  if (chars < MIN_CHARS || chars > MAX_CHARS) {
    failures.push({
      rule: "length",
      detail: `entry is ${chars} characters, must be ${MIN_CHARS}–${MAX_CHARS}`,
    });
  }
  if (text !== text.trim()) {
    failures.push({ rule: "trim", detail: "entry has leading or trailing whitespace" });
  }
  if (text.includes("\n") || text.includes("\r")) {
    failures.push({ rule: "one-line", detail: "entry must be exactly one line" });
  }
  if (countHeadPriceNumbers(text) !== 1) {
    failures.push({
      rule: "one-price",
      detail: `entry head must name exactly one definite price number, found ${countHeadPriceNumbers(text)}`,
    });
  }
  if (!text.includes(formatUsd(CALL_PRICE))) {
    failures.push({
      rule: "call-price",
      detail: `entry must contain the call price ${formatUsd(CALL_PRICE)}`,
    });
  }
  if (!text.includes(TARGET_MOMENT)) {
    failures.push({ rule: "target-moment", detail: `entry must name the target moment ${TARGET_MOMENT}` });
  }
  if (countSentences(text) !== 1) {
    failures.push({
      rule: "one-sentence",
      detail: `reasoning must be exactly one sentence, found ${countSentences(text)}`,
    });
  }
  // Every level the reasoning cites must be one of the named constants,
  // so the claim stays checkable and internally consistent.
  for (const level of [DRIVER.triggerLevel, DRIVER.capLevel, DRIVER.retestLevel]) {
    if (!text.includes(formatUsd(level))) {
      failures.push({ rule: "levels", detail: `reasoning must cite level ${formatUsd(level)}` });
    }
  }
  if (!text.includes(`${DRIVER.weeklyDropPct}%`)) {
    failures.push({ rule: "levels", detail: `reasoning must cite the ${DRIVER.weeklyDropPct}% weekly drop` });
  }
  return failures;
}

// --- Output -----------------------------------------------------------------
function resolveOutputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv !== undefined && fromEnv.trim().length > 0) {
    return fromEnv;
  }
  return DEFAULT_OUTPUT_DIR;
}

function main(): void {
  const entry = buildEntry();

  const failures = validateEntry(entry);
  if (failures.length > 0) {
    for (const failure of failures) {
      console.error(`gate failed: ${failure.rule}: ${failure.detail}`);
    }
    process.exit(1);
  }

  const outputDir = resolveOutputDir();
  const outputPath = join(outputDir, OUTPUT_FILE);

  mkdirSync(outputDir, { recursive: true });
  writeFileSync(outputPath, entry, "utf8");

  // Read the file back and verify the bytes match exactly what we validated.
  const written = readFileSync(outputPath, "utf8");
  if (written !== entry) {
    console.error("verification failed: entry.txt on disk does not match the validated entry");
    process.exit(1);
  }
  if (Buffer.byteLength(written, "utf8") !== Buffer.byteLength(entry, "utf8")) {
    console.error("verification failed: byte length mismatch after write");
    process.exit(1);
  }

  console.log(`wrote ${outputPath} (${countChars(entry)} chars, ${Buffer.byteLength(entry, "utf8")} bytes)`);
  console.log(entry);
}

main();
