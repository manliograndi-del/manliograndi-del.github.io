#!/usr/bin/env python3
"""AIgregatore · le classifiche dei modelli (Manlio, 10/12/2026): scrive aigregatore/classifiche.json, che il sito mostra
nella barra che scorre sotto il menù e nella finestra che si apre con un clic (classifiche.js).

Le fonti, tutte ripubblicabili citando la fonte:
- I test (Manlio 13/12/2026: gli indici che riassumono molti benchmark, fatti da chi non vende modelli):
  · Epoch AI, l'indice ECI: il file ufficiale epoch.ai/data/benchmark_data.zip, licenza CC BY 4.0. Niente chiave.
  · Artificial Analysis, l'Intelligence Index: arriva dalla Data API di OpenRouter (/benchmarks), con la stessa chiave.
    NON si legge il sito artificialanalysis.ai: i suoi termini vietano di copiarlo. La riga «Fonte: Artificial Analysis
    (artificialanalysis.ai) via OpenRouter» è obbligatoria.
  · HLE, «l'ultimo esame dell'umanità» (Manlio 14/12): la classifica ufficiale di Center for AI Safety e Scale AI, come la raccoglie
    Epoch AI nello stesso file (hle_external.csv). Si aggiorna di rado: l'avviso dice qual è l'ultimo modello provato.
    Il voto più nuovo (HLE-Diamond di Artificial Analysis) NON si può avere: nella loro API è solo a pagamento («Pro tier only»).
- Quanti li usano (Manlio 14/12): gli utenti dichiarati dalle aziende, scritti A MANO in utenti.csv accanto a questo programma, ognuno con
  data, fonte e link. Non esiste una misura indipendente dell'uso nel mondo: l'avviso lo dice. Per aggiornare un numero si cambia la riga.
- LM Arena, il voto delle persone: i file ufficiali su Hugging Face (lmarena-ai/leaderboard-dataset). Niente chiave.
  NON si legge il sito arena.ai: i suoi termini vietano di copiarlo in automatico.
- OpenRouter, l'uso vero: la Data API ufficiale. Serve la chiave nel segreto OPENROUTER_API_KEY (account gratuito, basta così).
  La riga di fonte «Fonte: OpenRouter (openrouter.ai/rankings), dati del …, licenza CC BY 4.0» è obbligatoria.
Se una fonte non risponde restano i suoi dati di prima. La chiave non viene mai stampata.

Uso: python3 classifiche.py aigregatore/classifiche.json      (prova senza rete OpenRouter: CLF_PROVA=cartella con i json)
"""
import collections, csv, io, json, os, re, sys, time, urllib.request, zipfile

ORG = {"google": "Google", "openai": "OpenAI", "anthropic": "Anthropic", "meta": "Meta", "xai": "xAI", "x-ai": "xAI", "deepseek": "DeepSeek",
       "alibaba": "Alibaba", "amazon": "Amazon", "mistral": "Mistral", "mistralai": "Mistral", "minimax": "MiniMax", "kling": "Kling",
       "moonshot": "Moonshot", "moonshotai": "Moonshot", "zhipu": "Zhipu", "z-ai": "Z.ai", "z.ai": "Z.ai", "bytedance": "ByteDance",
       "tencent": "Tencent", "microsoft": "Microsoft", "baidu": "Baidu", "microsoft-ai": "Microsoft", "black-forest-labs": "Black Forest Labs",
       "qwen": "Qwen", "nvidia": "Nvidia", "meta-llama": "Meta", "google deepmind": "Google", "meta ai": "Meta", "z.ai (zhipu ai)": "Z.ai",
       "stepfun": "StepFun", "inclusionai": "Inclusion AI", "thinkingmachines": "Thinking Machines", "allenai": "Allen AI", "ibm-granite": "IBM",
       "kt": "KT", "xiaomi": "Xiaomi", "mistral ai": "Mistral", "prime-intellect": "Prime Intellect"}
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

