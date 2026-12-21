# -*- coding: utf-8 -*-
"""AIgregatore · Ultim'ora, il controllo di ogni ora (dal 23/11/2026, chiesto da Manlio; rifatto il 21/12/2026).

Gira da solo ogni ora (GitHub Actions, nessuna intelligenza artificiale, nessun token). Legge i feed delle nostre testate
(solo titolo, testata, ora e link) e cerca le notizie che corrono: almeno 3 testate in 2 ore, oppure 5 in 6 ore.
  - aigregatore/ultimora.json: tutte le notizie che corrono adesso (al massimo 4), prima quelle che il sito NON ha.
    Le legge Claude nei controlli fra un giro e l'altro (breaking/breaking.py).
  - aigregatore/breaking.json: la striscia «Ultim'ora» della prima pagina. Questo programma la accende da solo, senza aspettare
    Claude, se la notizia è grossa (vedi grossa) e il sito non ce l'ha; il titolo è quello di una testata (italiana, se c'è).
    Non tocca mai una striscia scritta da Claude, e spegne la sua quando la notizia è entrata nel sito.

    python ultimora.py <cartella del sito>      (di solito: aigregatore)
    python ultimora.py <cartella> --prova AAAA-MM-GG-HH:MM file.csv...   (prova su feed salvati)
"""
import csv, datetime as dt, functools, html, json, os, re, subprocess, sys, tempfile, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from email.utils import parsedate_to_datetime

QUI = os.path.dirname(os.path.abspath(__file__))
UA = {"User-Agent": "AIgregatore/0.1 (lettore di feed RSS; solo titoli e link)"}
ORE, MAX_NOTIZIE = 6, 4
# «ultim'ora» = notizia che corre: almeno 3 testate nelle ultime 2 ore, oppure almeno 5 nelle ultime 6 (Manlio, 23/11:
# conta il ritmo con cui la riprendono, anche se la notizia è già nel sito)
(ORE_RAPIDA, MIN_RAPIDA), MIN_LARGA = (2, 3), 5
# la striscia si accende da sola con 4 testate in 2 ore; ne bastano 3 se un grande produttore di AI lancia qualcosa
# (21/12: Claude Opus 5.6 aveva 3 testate al primo controllo). Prova sulla settimana 14-21/12 in LEGGIMI.md.
MIN_STRISCIA, VALE_ORE = 4, 6
PRODUTTORI = [r"openai|chatgpt|gpt-?\d", r"anthropic|claude", r"google|gemini|deepmind", r"microsoft|copilot", r"\bmeta\b", r"\bxai\b|\bgrok",
              r"\bapple\b|\bsiri\b", r"nvidia", r"mistral", r"deepseek", r"qwen|alibaba", r"kimi|moonshot", r"amazon|alexa"]
LANCIO = re.compile(r"\b(launch\w*|releas\w*|unveil\w*|introduc\w*|debut\w*|rolls? out|rolling out|available|lancia\w*|presenta\w*|rilascia\w*|arriva\w*|disponibil\w*)\b", re.I)
AI = re.compile(r"\b(ai|ia|a\.i\.|intelligenz[ae] artificial[ei]|artificial intelligence|gpt[-\w.]*|chatgpt|openai|claude|anthropic|gemini|llm|llms|agent[ei]?|agents|agentic|copilot|deepseek|llama|mistral|grok|xai|qwen|kimi|chatbot|chatbots|machine learning|deep learning|neural|nvidia|perplexity|midjourney|sora|notebooklm|hugging ?face|agi|superintelligen\w*|deepmind|altman|amodei|hassabis|data ?cent(?:er|re)s?|chip|chips|robot\w*)\b", re.I)
# parole troppo comuni per dire «stesso fatto» (inglese e italiano)
VUOTE = set("""the a an and or of to in on for with by from at as is are was were be been its it this that these those new
says said say after over into about amid than more most will would could can has have had not no but how why what who when
just now first last year years week day today ai artificial intelligence model models company companies tech technology
il lo la i gli le un una uno di da del della dei delle degli nel nella nei sul sulla per con tra fra che non come anche
più dopo prima sono stato stata nuovo nuova nuovi nuove intelligenza artificiale ecco cosa perché sua suo loro report
report reports could amid billion million deal plans plan launch launches data center centers centre centres
black friday deals sale sales chip chips ceo startup startups users user people tools tool agent agents chatbot chatbots""".split())


