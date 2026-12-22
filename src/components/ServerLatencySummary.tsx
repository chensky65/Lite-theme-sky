import ProbeHistoryStrip from "@/components/ProbeHistoryStrip"
import {
  HOME_LATENCY_CARD_LIMIT,
  HOME_LATENCY_HISTORY_LIMIT,
  type HomeLatencyTaskSummary,
  countFittingProbeBars,
  formatProbeLatency,
  formatProbePacketLoss,
  hourPacketFillPercent,
  latencyBarTone,
} from "@/lib/home-latency"
import { probeAccentIndex } from "@/lib/home-probe-accent"
import { returnLineForPingTask, returnLineQuality, type PublicReturnRoute } from "@/lib/home-return-route"
import { readShowHomePacketLoss, readShowHomeReturnRoute } from "@/lib/theme-config"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

function TaskProbeRow({
  summary,
  returnLine,
  accentIds,
  showPacketLoss,
  onSelect,
  onPress,
}: {
  summary: HomeLatencyTaskSummary
  returnLine: string
  accentIds: readonly string[]
  showPacketLoss: boolean
  onSelect?: (taskId: string) => void
  onPress?: () => void
}) {
  const { t } = useTranslation()
  const latency = formatProbeLatency(summary.latency)
  const delayTone = latencyBarTone(summary.latency)
  // Left edge bar tone (2026-12-22, user): latency tier only —
  // green <= 80ms, amber <= 180ms, coral above. Packet loss never
  // turns the edge bar purple; loss purple stays on the strip bars
  // and the loss number.
  const edgeTone = latencyBarTone(summary.latency)
  const packetLoss = formatProbePacketLoss(summary.packetLoss)
  const percent = hourPacketFillPercent(summary)
  const lossLabel = t("serverCard.packetLoss")
  const latencyLabel = latency.unit ? `${latency.value} ${latency.unit}` : latency.value
  const returnLabel = returnLine ? t("serverCard.returnRouteTag", { line: returnLine }) : ""
  const returnQuality = returnLine ? returnLineQuality(returnLine) : null
  const title = [
    summary.taskName,
    returnLabel,
    latencyLabel,
    showPacketLoss ? `${lossLabel} ${packetLoss}` : "",
    t("serverCard.sampleFill", { percent: percent.toFixed(0) }),
  ]
    .filter(Boolean)
    .join(" · ")

  // The numbers sit in a fixed column at the row's far right (delay on
  // top, packet loss below), and the strip takes whatever width is left
  // between the main column and the numbers column. Measure the strip
  // element itself so the fitted bar count already excludes the numbers
  // column and the gap — on a narrow card fewer bars fit, which is
  // expected. The strip's width is the viz width minus the numbers
  // column (fixed 67px) and the gap between them.
  // All rows show the same slot count: fit the strip against the full
  // history window (30 buckets, 2026-12-05), not against the longest
  // row's data. Fitting against the data left a gap on wider cards —
  // the phone strip fits 29 slots but the rows only had 27 buckets,
  // so 2 slots sat empty at the right; capping by the window fills
  // the strip and rows with fewer buckets show blank slots instead.
  const stripRef = useRef<HTMLSpanElement>(null)
  const [visibleCount, setVisibleCount] = useState(HOME_LATENCY_HISTORY_LIMIT)
  useLayoutEffect(() => {
    const strip = stripRef.current
    if (!strip) return
    const fit = () => {
      const width = strip.clientWidth
      if (width > 0) {
        setVisibleCount(countFittingProbeBars(width, HOME_LATENCY_HISTORY_LIMIT))
      }
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(strip)
    return () => observer.disconnect()
  }, [])

  return (
    <button
      type="button"
      title={title}
      data-accent={probeAccentIndex(summary.taskId, accentIds)}
      data-edge={edgeTone}
      data-return={returnLine ? "true" : "false"}
      data-loss={showPacketLoss ? "true" : "false"}
      onPointerDown={() => onPress?.()}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return
        event.stopPropagation()
        if (event.key === " ") event.preventDefault()
      }}
      onClick={(event) => {
        if (!onSelect) return
        event.stopPropagation()
        onSelect(summary.taskId)
      }}
      className="lite-probe-row"
    >
      <span className="lite-probe-row__main">
        <span className="lite-probe-row__head">
          <span className="lite-probe-row__name" title={summary.taskName}>{summary.taskName}</span>
          {returnLine && returnQuality ? (
            <span className="lite-probe-row__return" data-quality={returnQuality} title={returnLabel}>
              <span className="lite-probe-row__return-text">{returnLine}</span>
            </span>
          ) : null}
        </span>
        <span ref={stripRef} className="lite-probe-row__strip-wrap">
          <ProbeHistoryStrip
            latency={summary.latencyHistory}
            loss={summary.packetLossHistory}
            label={`${summary.taskName} ${t("serverCard.latency")} ${latencyLabel}`}
            internal={returnQuality === "internal"}
            visibleCount={visibleCount}
          />
        </span>
      </span>
      <span className="lite-probe-row__viz">
        <span className="lite-probe-row__viz-numbers">
          <span className="lite-probe-row__viz-delay">
            <b className="tabular-nums" data-tone={delayTone}>
              <span className="lite-probe-row__viz-delay-value">{latency.value}</span>
              {latency.unit ? <span className="lite-probe-row__viz-delay-unit">{latency.unit}</span> : null}
            </b>
          </span>
          {showPacketLoss ? (
            <span
              className="lite-probe-row__viz-loss"
              data-bad={summary.packetLoss !== null && summary.packetLoss > 5 ? "true" : "false"}
              data-zero={summary.packetLoss !== null && summary.packetLoss < 0.05 ? "true" : "false"}
              title={`${lossLabel} ${packetLoss}`}
            >
              <span>{lossLabel}</span>
              <b className="tabular-nums">{packetLoss}</b>
            </span>
          ) : null}
        </span>
      </span>
    </button>
  )
}

