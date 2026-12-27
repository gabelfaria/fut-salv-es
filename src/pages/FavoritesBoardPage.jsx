import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Star, FolderPlus, Trash2, Download, Check, Undo2, Eraser, Move, PenTool, LayoutGrid } from 'lucide-react'
import { exportElementAsPng } from '../utils/exportImage.js'
import { PositionBadge } from '../components/PercentileBadge.jsx'

// Formações base em coordenadas percentuais (x: 0..100, y: 0..100) para Time A (esquerda)
const FORMATIONS = {
  '4-3-3': [
    { role: 'GOL', x: 6, y: 50 },
    { role: 'LE', x: 20, y: 18 },
    { role: 'ZAG', x: 18, y: 38 },
    { role: 'ZAG', x: 18, y: 62 },
    { role: 'LD', x: 20, y: 82 },
    { role: 'VOL', x: 31, y: 50 },
    { role: 'MC', x: 36, y: 30 },
    { role: 'MEI', x: 36, y: 70 },
    { role: 'PE', x: 44, y: 20 },
    { role: 'ATA', x: 46, y: 50 },
    { role: 'PD', x: 44, y: 80 },
  ],
  '4-4-2': [
    { role: 'GOL', x: 6, y: 50 },
    { role: 'LE', x: 20, y: 16 },
    { role: 'ZAG', x: 18, y: 38 },
    { role: 'ZAG', x: 18, y: 62 },
    { role: 'LD', x: 20, y: 84 },
    { role: 'ME', x: 33, y: 18 },
    { role: 'VOL', x: 31, y: 40 },
    { role: 'VOL', x: 31, y: 60 },
    { role: 'MD', x: 33, y: 82 },
    { role: 'ATA', x: 44, y: 38 },
    { role: 'ATA', x: 44, y: 62 },
  ],
  '3-5-2': [
    { role: 'GOL', x: 6, y: 50 },
    { role: 'ZAG', x: 18, y: 28 },
    { role: 'ZAG', x: 16, y: 50 },
    { role: 'ZAG', x: 18, y: 72 },
    { role: 'ALA', x: 32, y: 12 },
    { role: 'VOL', x: 29, y: 35 },
    { role: 'VOL', x: 29, y: 65 },
    { role: 'MEI', x: 37, y: 50 },
    { role: 'ALA', x: 32, y: 88 },
    { role: 'ATA', x: 45, y: 38 },
    { role: 'ATA', x: 45, y: 62 },
  ],
}

function buildTeamTokens(formationKey, team) {
  const layout = FORMATIONS[formationKey] || FORMATIONS['4-3-3']
  return layout.map((slot, i) => ({
    id: `${team}-${i + 1}`,
    team,
    num: i + 1,
    role: slot.role,
    x: team === 'A' ? slot.x : 100 - slot.x,
    y: slot.y,
  }))
}

