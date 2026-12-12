const TAKA = '\u09F3';

function groupIndian(digits) {
  if (digits.length <= 3) return digits;
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3);
  return `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}`;
}

function formatNumberParts(value, maxFractionDigits = 2) {
  if (!Number.isFinite(value)) return '0';
  const negative = value < 0;
  const rounded = Math.round(Math.abs(value) * 100) / 100;
  const hasFraction = Math.abs(rounded % 1) > 1e-9;
  const fixed = hasFraction ? rounded.toFixed(maxFractionDigits) : String(Math.trunc(rounded));
  const [whole, fraction] = fixed.split('.');
  const trimmedFraction = fraction ? fraction.replace(/0+$/, '') : '';
  const grouped = groupIndian(whole);
  return `${negative ? '-' : ''}${grouped}${trimmedFraction ? `.${trimmedFraction}` : ''}`;
}

export function formatNumber(value, options = {}) {
  return formatNumberParts(value, options.maxFractionDigits ?? 2);
}

export function formatCurrency(value, options = {}) {
  const { showSign = false, compact = false } = options;
  const numeric = typeof value === 'number' ? value : Number(value);
  const safe = Number.isFinite(numeric) ? numeric : 0;

  if (compact && Math.abs(safe) >= 10000000) {
    return `${TAKA}${formatNumberParts(safe / 10000000, 2)}Cr`;
  }
  if (compact && Math.abs(safe) >= 100000) {
    return `${TAKA}${formatNumberParts(safe / 100000, 2)}L`;
  }

  const body = formatNumberParts(safe);
  const isNegative = body.startsWith('-');
  const unsigned = isNegative ? body.slice(1) : body;

  if (isNegative) return `-${TAKA}${unsigned}`;
  if (showSign && safe > 0) return `+${TAKA}${unsigned}`;
  return `${TAKA}${unsigned}`;
}

export function formatCurrencyInput(value) {
  return Number.isFinite(value) ? String(value) : '';
}

export function formatAxisTick(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric === 0) return '0';
  const abs = Math.abs(numeric);
  if (abs >= 10000000) return `${(numeric / 10000000).toFixed(abs % 10000000 === 0 ? 0 : 1)}Cr`;
  if (abs >= 100000) return `${(numeric / 100000).toFixed(abs % 100000 === 0 ? 0 : 1)}L`;
  if (abs >= 1000) return `${(numeric / 1000).toFixed(abs % 1000 === 0 ? 0 : 1)}k`;
  return String(Math.round(numeric));
}

export function niceTicks(maxValue, tickCount = 4) {
  const max = Number(maxValue) || 0;
  if (max <= 0) return [0, 1];

  const rough = max / tickCount;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const normalized = rough / magnitude;
  const step =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  const niceStep = step * magnitude;

  const ticks = [];
  for (let value = 0; value <= max + niceStep * 0.001; value += niceStep) {
    ticks.push(Math.round(value * 100) / 100);
  }
  if (ticks[ticks.length - 1] < max) ticks.push(Math.round((ticks.length * niceStep) * 100) / 100);
  return ticks;
}

export function formatPercent(value, fractionDigits = 0) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '0%';
  const clamped = Math.min(100, Math.max(0, numeric));
  return `${clamped.toFixed(fractionDigits)}%`;
}

export function formatSignedPercent(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '0%';
  const sign = numeric > 0 ? '+' : '';
  return `${sign}${formatPercent(Math.abs(numeric))}`;
}

export function formatBytes(bytes) {
  const numeric = Number(bytes);
  if (!Number.isFinite(numeric) || numeric <= 0) return '0 KB';
  if (numeric < 1024) return `${numeric} B`;
  if (numeric < 1024 * 1024) return `${(numeric / 1024).toFixed(1)} KB`;
  return `${(numeric / (1024 * 1024)).toFixed(2)} MB`;
}

export { TAKA, groupIndian };