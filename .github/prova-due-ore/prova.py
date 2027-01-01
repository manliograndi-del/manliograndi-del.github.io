# -*- coding: utf-8 -*-
"""AIgregatore · prova «ultime due ore» (chiesta da Manlio il 1/1/2027). FUORI dal sito: gira e scrive solo su questo ramo.

Ogni ora confronta due letture fatte nello stesso momento:
  base   = quello che legge già il controllo «Ultim'ora» (feed delle testate + ricerca generale di Google News)
  prova  = base + le due ricerche di Manlio su Google News, limitate alle ultime 2 ore, solo testate fidate
Raggruppa tutte e due con lo stesso metodo di ultimora.py e annota le notizie che corrono. Nessuna IA, nessun token.
  ore/AAAAMMGGHH.csv   tutti gli articoli delle due ricerche (ora UTC)
  corrono.csv          le notizie che corrono: ora, lettura (base/prova), testate in 2 ore e in 6, sul sito sì/no, titolo, link
  letture.csv          quanti articoli per ora
    python3 prova.py DATI.json     (il dati.json pubblicato in quel momento)
"""
import csv, datetime as dt, os, re, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(QUI), "ultimora"))
import ultimora as U, ricerca_google as GN

FRASI = ["ai news", "what's the latest news in ai"]


def cerca_frase(q):
    u = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": q + " when:2h", "hl": "en-US", "gl": "US", "ceid": "US:en"})
    x = urllib.request.urlopen(urllib.request.Request(u, headers=GN.UA), timeout=30).read().decode("utf-8", "replace")
    out = []
    for it, v in zip(re.findall(r"<item>.*?</item>", x, re.S), U.items(x)):
        s = re.search(r"<source[^>]*>(.*?)</source>", it, re.S)
        out.append(dict(frase=q, sito=GN.nome(GN.pulisci(s[1])) if s else "", titolo=re.sub(r"\s+-\s+[^-]+$", "", v["titolo"]),
                        link=re.sub(r"\?oc=\d+$", "", v["link"]), data=v["data"]))
    return out


def aggiungi(nome, campi, righe):
    f = os.path.join(QUI, nome); nuovo = not os.path.exists(f)
    with open(f, "a", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=campi)
        if nuovo: w.writeheader()
        w.writerows(righe)


def main(dati):
    ora = dt.datetime.now(dt.timezone.utc).replace(tzinfo=None); quando = f"{ora:%Y-%m-%d %H:%M}"
    fonti = U.leggi_csv(os.path.join(U.QUI, "fonti.csv")); nostre = {r["sito"] for r in fonti}
    with ThreadPoolExecutor(8) as ex: base = [a for r in ex.map(U.una_fonte, fonti) for a in r]
    buona = lambda r: r["data"] and GN.fidata(r["sito"], nostre)
    for r in GN.scarica():
        t = r["titolo"] if r["ed"] == "us" else re.sub(r"\b(ai|ia|Ai|Ia)\b", "", r["titolo"])
        if r["pos"] and buona(r) and U.AI.search(t): base.append({k: r[k] for k in ("sito", "titolo", "link", "data")})
    due, errori = [], ""
    for q in FRASI:
        try: due += cerca_frase(q)
        except Exception as e: errori += f"{q}: {str(e)[:60]} "
    os.makedirs(os.path.join(QUI, "ore"), exist_ok=True)
    with open(os.path.join(QUI, "ore", f"{ora:%Y%m%d%H}.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=["frase", "sito", "titolo", "link", "data"]); w.writeheader(); w.writerows(due)
    visti = {a["link"] for a in base}; extra = []
    for r in due:
        if r["link"] not in visti and buona(r): visti.add(r["link"]); extra.append({k: r[k] for k in ("sito", "titolo", "link", "data")})
    U.MAX_NOTIZIE = 30
    righe = []
    for nome, arts in (("base", base), ("prova", base + extra)):
        for g in U.cerca([dict(a) for a in arts], dati, ora):
            righe.append(dict(ora=quando, lettura=nome, n2=len(g["siti2"]), n6=len(g["siti"]), sito="sì" if g["sito"] else "no",
                              striscia="sì" if U.grossa(g) else "no", titolo=g["art"][0]["titolo"], testate=" · ".join(g["siti"]),
                              links=" ".join(a["link"] for a in g["art"])))
    aggiungi("corrono.csv", ["ora", "lettura", "n2", "n6", "sito", "striscia", "titolo", "testate", "links"], righe)
    conta = [sum(r["frase"] == q for r in due) for q in FRASI]
    aggiungi("letture.csv", ["ora", "base", "ai_news", "latest_news", "fidati_in_piu", "errori"],
             [dict(ora=quando, base=len(base), ai_news=conta[0], latest_news=conta[1], fidati_in_piu=len(extra), errori=errori.strip())])
    print(quando, "base", len(base), "frasi", conta, "fidati in più", len(extra), errori)
    for r in righe: print(r["lettura"], r["n2"], r["n6"], "sul sito" if r["sito"] == "sì" else "NON sul sito", r["titolo"][:90])


if __name__ == "__main__": main(sys.argv[1])
