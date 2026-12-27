// Base de dados inicial (Seed) — 60 jogadores de 5 ligas e 7 posições — fut.salv.es
// Todos os valores brutos (totais) são proporcionais aos minutos jogados.

function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Perfis base por 90 minutos para cada posição [min, max]
const POS_PROFILES = {
  GOL: {
    gols: [0, 0], xg: [0, 0.01], finalizacoes: [0, 0.05], finalizacoesNoAlvo: [0, 0.02], toquesNaArea: [0, 0.1],
    conversaoPct: [0, 0], acoesOfensivas: [0.05, 0.25], assistencias: [0, 0.04], xa: [0, 0.03],
    chancesCriadas: [0.02, 0.15], grandesChancesCriadas: [0, 0.05], passesProgressivos: [1.8, 5.2],
    acertoPassePct: [62, 86], cruzamentosCertos: [0, 0], driblesCertos: [0, 0.15], acertoDriblePct: [40, 85],
    conducoesProgressivas: [0.1, 0.8], desarmes: [0.02, 0.18], interceptacoes: [0.05, 0.35],
    duelosAereosPct: [65, 92], pressoes: [0.2, 0.9], recuperacoes: [4.2, 7.8], bloqueios: [0, 0.1],
    rebatidas: [0.6, 1.8], faltasCometidas: [0.01, 0.12],
    defesasTotais: [2.4, 4.6], defesasDificeis: [0.6, 1.7], golsEvitados: [-0.08, 0.28], aproveitamentoDefesaPct: [66, 82],
  },
  ZAG: {
    gols: [0.02, 0.14], xg: [0.04, 0.13], finalizacoes: [0.4, 1.1], finalizacoesNoAlvo: [0.12, 0.45], toquesNaArea: [0.5, 1.6],
    conversaoPct: [4, 16], acoesOfensivas: [0.5, 1.5], assistencias: [0, 0.06], xa: [0.01, 0.07],
    chancesCriadas: [0.15, 0.65], grandesChancesCriadas: [0, 0.12], passesProgressivos: [2.8, 7.2],
    acertoPassePct: [80, 93], cruzamentosCertos: [0, 0.15], driblesCertos: [0.1, 0.7], acertoDriblePct: [50, 82],
    conducoesProgressivas: [0.8, 3.2], desarmes: [1.1, 2.5], interceptacoes: [1.0, 2.4],
    duelosAereosPct: [56, 78], pressoes: [5.5, 11.5], recuperacoes: [4.5, 7.8], bloqueios: [1.1, 2.3],
    rebatidas: [3.2, 6.4], faltasCometidas: [0.7, 1.7],
    defesasTotais: [0, 0], defesasDificeis: [0, 0], golsEvitados: [0, 0], aproveitamentoDefesaPct: [0, 0],
  },
  LAT: {
    gols: [0.03, 0.18], xg: [0.04, 0.16], finalizacoes: [0.6, 1.6], finalizacoesNoAlvo: [0.2, 0.65], toquesNaArea: [1.2, 3.8],
    conversaoPct: [5, 15], acoesOfensivas: [1.6, 3.8], assistencias: [0.08, 0.34], xa: [0.09, 0.32],
    chancesCriadas: [0.9, 2.5], grandesChancesCriadas: [0.1, 0.45], passesProgressivos: [3.8, 8.4],
    acertoPassePct: [74, 88], cruzamentosCertos: [0.6, 2.2], driblesCertos: [0.7, 2.3], acertoDriblePct: [48, 72],
    conducoesProgressivas: [2.2, 5.8], desarmes: [1.6, 3.5], interceptacoes: [0.9, 2.2],
    duelosAereosPct: [42, 66], pressoes: [10.5, 18.0], recuperacoes: [4.6, 7.9], bloqueios: [0.8, 1.8],
    rebatidas: [1.4, 3.4], faltasCometidas: [0.8, 1.9],
    defesasTotais: [0, 0], defesasDificeis: [0, 0], golsEvitados: [0, 0], aproveitamentoDefesaPct: [0, 0],
  },
  VOL: {
    gols: [0.04, 0.22], xg: [0.05, 0.19], finalizacoes: [0.8, 2.0], finalizacoesNoAlvo: [0.25, 0.78], toquesNaArea: [0.8, 2.5],
    conversaoPct: [6, 16], acoesOfensivas: [1.8, 3.8], assistencias: [0.05, 0.25], xa: [0.06, 0.22],
    chancesCriadas: [0.7, 1.9], grandesChancesCriadas: [0.08, 0.32], passesProgressivos: [4.8, 9.8],
    acertoPassePct: [82, 93], cruzamentosCertos: [0.1, 0.5], driblesCertos: [0.6, 1.9], acertoDriblePct: [55, 78],
    conducoesProgressivas: [1.8, 4.8], desarmes: [2.0, 4.0], interceptacoes: [1.2, 2.7],
    duelosAereosPct: [48, 70], pressoes: [14.0, 22.5], recuperacoes: [6.0, 9.8], bloqueios: [1.0, 2.1],
    rebatidas: [1.0, 2.6], faltasCometidas: [1.0, 2.2],
    defesasTotais: [0, 0], defesasDificeis: [0, 0], golsEvitados: [0, 0], aproveitamentoDefesaPct: [0, 0],
  },
  MEI: {
    gols: [0.12, 0.44], xg: [0.14, 0.42], finalizacoes: [1.8, 3.6], finalizacoesNoAlvo: [0.7, 1.55], toquesNaArea: [2.5, 5.8],
    conversaoPct: [9, 21], acoesOfensivas: [3.2, 6.2], assistencias: [0.15, 0.48], xa: [0.16, 0.45],
    chancesCriadas: [1.8, 3.8], grandesChancesCriadas: [0.25, 0.78], passesProgressivos: [4.6, 9.5],
    acertoPassePct: [77, 90], cruzamentosCertos: [0.3, 1.4], driblesCertos: [1.2, 3.3], acertoDriblePct: [48, 72],
    conducoesProgressivas: [2.8, 6.2], desarmes: [0.9, 2.4], interceptacoes: [0.4, 1.4],
    duelosAereosPct: [32, 58], pressoes: [12.0, 21.0], recuperacoes: [3.8, 6.8], bloqueios: [0.5, 1.3],
    rebatidas: [0.3, 1.1], faltasCometidas: [0.7, 1.8],
    defesasTotais: [0, 0], defesasDificeis: [0, 0], golsEvitados: [0, 0], aproveitamentoDefesaPct: [0, 0],
  },
  PON: {
    gols: [0.18, 0.58], xg: [0.18, 0.55], finalizacoes: [2.0, 4.1], finalizacoesNoAlvo: [0.8, 1.85], toquesNaArea: [4.2, 8.6],
    conversaoPct: [10, 22], acoesOfensivas: [3.4, 6.6], assistencias: [0.15, 0.46], xa: [0.14, 0.42],
    chancesCriadas: [1.4, 3.4], grandesChancesCriadas: [0.2, 0.72], passesProgressivos: [2.6, 6.4],
    acertoPassePct: [72, 86], cruzamentosCertos: [0.6, 2.2], driblesCertos: [2.0, 4.8], acertoDriblePct: [46, 68],
    conducoesProgressivas: [4.2, 8.8], desarmes: [0.7, 2.0], interceptacoes: [0.3, 1.1],
    duelosAereosPct: [28, 54], pressoes: [11.5, 19.5], recuperacoes: [3.0, 5.8], bloqueios: [0.4, 1.2],
    rebatidas: [0.2, 0.9], faltasCometidas: [0.6, 1.7],
    defesasTotais: [0, 0], defesasDificeis: [0, 0], golsEvitados: [0, 0], aproveitamentoDefesaPct: [0, 0],
  },
  ATA: {
    gols: [0.30, 0.85], xg: [0.28, 0.80], finalizacoes: [2.4, 4.6], finalizacoesNoAlvo: [1.0, 2.25], toquesNaArea: [4.8, 9.8],
    conversaoPct: [12, 26], acoesOfensivas: [2.0, 4.6], assistencias: [0.06, 0.28], xa: [0.06, 0.24],
    chancesCriadas: [0.7, 2.0], grandesChancesCriadas: [0.1, 0.45], passesProgressivos: [1.2, 3.8],
    acertoPassePct: [66, 82], cruzamentosCertos: [0.05, 0.45], driblesCertos: [0.6, 2.4], acertoDriblePct: [40, 65],
    conducoesProgressivas: [1.2, 3.9], desarmes: [0.3, 1.2], interceptacoes: [0.15, 0.65],
    duelosAereosPct: [40, 68], pressoes: [9.0, 17.5], recuperacoes: [1.8, 4.0], bloqueios: [0.3, 1.0],
    rebatidas: [0.3, 1.4], faltasCometidas: [0.8, 2.1],
    defesasTotais: [0, 0], defesasDificeis: [0, 0], golsEvitados: [0, 0], aproveitamentoDefesaPct: [0, 0],
  },
}