# ------------------------------------------------------------------ I test: Epoch AI e Artificial Analysis
def epoch():
    """L'indice ECI di Epoch AI: un voto unico che riassume decine di benchmark, con il margine di errore."""
    prova = os.environ.get("CLF_PROVA")
    z = zipfile.ZipFile(os.path.join(prova, "benchmark_data.zip") if prova else io.BytesIO(scarica("https://epoch.ai/data/benchmark_data.zip")))
    def tab(nome): return list(csv.DictReader(io.TextIOWrapper(z.open(nome), encoding="utf-8")))
    mm = sorted([m for m in tab("epoch_capabilities_index/eci_scores.csv") if m.get("eci")], key=lambda m: -float(m["eci"]))
    if len(mm) < 20: raise ValueError("Epoch AI: tabella troppo corta")
    quanti = sum(1 for b in tab("benchmark_metadata.csv") if b.get("in_eci") == "True")
    def riga(m):
        casa = org(m["Organization"].split(",")[0]); v = float(m["eci"])
        return [m["Display name"] or m["Model"], casa + (" · uscito il " + itd(m["date"]) if m.get("date") else ""), round(v, 1), n_it(v),
                n_it(float(m["eci_ci_low"])) + "–" + n_it(float(m["eci_ci_high"]))]
    viste, una = set(), []
    for m in mm:
        c = m["Organization"].split(",")[0]
        if c not in viste: viste.add(c); una.append(m)
    aperti = [m for m in mm if m.get("Accessibility group") == "Open weights"]
    try: extra = hle(tab)
    except Exception as e: print("non riuscito (hle): %s" % str(e)[:200]); extra = None   # HLE non deve fermare l'indice
    return [{"k": "eci", "n": "Indice Epoch AI", "b": "Test · Epoch AI", "g": "t",
             "sp": "Un voto unico che riassume %d test diversi, calcolato da Epoch AI, un centro di ricerca senza scopo di lucro: così non sono le aziende a scegliere i test dove vincono. "
                   "Conta il confronto fra i modelli, non il numero in sé (150 era il livello di GPT-5 nel 2025). «Margine» è la forbice dentro cui sta il voto vero: due modelli con forbici che si toccano sono di fatto alla pari." % quanti,
             "h": ["Modello", "Indice", "Margine"],
             "c": [{"n": "Tutti", "r": [riga(m) for m in mm[:15]]}, {"n": "Il migliore di ogni azienda", "r": [riga(m) for m in una[:15]]},
                   {"n": "Modelli aperti", "r": [riga(m) for m in aperti[:15]]}],
             "f": "Epoch AI|https://epoch.ai/eci|epoch.ai/eci|, dati letti il " + itd(time.strftime("%Y-%m-%d", time.gmtime())) + ". Licenza CC BY 4.0. Primi 15 di " + n_it(len(mm)) + " modelli misurati. «Modelli aperti»: si possono scaricare."}] + ([extra] if extra else [])

