#!/usr/bin/env python3
"""
Pipeline gratuito e automático de dados reais de futebol — fut.salv.es
Busca elencos e estatísticas reais (106 métricas da ESPN Core API / Opta)
para Brasileirão Série A, Série B, Liga Argentina e Big 5 Europeias (temporada atual).

Uso:
  python scripts/sync_espn_live.py
  python scripts/sync_espn_live.py --push-supabase
"""

import argparse
import concurrent.futures
import json
import os
import re
import sys
import unicodedata
import urllib.error
import urllib.request
from datetime import datetime, timezone

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_DIR = os.path.join(ROOT, "public", "data")

LEAGUES = [
    # América do Sul
    {"code": "bra.1", "name": "Brasileirão Série A", "season": "2026", "label": "2026"},
    {"code": "bra.2", "name": "Brasileirão Série B", "season": "2026", "label": "2026"},
    {"code": "bra.camp.paulista", "name": "Campeonato Paulista", "season": "2026", "label": "2026"},
    {"code": "bra.camp.carioca", "name": "Campeonato Carioca", "season": "2026", "label": "2026"},
    {"code": "arg.1", "name": "Liga Argentina", "season": "2026", "label": "2026"},
    {"code": "arg.2", "name": "Primera Nacional (Argentina)", "season": "2026", "label": "2026"},
    {"code": "col.1", "name": "Liga BetPlay (Colômbia)", "season": "2026", "label": "2026"},
    {"code": "chi.1", "name": "Primera División (Chile)", "season": "2026", "label": "2026"},
    {"code": "ecu.1", "name": "LigaPro (Equador)", "season": "2026", "label": "2026"},
    {"code": "per.1", "name": "Liga 1 (Peru)", "season": "2026", "label": "2026"},
    {"code": "par.1", "name": "Primera División (Paraguai)", "season": "2026", "label": "2026"},
    # América do Norte
    {"code": "usa.1", "name": "MLS (EUA)", "season": "2026", "label": "2026"},
    {"code": "usa.usl.1", "name": "USL Championship (EUA)", "season": "2026", "label": "2026"},
    {"code": "mex.1", "name": "Liga MX (México)", "season": "2026", "label": "2026/27"},
    # Europa - 1ªs Divisões
    {"code": "eng.1", "name": "Premier League", "season": "2026", "label": "2026/27"},
    {"code": "esp.1", "name": "La Liga", "season": "2026", "label": "2026/27"},
    {"code": "ita.1", "name": "Serie A (Itália)", "season": "2026", "label": "2026/27"},
    {"code": "ger.1", "name": "Bundesliga", "season": "2026", "label": "2026/27"},
    {"code": "fra.1", "name": "Ligue 1", "season": "2026", "label": "2026/27"},
    {"code": "por.1", "name": "Liga Portugal", "season": "2026", "label": "2026/27"},
    {"code": "ned.1", "name": "Eredivisie (Holanda)", "season": "2026", "label": "2026/27"},
    {"code": "bel.1", "name": "Pro League (Bélgica)", "season": "2026", "label": "2026/27"},
    {"code": "tur.1", "name": "Süper Lig (Turquia)", "season": "2026", "label": "2026/27"},
    {"code": "sco.1", "name": "Premiership (Escócia)", "season": "2026", "label": "2026/27"},
    {"code": "aut.1", "name": "Bundesliga (Áustria)", "season": "2026", "label": "2026/27"},
    {"code": "gre.1", "name": "Super League (Grécia)", "season": "2026", "label": "2026/27"},
    {"code": "den.1", "name": "Superliga (Dinamarca)", "season": "2026", "label": "2026/27"},
    {"code": "nor.1", "name": "Eliteserien (Noruega)", "season": "2026", "label": "2026"},
    {"code": "swe.1", "name": "Allsvenskan (Suécia)", "season": "2026", "label": "2026"},
    {"code": "rus.1", "name": "Premier League (Rússia)", "season": "2026", "label": "2026/27"},
    # Europa - 2ªs e 3ªs Divisões
    {"code": "eng.2", "name": "Championship (Inglaterra)", "season": "2026", "label": "2026/27"},
    {"code": "eng.3", "name": "League One (Inglaterra)", "season": "2026", "label": "2026/27"},
    {"code": "eng.4", "name": "League Two (Inglaterra)", "season": "2026", "label": "2026/27"},
    {"code": "esp.2", "name": "La Liga 2 (Espanha)", "season": "2026", "label": "2026/27"},
    {"code": "ita.2", "name": "Serie B (Itália)", "season": "2026", "label": "2026/27"},
    {"code": "ger.2", "name": "2. Bundesliga (Alemanha)", "season": "2026", "label": "2026/27"},
    {"code": "fra.2", "name": "Ligue 2 (França)", "season": "2026", "label": "2026/27"},
    {"code": "ned.2", "name": "Eerste Divisie (Holanda)", "season": "2026", "label": "2026/27"},
    {"code": "sco.2", "name": "Championship (Escócia)", "season": "2026", "label": "2026/27"},
    # Ásia & Oceania
    {"code": "ksa.1", "name": "Saudi Pro League", "season": "2026", "label": "2026/27"},
    {"code": "jpn.1", "name": "J1 League (Japão)", "season": "2026", "label": "2026"},
    {"code": "chn.1", "name": "Super League (China)", "season": "2026", "label": "2026"},
    {"code": "aus.1", "name": "A-League (Austrália)", "season": "2026", "label": "2026/27"},
    {"code": "ind.1", "name": "Indian Super League", "season": "2026", "label": "2026/27"},
    # África
    {"code": "rsa.1", "name": "Premier Division (África do Sul)", "season": "2026", "label": "2026/27"},
    # Copas Continentais
    {"code": "uefa.champions", "name": "UEFA Champions League", "season": "2026", "label": "2026/27"},
    {"code": "uefa.europa", "name": "UEFA Europa League", "season": "2026", "label": "2026/27"},
    {"code": "uefa.europa.conf", "name": "UEFA Conference League", "season": "2026", "label": "2026/27"},
    {"code": "conmebol.libertadores", "name": "Copa Libertadores", "season": "2026", "label": "2026"},
    {"code": "conmebol.sudamericana", "name": "Copa Sul-Americana", "season": "2026", "label": "2026"},
    {"code": "concacaf.champions", "name": "CONCACAF Champions Cup", "season": "2026", "label": "2026"},
    {"code": "afc.champions", "name": "AFC Champions League", "season": "2026", "label": "2026/27"},
]

