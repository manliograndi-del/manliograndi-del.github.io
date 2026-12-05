# -*- coding: utf-8 -*-
"""Registro delle notizie che corrono (dal 5/12/2026, chiesto da Manlio).

Dopo ogni controllo orario aggiunge una riga a registro.csv quando cambia la notizia segnalata
in aigregatore/ultimora.json, o quando sale il suo picco di testate. Solo aggiunte, mai cancellazioni.
Non tocca la pagina del sito. Le righe dal 23/11 al 5/12 sono ricostruite dalla cronologia git.

    python registro.py <cartella del sito>      (di solito: aigregatore)
"""
import csv, datetime as dt, json, os, sys

QUI = os.path.dirname(os.path.abspath(__file__))
REG = os.path.join(QUI, "registro.csv")
CAMPI = ["ora_roma", "evento", "picco", "testate_2h", "testate_6h", "titolo", "link", "testate"]


def roma(s):  # «AAAA-MM-GG HH:MM» UTC -> ora di Roma
    t = dt.datetime.strptime(s, "%Y-%m-%d %H:%M").replace(tzinfo=dt.timezone.utc)
    try:
        from zoneinfo import ZoneInfo
        return t.astimezone(ZoneInfo("Europe/Rome")).strftime("%Y-%m-%d %H:%M")
    except Exception:
        return (t + dt.timedelta(hours=1)).strftime("%Y-%m-%d %H:%M")


def ultima():
    if not os.path.exists(REG): return None
    righe = list(csv.DictReader(open(REG, encoding="utf-8")))
    return righe[-1] if righe else None


def riga(j, prima):
    n = (j.get("notizie") or [None])[0]
    if not n: return None
    picco = n.get("picco", max(n["n2"], n["n6"]))
    # stessa vicenda: stesso link o stesso titolo, oppure il link di prima è fra gli articoli di adesso
    stessa = prima and (prima["link"] == n["u"] or prima["titolo"] == n["t"] or prima["link"] in {a[2] for a in n.get("ar", [])})
    if stessa:
        if int(prima["picco"]) >= picco: return None
        evento = "sale"  # il picco di testate cresce
    else:
        evento = "nuova"
    testate = []
    for a in n.get("ar", []):
        if a[0] not in testate: testate.append(a[0])
    return dict(ora_roma=roma(j["ora"]), evento=evento, picco=picco, testate_2h=n["n2"], testate_6h=n["n6"],
                titolo=n["t"], link=n["u"], testate="; ".join(testate))


def aggiungi(j, prima):
    r = riga(j, prima)
    if not r: return None
    nuovo = not os.path.exists(REG)
    with open(REG, "a", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, CAMPI)
        if nuovo: w.writeheader()
        w.writerow(r)
    return r


if __name__ == "__main__":
    f = os.path.join(sys.argv[1], "ultimora.json")
    if os.path.exists(f):
        r = aggiungi(json.load(open(f, encoding="utf-8")), ultima())
        print("registro:", (r["evento"] + " " + r["titolo"][:70]) if r else "nessun cambiamento")