def leggi_csv(f):
    return list(csv.DictReader(open(f, encoding="utf-8"))) if os.path.exists(f) else []


def items(x):
    out = []
    for it in re.findall(r"<(?:item|entry)\b.*?</(?:item|entry)>", x, re.S):
        g = lambda p: (re.search(p, it, re.S) or [None, ""])[1]
        t = html.unescape(re.sub(r"<!\[CDATA\[|\]\]>|<[^>]+>", "", g(r"<title[^>]*>(.*?)</title>"))).strip()
        l = html.unescape(re.sub(r"<!\[CDATA\[|\]\]>", "", g(r"<link>(.*?)</link>") or g(r'<link[^>]*href="([^"]+)"'))).strip()
        d = g(r"<(?:pubDate|published|updated|dc:date)>(.*?)</").strip()
        try: d = (parsedate_to_datetime(d) if "," in d else dt.datetime.fromisoformat(d.replace("Z", "+00:00"))).astimezone(dt.timezone.utc).strftime("%Y-%m-%d %H:%M")
        except Exception: d = ""
        out.append(dict(titolo=t, link=l, data=d))
    return out


def una_fonte(s):
    if s["tipo"] == "feed": u = s["indirizzo"]
    else:
        hl, gl, ceid = ("en-US", "US", "US:en") if s["edizione"] == "us" else ("it", "IT", "IT:it")
        u = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": f"site:{s['indirizzo']} when:1d", "hl": hl, "gl": gl, "ceid": ceid})
    try: x = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=20).read().decode("utf-8", "replace")
    except Exception: return []
    out = []
    for i in items(x):
        if s["tipo"] == "gnews": i["titolo"] = re.sub(r"\s+-\s+[^-]+$", "", i["titolo"])
        t = i["titolo"] if s["edizione"] != "it" else re.sub(r"\b(ai|ia|Ai|Ia)\b", "", i["titolo"])  # in italiano «ai» è una preposizione
        if s["filtro"].strip().lower() in ("sì", "si") and not AI.search(t): continue
        out.append(dict(sito=s["sito"], **i))
    return out


def parole(t):
    t = re.sub(r"[’'`]s\b", "", t)
    return {w for w in re.findall(r"[a-zà-ÿ0-9][a-zà-ÿ0-9.\-]*[a-zà-ÿ0-9]|[a-z0-9]", t.lower()) if w not in VUOTE and len(w) > 2}


@functools.lru_cache(maxsize=50000)
def importanti(t):
    return {w for w in re.findall(r"[a-zà-ù0-9]+", t.lower()) if len(w) > 2 and w not in VUOTE}, set(re.findall(r"\b\d+\.\d+\b", t))


def simili(a, b, severo=False):
    """Quante parole importanti in comune, sul titolo più corto (severo: sul più lungo, e almeno 3 in comune).
    Due versioni diverse («Opus 5.5» e «Opus 5.6») sono due notizie diverse, anche se il resto del titolo è uguale."""
    (a, va), (b, vb) = importanti(a), importanti(b); c = len(a & b)
    if va and vb and not va & vb: return 0
    if not a or not b or c < (3 if severo else 2): return 0
    return c / max(1, max(len(a), len(b)) if severo else min(len(a), len(b)))