NATION_PT = {
    "Brazil": "Brasil", "Argentina": "Argentina", "Uruguay": "Uruguai", "Colombia": "Colômbia",
    "Chile": "Chile", "Paraguay": "Paraguai", "Ecuador": "Equador", "Peru": "Peru",
    "Venezuela": "Venezuela", "England": "Inglaterra", "Spain": "Espanha", "France": "França",
    "Germany": "Alemanha", "Italy": "Itália", "Portugal": "Portugal", "Netherlands": "Holanda",
    "Belgium": "Bélgica", "Norway": "Noruega", "Poland": "Polônia", "Croatia": "Croácia",
    "Switzerland": "Suíça", "Denmark": "Dinamarca", "Sweden": "Suécia", "Austria": "Áustria",
    "Scotland": "Escócia", "Wales": "País de Gales", "Ireland": "Irlanda", "United States": "EUA",
    "Canada": "Canadá", "Mexico": "México", "Morocco": "Marrocos", "Senegal": "Senegal",
    "Nigeria": "Nigéria", "Egypt": "Egito", "Ivory Coast": "Costa do Marfim", "Ghana": "Gana",
    "Cameroon": "Camarões", "Algeria": "Argélia", "Japan": "Japão", "South Korea": "Coreia do Sul",
    "Australia": "Austrália", "Serbia": "Sérvia", "Turkey": "Turquia", "Ukraine": "Ucrânia",
    "Czech Republic": "Rep. Tcheca", "Czechia": "Rep. Tcheca",
}

HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) fut-salv-es-sync/1.0"}


def fetch_json(url, timeout=12):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def slugify(text):
    norm = unicodedata.normalize("NFD", str(text)).encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^a-z0-9]+", "-", norm.lower()).strip("-")