export default function ServerLatencySummary({
  summaries,
  returnRoute,
  onSelectTask,
  onPrefetch,
}: {
  summaries?: HomeLatencyTaskSummary[]
  returnRoute?: PublicReturnRoute
  onSelectTask?: (taskId: string) => void
  onPrefetch?: (priority: boolean) => void
}) {
  const { t } = useTranslation()
  const showReturnRoute = readShowHomeReturnRoute()
  const showPacketLoss = readShowHomePacketLoss()
  const displayed = (summaries || []).slice(0, HOME_LATENCY_CARD_LIMIT)
  const accentIds = displayed.map((item) => item.taskId)
  const returnLines = displayed.map((item) => (showReturnRoute ? returnLineForPingTask(returnRoute, item.taskId) : ""))
  const hasAnyReturn = returnLines.some(Boolean)
  const sectionRef = useRef<HTMLElement>(null)
  const prefetchRef = useRef(onPrefetch)
  prefetchRef.current = onPrefetch

  useEffect(() => {
    const node = sectionRef.current
    if (!node) return

    let dwell: number | undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && entry.intersectionRatio >= 0.5) {
          dwell = window.setTimeout(() => prefetchRef.current?.(false), 300)
          return
        }
        if (dwell !== undefined) {
          window.clearTimeout(dwell)
          dwell = undefined
        }
      },
      { threshold: [0.5] },
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
      if (dwell !== undefined) window.clearTimeout(dwell)
    }
  }, [])

  return (
    <section
      ref={sectionRef}
      onPointerEnter={() => onPrefetch?.(true)}
      className="lite-server-card__quality"
      data-testid="server-latency-summary"
    >
      <div className="lite-server-card__quality-title">
        <h3>
          <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <rect x="1" y="11" width="3" height="4" rx="1" />
            <rect x="5" y="8" width="3" height="7" rx="1" />
            <rect x="9" y="5" width="3" height="10" rx="1" />
            <rect x="13" y="2" width="3" height="13" rx="1" />
          </svg>
          {t("serverCard.networkQuality")}
        </h3>
        <span>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
            <circle cx="8" cy="8" r="6.5" />
            <path d="M8 4.5V8l2.5 1.5" />
          </svg>
          {t("serverCard.recentHour")}
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 3.5 10.5 8 6 12.5" />
          </svg>
        </span>
      </div>
      {displayed.length > 0 ? (
        <div
          className="lite-server-card__probes"
          data-count={displayed.length}
          data-loss={showPacketLoss ? "true" : "false"}
          data-return={hasAnyReturn ? "true" : "false"}
        >
          {displayed.map((item, index) => (
            <TaskProbeRow
              key={item.taskId}
              summary={item}
              returnLine={returnLines[index] || ""}
              accentIds={accentIds}
              showPacketLoss={showPacketLoss}
              onSelect={onSelectTask}
              onPress={() => onPrefetch?.(true)}
            />
          ))}
        </div>
      ) : (
        <div className="grid place-items-center py-3 text-center text-[11px] leading-snug text-[var(--card-muted)]">
          {t("monitor.noData")}
        </div>
      )}
    </section>
  )
}
