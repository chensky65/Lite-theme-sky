function formatBytesWithBase(bytes: number, decimals: number, k: number) {
  if (!+bytes) return "0 Bytes"

  const dm = decimals < 0 ? 0 : decimals
  const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"]

  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`
}

export function formatBytes(bytes: number, decimals: number = 2) {
  return formatBytesWithBase(bytes, decimals, 1024)
}

/** Traffic is billed in decimal (SI) units by providers such as PPFlight:
 * 1 GB = 1000 MB, 1 TB = 1000 GB — so a byte count formats to the same
 * number the provider shows. Memory and disk stay on the binary
 * formatBytes (1 GiB = 1024 MiB), which is how hardware reports them. */
export function formatTrafficBytes(bytes: number, decimals: number = 2) {
  return formatBytesWithBase(bytes, decimals, 1000)
}

/** Only PPFlight bills traffic in decimal units; every other provider
 * uses binary. A machine is PPFlight when its panel name starts with
 * "PPFlight" (PPFlight-Lift, PPFlight-Global). */
export function isDecimalTrafficProvider(name: string | undefined | null): boolean {
  return typeof name === "string" && name.startsWith("PPFlight")
}

/** Format a traffic byte count in that machine's provider units: decimal
 * for PPFlight, binary for everyone else. */
export function formatTrafficBytesFor(bytes: number, name: string | undefined | null, decimals: number = 2): string {
  return isDecimalTrafficProvider(name) ? formatTrafficBytes(bytes, decimals) : formatBytes(bytes, decimals)
}

export function formatSpeed(megabytesPerSecond: number): string {
  if (megabytesPerSecond >= 1024) return `${(megabytesPerSecond / 1024).toFixed(2)} G/s`
  if (megabytesPerSecond >= 1) return `${megabytesPerSecond.toFixed(2)} M/s`
  return `${(megabytesPerSecond * 1024).toFixed(2)} K/s`
}

export function splitFormattedMeasure(text: string): { value: string; unit: string } {
  const trimmed = text.trim()
  const match = trimmed.match(/^(.*?)(\s+)(\S+)$/)
  if (!match) return { value: trimmed, unit: "" }
  return { value: match[1], unit: match[3] }
}

export function formatCompactTime(timestamp: number): string {
  const date = new Date(timestamp)
  const month = (date.getMonth() + 1).toString().padStart(2, "0")
  const day = date.getDate().toString().padStart(2, "0")
  return `${month}-${day} ${formatClockTime(timestamp)}`
}

export function formatClockTime(timestamp: number): string {
  const date = new Date(timestamp)
  const hours = date.getHours().toString().padStart(2, "0")
  const minutes = date.getMinutes().toString().padStart(2, "0")
  return `${hours}:${minutes}`
}

/** Split a status duration into capsule parts: online shows days only
 * (a single hours part under a day), offline shows hours, minutes and
 * seconds (one part each). The badge ticks live (see ServerCard), so
 * offline seconds visibly advance like a clock. */
export interface StatusDurationCard {
  value: string
  unit: string
}
export function getStatusDurationCards(totalSeconds: number, online: boolean): StatusDurationCard[] {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  if (online) {
    const days = Math.floor(seconds / 86400)
    const hours = Math.floor((seconds % 86400) / 3600)
    if (days > 0) return [{ value: String(days), unit: "天" }]
    return [{ value: String(hours), unit: "小时" }]
  }
  // Offline: days + hours only (no minutes/seconds — the pill is a
  // coarse "how long has it been down" readout, not a stopwatch).
  // Under a day it is just hours, also with no zero-padding.
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  if (days > 0) return [
    { value: String(days), unit: "天" },
    { value: String(hours), unit: "小时" },
  ]
  return [{ value: String(hours), unit: "小时" }]
}

export function formatDelayAxisTick(value: number, compact = false): string {
  const n = Number(value)
  if (!Number.isFinite(n)) return ""
  if (compact && Math.abs(n) >= 10) return `${Math.round(n)}ms`
  if (compact) {
    const tenths = Math.round(n * 10) / 10
    return Number.isInteger(tenths) ? `${tenths}ms` : `${tenths.toFixed(1)}ms`
  }
  return `${n.toFixed(2)}ms`
}