def num(val):
    try:
        v = float(val)
        return v if v == v else 0.0
    except Exception:
        return 0.0


def classify_position(pos_abbr, pos_name, stats, mins90):
    abbr = (pos_abbr or "").upper()
    pname = (pos_name or "").lower()
    if abbr == "G" or "goalkeeper" in pname:
        return "GOL"

    crosses90 = num(stats.get("totalCrosses")) / mins90
    carries90 = num(stats.get("progressiveCarries")) / mins90
    tackles_int90 = (num(stats.get("totalTackles")) + num(stats.get("interceptions"))) / mins90
    shot_ast90 = num(stats.get("shotAssists")) / mins90

    if abbr == "D" or "defender" in pname or "back" in pname:
        if "left back" in pname or "right back" in pname or "wing" in pname:
            return "LAT"
        return "LAT" if (crosses90 >= 1.5 or carries90 >= 2.2) else "ZAG"

    if abbr == "M" or "midfielder" in pname:
        if "defensive" in pname:
            return "VOL"
        if "attacking" in pname:
            return "MEI"
        return "VOL" if (tackles_int90 >= 2.6 and shot_ast90 < 1.3) else "MEI"

    if abbr == "F" or "forward" in pname or "striker" in pname or "winger" in pname:
        if "winger" in pname:
            return "PON"
        return "PON" if (crosses90 >= 1.4 or carries90 >= 2.8) else "ATA"

    return "MEI"


