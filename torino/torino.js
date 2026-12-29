/* torino.js — motore del sito «Torino» (grafica «Parole»).
   Qui non c'è grafica: solo dati, filtri, date e immagini. La pagina (pagina.html) lo carica e disegna.
   I dati stanno in dati.json, scritto da monta.py; le fonti in fonti.json, caricate solo se servono.

   USO
     <script src="torino.js"></script>
     <script> T.avvia(() => { ...qui i dati sono pronti... }) </script>

   DATI
     T.oggi              'AAAA-MM-GG' di oggi a Torino
     T.generi            9 generi: [{i, n:'Teatro e comicità', c:'Teatro'}]   (n = nome lungo, c = nome corto)
     T.voci              tutte le voci. Campi di una voce v:
        id, k ('e' evento, 'm' mostra, 'f' film), t titolo, g numero del genere 0-8 (8 = Bambini, T.BAMBINI: esce solo se si sceglie quel genere, mai in «Tutto»), s sottogenere,
        c comune, l luogo, a indirizzo, d descrizione (1-2 frasi), u link alla pagina di chi organizza, org organizzatore
        o   solo eventi: [[data, ora, esaurito?, fine?], ...] dalle date di oggi in poi; l'ora può essere '' o una parola («pomeriggio»); fine = ora in cui finisce
        fino, or, ch   solo mostre: ultimo giorno, orari a parole, giorni di chiusura
        pr prezzo a parole, gr 1 se gratis, pn come prenotare, nt nota
        tp solo concerti: 'concerto' | 'tributo' | 'djset' | 'jam'   (T.TIPI ne dà l'etichetta)
        fa ascoltatori mensili veri su Spotify (solo se il numero è conosciuto: è l'unico da mostrare), nm nome dell'artista famoso
        fo peso per mettere in ordine i concerti famosi: c'è anche per chi non ha il numero di Spotify, quindi NON va mostrato
        pu punti «da non perdere» (da 3 in su è da non perdere), mo [[chi, motivo], ...]
        dt [[titolo, testo], ...] righe in più per la scheda; chi, di, sp, forse: chi suona, di chi è la musica, una spiegazione, tipo ancora da controllare
        et  solo bambini: l'età a parole
        im  [file, larghezza, altezza, tipo, da, pagina, autore, licenza]  tipo: 'l' locandina, 'f' foto, 'u' foto del luogo, 'd' illustrazione di SettimanaBambini. Manca se non c'è immagine.

   FILTRI   f = {quando, g, s, q, torino}   tutti facoltativi
        quando: 'tutti' (da oggi in poi) | 'oggi' | 'domani' | 'weekend' | 'settimana' | 'AAAA-MM-GG' | ['AAAA-MM-GG','AAAA-MM-GG'] (dal, al)
        g: numero del genere, s: nome del sottogenere, q: testo cercato, torino: true = solo nel comune di Torino
     T.filtra(f)   -> uscite in ordine di data e ora: [{v, d, h, es}]   (d data, h ora, es esaurito)
                      un evento esce una volta per ogni sua data; una mostra una volta sola (d = null); un film una volta sola (d = primo giorno, sale = quanti cinema)
     T.perGiorno(uscite)  -> [[data, [uscite di quel giorno]], ...]   solo le uscite con una data (eventi e film)
     T.conta(f)    -> {tot, g:[n per genere], s:{'genere|sottogenere': n}}   conta le voci (non le repliche), senza guardare f.g e f.s
     T.sotto(g, f) -> [{n, q}] sottogeneri del genere g con quante voci hanno (f come sopra, facoltativo)
     T.giorni(f)   -> [{d, q}] i giorni da oggi con quanti eventi hanno (per calendari e strisce di date)
     T.trova(id)   -> la voce
     T.date(v)     -> [[data, ora, esaurito?]] di un evento; per un film i giorni in cui è in sala
     T.proiezioni(v, d) -> [{sala:{nome, comune, ind, url}, orari:[...]}] di un film nel giorno d
     T.famosi(uscite) -> uscite dei concerti di nomi famosi, dal più ascoltato;  T.top(uscite) -> «da non perdere», dal più segnalato

   IMMAGINI
     T.img(v)      -> 'img/n123.jpg' oppure null.   v.im[1] e v.im[2] sono larghezza e altezza vere del file
     T.foto()      -> true se chi guarda vuole le immagini (in partenza no: scelta di Manlio del 23/12/2026);  T.foto(true) le accende (resta salvato; avvisa con l'evento 'foto' su window)
     T.fonti()     -> promessa con l'elenco delle fonti [[nome, categoria, link, attiva?], ...]

   DATE A PAROLE
     T.giorno(d, 'lungo') 'sabato 26 dicembre' | 'corto' 'sab 26 dic' | 'sett' 'sabato' | 'num' '26' | 'mese' 'dicembre' | 'mesec' 'dic'
     T.rel(d)      -> 'Oggi' | 'Domani' | 'sabato 2 gennaio'
     T.piu(d, n)   -> la data n giorni dopo
     T.arrivo(v)   -> true se è una mostra non ancora aperta (campo dal = giorno di apertura)
     T.chiude(v)   -> 'Ultimo giorno' | 'Domani ultimo giorno' | 'Ultimi giorni' se a una mostra restano al massimo 7 giorni, contati fino all'ultimo in cui apre; altrimenti ''
     T.CHIUDE e T.ARRIVO sono due finti sottogeneri di Mostre (f.s): si ricavano dalle date, non stanno nei dati (Manlio, 29/12/2026)
     T.quando(v)   -> una riga sulle date di una voce: 'sab 26 dic, 21:00 e altre 3 date' | 'fino al 4 aprile' | 'in 12 cinema'
*/
const T = (() => {
  const T = { voci: [], generi: [], sale: [], spett: [], BAMBINI: 8 };
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const D = s => new Date(s + 'T12:00:00');
  try { T.oggi = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date()) } catch (e) { T.oggi = iso(new Date()) }
  T.piu = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d) };
  T.TIPI = { concerto: 'Concerto', tributo: 'Cover o tributo', djset: 'Dj set', jam: 'Jam session' };

  /* ---------- date a parole ---------- */
  const SETT = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  T.giorno = (s, come = 'lungo') => {
    const d = D(s), g = d.getDate(), w = SETT[d.getDay()], m = MESI[d.getMonth()];
    return come === 'corto' ? w.slice(0, 3) + ' ' + g + ' ' + m.slice(0, 3) : come === 'sett' ? w : come === 'num' ? String(g) : come === 'mese' ? m : come === 'mesec' ? m.slice(0, 3) : w + ' ' + g + ' ' + m;
  };
  T.rel = s => s === T.oggi ? 'Oggi' : s === T.piu(T.oggi, 1) ? 'Domani' : T.giorno(s);
  T.maiuscola = s => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---------- giorni di un «quando» ---------- */
  function giorniDi(q) {
    if (!q || q === 'tutti') return null;
    const o = T.oggi;
    if (q === 'oggi') return [o];
    if (q === 'domani') return [T.piu(o, 1)];
    if (q === 'settimana') return Array.from({ length: 7 }, (_, i) => T.piu(o, i));
    if (q === 'weekend') { const w = D(o).getDay(); return w === 0 ? [o] : w === 6 ? [o, T.piu(o, 1)] : [T.piu(o, 6 - w), T.piu(o, 7 - w)] }
    if (Array.isArray(q)) { const r = []; for (let d = q[0] < o ? o : q[0]; d <= q[1]; d = T.piu(d, 1)) r.push(d); return r }
    return [q];
  }
  T.giorniDi = giorniDi;

  /* ---------- ricerca ---------- */
  const piano = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  T.piano = piano;

  /* ---------- mostre che chiudono e mostre in arrivo ---------- */
  T.CHIUDE = 'Stanno per chiudere'; T.ARRIVO = 'In arrivo';
  T.arrivo = v => v.k === 'm' && !!v.dal && v.dal > T.oggi;
  T.chiude = v => {
    if (v.k !== 'm' || !v.fino || T.arrivo(v) || v.fino > T.piu(T.oggi, 20)) return '';
    let u = v.fino; while (u >= T.oggi && (v.ch || []).includes(u)) u = T.piu(u, -1);   // l'ultimo giorno in cui si entra davvero
    return u < T.oggi || u > T.piu(T.oggi, 6) ? '' : u === T.oggi ? 'Ultimo giorno' : u === T.piu(T.oggi, 1) ? 'Domani ultimo giorno' : 'Ultimi giorni';
  };
  const delSotto = (v, s) => s === T.CHIUDE ? !!T.chiude(v) : s === T.ARRIVO ? T.arrivo(v) : v.s === s;

  /* ---------- filtri ---------- */
  const apertaIl = (v, d) => (!v.dal || v.dal <= d) && (!v.fino || v.fino >= d) && !(v.ch || []).includes(d);
  function passa(v, f, parole) {
    if (f.torino && v.k !== 'f' && v.c !== 'Torino') return false;
    return parole.every(w => v._x.includes(w));
  }
  // uscite di una voce nei giorni dati (null = da oggi in poi)
  function uscite(v, gg) {
    if (v.k === 'e') { const o = gg ? v.o.filter(q => gg.includes(q[0])) : v.o; return o.map(q => ({ v, d: q[0], h: q[1], es: !!q[2] })) }
    if (v.k === 'm') return (gg ? gg.some(d => apertaIl(v, d)) : apertaIl(v, T.oggi) || v.fino >= T.oggi) ? [{ v, d: null, h: '' }] : [];
    const dd = gg ? v._d.filter(d => gg.includes(d)) : v._d;
    if (!dd.length) return [];
    const d = dd[0]; return [{ v, d, h: '', sale: new Set(T.spett.filter(s => s[1] === v.fi && s[0] === d).map(s => s[2])).size }];
  }
  const ordine = (a, b) => (a.d === null) - (b.d === null) || (a.v.k === 'f') - (b.v.k === 'f') || (a.d < b.d ? -1 : a.d > b.d ? 1 : 0) || ((a.h || '99') < (b.h || '99') ? -1 : (a.h || '99') > (b.h || '99') ? 1 : 0) || (b.v.fo || 0) - (a.v.fo || 0) || (b.v.pu || 0) - (a.v.pu || 0) || a.v.t.localeCompare(b.v.t);
  T.filtra = (f = {}) => {
    const gg = giorniDi(f.quando), p = piano(f.q).split(/\s+/).filter(Boolean), r = [];
    for (const v of T.voci) {
      if (f.g != null ? v.g !== f.g : v.g === T.BAMBINI) continue;
      if (f.s && !delSotto(v, f.s)) continue;
      if (!passa(v, f, p)) continue;
      for (const u of uscite(v, gg)) r.push(u);
    }
    r.sort(ordine);
    if (f.s === T.CHIUDE) r.sort((a, b) => a.v.fino.localeCompare(b.v.fino) || (b.v.s === 'Grandi musei') - (a.v.s === 'Grandi musei'));
    if (f.s === T.ARRIVO) r.sort((a, b) => a.v.dal.localeCompare(b.v.dal));
    return r;
  };
  T.perGiorno = l => { const m = new Map(); for (const u of l) if (u.d) { if (!m.has(u.d)) m.set(u.d, []); m.get(u.d).push(u) } return [...m].sort((a, b) => a[0] < b[0] ? -1 : 1) };
  T.conta = (f = {}) => {
    const gg = giorniDi(f.quando), p = piano(f.q).split(/\s+/).filter(Boolean), r = { tot: 0, g: T.generi.map(() => 0), s: {} };
    for (const v of T.voci) {
      if (!passa(v, f, p) || !uscite(v, gg).length) continue;
      if (v.g !== T.BAMBINI) r.tot++; r.g[v.g]++; for (const s of [v.s, v.g === 4 && T.chiude(v) && T.CHIUDE, v.g === 4 && T.arrivo(v) && T.ARRIVO]) if (s || s === v.s) { const k = v.g + '|' + s; r.s[k] = (r.s[k] || 0) + 1 }
    }
    return r;
  };
  T.sotto = (g, f = {}) => {
    const c = T.conta(f), r = [];
    for (const k in c.s) if (+k.split('|')[0] === g) r.push({ n: k.slice(k.indexOf('|') + 1), q: c.s[k] });
    const ultimo = n => /^(Genere da precisare|Altri concerti|Altre rassegne e serate)$/.test(n);
    const primo = n => n === T.CHIUDE ? 2 : n === T.ARRIVO ? 1 : 0;
    return r.sort((a, b) => primo(b.n) - primo(a.n) || ultimo(a.n) - ultimo(b.n) || b.q - a.q);
  };
  T.giorni = (f = {}) => {
    const m = new Map();
    for (const u of T.filtra({ ...f, quando: 'tutti' })) if (u.d && u.v.k === 'e') m.set(u.d, (m.get(u.d) || 0) + 1);
    return [...m].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([d, q]) => ({ d, q }));
  };
  T.trova = id => T.voci.find(v => v.id === id);
  T.date = v => v.k === 'e' ? v.o : v.k === 'f' ? v._d.map(d => [d, '']) : [];
  T.proiezioni = (v, d) => {
    const m = new Map();
    for (const s of T.spett) if (s[1] === v.fi && s[0] === d) { const a = m.get(s[2]) || []; a.push(...s[3]); m.set(s[2], a) }
    return [...m].map(([c, o]) => ({ sala: T.sale[c], orari: [...new Set(o)].sort() })).sort((a, b) => (a.sala.comune !== 'Torino') - (b.sala.comune !== 'Torino') || a.sala.nome.localeCompare(b.sala.nome));
  };
  const una = l => { const s = new Set(); return l.filter(u => !s.has(u.v.id) && s.add(u.v.id)) };
  T.una = una;   // tiene solo la prima uscita di ogni voce
  T.famosi = l => una(l.filter(u => u.v.fo)).sort((a, b) => b.v.fo - a.v.fo);
  T.top = l => una(l.filter(u => (u.v.pu || 0) >= 3)).sort((a, b) => b.v.pu - a.v.pu || (a.d || '') .localeCompare(b.d || ''));
  T.quando = v => {
    if (T.arrivo(v)) { const g = d => T.giorno(d).replace(/^\S+ /, ''); return 'dal ' + g(v.dal) + (v.fino ? ' al ' + g(v.fino) : '') }
    if (v.k === 'm') return v.fino ? 'fino al ' + T.giorno(v.fino).replace(/^\S+ /, '') : 'mostra in corso';
    if (v.k === 'f') { const n = new Set(T.spett.filter(s => s[1] === v.fi).map(s => s[2])).size; return 'in ' + n + ' cinema' }
    const o = v.o[0], n = v.o.length - 1;
    return T.giorno(o[0], 'corto') + (o[1] ? ', ' + o[1] : '') + (n ? n === 1 ? ' e un’altra data' : ' e altre ' + n + ' date' : '');
  };

  /* ---------- immagini ---------- */
  T.img = v => v.im ? v.im[0] : null;
  const CHIAVE = 'torino-foto-parole'; let foto = false; try { foto = localStorage.getItem(CHIAVE) === 'si' } catch (e) { }   // chiave nuova (Manlio, 27/12/2026): il sito parte senza immagini per tutti, anche per chi le aveva accese nella grafica di prima; poi la scelta resta salvata
  T.foto = x => { if (x === undefined) return foto; foto = !!x; try { localStorage.setItem(CHIAVE, foto ? 'si' : 'no') } catch (e) { } window.dispatchEvent(new Event('foto')); return foto };

  /* ---------- piccoli aiuti ---------- */
  T.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  T.ascolti = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',').replace(',0', '') + ' milioni' : Math.round(n / 1000) + ' mila';

  /* ---------- avvio ---------- */
  const ver = window.TV ? '?v=' + window.TV : '';
  let fonti; T.fonti = () => fonti || (fonti = fetch('fonti.json' + ver).then(r => r.json()));
  T.pronto = fetch('dati.json' + ver).then(r => { if (!r.ok) throw new Error('dati ' + r.status); return r.json() }).then(j => {
    T.fatto = j.fatto; T.meglio = j.meglio; T.generi = j.generi.map((g, i) => ({ i, ...g })); T.sale = j.sale.map(([nome, comune, ind, url]) => ({ nome, comune, ind, url }));
    T.spett = j.spett.filter(s => s[0] >= T.oggi);
    const gf = new Map(); for (const s of T.spett) { if (!gf.has(s[1])) gf.set(s[1], new Set()); gf.get(s[1]).add(s[0]) }
    T.voci = j.voci.filter(v => {
      if (v.im != null) v.im = (j.imm || [])[v.im] || undefined;
      if (v.k === 'e') { v.o = v.o.filter(q => q[0] >= T.oggi); if (!v.o.length) return false }
      if (v.k === 'm' && v.fino && v.fino < T.oggi) return false;
      if (v.k === 'f') { v._d = [...(gf.get(v.fi) || [])].sort(); if (!v._d.length) return false; v._x = piano(v.t + ' cinema film ' + [...new Set(T.spett.filter(s => s[1] === v.fi).map(s => T.sale[s[2]].nome))].join(' ')) }
      else v._x = piano([v.t, v.l, v.c, v.s, v.org, v.nm, T.generi[v.g].n, v.et, v.gr ? 'gratis' : ''].join(' '));
      return true;
    });
    return T;
  });
  T.avvia = fn => T.pronto.then(fn).catch(e => { console.error(e); document.body.insertAdjacentHTML('afterbegin', '<p style="padding:2rem;font:16px system-ui">Non riesco a caricare gli eventi. Ricarica la pagina.</p>') });
  return T;
})();
