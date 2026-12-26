import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

import { getStatusDurationCards } from "../src/lib/format.ts"

test("splits an online duration into days only", () => {
  assert.deepEqual(getStatusDurationCards(0, true), [{ value: "0", unit: "小时" }])
  assert.deepEqual(getStatusDurationCards(1800, true), [{ value: "0", unit: "小时" }])
  assert.deepEqual(getStatusDurationCards(3600, true), [{ value: "1", unit: "小时" }])
  assert.deepEqual(getStatusDurationCards(5 * 3600 + 30 * 60, true), [{ value: "5", unit: "小时" }])
  assert.deepEqual(getStatusDurationCards(86400, true), [{ value: "1", unit: "天" }])
  assert.deepEqual(getStatusDurationCards(12 * 86400 + 5 * 3600 + 30 * 60, true), [{ value: "12", unit: "天" }])
  assert.deepEqual(getStatusDurationCards(2 * 86400 + 0 * 3600 + 15 * 60, true), [{ value: "2", unit: "天" }])
  assert.deepEqual(getStatusDurationCards(-100, true), [{ value: "0", unit: "小时" }])
})

test("splits an offline duration into days and hours, no minutes or seconds", () => {
  assert.deepEqual(getStatusDurationCards(0, false), [{ value: "0", unit: "小时" }])
  assert.deepEqual(getStatusDurationCards(59, false), [{ value: "0", unit: "小时" }])
  assert.deepEqual(getStatusDurationCards(60, false), [{ value: "0", unit: "小时" }])
  assert.deepEqual(getStatusDurationCards(2 * 3600 + 30 * 60, false), [{ value: "2", unit: "小时" }])
  assert.deepEqual(getStatusDurationCards(2 * 3600 + 30 * 60 + 45, false), [{ value: "2", unit: "小时" }])
  assert.deepEqual(getStatusDurationCards(25 * 3600 + 15 * 60, false), [{ value: "1", unit: "天" }, { value: "1", unit: "小时" }])
  assert.deepEqual(getStatusDurationCards(2 * 86400 + 3 * 3600, false), [{ value: "2", unit: "天" }, { value: "3", unit: "小时" }])
  assert.deepEqual(getStatusDurationCards(-100, false), [{ value: "0", unit: "小时" }])
})

test("status dot is a breathing green dot before the name, red and static offline, no duration pill", () => {
  const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf-8")
  // Breathing dot: 12px, emerald #00bc7d online (reference color); the dot
  // itself stays a solid circle and the breathing is a soft green halo
  // (box-shadow) that expands and fades — not a scaling dot.
  assert.match(css, /\.lite-server-card__status-dot \{[\s\S]*?width:\s*8px/)
  assert.match(css, /\.lite-server-card__status-dot \{[\s\S]*?background:\s*#00bc7d/)
  assert.match(css, /\.lite-server-card__status-dot \{[\s\S]*?animation:\s*none/)
  assert.doesNotMatch(css, /lite-status-breathe/)
  
  assert.doesNotMatch(css, /transform:\s*scale\(1\.35\)/)
  // Offline: red dot, static (a breathing red dot is too harsh).
  assert.match(css, /\.lite-server-card__status-dot--offline \{[\s\S]*?background:\s*#ff5630/)
  assert.match(css, /\.lite-server-card__status-dot--offline \{[\s\S]*?animation:\s*none/)
  // The duration pill is gone entirely: no pill, no duration wrapper.
  assert.doesNotMatch(css, /\.lite-duration-pill/)
  assert.doesNotMatch(css, /lite-server-card__duration/)
})

test("server card puts a breathing dot, name top-left, logo + flag top-right, no uptime", () => {
  const card = readFileSync(new URL("../src/components/ServerCard.tsx", import.meta.url), "utf-8")
  assert.match(card, /lite-server-card__status-dot/)
  assert.match(card, /lite-server-card__status-dot--offline/)
  // Hero flex: 8px (gap-2) between the dot and the name, matching the
  // reference spacing (2026-12-04: dot 12px, gap 8-9px, name 20px).
  assert.match(card, /flex min-w-0 items-center gap-2/)
  // Right group (ml-auto): OS logo + flag only. No uptime readout:
  // the footer uptime proposal was dropped at the user's word
  // (2026-12-23), never back as a pill or footer text.
  assert.doesNotMatch(card, /uptime-pill/)
  assert.doesNotMatch(card, /已在线|已离线/)
  assert.doesNotMatch(card, /formatFooterUptime/)
  assert.doesNotMatch(card, /footer-uptime/)
  assert.match(card, /lite-server-card__flag[\s\S]*?lite-server-card__name[\s\S]*?lite-server-card__system[\s\S]*?lite-server-card__status/)
  assert.doesNotMatch(card, /OsLogo|os-badge/)
  assert.match(card, /ml-auto flex shrink-0 items-center/)
  // No old duration pill, no live-ticking.
  assert.doesNotMatch(card, /lite-duration-pill/)
  assert.doesNotMatch(card, /lite-server-card__duration/)
  assert.doesNotMatch(card, /getStatusDurationCards/)
  assert.doesNotMatch(card, /displayDurationSeconds/)
  assert.doesNotMatch(card, /durationAnchor/)
  assert.doesNotMatch(card, /setInterval\(\(\) => setNowMs\(Date\.now\(\)\), 1000\)/)
})

test("no live-ticking interval: the duration pill is gone, so nothing counts up every second", () => {
  const card = readFileSync(new URL("../src/components/ServerCard.tsx", import.meta.url), "utf-8")
  // The 1s interval and its anchor existed only to tick the duration
  // pill. With the pill removed, the card renders once per data update.
  assert.doesNotMatch(card, /setInterval/)
  assert.doesNotMatch(card, /durationAnchor/)
  assert.doesNotMatch(card, /displayDurationSeconds/)
  assert.doesNotMatch(card, /nowMs/)
})