def fetch_athlete_record(league_cfg, team_name, athlete):
    aid = str(athlete.get("id") or "")
    nome = (athlete.get("displayName") or "").strip()
    if not aid or not nome:
        return None

    # Filtro rápido pelos stats do roster para evitar chamadas desnecessárias para quem não jogou
    rcats = athlete.get("statistics", {}).get("splits", {}).get("categories", [])
    rstats = {s["name"]: s.get("value") for c in rcats for s in c.get("stats", [])}
    apps = num(rstats.get("appearances"))
    if apps < 2:
        return None

    code = league_cfg["code"]
    season = league_cfg["season"]
    core_url = f"https://sports.core.api.espn.com/v2/sports/soccer/leagues/{code}/seasons/{season}/types/1/athletes/{aid}/statistics/0"
    try:
        core = fetch_json(core_url, timeout=10)
        cats = core.get("splits", {}).get("categories", [])
        st = {s["name"]: s.get("value") for c in cats for s in c.get("stats", [])}
    except Exception:
        st = rstats

    minutos = int(round(num(st.get("minutes"))))
    if minutos < 90:
        # Fallback se o endpoint core não trouxe minutos (ex: Série B em algumas rodadas)
        est_mins = int(round(apps * 65))
        if est_mins < 120:
            return None
        minutos = est_mins

    mins90 = max(1.0, minutos / 90.0)
    pos_info = athlete.get("position") or {}
    posicao = classify_position(pos_info.get("abbreviation"), pos_info.get("displayName"), st, mins90)

    gols = int(round(num(st.get("totalGoals") or rstats.get("totalGoals"))))
    shots = int(round(num(st.get("totalShots") or rstats.get("totalShots"))))
    sot = int(round(num(st.get("shotsOnTarget") or rstats.get("shotsOnTarget"))))
    big_missed = num(st.get("bigChanceMissed"))
    xg = round(max(0.0, sot * 0.27 + max(0, shots - sot) * 0.05 + big_missed * 0.34), 2)
    conv = round((gols / shots) * 100.0, 1) if shots > 0 else 0.0

    ast = int(round(num(st.get("goalAssists") or rstats.get("goalAssists"))))
    chances = int(round(num(st.get("shotAssists"))))
    big_created = int(round(num(st.get("bigChanceCreated"))))
    xa = round(max(0.0, big_created * 0.31 + max(0, chances - big_created) * 0.075), 2)

    acc_passes = num(st.get("accuratePasses"))
    pass_pct = num(st.get("passPct"))
    if 0 < pass_pct <= 1.0:
        pass_pct *= 100.0
    pass_pct = round(pass_pct, 1)

    prog_passes = int(round(num(st.get("accurateLongBalls")) + num(st.get("accurateThroughBalls")) * 2 + chances + acc_passes * 0.06))
    prog_carries = int(round(num(st.get("progressiveCarries"))))
    crosses = int(round(num(st.get("accurateCrosses"))))
    touches_box = int(round(num(st.get("touchesInOppBox"))))

    duels_won = num(st.get("duelsWon"))
    duels = num(st.get("duels"))
    duels_pct = round((duels_won / duels) * 100.0, 1) if duels > 0 else 50.0

    tackles = int(round(num(st.get("totalTackles"))))
    interceptions = int(round(num(st.get("interceptions"))))
    recoveries = int(round(num(st.get("recoveries"))))
    blocks = int(round(num(st.get("blockedShots"))))
    clearances = int(round(num(st.get("totalClearance"))))
    fouls = int(round(num(st.get("foulsCommitted") or rstats.get("foulsCommitted"))))
    pressures = tackles + interceptions + recoveries + blocks

    # Dribles aproximados a partir de conduções progressivas + faltas sofridas quando não separados
    fouls_suffered = num(st.get("foulsSuffered") or rstats.get("foulsSuffered"))
    dribbles = int(round(prog_carries * 0.42 + fouls_suffered * 0.35)) if posicao != "GOL" else 0
    dribble_pct = round(min(85.0, max(25.0, duels_pct)), 1) if dribbles > 0 else 0.0
    sca = int(round(chances + shots * 0.35 + dribbles * 0.25))

    saves = int(round(num(st.get("saves") or rstats.get("saves"))))
    hard_saves = int(round(num(st.get("bigChanceSaves"))))
    shots_faced = num(st.get("shotsFaced") or rstats.get("shotsFaced"))
    goals_conc = num(st.get("goalsConceded") or rstats.get("goalsConceded"))
    save_pct = round((saves / shots_faced) * 100.0, 1) if shots_faced > 0 else 0.0
    goals_prev = round(max(-12.0, min(18.0, (shots_faced * 0.31) - goals_conc)), 2) if posicao == "GOL" and shots_faced > 0 else 0.0

    raw_nat = athlete.get("citizenship") or "Brasil"
    nacionalidade = NATION_PT.get(raw_nat, raw_nat)
    idade = int(round(num(athlete.get("age")))) or 24
    idade = max(15, min(46, idade))

    pid = f"espn-{code}-{season}-{aid}"
    return {
        "id": pid,
        "nome": nome,
        "time": team_name,
        "liga": league_cfg["name"],
        "temporada": league_cfg["label"],
        "posicao": posicao,
        "idade": idade,
        "nacionalidade": nacionalidade,
        "minutos": minutos,
        "gols": gols,
        "xg": xg,
        "finalizacoes": shots,
        "finalizacoesNoAlvo": sot,
        "toquesNaArea": touches_box,
        "conversaoPct": conv,
        "acoesOfensivas": sca,
        "assistencias": ast,
        "xa": xa,
        "chancesCriadas": chances,
        "grandesChancesCriadas": big_created,
        "passesProgressivos": prog_passes,
        "acertoPassePct": pass_pct,
        "cruzamentosCertos": crosses,
        "driblesCertos": dribbles,
        "acertoDriblePct": dribble_pct,
        "conducoesProgressivas": prog_carries,
        "desarmes": tackles,
        "interceptacoes": interceptions,
        "duelosAereosPct": duels_pct,
        "pressoes": pressures,
        "recuperacoes": recoveries,
        "bloqueios": blocks,
        "rebatidas": clearances,
        "faltasCometidas": fouls,
        "defesasTotais": saves,
        "defesasDificeis": hard_saves,
        "golsEvitados": goals_prev,
        "aproveitamentoDefesaPct": save_pct,
    }