export default function FavoritesBoardPage({
  players,
  favorites,
  folders,
  onAddFolder,
  onDeleteFolder,
  onUpdateFavorite,
  onRemoveFavorite,
  onSelectPlayer,
  isDark,
}) {
  const [tab, setTab] = useState('favorites') // 'favorites' | 'board'
  const [activeFolder, setActiveFolder] = useState('Todas')
  const [newFolderName, setNewFolderName] = useState('')

  // Tactics Board State
  const boardRef = useRef(null)
  const [formationA, setFormationA] = useState('4-3-3')
  const [formationB, setFormationB] = useState('4-4-2')
  const [tokens, setTokens] = useState(() => [
    ...buildTeamTokens('4-3-3', 'A'),
    ...buildTeamTokens('4-4-2', 'B'),
  ])
  const [tool, setTool] = useState('move') // 'move' | 'arrow'
  const [arrows, setArrows] = useState([])
  const [draftArrow, setDraftArrow] = useState(null)
  const [draggingId, setDraggingId] = useState(null)
  const [exporting, setExporting] = useState(false)
  const [exportedOk, setExportedOk] = useState(false)

  const playerMap = useMemo(() => new Map(players.map((p) => [p.id, p])), [players])

  const filteredFavs = useMemo(() => {
    if (activeFolder === 'Todas') return favorites
    return favorites.filter((f) => f.folder === activeFolder)
  }, [favorites, activeFolder])

  function applyFormation(team, key) {
    if (team === 'A') setFormationA(key)
    else setFormationB(key)
    setTokens((prev) => [
      ...prev.filter((t) => t.team !== team),
      ...buildTeamTokens(key, team),
    ])
  }

  function getRelativePos(e) {
    const rect = boardRef.current?.getBoundingClientRect()
    if (!rect) return { x: 50, y: 50 }
    const x = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100))
    const y = Math.max(3, Math.min(97, ((e.clientY - rect.top) / rect.height) * 100))
    return { x, y }
  }

  function handlePointerMove(e) {
    if (draggingId && tool === 'move') {
      const pos = getRelativePos(e)
      setTokens((prev) => prev.map((t) => (t.id === draggingId ? { ...t, x: pos.x, y: pos.y } : t)))
    } else if (draftArrow && tool === 'arrow') {
      const pos = getRelativePos(e)
      setDraftArrow((a) => (a ? { ...a, x2: pos.x, y2: pos.y } : null))
    }
  }

  function handlePointerUp() {
    if (draggingId) setDraggingId(null)
    if (draftArrow) {
      const dist = Math.hypot(draftArrow.x2 - draftArrow.x1, draftArrow.y2 - draftArrow.y1)
      if (dist > 3) setArrows((prev) => [...prev, draftArrow])
      setDraftArrow(null)
    }
  }

  function handleBoardPointerDown(e) {
    if (tool !== 'arrow') return
    const pos = getRelativePos(e)
    setDraftArrow({ x1: pos.x, y1: pos.y, x2: pos.x, y2: pos.y })
  }

  useEffect(() => {
    window.addEventListener('pointerup', handlePointerUp)
    return () => window.removeEventListener('pointerup', handlePointerUp)
  })

  async function handleExportBoard() {
    if (!boardRef.current) return
    setExporting(true)
    const ok = await exportElementAsPng(boardRef.current, 'fut-salv-es-prancheta-tatica.png', isDark)
    setExporting(false)
    if (ok) {
      setExportedOk(true)
      setTimeout(() => setExportedOk(false), 2200)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            Favoritos &amp; Prancheta Tática
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Organize alvos de scout em pastas (salvas no navegador) ou desenhe jogadas no campo interativo.
          </p>
        </div>

        <div className="inline-flex rounded-[2px] border border-slate-200 bg-white p-1 dark:border-[#2c3545] dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setTab('favorites')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              tab === 'favorites' ? 'bg-emerald-500 text-slate-950' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Star className="h-3.5 w-3.5" /> Favoritos ({favorites.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('board')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              tab === 'board' ? 'bg-emerald-500 text-slate-950' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" /> Prancheta Tática
          </button>
        </div>
      </div>

      {/* ================= FAVORITOS ================= */}
      {tab === 'favorites' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-3 rounded-[3px] border border-slate-200 bg-white p-4 lg:col-span-3 dark:border-[#2c3545] dark:bg-[#141922]">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Pastas</h2>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setActiveFolder('Todas')}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-bold ${
                  activeFolder === 'Todas'
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <span>Todas as pastas</span>
                <span className="font-mono-num">{favorites.length}</span>
              </button>
              {folders.map((folder) => {
                const count = favorites.filter((f) => f.folder === folder).length
                return (
                  <div key={folder} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setActiveFolder(folder)}
                      className={`flex flex-1 items-center justify-between rounded-lg px-3 py-2 text-xs font-bold ${
                        activeFolder === folder
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="truncate">{folder}</span>
                      <span className="font-mono-num">{count}</span>
                    </button>
                    {folder !== 'Geral' && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteFolder(folder)
                          if (activeFolder === folder) setActiveFolder('Todas')
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500"
                        title="Excluir pasta"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                const clean = newFolderName.trim()
                if (!clean) return
                onAddFolder(clean)
                setNewFolderName('')
              }}
              className="flex gap-1.5 border-t border-slate-200 pt-3 dark:border-[#2c3545]"
            >
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Nova pasta..."
                className="flex-1 min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="submit"
                className="rounded-lg bg-emerald-500 p-1.5 text-slate-950 hover:bg-emerald-400"
                title="Criar pasta"
              >
                <FolderPlus className="h-4 w-4" />
              </button>
            </form>
          </div>

          <div className="space-y-3 lg:col-span-9">
            {filteredFavs.length === 0 ? (
              <div className="rounded-[3px] border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-[#141922]">
                <Star className="mx-auto mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" />
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                  Nenhum jogador salvo nesta pasta.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Abra o Playercard ou o Scout e clique na estrela para adicionar jogadores.
                </p>
              </div>
            ) : (
              filteredFavs.map((fav) => {
                const p = playerMap.get(fav.playerId)
                return (
                  <div
                    key={fav.playerId}
                    className="rounded-[3px] border border-slate-200 bg-white p-4 dark:border-[#2c3545] dark:bg-[#141922]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectPlayer(fav.playerId)}
                          className="text-base font-black text-slate-900 hover:text-emerald-500 dark:text-white"
                        >
                          {p?.nome || fav.nome}
                        </button>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <PositionBadge pos={p?.posicao || fav.posicao} />
                          <span>{p?.time || fav.time}</span>
                          {p && <span>• OVR {p.overall}</span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={fav.folder}
                          onChange={(e) => onUpdateFavorite(fav.playerId, { folder: e.target.value })}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                        >
                          {folders.map((folder) => (
                            <option key={folder} value={folder}>{folder}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => onRemoveFavorite(fav.playerId)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-500"
                          title="Remover"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      value={fav.note || ''}
                      onChange={(e) => onUpdateFavorite(fav.playerId, { note: e.target.value })}
                      placeholder="Adicione anotações de scout sobre este jogador..."
                      className="mt-3 w-full rounded-[2px] border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-[#2c3545] dark:bg-slate-900/70 dark:text-slate-200"
                    />
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      {/* ================= PRANCHETA TÁTICA ================= */}
      {tab === 'board' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-[3px] border border-slate-200 bg-white p-3.5 dark:border-[#2c3545] dark:bg-[#141922]">
            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="h-3 w-3 rounded-full bg-emerald-400" />
              Time A:
              <select
                value={formationA}
                onChange={(e) => applyFormation('A', e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
              >
                {Object.keys(FORMATIONS).map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="h-3 w-3 rounded-full bg-rose-500" />
              Time B:
              <select
                value={formationB}
                onChange={(e) => applyFormation('B', e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
              >
                {Object.keys(FORMATIONS).map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setTool('move')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold ${
                  tool === 'move' ? 'bg-emerald-500 text-slate-950' : 'text-slate-500'
                }`}
              >
                <Move className="h-3.5 w-3.5" /> Mover peças
              </button>
              <button
                type="button"
                onClick={() => setTool('arrow')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold ${
                  tool === 'arrow' ? 'bg-amber-400 text-slate-950' : 'text-slate-500'
                }`}
              >
                <PenTool className="h-3.5 w-3.5" /> Setas
              </button>
            </div>

            <button
              type="button"
              onClick={() => setArrows((a) => a.slice(0, -1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-600 hover:border-slate-400 dark:border-slate-700 dark:text-slate-300"
            >
              <Undo2 className="h-3.5 w-3.5" /> Desfazer seta
            </button>
            <button
              type="button"
              onClick={() => setArrows([])}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-600 hover:border-rose-400 hover:text-rose-500 dark:border-slate-700 dark:text-slate-300"
            >
              <Eraser className="h-3.5 w-3.5" /> Limpar setas
            </button>

            <button
              type="button"
              onClick={handleExportBoard}
              disabled={exporting}
              className="ml-auto inline-flex items-center gap-1.5 rounded-[2px] bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              {exportedOk ? <Check className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
              {exporting ? 'Gerando...' : exportedOk ? 'Baixado!' : 'Baixar Jogada (PNG)'}
            </button>
          </div>

          {/* Interactive Pitch */}
          <div
            ref={boardRef}
            onPointerMove={handlePointerMove}
            onPointerDown={handleBoardPointerDown}
            className={`relative mx-auto aspect-[16/10] w-full max-w-5xl select-none overflow-hidden rounded-[3px] border-4 border-white/20 pitch-bg shadow-2xl ${
              tool === 'arrow' ? 'cursor-crosshair' : 'cursor-default'
            }`}
          >
            {/* Pitch Markings SVG */}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-75">
              <rect x="2" y="3" width="96" height="94" fill="none" stroke="white" strokeWidth="0.45" />
              <line x1="50" y1="3" x2="50" y2="97" stroke="white" strokeWidth="0.45" />
              <ellipse cx="50" cy="50" rx="9" ry="14" fill="none" stroke="white" strokeWidth="0.45" />
              <circle cx="50" cy="50" r="0.8" fill="white" />
              {/* Left Box */}
              <rect x="2" y="22" width="14" height="56" fill="none" stroke="white" strokeWidth="0.45" />
              <rect x="2" y="36" width="5.5" height="28" fill="none" stroke="white" strokeWidth="0.45" />
              {/* Right Box */}
              <rect x="84" y="22" width="14" height="56" fill="none" stroke="white" strokeWidth="0.45" />
              <rect x="92.5" y="36" width="5.5" height="28" fill="none" stroke="white" strokeWidth="0.45" />
            </svg>

            {/* Arrows Layer */}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
              <defs>
                <marker id="arrowHead" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                  <path d="M0,0 L6,3 L0,6 Z" fill="#facc15" />
                </marker>
              </defs>
              {arrows.map((a, idx) => (
                <line
                  key={idx}
                  x1={a.x1}
                  y1={a.y1}
                  x2={a.x2}
                  y2={a.y2}
                  stroke="#facc15"
                  strokeWidth="0.7"
                  markerEnd="url(#arrowHead)"
                />
              ))}
              {draftArrow && (
                <line
                  x1={draftArrow.x1}
                  y1={draftArrow.y1}
                  x2={draftArrow.x2}
                  y2={draftArrow.y2}
                  stroke="#facc15"
                  strokeWidth="0.7"
                  strokeDasharray="1.5 1"
                  markerEnd="url(#arrowHead)"
                />
              )}
            </svg>

            {/* Player Tokens */}
            {tokens.map((t) => (
              <div
                key={t.id}
                onPointerDown={(e) => {
                  if (tool !== 'move') return
                  e.stopPropagation()
                  setDraggingId(t.id)
                }}
                style={{ left: `${t.x}%`, top: `${t.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-9 w-9 sm:h-10 sm:w-10 flex-col items-center justify-center rounded-full border-2 text-center shadow-lg transition-transform ${
                  tool === 'move' ? 'cursor-grab active:cursor-grabbing active:scale-110' : 'pointer-events-none'
                } ${
                  t.team === 'A'
                    ? 'border-white bg-emerald-500 text-slate-950'
                    : 'border-white bg-rose-500 text-white'
                }`}
              >
                <span className="font-mono-num text-[11px] font-black leading-none">{t.num}</span>
                <span className="text-[8px] font-extrabold leading-none opacity-85">{t.role}</span>
              </div>
            ))}

            {/* Discrete Watermark */}
            <div className="pointer-events-none absolute bottom-3 right-5 text-xs font-black tracking-wide text-white/55">
              fut.salv.es
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
