/**
 * Pure TypeScript ISO/IEC 18004 QR Code encoder (Version 3, ECC Level M, 29x29).
 * Encodes UTF-8 payloads up to 42 bytes into a deterministic boolean matrix
 * suitable for SVG rendering and smartphone camera scanning.
 */

const VERSION = 3
const SIZE = VERSION * 4 + 17 // 29
const DATA_CODEWORDS = 44
const EC_CODEWORDS = 26

// Precomputed GF(256) log/exp tables with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)
{
  let x = 1
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x
    GF_LOG[x] = i
    x <<= 1
    if (x & 0x100) {
      x ^= 0x11d
    }
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255]!
  }
}

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0
  return GF_EXP[(GF_LOG[a]! + GF_LOG[b]!) % 255]!
}

function buildRsGenerator(degree: number): Uint8Array {
  let poly = new Uint8Array([1])
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1)
    const factor = GF_EXP[i]!
    for (let j = 0; j < poly.length; j++) {
      next[j] = (next[j] ?? 0) ^ poly[j]!
      next[j + 1] = (next[j + 1] ?? 0) ^ gfMul(poly[j]!, factor)
    }
    poly = next
  }
  return poly
}

const RS_GENERATOR_26 = buildRsGenerator(EC_CODEWORDS)

function computeRsRemainder(data: Uint8Array): Uint8Array {
  const buffer = new Uint8Array(data.length + EC_CODEWORDS)
  buffer.set(data, 0)
  for (let i = 0; i < data.length; i++) {
    const coef = buffer[i]!
    if (coef !== 0) {
      for (let j = 0; j < RS_GENERATOR_26.length; j++) {
        buffer[i + j] = (buffer[i + j] ?? 0) ^ gfMul(RS_GENERATOR_26[j]!, coef)
      }
    }
  }
  return buffer.slice(data.length)
}

function encodeDataCodewords(text: string): Uint8Array {
  const rawBytes = new TextEncoder().encode(text)
  const payload = rawBytes.slice(0, DATA_CODEWORDS - 2) // max 42 bytes for V3-M

  const bits: number[] = []
  const pushBits = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) {
      bits.push((value >> i) & 1)
    }
  }

  // Byte mode indicator (0100) + 8-bit character count
  pushBits(0b0100, 4)
  pushBits(payload.length, 8)
  for (const byte of payload) {
    pushBits(byte, 8)
  }

  const maxBits = DATA_CODEWORDS * 8
  const terminatorLen = Math.min(4, maxBits - bits.length)
  pushBits(0, terminatorLen)

  while (bits.length % 8 !== 0) {
    bits.push(0)
  }

  const codewords = new Uint8Array(DATA_CODEWORDS)
  let cwIndex = 0
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0
    for (let b = 0; b < 8; b++) {
      val = (val << 1) | (bits[i + b] ?? 0)
    }
    codewords[cwIndex++] = val
  }

  const padBytes = [0xec, 0x11]
  let padIdx = 0
  while (cwIndex < DATA_CODEWORDS) {
    codewords[cwIndex++] = padBytes[padIdx % 2]!
    padIdx++
  }

  return codewords
}

function computeFormatBits(mask: number): number {
  // ECC level M = 0b00
  const data = (0b00 << 3) | (mask & 0b111)
  let rem = data << 10
  const gen = 0x537
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) {
      rem ^= gen << (i - 10)
    }
  }
  return ((data << 10) | rem) ^ 0x5412
}

function createBaseMatrix(): {
  modules: boolean[][]
  isFunction: boolean[][]
} {
  const modules = Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, () => false)
  )
  const isFunction = Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, () => false)
  )

  const setFn = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return
    modules[r]![c] = dark
    isFunction[r]![c] = true
  }

  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr
        const c = left + dc
        if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) continue
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6
        const dark =
          inOuter &&
          (dr === 0 ||
            dr === 6 ||
            dc === 0 ||
            dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4))
        setFn(r, c, dark)
      }
    }
  }

  drawFinder(0, 0)
  drawFinder(0, SIZE - 7)
  drawFinder(SIZE - 7, 0)

  // Alignment pattern at (22, 22)
  const alignCenter = 22
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const dark =
        Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0)
      setFn(alignCenter + dr, alignCenter + dc, dark)
    }
  }

  // Timing patterns
  for (let i = 8; i <= SIZE - 9; i++) {
    const dark = i % 2 === 0
    setFn(6, i, dark)
    setFn(i, 6, dark)
  }

  // Dark module
  setFn(4 * VERSION + 9, 8, true)

  // Reserve format info modules
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      isFunction[8]![i] = true
      isFunction[i]![8] = true
    }
  }
  for (let i = SIZE - 8; i < SIZE; i++) {
    isFunction[8]![i] = true
    if (i >= SIZE - 7) {
      isFunction[i]![8] = true
    }
  }

  return { modules, isFunction }
}