const RATE_KEYS = new Set(['conversaoPct', 'acertoPassePct', 'acertoDriblePct', 'duelosAereosPct', 'aproveitamentoDefesaPct'])

// [nome, time, liga, temporada, posicao, idade, nacionalidade, minutos, qualidade (0.08..0.98), overrides?]
const SEED_ROSTER = [
  // ================= GOLEIROS (8) =================
  ['Alisson Becker', 'Liverpool', 'Premier League', '2025', 'GOL', 32, 'Brasil', 2520, 0.94, { golsEvitados: 0.27, aproveitamentoDefesaPct: 81.2, acertoPassePct: 85.4 }],
  ['Ederson Moraes', 'Manchester City', 'Premier League', '2025', 'GOL', 31, 'Brasil', 2430, 0.89, { acertoPassePct: 87.8, passesProgressivos: 5.1 }],
  ['Weverton', 'Palmeiras', 'Brasileirão Série A', '2025', 'GOL', 37, 'Brasil', 2880, 0.82, { defesasDificeis: 1.45, golsEvitados: 0.19 }],
  ['Bento', 'Athletico-PR', 'Brasileirão Série A', '2025', 'GOL', 26, 'Brasil', 2700, 0.85, { defesasTotais: 4.1, aproveitamentoDefesaPct: 79.1 }],
  ['Thibaut Courtois', 'Real Madrid', 'La Liga', '2025', 'GOL', 33, 'Bélgica', 2610, 0.95, { defesasDificeis: 1.65, golsEvitados: 0.29, aproveitamentoDefesaPct: 82.0 }],
  ['Sergio Rochet', 'Internacional', 'Brasileirão Série A', '2025', 'GOL', 32, 'Uruguai', 2340, 0.74],
  ['Franco Armani', 'River Plate', 'Liga Argentina', '2025', 'GOL', 38, 'Argentina', 2160, 0.70],
  ['Tadeu', 'Goiás', 'Brasileirão Série B', '2025', 'GOL', 33, 'Brasil', 2970, 0.78, { defesasTotais: 4.4 }],

  // ================= ZAGUEIROS (9) =================
  ['Virgil van Dijk', 'Liverpool', 'Premier League', '2025', 'ZAG', 33, 'Holanda', 2790, 0.95, { duelosAereosPct: 78.4, acertoPassePct: 92.8, passesProgressivos: 6.4 }],
  ['Gabriel Magalhães', 'Arsenal', 'Premier League', '2025', 'ZAG', 27, 'Brasil', 2700, 0.90, { gols: 0.14, duelosAereosPct: 74.2, desarmes: 2.1 }],
  ['Gustavo Gómez', 'Palmeiras', 'Brasileirão Série A', '2025', 'ZAG', 32, 'Paraguai', 2790, 0.88, { gols: 0.13, duelosAereosPct: 73.5, rebatidas: 5.9 }],
  ['Léo Ortiz', 'Flamengo', 'Brasileirão Série A', '2025', 'ZAG', 29, 'Brasil', 2430, 0.86, { passesProgressivos: 7.3, acertoPassePct: 91.5, interceptacoes: 2.1 }],
  ['Éder Militão', 'Real Madrid', 'La Liga', '2025', 'ZAG', 27, 'Brasil', 2160, 0.87, { desarmes: 2.2, recuperacoes: 7.1 }],
  ['Ronald Araújo', 'Barcelona', 'La Liga', '2025', 'ZAG', 26, 'Uruguai', 1980, 0.83, { duelosAereosPct: 72.1, bloqueios: 1.9 }],
  ['Paulo Díaz', 'River Plate', 'Liga Argentina', '2025', 'ZAG', 30, 'Chile', 2250, 0.76],
  ['Bastos', 'Botafogo', 'Brasileirão Série A', '2025', 'ZAG', 33, 'Angola', 2520, 0.81, { bloqueios: 2.2, rebatidas: 6.1 }],
  ['Jair', 'Santos', 'Brasileirão Série B', '2025', 'ZAG', 20, 'Brasil', 1080, 0.68],

  // ================= LATERAIS (9) =================
  ['Trent Alexander-Arnold', 'Liverpool', 'Premier League', '2025', 'LAT', 26, 'Inglaterra', 2520, 0.94, { passesProgressivos: 8.6, chancesCriadas: 2.7, cruzamentosCertos: 2.3, assistencias: 0.36 }],
  ['Guilherme Arana', 'Atlético-MG', 'Brasileirão Série A', '2025', 'LAT', 28, 'Brasil', 2610, 0.84, { cruzamentosCertos: 1.9, chancesCriadas: 2.0, desarmes: 2.6 }],
  ['Joaquín Piquerez', 'Palmeiras', 'Brasileirão Série A', '2025', 'LAT', 26, 'Uruguai', 2340, 0.81, { cruzamentosCertos: 1.7, pressoes: 16.5 }],
  ['Wesley', 'Flamengo', 'Brasileirão Série A', '2025', 'LAT', 21, 'Brasil', 2250, 0.80, { driblesCertos: 2.2, conducoesProgressivas: 5.5, pressoes: 16.8 }],
  ['Dani Carvajal', 'Real Madrid', 'La Liga', '2025', 'LAT', 33, 'Espanha', 2160, 0.86, { desarmes: 3.1, interceptacoes: 1.9 }],
  ['Alejandro Balde', 'Barcelona', 'La Liga', '2025', 'LAT', 21, 'Espanha', 2430, 0.85, { driblesCertos: 2.4, conducoesProgressivas: 6.0 }],
  ['Marcos Acuña', 'River Plate', 'Liga Argentina', '2025', 'LAT', 33, 'Argentina', 1890, 0.78, { cruzamentosCertos: 2.0 }],
  ['JP Chermont', 'Santos', 'Brasileirão Série B', '2025', 'LAT', 19, 'Brasil', 2160, 0.72, { driblesCertos: 1.8 }],
  ['Marlon', 'Cruzeiro', 'Brasileirão Série A', '2025', 'LAT', 27, 'Brasil', 2430, 0.77, { desarmes: 3.3, interceptacoes: 2.0 }],

  // ================= VOLANTES (9) =================
  ['Rodri', 'Manchester City', 'Premier League', '2025', 'VOL', 29, 'Espanha', 2790, 0.96, { passesProgressivos: 9.7, acertoPassePct: 93.2, recuperacoes: 9.6, desarmes: 3.2, interceptacoes: 2.3 }],
  ['Bruno Guimarães', 'Newcastle', 'Premier League', '2025', 'VOL', 27, 'Brasil', 2880, 0.90, { passesProgressivos: 8.6, desarmes: 3.4, chancesCriadas: 1.9, pressoes: 21.0 }],
  ['Gerson', 'Flamengo', 'Brasileirão Série A', '2025', 'VOL', 28, 'Brasil', 2610, 0.89, { driblesCertos: 2.1, passesProgressivos: 8.1, recuperacoes: 8.4, desarmes: 2.9 }],
  ['André', 'Fluminense', 'Brasileirão Série A', '2024', 'VOL', 23, 'Brasil', 2520, 0.83, { acertoPassePct: 92.4, desarmes: 3.3, interceptacoes: 2.2 }],
  ['Marlon Freitas', 'Botafogo', 'Brasileirão Série A', '2025', 'VOL', 30, 'Brasil', 2700, 0.84, { passesProgressivos: 8.5, chancesCriadas: 1.7 }],
  ['Federico Valverde', 'Real Madrid', 'La Liga', '2025', 'VOL', 26, 'Uruguai', 2970, 0.92, { pressoes: 22.8, gols: 0.21, conducoesProgressivas: 4.9, recuperacoes: 8.9 }],
  ['Éderson', 'Atalanta', 'Premier League', '2025', 'VOL', 25, 'Brasil', 2430, 0.85, { desarmes: 3.6, pressoes: 22.1, interceptacoes: 2.1 }],
  ['Rodrigo Villagra', 'River Plate', 'Liga Argentina', '2025', 'VOL', 24, 'Argentina', 1980, 0.69],
  ['Raniele', 'Corinthians', 'Brasileirão Série A', '2025', 'VOL', 28, 'Brasil', 2340, 0.72, { desarmes: 3.7, faltasCometidas: 2.1 }],

  // ================= MEIAS (9) =================
  ['Jude Bellingham', 'Real Madrid', 'La Liga', '2025', 'MEI', 21, 'Inglaterra', 2700, 0.94, { gols: 0.45, xg: 0.41, desarmes: 2.3, toquesNaArea: 5.7, duelosAereosPct: 57.5 }],
  ['Martin Ødegaard', 'Arsenal', 'Premier League', '2025', 'MEI', 26, 'Noruega', 2610, 0.93, { chancesCriadas: 3.9, xa: 0.45, passesProgressivos: 9.6, assistencias: 0.42 }],
  ['Arrascaeta', 'Flamengo', 'Brasileirão Série A', '2025', 'MEI', 31, 'Uruguai', 2250, 0.90, { chancesCriadas: 3.6, assistencias: 0.46, xa: 0.42, gols: 0.36 }],
  ['Raphael Veiga', 'Palmeiras', 'Brasileirão Série A', '2025', 'MEI', 30, 'Brasil', 2520, 0.85, { gols: 0.39, finalizacoes: 3.4, chancesCriadas: 2.8 }],
  ['Rodrigo Garro', 'Corinthians', 'Brasileirão Série A', '2025', 'MEI', 27, 'Argentina', 2700, 0.88, { chancesCriadas: 3.7, passesProgressivos: 8.9, assistencias: 0.41 }],
  ['Alan Patrick', 'Internacional', 'Brasileirão Série A', '2025', 'MEI', 34, 'Brasil', 2340, 0.86, { chancesCriadas: 3.5, acertoPassePct: 87.2 }],
  ['Matheus Pereira', 'Cruzeiro', 'Brasileirão Série A', '2025', 'MEI', 29, 'Brasil', 2610, 0.85, { driblesCertos: 3.1, assistencias: 0.38, chancesCriadas: 3.2 }],
  ['Claudio Echeverri', 'River Plate', 'Liga Argentina', '2025', 'MEI', 19, 'Argentina', 1620, 0.77, { driblesCertos: 3.4 }],
  ['Giuliano', 'Santos', 'Brasileirão Série B', '2025', 'MEI', 35, 'Brasil', 2160, 0.73],

  // ================= PONTAS (9) =================
  ['Vinícius Júnior', 'Real Madrid', 'La Liga', '2025', 'PON', 24, 'Brasil', 2790, 0.96, { driblesCertos: 4.8, gols: 0.56, xg: 0.52, conducoesProgressivas: 8.9, toquesNaArea: 8.8 }],
  ['Lamine Yamal', 'Barcelona', 'La Liga', '2025', 'PON', 17, 'Espanha', 2610, 0.95, { driblesCertos: 4.6, chancesCriadas: 3.4, assistencias: 0.47, xa: 0.43, acoesOfensivas: 6.7 }],
  ['Mohamed Salah', 'Liverpool', 'Premier League', '2025', 'PON', 33, 'Egito', 2880, 0.97, { gols: 0.64, xg: 0.59, assistencias: 0.44, toquesNaArea: 8.9, chancesCriadas: 3.1 }],
  ['Estêvão', 'Palmeiras', 'Brasileirão Série A', '2025', 'PON', 18, 'Brasil', 2430, 0.91, { driblesCertos: 4.3, gols: 0.48, assistencias: 0.39, conducoesProgressivas: 7.9 }],
  ['Luiz Henrique', 'Botafogo', 'Brasileirão Série A', '2025', 'PON', 24, 'Brasil', 2520, 0.86, { driblesCertos: 3.9, pressoes: 18.2, desarmes: 1.8 }],
  ['Savinho', 'Manchester City', 'Premier League', '2025', 'PON', 21, 'Brasil', 1980, 0.82, { driblesCertos: 4.1, cruzamentosCertos: 2.0 }],
  ['Rodrygo', 'Real Madrid', 'La Liga', '2024', 'PON', 24, 'Brasil', 2340, 0.85, { gols: 0.42, acertoPassePct: 86.2 }],
  ['Guilherme', 'Santos', 'Brasileirão Série B', '2025', 'PON', 30, 'Brasil', 2790, 0.78, { gols: 0.44, assistencias: 0.31 }],
  ['Exequiel Zeballos', 'Boca Juniors', 'Liga Argentina', '2025', 'PON', 23, 'Argentina', 1440, 0.72, { driblesCertos: 3.6 }],

  // ================= CENTROAVANTES (7) =================
  ['Erling Haaland', 'Manchester City', 'Premier League', '2025', 'ATA', 25, 'Noruega', 2700, 0.97, { gols: 0.92, xg: 0.84, finalizacoesNoAlvo: 2.35, toquesNaArea: 9.6, duelosAereosPct: 64.5 }],
  ['Kylian Mbappé', 'Real Madrid', 'La Liga', '2025', 'ATA', 26, 'França', 2790, 0.95, { gols: 0.81, xg: 0.76, driblesCertos: 2.9, conducoesProgressivas: 4.4, toquesNaArea: 9.4 }],
  ['Robert Lewandowski', 'Barcelona', 'La Liga', '2025', 'ATA', 36, 'Polônia', 2610, 0.91, { gols: 0.78, xg: 0.72, conversaoPct: 24.8 }],
  ['Pedro', 'Flamengo', 'Brasileirão Série A', '2025', 'ATA', 28, 'Brasil', 2250, 0.89, { gols: 0.72, xg: 0.66, finalizacoesNoAlvo: 1.95, conversaoPct: 23.2 }],
  ['Igor Jesus', 'Botafogo', 'Brasileirão Série A', '2025', 'ATA', 24, 'Brasil', 2340, 0.83, { pressoes: 17.8, duelosAereosPct: 63.4, assistencias: 0.24 }],
  ['Miguel Borja', 'River Plate', 'Liga Argentina', '2025', 'ATA', 32, 'Colômbia', 2070, 0.80, { gols: 0.65, xg: 0.59 }],
  ['Yuri Alberto', 'Corinthians', 'Brasileirão Série A', '2025', 'ATA', 24, 'Brasil', 2700, 0.82, { gols: 0.58, pressoes: 16.9, finalizacoes: 3.7 }],
]