def cerca(arts, sito_json, ora):
    dati = json.load(open(sito_json, encoding="utf-8")) if os.path.exists(sito_json) else {"news": []}
    sul_sito = {}  # link -> notizia del sito (per usare il suo titolo italiano)
    for n in dati["news"]:
        for a in n.get("ar", []): sul_sito[a[2]] = n
        sul_sito.setdefault(n.get("u"), n)
    titoli = [(t, n) for n in dati["news"][:400] for t in [n["t"]] + [a[1] for a in n.get("ar", [])]]
    inizio = (ora - dt.timedelta(hours=ORE)).strftime("%Y-%m-%d %H:%M"); fine = (ora + dt.timedelta(minutes=30)).strftime("%Y-%m-%d %H:%M")
    visti, R = set(), []
    for a in sorted(arts, key=lambda a: a["data"]):
        if not a["data"] or not (inizio <= a["data"] <= fine) or a["link"] in visti: continue
        visti.add(a["link"]); a["p"] = parole(a["titolo"]); R.append(a)
    # quanto è rara una parola: conta fra i titoli nuovi della finestra
    df = {}
    for a in R:
        for w in a["p"]: df[w] = df.get(w, 0) + 1
    tetto = max(8, 0.15 * len(R))
    rare = lambda p: {w for w in p if df.get(w, 0) <= tetto}
    gruppi = []  # ogni gruppo: articoli + parole «nucleo»
    for a in R:
        ra = rare(a["p"]); best, bs = None, 0
        for g in gruppi:
            s = len(ra & g["nucleo"])
            if s >= 2 and s > bs: best, bs = g, s
        if best is None: gruppi.append(dict(art=[a], nucleo=set(ra)))
        else:
            best["art"].append(a)
            conta = {}
            for x in best["art"]:
                for w in rare(x["p"]): conta[w] = conta.get(w, 0) + 1
            best["nucleo"] = {w for w, c in conta.items() if c >= 2} or best["nucleo"]
    out, da = [], (ora - dt.timedelta(hours=ORE_RAPIDA)).strftime("%Y-%m-%d %H:%M")
    for g in gruppi:
        siti, siti2 = [], []
        for a in g["art"]:
            if a["sito"] not in siti: siti.append(a["sito"])
            if a["data"] >= da and a["sito"] not in siti2: siti2.append(a["sito"])
        if len(siti2) < MIN_RAPIDA and len(siti) < MIN_LARGA: continue
        conta = {}
        for a in g["art"]:
            n = sul_sito.get(a["link"])
            if n: conta[id(n)] = (conta.get(id(n), (0, n))[0] + 1, n)
        nota = max(conta.values(), key=lambda x: x[0])[1] if conta else None
        if not nota:  # nessun link in comune: il sito può averla lo stesso, da altre testate con titoli quasi uguali
            s, k = max(((simili(a["titolo"], t, True), k) for a in g["art"][:8] for k, (t, _) in enumerate(titoli)), default=(0, 0))
            if s >= 0.5: nota = titoli[k][1]
        out.append(dict(siti=siti, siti2=siti2, art=g["art"], sito=nota))
    out.sort(key=lambda g: (bool(g["sito"]), -len(g["siti2"]), -len(g["siti"]), g["art"][0]["data"]))
    return out[:MAX_NOTIZIE]


def recenti(art, acc):  # articoli dal più recente, senza doppioni (stessa testata e stesso titolo)
    visti, out = set(), []
    for a in sorted(art, key=lambda a: a["data"], reverse=True):
        k = (a["sito"], a["titolo"].strip().lower())
        if k in visti: continue
        visti.add(k); out.append([a["sito"], a["titolo"], a["link"], acc.get(a["sito"]) == "libero", a["data"]])
    return out