def hle(tab):
    """HLE: la classifica ufficiale, dal file di Epoch AI. Un modello conta una volta sola, con il risultato migliore."""
    nomi = {m["model_version"]: m for m in tab("model_metadata.csv") if m.get("model_version")}
    visti, rr = set(), []
    for x in sorted([x for x in tab("hle_external.csv") if x.get("Accuracy")], key=lambda x: -float(x["Accuracy"])):
        m = nomi.get(x["Model version"]) or nomi.get(re.sub(r"_[^_]*$", "", x["Model version"])) or {}
        nome = m.get("model_group") or x["Name"]
        if nome in visti: continue
        visti.add(nome); v = 100 * float(x["Accuracy"])
        rr.append([nome, org(x["Organization"].split(",")[0]), round(v, 1), n_it(v, 1) + "%", itd(x["Release date"]) if x.get("Release date") else "–", x.get("Release date") or ""])
    if len(rr) < 10: raise ValueError("HLE: tabella troppo corta")
    ultimo = max(rr, key=lambda r: r[5]); righe = [r[:5] for r in rr[:15]]
    return {"k": "hle", "n": "HLE, l'ultimo esame", "b": "Test · HLE", "g": "t", "z": 1,
            "a": "La classifica ufficiale di HLE viene aggiornata di rado: l'ultimo modello provato è %s, uscito il %s. I modelli più nuovi qui mancano ancora." % (ultimo[0], ultimo[4]),
            "sp": "HLE sta per Humanity's Last Exam, «l'ultimo esame dell'umanità»: 2.500 domande difficilissime scritte da esperti di tante materie, pensate per essere l'ultimo esame "
                  "di tipo scolastico che abbia senso far fare a un'AI. Il voto è la percentuale di risposte giuste. Una versione più nuova e ripulita (HLE-Diamond) la misura Artificial Analysis, "
                  "ma il suo voto singolo è a pagamento: sta dentro il loro indice.",
            "h": ["Modello", "Risposte giuste", "Uscito il"], "c": [{"n": "Tutti", "r": righe}],
            "f": "Center for AI Safety e Scale AI, classifica ufficiale raccolta da Epoch AI|https://epoch.ai/benchmarks|epoch.ai/benchmarks|, dati letti il " + itd(time.strftime("%Y-%m-%d", time.gmtime())) + ". Licenza CC BY 4.0. Per ogni modello conta il risultato migliore."}

def utenti():
    """Quanti li usano: gli utenti dichiarati dalle aziende, dal file scritto a mano utenti.csv (qui accanto)."""
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "utenti.csv"), encoding="utf-8", newline="") as f: rr = list(csv.DictReader(f))
    righe = [[r["servizio"], ("" if r["azienda"] in r["fonte"] else r["azienda"] + " · ") + r["fonte"] + ((" · " + r["nota"]) if r["nota"] else ""), float(r["milioni"]), r["testo"], r["quando"], r["link"]]
             for r in sorted(rr, key=lambda r: -float(r["milioni"]))]
    if len(righe) < 3: raise ValueError("utenti.csv: troppo corto")
    return [{"k": "utenti", "n": "Utenti dichiarati", "b": "Quanti li usano", "g": "q", "z": 1,
             "a": "Sono i numeri che dichiarano le aziende, non misure indipendenti: nessuno misura l'uso dell'AI in tutto il mondo. Sono contati in modi diversi "
                  "(a settimana o al mese, l'app da sola o dentro altri prodotti) e in date diverse: danno l'ordine di grandezza, non una classifica precisa.",
             "sp": "Quante persone usano i principali assistenti AI, secondo l'ultima cifra ufficiale di ogni azienda. Sotto ogni nome c'è chi l'ha detto e quando; «fonte» apre la pagina originale.",
             "h": ["Assistente", "Utenti", "Dato di"], "c": [{"n": "Tutti", "r": righe}],
             "f": "le comunicazioni ufficiali di ogni azienda, indicate riga per riga. Tabella aggiornata a mano."}]

AA_SFORZO = re.compile(r" \((?:(?:Full |Default )?(?:Max|Xhigh|High|Medium|Low|Minimal|Reasoning|Non-reasoning|Fallback|Persistent)(?:, )?)+\)$")
AA_VISTE = [("intelligence_index", "Generale"), ("finance_and_accounting_index", "Finanza e contabilità"), ("strategy_and_ops_index", "Gestione d'impresa"),
            ("legal_index", "Legge"), ("healthcare_and_medical_index", "Medicina"), ("engineering_index", "Ingegneria"), ("economics_index", "Economia")]