function buildPlayers() {
  return SEED_ROSTER.map((entry, idx) => {
    const [nome, time, liga, temporada, posicao, idade, nacionalidade, minutos, quality, overrides = {}] = entry
    const rng = mulberry32(1000 + idx * 7919)
    const profile = POS_PROFILES[posicao]
    const matches90 = minutos / 90

    const metrics = {}
    for (const [key, [minV, maxV]] of Object.entries(profile)) {
      if (maxV === 0 && minV === 0) {
        metrics[key] = 0
        continue
      }
      // Qualidade direciona o intervalo com ruído realista para variar pontos fortes e fracos
      const noise = (rng() - 0.5) * 0.42
      const factor = Math.max(0.03, Math.min(0.99, quality + noise))
      let per90 = overrides[key] !== undefined ? overrides[key] : minV + (maxV - minV) * factor
      if (key === 'faltasCometidas') {
        // Leve inversão para jogadores mais técnicos cometerem um pouco menos de faltas
        per90 = overrides[key] !== undefined ? overrides[key] : maxV - (maxV - minV) * (0.2 + rng() * 0.7)
      }

      if (RATE_KEYS.has(key)) {
        metrics[key] = Number(Math.max(0, Math.min(99, per90)).toFixed(1))
      } else if (key === 'xg' || key === 'xa' || key === 'golsEvitados') {
        metrics[key] = Number((per90 * matches90).toFixed(2))
      } else {
        metrics[key] = Math.max(0, Math.round(per90 * matches90))
      }
    }

    // Coerência mínima entre chutes e gols
    if (posicao !== 'GOL') {
      metrics.finalizacoesNoAlvo = Math.max(metrics.gols, metrics.finalizacoesNoAlvo)
      metrics.finalizacoes = Math.max(metrics.finalizacoesNoAlvo + 2, metrics.finalizacoes)
      if (metrics.finalizacoes > 0) {
        metrics.conversaoPct = Number(((metrics.gols / metrics.finalizacoes) * 100).toFixed(1))
      }
      metrics.chancesCriadas = Math.max(metrics.assistencias, metrics.chancesCriadas)
      metrics.grandesChancesCriadas = Math.min(metrics.chancesCriadas, metrics.grandesChancesCriadas)
    }

    return {
      id: `p-${idx + 1}`,
      nome,
      time,
      liga,
      temporada,
      posicao,
      idade,
      nacionalidade,
      minutos,
      ...metrics,
    }
  })
}

export const SEED_PLAYERS = buildPlayers()