def scrivi(gruppi, cartella, ora):
    acc = {r["sito"]: r["accesso"] for r in leggi_csv(os.path.join(QUI, "accesso.csv"))}
    notizie = []
    for g in gruppi:
        lib = [a for a in g["art"] if acc.get(a["sito"]) == "libero"]
        it = [a for a in g["art"] if a["sito"] in ITALIANE]
        capo = ([a for a in it if a in lib] or it or lib or g["art"])[0]  # meglio un titolo italiano, meglio se gratis
        n = g["sito"]  # già nel sito: titolo italiano e articolo principale del sito
        notizie.append(dict(t=n["t"] if n else capo["titolo"], u=n["u"] if n else capo["link"], sito=bool(n), grossa=grossa(g),
                            primo=g["art"][0]["data"], n2=len(g["siti2"]), n6=len(g["siti"]), ar=recenti(g["art"], acc)))
    json.dump(dict(ora=ora.strftime("%Y-%m-%d %H:%M"), notizie=notizie),
              open(os.path.join(cartella, "ultimora.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(f"notizie che corrono: {len(notizie)}")
    for n in notizie: print(" -", n["n2"], "testate in 2 ore,", n["n6"], "in 6", "· già nel sito" if n["sito"] else "· NON nel sito", ":", n["t"])
    return notizie


def grossa(g):
    """Vale la striscia senza aspettare Claude?"""
    if len(g["siti2"]) >= MIN_STRISCIA: return True
    if len(g["siti2"]) < MIN_RAPIDA: return False
    tt = [a["titolo"] for a in g["art"]]
    return any(all(re.search(p, t, re.I) for t in tt) for p in PRODUTTORI) and sum(bool(LANCIO.search(t)) for t in tt) >= 2


def striscia(vecchia, notizie, sito_json, ora):
    """La nuova breaking.json, oppure None se va bene com'è. vecchia = quella pubblicata adesso.
    «auto» = accesa da qui; «no» = link di una notizia che Claude ha tolto: non si riaccende."""
    adesso = ora.strftime("%Y-%m-%dT%H:%MZ")
    accesa = bool(vecchia.get("t")) and vecchia.get("fino", "") > adesso
    if accesa and not vecchia.get("auto"): return None  # l'ha scritta Claude
    nuove = [n for n in notizie if n["grossa"] and not n["sito"]]
    link = {a[2] for a in vecchia.get("ar", [])}
    stessa = next((n for n in notizie if link & {a[2] for a in n["ar"]}), None)
    if accesa:
        dati = json.load(open(sito_json, encoding="utf-8")) if os.path.exists(sito_json) else {"news": []}
        if (stessa and stessa["sito"]) or link & {a[2] for n in dati["news"] for a in n.get("ar", [])}: accesa = False  # è entrata nel sito
        elif nuove and not link & {a[2] for a in nuove[0]["ar"]} and nuove[0]["n2"] > (stessa["n2"] if stessa else 0): accesa = False  # ne corre una più grossa
        elif not stessa: return None  # non corre più, ma resta fino alla sua scadenza
    tolti = link | set(vecchia.get("no", []))
    if accesa: n = stessa  # stessa notizia: si aggiungono le testate nuove, la scadenza non si allunga
    else: n = next((n for n in nuove if not tolti & {a[2] for a in n["ar"]}), None)
    if not n: return dict(no=sorted(tolti)[:60]) if vecchia.get("t") else None
    ar, visti = [], set()
    for a in n["ar"] + (vecchia["ar"] if accesa else []):
        if a[0] not in visti: visti.add(a[0]); ar.append(a[:3])
    if accesa and len(ar) == vecchia.get("n"): return None
    return dict(t=vecchia["t"] if accesa else n["t"], r="", n=len(ar), ar=ar[:12], u=ar[0][2], auto=True, no=vecchia.get("no", []) if accesa else sorted(tolti)[:60],
                fino=vecchia["fino"] if accesa else (ora + dt.timedelta(hours=VALE_ORE)).strftime("%Y-%m-%dT%H:%MZ"))


def pubblica_striscia(notizie, ora):
    """Scrive breaking.json in una copia a parte del sito e la pubblica da sola: se qualcosa va storto (per esempio un giro pubblica
    nello stesso momento) il controllo di ogni ora continua comunque, e la striscia si riprova."""
    git = lambda *c, dove=".": subprocess.run(["git", "-C", dove, *c], check=True, capture_output=True, text=True).stdout
    for k in range(3):
        copia = tempfile.mkdtemp()
        try:
            git("fetch", "-q", "origin", "main"); git("worktree", "add", "-q", "--detach", "--force", copia, "FETCH_HEAD")
            f = os.path.join(copia, "aigregatore", "breaking.json")
            vecchia = json.load(open(f, encoding="utf-8")) if os.path.exists(f) else {}
            nuova = striscia(vecchia, notizie, os.path.join(copia, "aigregatore", "dati.json"), ora)
            if nuova is None: print("striscia: resta com'è"); return
            json.dump(nuova, open(f, "w", encoding="utf-8"), ensure_ascii=False)
            git("add", "aigregatore/breaking.json", dove=copia)
            if not git("status", "--porcelain", "--untracked-files=no", dove=copia).strip(): return
            git("commit", "-q", "-m", "AIgregatore: Ultim'ora " + ("accesa" if nuova.get("t") else "spenta") + " dal controllo di ogni ora", dove=copia)
            git("push", "-q", "origin", "HEAD:main", dove=copia); print("striscia:", nuova.get("t") or "spenta"); return
        except Exception as e: print("striscia, prova", k + 1, ":", str(getattr(e, "stderr", "") or e)[:200]); time.sleep(5 * (k + 1))
        finally: subprocess.run(["git", "worktree", "remove", "--force", copia], capture_output=True)


ITALIANE = {r["sito"] for r in leggi_csv(os.path.join(QUI, "fonti.csv")) if r["edizione"] == "it"}

if __name__ == "__main__":
    cartella = sys.argv[1]
    if "--prova" in sys.argv:
        k = sys.argv.index("--prova"); ora = dt.datetime.strptime(sys.argv[k + 1], "%Y-%m-%d-%H:%M")
        arts = [r for f in sys.argv[k + 2:] for r in leggi_csv(f)]
        for g in cerca(arts, os.path.join(cartella, "dati.json"), ora):
            print(len(g["siti2"]), "in 2 ore,", len(g["siti"]), "in 6 ore", "(nel sito: " + g["sito"]["t"][:50] + ")" if g["sito"] else "", "|", " | ".join(f"{a['sito']}: {a['titolo'][:70]} [{a['data'][11:]}]" for a in g["art"]))
        sys.exit()
    ora = dt.datetime.now(dt.timezone.utc).replace(tzinfo=None)
    with ThreadPoolExecutor(8) as ex: arts = [a for r in ex.map(una_fonte, leggi_csv(os.path.join(QUI, "fonti.csv"))) for a in r]
    # ricerca generale di Google News, USA e Italia (Manlio 27/11/2026): contano solo le testate fidate; la foto oraria
    # (posizioni) va in .github/ricerche/google/ e il giro completo la usa per la classifica (ricerca_google.py)
    try:
        sys.path.insert(0, QUI); import ricerca_google as GN
        nostre = {r["sito"] for r in leggi_csv(os.path.join(QUI, "fonti.csv"))}
        dove = os.path.join(os.path.dirname(QUI), "ricerche", "google")
        g = 0
        for r in GN.foto(dove, ora.replace(tzinfo=dt.timezone.utc), quante=60):
            t = r["titolo"] if r["ed"] == "us" else re.sub(r"\b(ai|ia|Ai|Ia)\b", "", r["titolo"])
            if not r["data"] or not GN.fidata(r["sito"], nostre) or not AI.search(t): continue
            arts.append(dict(sito=r["sito"], titolo=r["titolo"], link=r["link"], data=r["data"])); g += 1
            if r["ed"] == "it": ITALIANE.add(r["sito"])
        print(f"Google News: {g} articoli di testate fidate")
    except Exception as e: print("Google News:", str(e)[:100])
    print(f"{len(arts)} voci lette")
    notizie = scrivi(cerca(arts, os.path.join(cartella, "dati.json"), ora), cartella, ora)
    if os.environ.get("GITHUB_ACTIONS"): pubblica_striscia(notizie, ora)
    else: print("striscia (solo prova):", striscia({}, notizie, os.path.join(cartella, "dati.json"), ora))