def aa():
    """L'Intelligence Index di Artificial Analysis (dentro c'è anche HLE), dalla Data API di OpenRouter."""
    prova, chiave = os.environ.get("CLF_PROVA"), os.environ.get("OPENROUTER_API_KEY", "")
    if prova: d = json.load(open(os.path.join(prova, "aa.json"), encoding="utf-8"))
    elif not chiave: raise ValueError("manca il segreto OPENROUTER_API_KEY")
    else: d = json.loads(scarica("https://openrouter.ai/api/v1/benchmarks?source=artificial-analysis&max_results=100", chiave))
    if "Artificial Analysis" not in (d["meta"].get("citation") or ""): raise ValueError("Artificial Analysis: manca la riga di fonte")
    def prezzo(x):
        try: a, b = float(x["pricing"]["prompt"]) * 1e6, float(x["pricing"]["completion"]) * 1e6
        except (KeyError, TypeError, ValueError): return "–"
        f = lambda v: re.sub(r",0$", "", n_it(v, 0 if v >= 10 else 2 if v < 1 else 1))
        return f(a) + " / " + f(b) + " $"
    cc = []
    for campo, lab in AA_VISTE:
        visti, rr = set(), []
        for x in sorted([x for x in d["data"] if x.get(campo) is not None], key=lambda x: -x[campo]):
            nome = AA_SFORZO.sub("", x["display_name"])
            if nome in visti: continue
            visti.add(nome); rr.append([nome, org(x["model_permaslug"].split("/")[0]), x[campo], n_it(x[campo]), prezzo(x)])
        if len(rr) >= 5: cc.append({"n": lab, "r": rr[:15]})
    if not cc or cc[0]["n"] != "Generale": raise ValueError("Artificial Analysis: manca l'indice generale")
    return [{"k": "aa", "n": "Indice Artificial Analysis", "b": "Test · Artificial Analysis", "g": "t", "z": 1,
             "sp": "Un voto da 0 a 100 su nove prove che Artificial Analysis, una società indipendente, fa girare da sé su ogni modello: lavoro d'ufficio, programmazione, scienza e cultura generale. "
                   "Dentro c'è anche HLE, «l'ultimo esame dell'umanità». Le altre pillole ripesano le prove secondo quello che serve in quel mestiere. "
                   "Il prezzo è quello su OpenRouter, in dollari per un milione di token letti / scritti.",
             "h": ["Modello", "Indice", "Prezzo"], "c": cc,
             "f": "Artificial Analysis|https://artificialanalysis.ai|artificialanalysis.ai|, via OpenRouter (openrouter.ai/rankings), dati del " + itd(d["meta"]["as_of"]) + ". Per ogni modello conta l'impostazione migliore. Primi 15 modelli."}]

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
# Manlio 13/12/2026: va detto bene e all'inizio che è solo chi usa OpenRouter, non l'uso nel mondo. Il sito lo mostra in un riquadro sopra la spiegazione ("a").
AVV = ("Attenzione: questi sono solo i dati di chi passa da OpenRouter, un servizio usato soprattutto da programmatori e da chi vuole spendere meno. "
       "Non è l'uso dell'AI nel mondo: chi usa ChatGPT, Gemini o Claude dalla loro app qui non compare.")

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
    out = [{"k": "usati", "n": "I più usati", "b": "OpenRouter · I più usati", "a": AVV, "g": "u", "z": 1, "p": 1,
            "sp": "Quali modelli lavorano di più su OpenRouter, contando i token (i pezzetti di testo letti e scritti).",
            "h": ["Modello", "Token (miliardi)", "Quota"],
            "c": [{"n": "Ieri", "r": vista(somma(giorni[-1:]))}, {"n": "7 giorni", "r": vista(somma(giorni[-7:]))}, {"n": "30 giorni", "r": vista(somma(giorni))}],
            "f": FO}]
    a, b = somma(giorni[-7:]), somma(giorni[-14:-7]); cres = []
    for s, v in a.items():
        if s != "other" and v > b.get(s, 0): cres.append((v - b.get(s, 0), s, b.get(s, 0)))
    cres.sort(reverse=True); rr = []
    for dv, s, p in cres[:15]:
        mod, casa = nome(s); rr.append([mod, casa, dv, "+" + n_it(dv / 1e9), ("+" + n_it(100 * dv / p) + "%") if p else "nuovo"])
    if rr: out.append({"k": "crescita", "n": "Chi sale", "b": "OpenRouter · Chi sale", "a": AVV, "g": "u", "z": 1,
                       "sp": "I modelli che sono cresciuti di più negli ultimi 7 giorni rispetto ai 7 precedenti.",
                       "h": ["Modello", "Token in più (miliardi)", "Crescita"], "c": [{"n": "7 giorni", "r": rr}],
                       "f": FO + "Calcolo nostro sui dati giornalieri."})
    case = collections.Counter()
    for s, v in a.items():
        if s != "other": case[nome(s)[1]] += v
    tot = sum(a.values()) or 1
    out.append({"k": "case", "n": "Per azienda", "b": "OpenRouter · Per azienda", "a": AVV, "g": "u", "z": 1,
                "sp": "Quanta parte del lavoro va ai modelli di ogni azienda, negli ultimi 7 giorni (solo i 50 modelli più usati di ogni giorno).",
                "h": ["Azienda", "Token (miliardi)", "Quota"],
                "c": [{"n": "7 giorni", "r": [[c, "", v, n_it(v / 1e9), n_it(100 * v / tot, 1) + "%"] for c, v in case.most_common(12)]}],
                "f": FO + "Somma nostra per azienda."})
    def app(p): return [[x["app_name"], "", int(x["total_tokens"]), n_it(int(x["total_tokens"]) / 1e9), n_it(x["total_requests"] / 1e6, 1)] for x in J(p)["data"][:15]]
    out.append({"k": "app", "n": "Le app più usate", "b": "OpenRouter · Le app più usate", "a": AVV, "g": "u", "z": 1,
                "sp": "I programmi che consumano più AI passando da OpenRouter negli ultimi 30 giorni. Quasi tutti servono a scrivere codice o a far lavorare agenti.",
                "h": ["App", "Token (miliardi)", "Richieste (milioni)"],
                "c": [{"n": "Più usate", "r": app("datasets/app-rankings?sort=popular&limit=30")}, {"n": "In crescita", "r": app("datasets/app-rankings?sort=trending&limit=30")}],
                "f": FO})
    c = J("classifications/task")["data"]
    out.append({"k": "compiti", "n": "Per fare cosa", "b": "OpenRouter · Per fare cosa", "a": AVV, "g": "u", "z": 1,
                "sp": "Per quali lavori viene usata l'AI su OpenRouter, negli ultimi %d giorni. La prima cifra conta le richieste, la seconda quanto testo hanno mosso." % c["window_days"],
                "h": ["Compito", "Richieste", "Token"],
                "c": [{"n": "Tutti", "r": [[CT.get(x["display_name"], x["display_name"]), MC.get(x["macro_category"], x["macro_category"]), x["usage_share"],
                                           n_it(100 * x["usage_share"], 1) + "%", n_it(100 * x["token_share"], 1) + "%"] for x in c["classifications"][:15]]}],
                "f": FO + "Dati a campione."})
    return out

if __name__ == "__main__":
    dest = sys.argv[1]
    try: prima = json.load(open(dest, encoding="utf-8"))
    except (OSError, ValueError): prima = []
    tutto = []
    for sua, fa in ((lambda s: s.get("k") in ("eci", "hle"), epoch), (lambda s: s.get("k") == "aa", aa), (lambda s: s.get("g") == "v", arena),
                    (lambda s: s.get("g") == "q", utenti), (lambda s: s.get("g") == "u", openrouter)):
        try: tutto += fa()
        except Exception as e:   # una fonte che non risponde: restano i suoi dati di prima
            print("non riuscito (%s): %s" % (fa.__name__, str(e)[:200])); tutto += [s for s in prima if sua(s)]
    tutto.sort(key=lambda s: {"eci": 0, "aa": 1, "hle": 2}.get(s.get("k"), 9))   # i tre test in quest'ordine; il resto resta com'è
    if not tutto: raise SystemExit("nessun dato")
    with open(dest, "w", encoding="utf-8") as f: json.dump(tutto, f, ensure_ascii=False, separators=(",", ":"))
    print("scritto", dest, len(tutto), "classifiche")
