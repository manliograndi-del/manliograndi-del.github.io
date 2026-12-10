#!/usr/bin/env python3
"""AIgregatore · le classifiche dei modelli (Manlio, 10/12/2026): scrive aigregatore/classifiche.json, che il sito mostra
nella barra che scorre sotto il menù e nella finestra che si apre con un clic (classifiche.js).

Due fonti, tutte e due con licenza CC BY 4.0 (si possono ripubblicare citando la fonte):
- LM Arena, il voto delle persone: i file ufficiali su Hugging Face (lmarena-ai/leaderboard-dataset). Niente chiave.
  NON si legge il sito arena.ai: i suoi termini vietano di copiarlo in automatico.
- OpenRouter, l'uso vero: la Data API ufficiale. Serve la chiave nel segreto OPENROUTER_API_KEY (account gratuito, basta così).
  La riga di fonte «Fonte: OpenRouter (openrouter.ai/rankings), dati del …, licenza CC BY 4.0» è obbligatoria.
Se una fonte non risponde restano i suoi dati di prima. La chiave non viene mai stampata.

Uso: python3 classifiche.py aigregatore/classifiche.json      (prova senza rete OpenRouter: CLF_PROVA=cartella con i json)
"""
import collections, io, json, os, sys, urllib.request

ORG = {"google": "Google", "openai": "OpenAI", "anthropic": "Anthropic", "meta": "Meta", "xai": "xAI", "x-ai": "xAI", "deepseek": "DeepSeek",
       "alibaba": "Alibaba", "amazon": "Amazon", "mistral": "Mistral", "mistralai": "Mistral", "minimax": "MiniMax", "kling": "Kling",
       "moonshot": "Moonshot", "moonshotai": "Moonshot", "zhipu": "Zhipu", "z-ai": "Z.ai", "z.ai": "Z.ai", "bytedance": "ByteDance",
       "tencent": "Tencent", "microsoft": "Microsoft", "baidu": "Baidu", "microsoft-ai": "Microsoft", "black-forest-labs": "Black Forest Labs",
       "qwen": "Qwen", "nvidia": "Nvidia", "meta-llama": "Meta"}
def org(s): return ORG.get(str(s).lower(), str(s).replace("-", " ").title())
def itd(s): y, m, g = s[:10].split("-"); return "%d/%d/%s" % (int(g), int(m), y)
def n_it(x, dec=0):
    s = ("%." + str(dec) + "f") % x; a, _, b = s.partition("."); o = ""
    while len(a) > 3: o = "." + a[-3:] + o; a = a[:-3]
    return a + o + (("," + b) if b else "")
def scarica(url, chiave=None):
    h = {"User-Agent": "Mozilla/5.0 (AIgregatore)"}
    if chiave: h["Authorization"] = "Bearer " + chiave
    return urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=60).read()

# ------------------------------------------------------------------ LM Arena
SEZ = [("text", "Testo", [("overall", "Generale"), ("coding", "Programmare"), ("creative_writing", "Scrivere"), ("math", "Matematica"),
                          ("industry_medicine_and_healthcare", "Medicina"), ("industry_legal_and_government", "Legge"),
                          ("industry_business_and_management_and_financial_operations", "Lavoro e finanza")]),
       ("webdev", "Creare siti", [("overall", "Generale")]),
       ("text_to_image", "Immagini", [("overall", "Generale"), ("photorealistic", "Foto realistiche"), ("art", "Arte"), ("text_rendering", "Scritte nell'immagine")]),
       ("image_edit", "Ritocco foto", [("overall", "Generale")]),
       ("text_to_video", "Video", [("overall", "Da un testo")]),
       ("image_to_video", "Video da foto", [("overall", "Generale")]),
       ("search", "Ricerca sul web", [("overall", "Generale")]),
       ("vision", "Capire le immagini", [("overall", "Generale"), ("ocr", "Leggere scritte"), ("homework", "Compiti")]),
       ("document", "Documenti", [("overall", "Generale")])]
SPA = "Due modelli rispondono alla stessa richiesta senza nome, e le persone votano la risposta migliore. Più alto il punteggio, più spesso quel modello vince."