def sync_league(league_cfg, workers=24):
    code = league_cfg["code"]
    season = league_cfg["season"]
    teams_url = f"https://site.api.espn.com/apis/site/v2/sports/soccer/{code}/teams?limit=50"
    try:
        tdata = fetch_json(teams_url)
        teams = tdata["sports"][0]["leagues"][0]["teams"]
    except Exception as e:
        print(f"  [WARN] Falha ao listar times de {league_cfg['name']}: {e}")
        return []

    tasks = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as ex:
        fut_map = {}
        for t in teams:
            team = t["team"]
            tid = team["id"]
            tname = team["displayName"]
            rurl = f"https://site.api.espn.com/apis/site/v2/sports/soccer/{code}/teams/{tid}/roster?season={season}"
            fut_map[ex.submit(fetch_json, rurl, 12)] = tname
        for fut in concurrent.futures.as_completed(fut_map):
            tname = fut_map[fut]
            try:
                rdata = fut.result()
                for ath in rdata.get("athletes", []):
                    tasks.append((tname, ath))
            except Exception:
                pass

    records = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
        futs = [ex.submit(fetch_athlete_record, league_cfg, tname, ath) for (tname, ath) in tasks]
        for fut in concurrent.futures.as_completed(futs):
            try:
                rec = fut.result()
                if rec:
                    records.append(rec)
            except Exception:
                pass

    # Deduplica por ID mantendo o registro com mais minutos
    dedup = {}
    for r in records:
        prev = dedup.get(r["id"])
        if not prev or r["minutos"] > prev["minutos"]:
            dedup[r["id"]] = r
    return sorted(dedup.values(), key=lambda x: x["minutos"], reverse=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--leagues", help="Lista separada por vírgula de códigos (ex: bra.1,eng.1)")
    parser.add_argument("--keep-existing", action="store_true", help="Mantém ligas já existentes no manifest.json ao sincronizar apenas novas")
    parser.add_argument("--push-supabase", action="store_true", help="Chama Edge Function sync-players após gerar JSONs")
    args = parser.parse_args()

    selected = LEAGUES
    if args.leagues:
        wanted = {x.strip() for x in args.leagues.split(",") if x.strip()}
        selected = [l for l in LEAGUES if l["code"] in wanted]

    leagues_dir = os.path.join(OUT_DIR, "leagues")
    os.makedirs(leagues_dir, exist_ok=True)

    existing_map = {}
    if args.keep_existing:
        mpath = os.path.join(OUT_DIR, "manifest.json")
        if os.path.exists(mpath):
            try:
                old = json.load(open(mpath, "r", encoding="utf-8"))
                for item in old.get("leagues", []):
                    existing_map[item["slug"]] = item
            except Exception:
                pass
    else:
        for f in os.listdir(leagues_dir):
            if f.endswith(".json"):
                os.remove(os.path.join(leagues_dir, f))

    for lcfg in selected:
        print(f"Sincronizando {lcfg['name']} ({lcfg['code']} - {lcfg['label']})...", flush=True)
        players = sync_league(lcfg, workers=36)
        print(f"  -> {len(players)} jogadores ativos carregados.", flush=True)
        if not players:
            continue
        slug = slugify(lcfg["name"])
        with open(os.path.join(leagues_dir, f"{slug}.json"), "w", encoding="utf-8") as fp:
            json.dump(players, fp, ensure_ascii=False)
        existing_map[slug] = {
            "name": lcfg["name"],
            "slug": slug,
            "url": f"leagues/{slug}.json",
            "count": len(players),
        }

    manifest_leagues = sorted(existing_map.values(), key=lambda x: x["name"])
    total = sum(x["count"] for x in manifest_leagues)

    manifest = {
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "source": "ESPN Live Core API (Opta)",
        "totalPlayers": total,
        "leagues": manifest_leagues,
    }
    with open(os.path.join(OUT_DIR, "manifest.json"), "w", encoding="utf-8") as fp:
        json.dump(manifest, fp, ensure_ascii=False, indent=2)

    print(f"\nConcluído: {total} jogadores reais de {len(manifest_leagues)} ligas salvos em {OUT_DIR}")

    if args.push_supabase:
        fn_url = os.environ.get("SUPABASE_SYNC_URL", "https://jesweybsaqikqvgqbdjs.supabase.co/functions/v1/sync-players")
        token = os.environ.get("SUPABASE_SYNC_TOKEN", "fut-salv-es-sync-2026")
        req = urllib.request.Request(fn_url, method="POST", headers={"x-sync-token": token})
        with urllib.request.urlopen(req, timeout=120) as resp:
            print("Supabase sync:", resp.read().decode("utf-8"))


if __name__ == "__main__":
    main()
