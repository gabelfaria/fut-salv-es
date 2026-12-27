/**
 * Script de pipeline de dados — fut.salv.es
 *
 * Uso:
 *   1) Gerar arquivos divididos por liga a partir da base Seed:
 *      node scripts/split_dataset.mjs
 *
 *   2) Converter uma planilha gigante (.csv / .xlsx / .json) de milhares de jogadores
 *      em arquivos JSON por liga (prontos para Cloudflare R2, GitHub/jsDelivr ou /public/data):
 *      node scripts/split_dataset.mjs caminho/para/base.csv --out public/data
 *
 *   3) Enviar direto para o Supabase (opcional, requer SUPABASE_URL e SUPABASE_SERVICE_KEY):
 *      node scripts/split_dataset.mjs caminho/para/base.csv --supabase
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import XLSX from 'xlsx'
import { SEED_PLAYERS } from '../src/data/players.js'
import { METRICS, POSITIONS } from '../src/data/metrics.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const VALID_POS = new Set(POSITIONS.map((p) => p.id))

function slugify(str) {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function normalizeRow(row, idx) {
  const pick = (...keys) => {
    for (const k of keys) {
      if (row[k] !== undefined && row[k] !== null && row[k] !== '') return row[k]
      const found = Object.keys(row).find((rk) => rk.toLowerCase() === k.toLowerCase())
      if (found && row[found] !== undefined && row[found] !== null && row[found] !== '') return row[found]
    }
    return undefined
  }

  const posRaw = String(pick('posicao', 'pos', 'position') || 'MEI').toUpperCase().slice(0, 3)
  const posicao = VALID_POS.has(posRaw) ? posRaw : 'MEI'

  const player = {
    id: String(pick('id') || `db-${idx + 1}`),
    nome: String(pick('nome', 'name', 'jogador', 'player') || `Jogador ${idx + 1}`),
    time: String(pick('time', 'clube', 'team', 'club', 'squad') || 'Sem Clube'),
    liga: String(pick('liga', 'league', 'comp', 'competition') || 'Internacional'),
    temporada: String(pick('temporada', 'season') || '2025'),
    posicao,
    idade: Number(pick('idade', 'age') || 24),
    nacionalidade: String(pick('nacionalidade', 'nationality', 'nation', 'pais') || 'Brasil'),
    minutos: Math.max(1, Number(pick('minutos', 'minutes', 'min') || 900)),
  }

  for (const m of METRICS) {
    const val = pick(m.key, m.label, m.short)
    player[m.key] = val !== undefined ? Number(String(val).replace(',', '.')) || 0 : 0
  }

  return player
}

function loadInputPlayers(inputPath) {
  if (!inputPath) return SEED_PLAYERS

  const abs = path.resolve(process.cwd(), inputPath)
  if (!fs.existsSync(abs)) {
    throw new Error(`Arquivo não encontrado: ${abs}`)
  }

  if (abs.toLowerCase().endsWith('.json')) {
    const parsed = JSON.parse(fs.readFileSync(abs, 'utf8'))
    const arr = Array.isArray(parsed) ? parsed : parsed.players || []
    return arr.map((r, i) => normalizeRow(r, i))
  }

  const wb = XLSX.readFile(abs)
  const firstSheet = wb.SheetNames[0]
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], { defval: '' })
  return rows.map((r, i) => normalizeRow(r, i))
}

async function uploadToSupabase(players) {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_KEY || process.env.VITE_SUPABASE_ANON_KEY
  const table = process.env.SUPABASE_TABLE || 'players'

  if (!url || !key) {
    throw new Error('Defina SUPABASE_URL e SUPABASE_SERVICE_KEY no ambiente para enviar ao Supabase.')
  }

  const endpoint = `${url.replace(/\/+$/, '')}/rest/v1/${table}`
  const batchSize = 500
  for (let i = 0; i < players.length; i += batchSize) {
    const chunk = players.slice(i, i + batchSize)
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify(chunk),
    })
    if (!res.ok) {
      const txt = await res.text()
      throw new Error(`Falha no lote ${i}-${i + chunk.length}: ${res.status} ${txt}`)
    }
    console.log(`Supabase: enviados ${Math.min(i + batchSize, players.length)}/${players.length}`)
  }
}

async function main() {
  const args = process.argv.slice(2)
  const inputFile = args.find((a) => !a.startsWith('--'))
  const outIdx = args.indexOf('--out')
  const outDir = outIdx >= 0 && args[outIdx + 1] ? path.resolve(ROOT, args[outIdx + 1]) : path.join(ROOT, 'public', 'data')
  const pushSupabase = args.includes('--supabase')

  const players = loadInputPlayers(inputFile)
  const byLeague = new Map()

  for (const p of players) {
    if (!byLeague.has(p.liga)) byLeague.set(p.liga, [])
    byLeague.get(p.liga).push(p)
  }

  const leaguesDir = path.join(outDir, 'leagues')
  fs.mkdirSync(leaguesDir, { recursive: true })

  const manifestLeagues = []
  for (const [leagueName, list] of Array.from(byLeague.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
    const slug = slugify(leagueName)
    const filePath = path.join(leaguesDir, `${slug}.json`)
    fs.writeFileSync(filePath, JSON.stringify(list))
    manifestLeagues.push({
      name: leagueName,
      slug,
      url: `leagues/${slug}.json`,
      count: list.length,
    })
  }

  const manifest = {
    updatedAt: new Date().toISOString(),
    totalPlayers: players.length,
    leagues: manifestLeagues,
  }
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2))

  console.log(`Gerado manifesto em ${path.join(outDir, 'manifest.json')} (${players.length} jogadores em ${manifestLeagues.length} ligas).`)

  if (pushSupabase) {
    await uploadToSupabase(players)
    console.log('Upload para Supabase concluído com sucesso!')
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