def arena():
    import pandas as pd
    out = []
    for k, nome, cats in SEZ:
        df = pd.read_parquet(io.BytesIO(scarica("https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset/resolve/main/%s/latest-00000-of-00001.parquet" % k)))
        cc = []
        for c, lab in cats:
            g = df[df["category"] == c].sort_values("rank").head(15)
            if len(g):
                cc.append({"n": lab, "r": [[r.model_name, org(r.organization), int(round(r.rating)), n_it(int(round(r.rating))),
                                           n_it(int(r.vote_count)) if r.vote_count == r.vote_count and r.vote_count else "–"] for r in g.itertuples()]})
        if not cc: raise ValueError("LM Arena: tabella vuota " + k)
        out.append({"k": k, "n": nome, "g": "v", "sp": SPA, "h": ["Modello", "Punteggio", "Voti"], "c": cc,
                    "f": "LM Arena|https://arena.ai/leaderboard|arena.ai|, classifica del " + itd(str(df["leaderboard_publish_date"].max())) + ". Dati con licenza CC BY 4.0. Primi 15 modelli."})
    return out

# ------------------------------------------------------------------ OpenRouter
CT = {"Classification": "Classificare e etichettare", "Data Extraction": "Estrarre dati", "Workflow Execution": "Eseguire lavori in più passi",
      "Roleplay & Fiction": "Giochi di ruolo e narrativa", "Content Writing": "Scrivere testi", "Multi-step Planning": "Pianificare",
      "Q&A & Knowledge": "Domande e risposte", "Data Transformation": "Trasformare dati", "Code Generation": "Scrivere codice",
      "Customer Support": "Assistenza clienti", "Conversation": "Conversazione", "File I/O": "Leggere e scrivere file",
      "Debugging": "Correggere errori nel codice", "Translation": "Tradurre", "Code Review": "Rivedere codice", "Summarization": "Riassumere",
      "Security Audit": "Controlli di sicurezza", "Shell Execution": "Eseguire comandi", "Tool Dispatch": "Usare strumenti",
      "Memory Extraction": "Ricordare informazioni", "Research & Reports": "Ricerche e rapporti", "Frontend & UI": "Interfacce e siti",
      "Web Search": "Cercare sul web", "Finance & Trading": "Finanza", "Math": "Matematica"}
MC = {"general": "uso generale", "data": "dati", "agent": "agenti", "code": "programmazione"}
AVV = "Attenzione: conta solo chi passa da OpenRouter, soprattutto programmatori e chi guarda al prezzo. Non è l'uso nel mondo."

