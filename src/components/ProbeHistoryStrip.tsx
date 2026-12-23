import {
  buildProbeHealthBuckets,
  type HomeLatencySummary,
} from "@/lib/home-latency"

/**
 * Probe health rails, upstream style (nuomiiiii/Lite-theme,
 * 2026-12-22, user: bars like upstream): 12 bars, one per 5-minute
 * bucket of the last hour, 3px wide with 2.5px gaps under the name.
 * Height 6-10px by jitter within the row (8-10px with loss, 5px
 * empty); tone coral when bucket loss > 5% or delay >= 180ms, amber
 * when the bucket has any loss, else green at 0.68 opacity.
 */
export default function ProbeHistoryStrip({
  summary,
  label,
}: {
  summary: HomeLatencySummary
  label?: string
}) {
  const buckets = buildProbeHealthBuckets(summary)
  return (
    <span className="lite-probe-strip" role="img" aria-label={label}>
      {buckets.map((bucket, index) => {
        const title =
          bucket.latency === null && bucket.packetLoss === null
            ? "无样本"
            : bucket.packetLoss !== null && bucket.packetLoss > 0
              ? `${bucket.latency !== null ? `${Math.round(bucket.latency)} ms，` : ""}丢包 ${bucket.packetLoss.toFixed(1)}%`
              : bucket.latency !== null
                ? `${Math.round(bucket.latency)} ms`
                : "无样本"
        return (
          <i
            key={index}
            className="lite-probe-strip__bar"
            data-tone={bucket.tone}
            style={{ height: `${bucket.height}px`, opacity: bucket.opacity }}
            title={title}
            aria-hidden="true"
          />
        )
      })}
    </span>
  )
}
