import assert from "node:assert/strict"
import test from "node:test"

import { formatBytes, formatDelayAxisTick, formatSpeed, formatTrafficBytes, formatTrafficBytesFor, isDecimalTrafficProvider, splitFormattedMeasure } from "../src/lib/format.ts"

test("displays byte sizes as GB and TB instead of GiB and TiB", () => {
  assert.equal(formatBytes(0), "0 Bytes")
  assert.equal(formatBytes(1024), "1 KB")
  assert.equal(formatBytes(1024 ** 2), "1 MB")
  assert.equal(formatBytes(1024 ** 3), "1 GB")
  assert.equal(formatBytes(1024 ** 4), "1 TB")
  assert.match(formatBytes(2.5 * 1024 ** 3), /GB$/)
  assert.match(formatBytes(3 * 1024 ** 4), /TB$/)
  assert.doesNotMatch(formatBytes(1024 ** 3), /GiB/)
  assert.doesNotMatch(formatBytes(1024 ** 4), /TiB/)
})

test("formats traffic in decimal units for PPFlight, binary for other providers", () => {
  // PPFlight bills 1 GB = 1000 MB: the same byte count reads larger in
  // decimal than in binary, matching the provider's own site.
  assert.equal(formatTrafficBytes(0), "0 Bytes")
  assert.equal(formatTrafficBytes(1000), "1 KB")
  assert.equal(formatTrafficBytes(1000 ** 2), "1 MB")
  assert.equal(formatTrafficBytes(1000 ** 3), "1 GB")
  assert.equal(formatTrafficBytes(1.5 * 1000 ** 4), "1.5 TB")
  assert.equal(formatTrafficBytes(403850000000), "403.85 GB")
  assert.equal(formatTrafficBytes(673350000000), "673.35 GB")
  // Binary stays put: 1 GiB is still 1 GB on screen, 1 TiB is 1 TB.
  assert.equal(formatBytes(1024 ** 3), "1 GB")
  assert.equal(formatBytes(1024 ** 4), "1 TB")

  assert.equal(isDecimalTrafficProvider("PPFlight-Lift"), true)
  assert.equal(isDecimalTrafficProvider("PPFlight-Global"), true)
  assert.equal(isDecimalTrafficProvider("Vmiss-Tri"), false)
  assert.equal(isDecimalTrafficProvider("Meowvps"), false)
  assert.equal(isDecimalTrafficProvider("HKCloudX"), false)
  assert.equal(isDecimalTrafficProvider(undefined), false)

  assert.equal(formatTrafficBytesFor(1500000000000, "PPFlight-Lift"), "1.5 TB")
  assert.equal(formatTrafficBytesFor(1500000000000, "Vmiss-Tri"), "1.36 TB")
  assert.equal(formatTrafficBytesFor(536870912000, "Meowvps"), "500 GB")
  assert.equal(formatTrafficBytesFor(500000000000, "PPFlight-Global"), "500 GB")
})

test("keeps compact delay ticks distinct on small ranges", () => {
  assert.equal(formatDelayAxisTick(0, true), "0ms")
  assert.equal(formatDelayAxisTick(0.5, true), "0.5ms")
  assert.equal(formatDelayAxisTick(1, true), "1ms")
  assert.equal(formatDelayAxisTick(1.5, true), "1.5ms")
  assert.equal(formatDelayAxisTick(2, true), "2ms")
  assert.equal(formatDelayAxisTick(160.4, true), "160ms")
  assert.equal(formatDelayAxisTick(1.5, false), "1.50ms")
})

test("splits live speed into a number and a visible unit", () => {
  assert.deepEqual(splitFormattedMeasure(formatSpeed(0.945)), { value: "967.68", unit: "K/s" })
  assert.deepEqual(splitFormattedMeasure(formatSpeed(36.3)), { value: "36.30", unit: "M/s" })
  assert.deepEqual(splitFormattedMeasure(formatSpeed(2048)), { value: "2.00", unit: "G/s" })
})