def openrouter():
    prova, chiave = os.environ.get("CLF_PROVA"), os.environ.get("OPENROUTER_API_KEY", "")
    FILE = {"datasets/rankings-daily": "modelli-giorno", "datasets/app-rankings?sort=popular&limit=30": "app-usate",
            "datasets/app-rankings?sort=trending&limit=30": "app-crescita", "classifications/task": "compiti"}
    def J(p):
        if prova: return json.load(open(os.path.join(prova, FILE[p] + ".json"), encoding="utf-8"))
        if not chiave: raise ValueError("manca il segreto OPENROUTER_API_KEY")
        return json.loads(scarica("https://openrouter.ai/api/v1/" + p, chiave))
    nomi = {}
    for m in json.loads(scarica("https://openrouter.ai/api/v1/models"))["data"]:   # elenco pubblico: i nomi leggibili dei modelli
        casa, _, mod = m["name"].partition(": ")
        v = (mod or m["name"], org(casa) if mod else org(m["id"].split("/")[0])); k = m.get("canonical_slug") or m["id"]
        if k not in nomi or len(v[0]) < len(nomi[k][0]): nomi[k] = v
    def nome(slug):
        base, _, var = slug.partition(":")
        mod, casa = nomi.get(base, (base.split("/")[-1], org(base.split("/")[0])))
        mod = mod.replace(" (free)", "")
        if var == "free": mod += " (gratis)"
        elif var: mod += " (" + var + ")"
        return mod, casa
    g = J("datasets/rankings-daily"); asof = itd(g["meta"]["as_of"]); giorni = sorted({r["date"] for r in g["data"]})
    def somma(gg):
        t = collections.Counter()
        for r in g["data"]:
            if r["date"] in gg: t[r["model_permaslug"]] += int(r["total_tokens"])
        return t
    def vista(t, n=15):
        tot = sum(t.values()) or 1; rr = []
        for s, v in [x for x in t.most_common() if x[0] != "other"][:n]:
            mod, casa = nome(s); rr.append([mod, casa, v, n_it(v / 1e9), n_it(100 * v / tot, 1) + "%"])
        return rr
    FO = "OpenRouter|https://openrouter.ai/rankings|openrouter.ai/rankings|, dati del " + asof + ". Licenza CC BY 4.0. "
    out = [{"k": "usati", "n": "I più usati", "g": "u", "z": 1, "p": 1,
            "sp": "Quali modelli lavorano di più su OpenRouter, contando i token (i pezzetti di testo letti e scritti).",
            "h": ["Modello", "Token (miliardi)", "Quota"],
            "c": [{"n": "Ieri", "r": vista(somma(giorni[-1:]))}, {"n": "7 giorni", "r": vista(somma(giorni[-7:]))}, {"n": "30 giorni", "r": vista(somma(giorni))}],
            "f": FO + AVV}]
    a, b = somma(giorni[-7:]), somma(giorni[-14:-7]); cres = []
    for s, v in a.items():
        if s != "other" and v > b.get(s, 0): cres.append((v - b.get(s, 0), s, b.get(s, 0)))
    cres.sort(reverse=True); rr = []
    for dv, s, p in cres[:15]:
        mod, casa = nome(s); rr.append([mod, casa, dv, "+" + n_it(dv / 1e9), ("+" + n_it(100 * dv / p) + "%") if p else "nuovo"])
    if rr: out.append({"k": "crescita", "n": "Chi sale", "g": "u", "z": 1,
                       "sp": "I modelli che sono cresciuti di più negli ultimi 7 giorni rispetto ai 7 precedenti.",
                       "h": ["Modello", "Token in più (miliardi)", "Crescita"], "c": [{"n": "7 giorni", "r": rr}],
                       "f": FO + "Calcolo nostro sui dati giornalieri. " + AVV})
    case = collections.Counter()
    for s, v in a.items():
        if s != "other": case[nome(s)[1]] += v
    tot = sum(a.values()) or 1
    out.append({"k": "case", "n": "Per azienda", "g": "u", "z": 1,
                "sp": "Quanta parte del lavoro va ai modelli di ogni azienda, negli ultimi 7 giorni (solo i 50 modelli più usati di ogni giorno).",
                "h": ["Azienda", "Token (miliardi)", "Quota"],
                "c": [{"n": "7 giorni", "r": [[c, "", v, n_it(v / 1e9), n_it(100 * v / tot, 1) + "%"] for c, v in case.most_common(12)]}],
                "f": FO + "Somma nostra per azienda. " + AVV})
    def app(p): return [[x["app_name"], "", int(x["total_tokens"]), n_it(int(x["total_tokens"]) / 1e9), n_it(x["total_requests"] / 1e6, 1)] for x in J(p)["data"][:15]]
    out.append({"k": "app", "n": "Le app più usate", "g": "u", "z": 1,
                "sp": "I programmi che consumano più AI passando da OpenRouter negli ultimi 30 giorni. Quasi tutti servono a scrivere codice o a far lavorare agenti.",
                "h": ["App", "Token (miliardi)", "Richieste (milioni)"],
                "c": [{"n": "Più usate", "r": app("datasets/app-rankings?sort=popular&limit=30")}, {"n": "In crescita", "r": app("datasets/app-rankings?sort=trending&limit=30")}],
                "f": FO + AVV})
    c = J("classifications/task")["data"]
    out.append({"k": "compiti", "n": "Per fare cosa", "g": "u", "z": 1,
                "sp": "Per quali lavori viene usata l'AI su OpenRouter, negli ultimi %d giorni. La prima cifra conta le richieste, la seconda quanto testo hanno mosso." % c["window_days"],
                "h": ["Compito", "Richieste", "Token"],
                "c": [{"n": "Tutti", "r": [[CT.get(x["display_name"], x["display_name"]), MC.get(x["macro_category"], x["macro_category"]), x["usage_share"],
                                           n_it(100 * x["usage_share"], 1) + "%", n_it(100 * x["token_share"], 1) + "%"] for x in c["classifications"][:15]]}],
                "f": FO + "Dati a campione. " + AVV})
    return out

if __name__ == "__main__":
    dest = sys.argv[1]
    try: prima = json.load(open(dest, encoding="utf-8"))
    except (OSError, ValueError): prima = []
    tutto = []
    for gruppo, fa in (("v", arena), ("u", openrouter)):
        try: tutto += fa()
        except Exception as e:   # una fonte che non risponde: restano i suoi dati di prima
            print("non riuscito (%s): %s" % (fa.__name__, str(e)[:200])); tutto += [s for s in prima if s.get("g") == gruppo]
    if not tutto: raise SystemExit("nessun dato")
    with open(dest, "w", encoding="utf-8") as f: json.dump(tutto, f, ensure_ascii=False, separators=(",", ":"))
    print("scritto", dest, len(tutto), "classifiche")