function applyMaskCondition(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0
    case 1:
      return r % 2 === 0
    case 2:
      return c % 3 === 0
    case 3:
      return (r + c) % 3 === 0
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
  }
}

function writeFormatInfo(modules: boolean[][], mask: number) {
  const bits = computeFormatBits(mask)
  const bitAt = (idx: number) => ((bits >> idx) & 1) === 1

  // Copy 1 (top-left)
  for (let i = 0; i <= 5; i++) modules[8]![i] = bitAt(14 - i)
  modules[8]![7] = bitAt(8)
  modules[8]![8] = bitAt(7)
  modules[7]![8] = bitAt(6)
  for (let i = 0; i <= 5; i++) modules[5 - i]![8] = bitAt(5 - i)

  // Copy 2 (bottom-left & top-right)
  for (let i = 0; i <= 6; i++) modules[SIZE - 1 - i]![8] = bitAt(14 - i)
  for (let i = 0; i <= 7; i++) modules[8]![SIZE - 8 + i] = bitAt(7 - i)
}

function computePenalty(modules: boolean[][]): number {
  let penalty = 0

  // Rule 1: 5+ consecutive same-color modules in row/col
  for (let r = 0; r < SIZE; r++) {
    let runRow = 1
    let runCol = 1
    for (let c = 1; c < SIZE; c++) {
      if (modules[r]![c] === modules[r]![c - 1]) {
        runRow++
        if (runRow === 5) penalty += 3
        else if (runRow > 5) penalty += 1
      } else {
        runRow = 1
      }

      if (modules[c]![r] === modules[c - 1]![r]) {
        runCol++
        if (runCol === 5) penalty += 3
        else if (runCol > 5) penalty += 1
      } else {
        runCol = 1
      }
    }
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < SIZE - 1; r++) {
    for (let c = 0; c < SIZE - 1; c++) {
      const color = modules[r]![c]
      if (
        modules[r]![c + 1] === color &&
        modules[r + 1]![c] === color &&
        modules[r + 1]![c + 1] === color
      ) {
        penalty += 3
      }
    }
  }

  return penalty
}

export function generateQrMatrix(payload: string): boolean[][] {
  const data = encodeDataCodewords(payload)
  const ec = computeRsRemainder(data)
  const allCodewords = new Uint8Array(DATA_CODEWORDS + EC_CODEWORDS)
  allCodewords.set(data, 0)
  allCodewords.set(ec, DATA_CODEWORDS)

  const bitStream: boolean[] = []
  for (const byte of allCodewords) {
    for (let b = 7; b >= 0; b--) {
      bitStream.push(((byte >> b) & 1) === 1)
    }
  }
  // 7 remainder bits for Version 3
  for (let i = 0; i < 7; i++) bitStream.push(false)

  const { modules: base, isFunction } = createBaseMatrix()

  // Place data bits in zigzag column pairs right-to-left
  let bitIndex = 0
  let upward = true
  for (let right = SIZE - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5 // skip vertical timing column
    for (let step = 0; step < SIZE; step++) {
      const r = upward ? SIZE - 1 - step : step
      for (const c of [right, right - 1]) {
        if (!isFunction[r]![c]) {
          base[r]![c] = bitStream[bitIndex++] ?? false
        }
      }
    }
    upward = !upward
  }

  let bestMask = 0
  let bestPenalty = Number.POSITIVE_INFINITY
  let bestMatrix = base

  for (let mask = 0; mask < 8; mask++) {
    const candidate = base.map((row, r) =>
      row.map((val, c) =>
        isFunction[r]![c] ? val : val !== applyMaskCondition(mask, r, c)
      )
    )
    writeFormatInfo(candidate, mask)
    const penalty = computePenalty(candidate)
    if (penalty < bestPenalty) {
      bestPenalty = penalty
      bestMask = mask
      bestMatrix = candidate
    }
  }

  void bestMask
  return bestMatrix
}
