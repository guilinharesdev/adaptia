import { readdir, readFile, writeFile } from 'node:fs/promises'
import { brotliCompress, constants, gzip } from 'node:zlib'
import { promisify } from 'node:util'

const assets = new URL('../dist/assets/', import.meta.url)
const compressBrotli = promisify(brotliCompress)
const compressGzip = promisify(gzip)

let originalSize = 0
let brotliSize = 0
let gzipSize = 0
for (const name of await readdir(assets)) {
  if (!/\.(js|css)$/.test(name)) continue
  const original = await readFile(new URL(name, assets))
  const [br, gz] = await Promise.all([
    compressBrotli(original, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } }),
    compressGzip(original, { level: 9 }),
  ])
  await writeFile(new URL(`${name}.br`, assets), br)
  await writeFile(new URL(`${name}.gz`, assets), gz)
  originalSize += original.length
  brotliSize += br.length
  gzipSize += gz.length
}

console.log(`JS/CSS: ${originalSize} bytes originais, ${brotliSize} Brotli, ${gzipSize} gzip.`)
