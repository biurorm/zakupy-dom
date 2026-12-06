// ZAKUPY DOM: domowa lista zakupów, odhaczanie w sklepie, paragony (zdjęcie czyta Claude), raport „czego więcej niż zwykle”
// Baza: Supabase zadania-rm, tabele dom_* widoczne tylko dla domowników (setup.sql). Odczyt paragonu: funkcja serwer/paragon.
// Bez config.js albo z ?proba: tryb próbny w tej przeglądarce (paragon „czyta się” przykładowo).
const WERSJA = 'v6';
const MAX_PLIKOW = 30; // tyle zdjęć/PDF naraz; i tak każdy kawałek AI czyta osobno, po kolei

// kolejność = trasa przez Lidla (06.12.2026): od wejścia warzywa i pieczywo, lodówki, regały, chemia, mrożonki na koniec (nie rozmarzają)
const KATEGORIE = ['Warzywa i owoce', 'Pieczywo', 'Nabiał i jajka', 'Wędliny', 'Mięso i ryby', 'Suche i przetwory', 'Słodycze i przekąski',
  'Napoje', 'Alkohol', 'Chemia', 'Higiena i kosmetyki', 'Dziecko', 'Pies', 'Dom i inne', 'Mrożonki', 'Kaucja i opłaty'];
// kolor działu: ten sam na liście, w sklepie i w raporcie, żeby w sklepie od razu widać, który regał
const KOLORY = { 'Warzywa i owoce': '#16a34a', 'Pieczywo': '#d97706', 'Nabiał i jajka': '#3b82f6', 'Mięso i ryby': '#dc2626', 'Wędliny': '#be185d',
  'Suche i przetwory': '#a16207', 'Mrożonki': '#06b6d4', 'Słodycze i przekąski': '#a855f7', 'Napoje': '#0d9488', 'Alkohol': '#7f1d1d', 'Chemia': '#4f46e5',
  'Higiena i kosmetyki': '#ec4899', 'Dziecko': '#84cc16', 'Pies': '#78350f', 'Dom i inne': '#64748b', 'Kaucja i opłaty': '#94a3b8' };
const ZAPAS = ['#0369a1', '#9333ea', '#15803d', '#b91c1c', '#c026d3', '#0f766e'];
function kolor(k) { if (KOLORY[k]) return KOLORY[k]; let h = 0; for (const c of String(k)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return ZAPAS[h % ZAPAS.length]; }
const kc = (k) => `style="--kc:${kolor(k)}"`;
const JEDNOSTKI = ['szt.', 'opak.', 'kg', 'l', 'zgrz.'];
const SKLEPY = ['Biedronka', 'Lidl', 'Kaufland', 'Auchan', 'Dino', 'Rossmann', 'Żabka'];
const MIES = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
const MIES_D = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const DNI_HISTORII = 400; // tyle dni paragonów wczytujemy do raportu i podpowiedzi

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isoDzien = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const dzis = () => isoDzien(new Date());
const dataPL = (iso) => { if (!iso) return ''; const [y, m, d] = iso.slice(0, 10).split('-'); return `${d}.${m}.${y}`; };
const bezOgonkow = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/\s+/g, ' ').trim();
const ileTxt = (n) => String(Math.round(Number(n) * 1000) / 1000).replace('.', ',');
const zl = (n) => Number(n || 0).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' zł';
const zl0 = (n) => Math.round(Number(n || 0)).toLocaleString('pl-PL') + ' zł';
const liczba = (t) => { const n = Number(String(t ?? '').replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
const grosze = (n) => Math.round(Number(n || 0) * 100) / 100;
const mies = (iso) => String(iso).slice(0, 7);
const przesunMies = (mk, o) => { const [y, m] = mk.split('-').map(Number); const d = new Date(y, m - 1 + o, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
const nazwaMies = (mk) => { const [y, m] = mk.split('-').map(Number); return MIES[m - 1] + ' ' + y; };
const dniWMies = (mk) => { const [y, m] = mk.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const dniMiedzy = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 86400000);
const mediana = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), i = Math.floor(s.length / 2); return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };
const proc = (a, b) => b > 0 ? Math.round((a - b) / b * 100) : null;
const roznica = (d) => `<span class="${d > 0 ? 'plus' : 'minus'}">${d > 0 ? '+' : '−'}${zl0(Math.abs(d))}</span>`;

function toast(t, ms = 2600) {
  const el = $('#toast'); el.textContent = t; el.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, ms);
}
function czekaj(txt) { $('#czekaj').hidden = !txt; if (txt) $('#czekaj-txt').textContent = txt; }

// ===================== MAGAZYN DANYCH =====================
function magazynSupabase(cfg) {
  const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
  });
  const blad = (e) => { if (e) throw new Error(e.message || String(e)); };
  let user = null;
  async function sprawdzDom() {
    const { data, error } = await sb.rpc('w_domu'); blad(error);
    if (data !== true) throw new Error('To konto nie ma dostępu do zakupów domowych. Domownik dodaje je w ⚙.');
  }
  // Supabase oddaje najwyżej 1000 wierszy na raz, więc pozycje paragonów czytamy stronami
  async function wszystko(q) {
    const out = [];
    for (let od = 0; od < 50000; od += 1000) {
      const { data, error } = await q().range(od, od + 999); blad(error);
      out.push(...data); if (data.length < 1000) break;
    }
    return out;
  }
  const odDnia = () => isoDzien(new Date(Date.now() - DNI_HISTORII * 86400000));
  const M = {
    demo: false,
    async init() { const { data } = await sb.auth.getSession(); user = data.session?.user || null; if (!user) return null; await sprawdzDom(); return { user }; },
    async zaloguj(email, haslo) {
      const { data, error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: haslo });
      if (error) throw new Error(/invalid/i.test(error.message) ? 'Zły e-mail albo hasło' : error.message);
      user = data.user; await sprawdzDom(); return { user };
    },
    async wyloguj() { await sb.auth.signOut(); },
    async czlonkowie() { const { data, error } = await sb.from('dom_czlonkowie').select('*').order('dodano'); blad(error); return data; },
    async dodajCzlonka(email, imie, tylkoDom) { const { error } = await sb.rpc('dom_dodaj_czlonka', { p_email: email, p_imie: imie, p_tylko_dom: tylkoDom }); blad(error); },
    async produkty() { const { data, error } = await sb.from('dom_produkty').select('*').order('nazwa'); blad(error); return data; },
    async dodaj(p) { const { data, error } = await sb.from('dom_produkty').insert(p).select().single(); blad(error); return data; },
    async zmien(id, zm) { const { error } = await sb.from('dom_produkty').update(zm).eq('id', id); blad(error); },
    async usun(id) { const { error } = await sb.from('dom_produkty').delete().eq('id', id); blad(error); },
    async zakoncz() { const { error } = await sb.rpc('dom_zakoncz'); blad(error); },
    async paragony() { return wszystko(() => sb.from('dom_paragony').select('*').gte('kiedy', odDnia()).order('kiedy', { ascending: false }).order('utworzono', { ascending: false })); },
    async pozycje() { return wszystko(() => sb.from('dom_pozycje').select('*').gte('kiedy', odDnia()).order('kiedy').order('id')); },
    async zapiszParagon(p) { const { data, error } = await sb.rpc('dom_zapisz_paragon', { p }); blad(error); return data; },
    // okazje z gazetek wysyła /zakupy z terminala; bez tabeli (setup-okazje.sql) po prostu ich nie ma
    async okazje() { const { data, error } = await sb.from('dom_okazje').select('*').or('do_dnia.is.null,do_dnia.gte.' + dzis()); return error ? [] : data; },
    async usunParagon(id) { const { error } = await sb.from('dom_paragony').delete().eq('id', id); blad(error); },
    async odczytaj(pliki, produkty, kontekst) {
      const { data: s } = await sb.auth.getSession();
      const r = await fetch(cfg.supabaseUrl + '/functions/v1/paragon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: cfg.supabaseKey, Authorization: 'Bearer ' + (s.session?.access_token || '') },
        // stara wersja funkcji zna tylko „obrazy”: wysyłamy oba pola, nowa bierze „pliki”
        body: JSON.stringify({ pliki, obrazy: pliki.filter(p => p.typ === 'obraz').map(p => p.data), produkty, kontekst })
      });
      let d = null; try { d = await r.json(); } catch (e) {}
      if (r.status === 404) throw new Error('Funkcja „paragon” nie jest jeszcze wdrożona w Supabase.');
      // stara funkcja (do v3) nie zna PDF i odpowiada „Brak zdjęcia”
      if (d?.blad === 'Brak zdjęcia' && pliki.some(p => p.typ === 'pdf')) throw new Error('Na serwerze jest stara funkcja „paragon”, która nie czyta PDF. Wklej nową wersję w Supabase (Edge Functions › paragon › Code › Deploy).');
      if (!r.ok || !d || d.blad) throw new Error(d?.blad || d?.message || ('błąd serwera ' + r.status));
      return d;
    },
    nasluchuj(fn) {
      let t; const odpal = () => { clearTimeout(t); t = setTimeout(fn, 400); };
      sb.channel('dom-zakupy')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'dom_produkty' }, odpal)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'dom_paragony' }, odpal)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'dom_okazje' }, odpal)
        .subscribe();
    }
  };
  return M;
}

function magazynProbny() {
  const czytaj = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const pisz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const id = () => 'x' + Date.now() + Math.random().toString(36).slice(2, 7);
  const user = { id: 'ja', email: 'tryb próbny' };
  // przykładowe dane: stałe produkty i paragony z 4 miesięcy, żeby raport miał z czym porównać
  const START = [['Mleko', 'Nabiał i jajka', 'szt.', 2.89], ['Chleb', 'Pieczywo', 'szt.', 4.99], ['Jajka', 'Nabiał i jajka', 'opak.', 12.99], ['Masło', 'Nabiał i jajka', 'szt.', 7.49],
    ['Banany', 'Warzywa i owoce', 'kg', 5.99], ['Pomidory', 'Warzywa i owoce', 'kg', 9.99], ['Ser żółty', 'Nabiał i jajka', 'szt.', 6.99], ['Szynka', 'Wędliny', 'szt.', 8.99],
    ['Papier toaletowy', 'Higiena i kosmetyki', 'opak.', 17.99], ['Kapsułki do zmywarki', 'Chemia', 'opak.', 39.99], ['Karma dla psa', 'Pies', 'szt.', 54.99],
    ['Woda', 'Napoje', 'zgrz.', 11.94], ['Czekolada', 'Słodycze i przekąski', 'szt.', 4.49], ['Makaron', 'Suche i przetwory', 'opak.', 4.79]];
  if (!czytaj('zd-proba-produkty', null)) {
    const prod = START.map(([n, k, j], i) => ({ id: 'p' + i, nazwa: n, kategoria: k, jednostka: j, staly: true, ile_domyslnie: 1, trzeba: false, ile: 1, kupione: false, uwagi: '', aliasy: [] }));
    const par = [], poz = []; let ziarno = 7; const los = () => (ziarno = (ziarno * 16807) % 2147483647) / 2147483647;
    for (let back = 3; back >= 0; back--) {
      const mk = przesunMies(mies(dzis()), -back), ost = back === 0 ? Number(dzis().slice(8, 10)) : dniWMies(mk);
      for (let dzien = 2; dzien <= ost; dzien += 4 + Math.floor(los() * 3)) {
        const kiedy = mk + '-' + String(dzien).padStart(2, '0'), pid = id() + dzien, sklep = SKLEPY[Math.floor(los() * 3)];
        let suma = 0;
        START.forEach(([n, k, j, c], i) => {
          if (los() > (i < 4 ? 0.75 : 0.35)) return;
          let il = j === 'kg' ? Math.round((0.5 + los()) * 1000) / 1000 : 1 + Math.floor(los() * (back === 0 && k.startsWith('Słod') ? 4 : 2));
          const cena = back === 0 && n === 'Masło' ? 8.99 : c, w = grosze(il * cena); suma += w;
          poz.push({ id: id() + i, paragon_id: pid, kiedy, sklep, nazwa: n, nazwa_paragon: n.toUpperCase(), produkt_id: 'p' + i, kategoria: k, ilosc: il, jednostka: j === 'kg' ? 'kg' : 'szt.', cena, wartosc: w, rabat: 0 });
        });
        par.push({ id: pid, kiedy, sklep, suma: grosze(suma), rabaty: 0, zrodlo: 'ai', uwagi: '', utworzono: kiedy + 'T12:00:00Z' });
      }
    }
    pisz('zd-proba-produkty', prod); pisz('zd-proba-paragony', par); pisz('zd-proba-pozycje', poz);
  }
  const P = () => czytaj('zd-proba-produkty', []), PAR = () => czytaj('zd-proba-paragony', []), POZ = () => czytaj('zd-proba-pozycje', []);
  return {
    demo: true,
    async init() { return { user }; }, async zaloguj() { return { user }; }, async wyloguj() {},
    async czlonkowie() { return [{ user_id: 'ja', imie: 'Rafał (próba)' }]; },
    async dodajCzlonka() { throw new Error('W trybie próbnym nie dodajemy domowników'); },
    async produkty() { return P().sort((a, b) => a.nazwa.localeCompare(b.nazwa, 'pl')); },
    async dodaj(p) { const n = { staly: true, ile_domyslnie: 1, trzeba: false, ile: 1, kupione: false, uwagi: '', kategoria: 'Dom i inne', jednostka: 'szt.', aliasy: [], ...p, id: id() }; pisz('zd-proba-produkty', [...P(), n]); return n; },
    async zmien(pid, zm) { pisz('zd-proba-produkty', P().map(p => p.id === pid ? { ...p, ...zm } : p)); },
    async usun(pid) { pisz('zd-proba-produkty', P().filter(p => p.id !== pid)); },
    async zakoncz() {
      if (!P().some(p => p.trzeba && p.kupione)) throw new Error('Nic nie jest odhaczone jako kupione');
      pisz('zd-proba-produkty', P().filter(p => !(p.trzeba && p.kupione && !p.staly)).map(p => p.trzeba && p.kupione ? { ...p, trzeba: false, kupione: false, ile: p.ile_domyslnie } : p));
    },
    async paragony() { return PAR().sort((a, b) => b.kiedy.localeCompare(a.kiedy) || b.utworzono.localeCompare(a.utworzono)); },
    async pozycje() { return POZ(); },
    async zapiszParagon(p) {
      let prod = P(), par = PAR(), poz = POZ();
      const pid = p.id || id(), kiedy = p.kiedy || dzis(), sklep = p.sklep || '';
      if (p.id) { par = par.filter(x => x.id !== p.id); poz = poz.filter(x => x.paragon_id !== p.id); }
      p.pozycje.forEach((x, i) => {
        let prodId = x.produkt_id || null;
        if (!prodId && x.nowy_produkt) { const n = { id: id() + i, nazwa: x.nazwa, kategoria: x.kategoria, jednostka: x.jednostka || 'szt.', staly: x.staly !== false, ile_domyslnie: 1, trzeba: false, ile: 1, kupione: false, uwagi: '', aliasy: [] }; prod.push(n); prodId = n.id; }
        const al = String(x.nazwa_paragon || '').toUpperCase();
        if (prodId && al) prod = prod.map(q => q.id === prodId && !(q.aliasy || []).includes(al) ? { ...q, aliasy: [...(q.aliasy || []), al] } : q);
        poz.push({ id: id() + 'z' + i, paragon_id: pid, kiedy, sklep, nazwa: x.nazwa, nazwa_paragon: x.nazwa_paragon || '', produkt_id: prodId, kategoria: x.kategoria, ilosc: x.ilosc, jednostka: x.jednostka, cena: x.cena, wartosc: x.wartosc, rabat: x.rabat || 0 });
      });
      par.push({ id: pid, kiedy, sklep, suma: p.suma, rabaty: grosze(p.pozycje.reduce((s, x) => s + (x.rabat || 0), 0)), zrodlo: p.zrodlo === 'ai' ? 'ai' : 'recznie', uwagi: p.uwagi || '', utworzono: new Date().toISOString() });
      pisz('zd-proba-produkty', prod); pisz('zd-proba-paragony', par); pisz('zd-proba-pozycje', poz);
      return pid;
    },
    async okazje() {
      const za = (n) => isoDzien(new Date(Date.now() + n * 86400000));
      return [{ id: 'o1', sklep: 'Lidl', produkt_id: 'p3', nazwa: 'Masło Pilos 200 g', cena: 5.99, cena_jedn: '29,95 zł/kg', mechanika: '', warunek: 'z Lidl Plus', zwykle: 7.49, od_dnia: dzis(), do_dnia: za(5) },
        { id: 'o2', sklep: 'Biedronka', produkt_id: 'p9', nazwa: 'Kapsułki Finish 50 szt.', cena: 39.99, cena_jedn: '0,53 zł/szt.', mechanika: '2+1', warunek: '', zwykle: 39.99, od_dnia: dzis(), do_dnia: za(2) },
        { id: 'o3', sklep: 'Aldi', produkt_id: null, nazwa: 'Kawa ziarnista 1 kg', cena: 39.99, cena_jedn: '39,99 zł/kg', mechanika: '1+1', warunek: '', zwykle: null, od_dnia: dzis(), do_dnia: za(5) }];
    },
    async usunParagon(pid) { pisz('zd-proba-paragony', PAR().filter(x => x.id !== pid)); pisz('zd-proba-pozycje', POZ().filter(x => x.paragon_id !== pid)); },
    async odczytaj(pliki, produkty, kontekst) {
      await new Promise(r => setTimeout(r, 1200));
      // dalszy kawałek: pierwsza linia to zakładka z poprzedniego (aplikacja ma ją pominąć), na końcu SUMA
      if (kontekst) return { sklep: '', data: '', suma: 62.57, uwagi: '', pozycje: [
        { nazwa: 'Woda niegazowana 1,5 l', nazwa_paragon: 'WODA NGAZ 1,5L', produkt: 'Woda', kategoria: 'Napoje', ilosc: 2, jednostka: 'szt.', cena: 1.99, wartosc: 3.98, rabat: 0, niepewne: false },
        { nazwa: 'Chleb żytni', nazwa_paragon: 'CHLEB ZYTNI 500G', produkt: '', kategoria: 'Pieczywo', ilosc: 1, jednostka: 'szt.', cena: 5.49, wartosc: 5.49, rabat: 0, niepewne: false },
        { nazwa: 'Ser żółty plastry', nazwa_paragon: 'SER GOUDA PLAST 150G', produkt: '', kategoria: 'Nabiał i jajka', ilosc: 1, jednostka: 'szt.', cena: 9.47, wartosc: 9.47, rabat: 0, niepewne: false }] };
      return { sklep: 'Biedronka', data: dzis(), suma: 47.61, uwagi: '', pozycje: [
        { nazwa: 'Mleko 3,2% 1 l', nazwa_paragon: 'MLEKO UHT 3,2% 1L', produkt: 'Mleko', kategoria: 'Nabiał i jajka', ilosc: 2, jednostka: 'szt.', cena: 2.89, wartosc: 5.78, rabat: 0, niepewne: false },
        { nazwa: 'Masło extra', nazwa_paragon: 'MASLO EXTRA 200G', produkt: 'Masło', kategoria: 'Nabiał i jajka', ilosc: 1, jednostka: 'szt.', cena: 8.99, wartosc: 7.49, rabat: 1.5, niepewne: false },
        { nazwa: 'Banany', nazwa_paragon: 'BANANY LUZ', produkt: 'Banany', kategoria: 'Warzywa i owoce', ilosc: 1.234, jednostka: 'kg', cena: 5.99, wartosc: 7.39, rabat: 0, niepewne: false },
        { nazwa: 'Chipsy paprykowe', nazwa_paragon: 'CHIPSY PAPRYK 140G', produkt: '', kategoria: 'Słodycze i przekąski', ilosc: 2, jednostka: 'szt.', cena: 6.49, wartosc: 12.98, rabat: 0, niepewne: true },
        { nazwa: 'Płyn do naczyń', nazwa_paragon: 'PLYN NACZ CYTR 1L', produkt: '', kategoria: 'Chemia', ilosc: 1, jednostka: 'szt.', cena: 8.99, wartosc: 8.99, rabat: 0, niepewne: false },
        { nazwa: 'Kaucja butelka', nazwa_paragon: 'KAUCJA BUT PLAST', produkt: '', kategoria: 'Kaucja i opłaty', ilosc: 2, jednostka: 'szt.', cena: 0.5, wartosc: 1.0, rabat: 0, niepewne: false },
        { nazwa: 'Woda niegazowana 1,5 l', nazwa_paragon: 'WODA NGAZ 1,5L', produkt: 'Woda', kategoria: 'Napoje', ilosc: 2, jednostka: 'szt.', cena: 1.99, wartosc: 3.98, rabat: 0, niepewne: false }] };
    },
    nasluchuj() {}
  };
}

const cfg = window.RM_CONFIG || {};
const DB = (cfg.supabaseUrl && !/[?&]proba/.test(location.search)) ? magazynSupabase(cfg) : magazynProbny();

// ===================== STAN =====================
const S = { user: null, produkty: [], paragony: [], pozycje: [], okazje: [], czlonkowie: [], nowy: { staly: true, kategoria: 'Nabiał i jajka' }, raportMies: mies(dzis()), edycja: null };
const doKupienia = () => S.produkty.filter(p => p.trzeba);
const produkt = (id) => S.produkty.find(p => p.id === id);
const klucz = (x) => x.produkt_id && produkt(x.produkt_id) ? 'p:' + x.produkt_id : 'n:' + bezOgonkow(x.nazwa);
const nazwaKlucza = (k, x) => k.startsWith('p:') ? produkt(k.slice(2))?.nazwa || x.nazwa : x.nazwa;
function wszystkieKategorie() {
  const ext = [...new Set(S.produkty.map(p => p.kategoria))].filter(k => k && !KATEGORIE.includes(k)).sort((a, b) => a.localeCompare(b, 'pl'));
  return [...KATEGORIE, ...ext];
}

// ===================== START =====================
async function start() {
  $$('[data-wersja]').forEach(el => el.textContent = WERSJA);
  if (DB.demo) { const b = $('#banner'); b.hidden = false; b.textContent = 'Tryb próbny: przykładowe dane, zostają tylko w tej przeglądarce. Zdjęcie paragonu daje przykładowy odczyt.'; }
  try { const s = await DB.init(); if (s) await poZalogowaniu(s); else pokazLogowanie(); }
  catch (e) { pokazLogowanie(); $('#log-blad').textContent = e.message; }
}
function pokazLogowanie() {
  $$('.screen').forEach(el => el.hidden = true); $('#tabs').hidden = true; $('#btn-wyloguj').hidden = true; $('#btn-ustawienia').hidden = true;
  $('#ekran-logowanie').hidden = false;
}
$('#form-logowanie').addEventListener('submit', async (e) => {
  e.preventDefault(); $('#log-blad').textContent = '';
  try { await poZalogowaniu(await DB.zaloguj($('#log-email').value, $('#log-haslo').value)); }
  catch (err) { $('#log-blad').textContent = err.message; }
});
$('#btn-wyloguj').addEventListener('click', async () => { await DB.wyloguj(); location.reload(); });

async function poZalogowaniu({ user }) {
  S.user = user;
  $('#ekran-logowanie').hidden = true; $('#tabs').hidden = false; $('#btn-wyloguj').hidden = false; $('#btn-ustawienia').hidden = false;
  await odswiez();
  pokazZakladke(S.produkty.some(p => p.trzeba && p.kupione) ? 'sklep' : 'lista');
  DB.nasluchuj(() => odswiez());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) odswiez(); });
}
async function odswiez() {
  try {
    const [produkty, paragony, pozycje, okazje] = await Promise.all([DB.produkty(), DB.paragony(), DB.pozycje(), DB.okazje()]);
    Object.assign(S, { produkty, paragony, pozycje, okazje });
    rysuj();
  } catch (e) { toast('Nie udało się wczytać: ' + e.message, 5000); }
}
function rysuj() {
  const n = doKupienia().length;
  $('#tab-ile').textContent = n ? n : '';
  if (!$('#arkusz').hidden) return; // nie przerywamy edycji w arkuszu
  ({ lista: rysujListe, sklep: rysujSklep, paragony: rysujParagony, raport: rysujRaport })[zakladka]();
}
async function zmien(p, zm) {
  Object.assign(p, zm); rysuj();
  try { await DB.zmien(p.id, zm); } catch (e) { toast('Nie zapisało się: ' + e.message, 5000); await odswiez(); }
}

let zakladka = 'lista';
function pokazZakladke(t) {
  zakladka = t;
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  $$('.screen').forEach(el => el.hidden = true);
  $('#ekran-' + t).hidden = false;
  rysuj(); window.scrollTo(0, 0);
}
$('#tabs').addEventListener('click', (e) => { const b = e.target.closest('button[data-tab]'); if (b) pokazZakladke(b.dataset.tab); });

// ===================== PODPOWIEDZI Z PARAGONÓW =====================
// produkt kupowany regularnie (min. 3 różne dni), od ostatniego zakupu minęło tyle, co zwykle między zakupami
function pewnieSieKonczy() {
  const dni = {};
  S.pozycje.forEach(x => { if (x.produkt_id && produkt(x.produkt_id)) (dni[x.produkt_id] ||= new Set()).add(x.kiedy); });
  const wynik = [];
  for (const [pid, set] of Object.entries(dni)) {
    const p = produkt(pid); if (!p || p.trzeba) continue;
    const d = [...set].sort(); if (d.length < 3) continue;
    const odstep = mediana(d.slice(1).map((x, i) => dniMiedzy(d[i], x)));
    const minelo = dniMiedzy(d[d.length - 1], dzis());
    // dużo dłużej niż 3 zwykłe odstępy = przestaliście to kupować, nie podpowiadamy
    if (odstep >= 1 && minelo >= odstep * 0.9 && minelo <= odstep * 3 + 7) wynik.push({ p, odstep, minelo });
  }
  return wynik.sort((a, b) => b.minelo / b.odstep - a.minelo / a.odstep).slice(0, 10);
}

// ===================== OKAZJE Z GAZETEK (/zakupy) =====================
const DNI_KR = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'sob'];
const doKiedy = (o) => o.do_dnia ? (o.do_dnia === dzis() ? 'tylko dziś' : 'do ' + DNI_KR[new Date(o.do_dnia + 'T12:00').getDay()] + ' ' + dataPL(o.do_dnia).slice(0, 5)) : '';
const okazjeProduktu = (pid) => S.okazje.filter(o => o.produkt_id === pid);
const okazjaTxt = (o) => `${esc(o.sklep)} ${o.cena != null ? zl(o.cena) : ''}${o.mechanika ? ' (' + esc(o.mechanika) + ')' : ''}`;
const taniej = (o) => o.cena != null && o.zwykle > 0 && o.cena < o.zwykle ? ` · <b class="minus">${Math.round((1 - o.cena / o.zwykle) * 100)}% taniej niż u Was zwykle</b>` : '';
function okazjeHTML() {
  if (!S.okazje.length) return '';
  const moje = S.okazje.filter(o => o.produkt_id && produkt(o.produkt_id)), inne = S.okazje.filter(o => !o.produkt_id || !produkt(o.produkt_id));
  const wiersz = (o) => { const p = produkt(o.produkt_id); return `<li><span><b>${p ? esc(p.nazwa) : esc(o.nazwa)}</b> · ${okazjaTxt(o)}${taniej(o)}<span class="small muted" style="display:block">${p ? esc(o.nazwa) + ' · ' : ''}${[o.cena_jedn, o.warunek, doKiedy(o)].filter(Boolean).map(esc).join(' · ')}</span></span>${p ? (p.trzeba ? '<span class="small muted">na liście ✓</span>' : `<button class="chip chip-mala" data-podp="${p.id}">＋ lista</button>`) : ''}</li>`; };
  return `<div class="info okazje"><b>🏷️ Okazje z gazetek na to, co kupujecie</b>
    ${moje.length ? `<ul class="lista-poz">${moje.map(wiersz).join('')}</ul>` : '<div class="small muted">W tym tygodniu nic z Waszej listy nie jest w promocji.</div>'}
    ${inne.length ? `<details><summary class="small">Inne okazje warte uwagi (${inne.length})</summary><ul class="lista-poz">${inne.map(wiersz).join('')}</ul></details>` : ''}</div>`;
}

// ===================== LISTA =====================
function rysujListe() {
  const podp = pewnieSieKonczy();
  $('#podpowiedzi').innerHTML = okazjeHTML() + (podp.length ? `<div class="info podp"><b>💡 Z paragonów: pewnie się kończy</b>
    <div class="small muted">Kupujecie to zwykle co kilka dni, a od ostatniego razu minęło już tyle. Kliknij, żeby dopisać do listy.</div>
    <div class="chips">${podp.map(x => `<button class="chip chip-mala" data-podp="${x.p.id}">＋ ${esc(x.p.nazwa)} <small>co ~${Math.round(x.odstep)} dni, było ${x.minelo} dni temu</small></button>`).join('')}</div></div>` : '');

  const N = S.nowy;
  $('#d-opcje').innerHTML = `<button type="button" class="chip${N.staly ? ' on' : ''}" data-staly="1">📌 Na stałe</button>
    <button type="button" class="chip${!N.staly ? ' on' : ''}" data-staly="0">Tylko tym razem</button><span class="chips-sep"></span>
    ${wszystkieKategorie().filter(k => k !== 'Kaucja i opłaty').map(k => `<button type="button" class="chip chip-mala chip-kat${N.kategoria === k ? ' on' : ''}" ${kc(k)} data-kat="${esc(k)}">${esc(k)}</button>`).join('')}`;
  $('#d-podpowiedz').innerHTML = S.produkty.map(p => `<option value="${esc(p.nazwa)}">`).join('');

  const grupy = wszystkieKategorie().map(k => [k, S.produkty.filter(p => p.kategoria === k)]).filter(([, l]) => l.length);
  $('#lista').innerHTML = grupy.length ? grupy.map(([k, l]) => `<div class="sekcja-tytul kat" ${kc(k)}>${esc(k)} <span class="muted">${l.filter(p => p.trzeba).length ? '· ' + l.filter(p => p.trzeba).length + ' do kupienia' : ''}</span></div>
    ${l.map(p => `<div class="poz kat-pasek${p.trzeba ? ' trzeba' : ''}" ${kc(k)}>
      <button class="ptaszek" data-tog="${p.id}" aria-label="${p.trzeba ? 'Nie trzeba' : 'Trzeba kupić'}">${p.trzeba ? '✓' : ''}</button>
      <button class="poz-nazwa" data-tog="${p.id}">${esc(p.nazwa)}${p.staly ? '' : ' <span class="znaczek">tylko tym razem</span>'}${okazjeProduktu(p.id).map(o => ` <span class="znaczek promo">🏷️ ${okazjaTxt(o)}</span>`).join('')}${p.uwagi ? `<span class="poz-uwagi">${esc(p.uwagi)}</span>` : ''}</button>
      <div class="licznik"><button data-minus="${p.id}" aria-label="Mniej">−</button><span>${ileTxt(p.ile)}<small> ${esc(p.jednostka)}</small></span><button data-plus="${p.id}" aria-label="Więcej">+</button></div>
      <button class="kropki" data-edytuj="${p.id}" aria-label="Zmień albo usuń">⋯</button>
    </div>`).join('')}`).join('')
    : '<div class="pusto">Lista jest pusta. Dopisz produkty polem powyżej albo dodaj paragon: produkty z paragonu jednym kliknięciem trafią na stałą listę.</div>';
  const n = doKupienia().length;
  $('#pasek-info').innerHTML = n ? `Do kupienia: <b>${n}</b> · <button class="link" data-akcja="wyczysc">odznacz wszystko</button>` : 'Zaznacz, czego brakuje';
  $('[data-akcja="do-sklepu"]').disabled = !n;
}
$('#podpowiedzi').addEventListener('click', (e) => { const b = e.target.closest('[data-podp]'); if (b) { const p = produkt(b.dataset.podp); if (p) { zmien(p, { trzeba: true }); toast(`„${p.nazwa}” na liście`); } } });
$('#d-opcje').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.staly) S.nowy.staly = b.dataset.staly === '1';
  if (b.dataset.kat) S.nowy.kategoria = b.dataset.kat;
  rysujListe();
});
$('#f-dodaj').addEventListener('submit', async (e) => {
  e.preventDefault();
  const nazwa = $('#d-nazwa').value.trim().replace(/\s+/g, ' ');
  if (!nazwa) { $('#d-nazwa').focus(); return; }
  $('#d-nazwa').value = '';
  const jest = S.produkty.find(p => bezOgonkow(p.nazwa) === bezOgonkow(nazwa));
  if (jest) { if (!jest.trzeba) await zmien(jest, { trzeba: true }); toast(`„${jest.nazwa}” już jest na liście, zaznaczone`); return; }
  try {
    const p = await DB.dodaj({ nazwa: (nazwa[0].toUpperCase() + nazwa.slice(1)).slice(0, 80), kategoria: S.nowy.kategoria, staly: S.nowy.staly, trzeba: true, ile: 1, ile_domyslnie: 1 });
    S.produkty.push(p); S.produkty.sort((a, b) => a.nazwa.localeCompare(b.nazwa, 'pl')); rysuj();
    toast(S.nowy.staly ? 'Dodane na stałe i zaznaczone' : 'Dodane tylko na te zakupy');
  } catch (err) { toast('Nie zapisało się: ' + err.message, 5000); }
  $('#d-nazwa').focus();
});
$('#lista').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const p = produkt(b.dataset.tog || b.dataset.plus || b.dataset.minus || b.dataset.edytuj); if (!p) return;
  if (b.dataset.tog) zmien(p, p.trzeba ? { trzeba: false, kupione: false } : { trzeba: true });
  if (b.dataset.plus) zmien(p, p.trzeba ? { ile: Number(p.ile) + 1 } : { trzeba: true });
  if (b.dataset.minus && p.trzeba) zmien(p, Number(p.ile) > 1 ? { ile: Number(p.ile) - 1 } : { trzeba: false, kupione: false, ile: p.ile_domyslnie });
  if (b.dataset.edytuj) otworzProdukt(p);
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-akcja]'); if (!b) return;
  const a = b.dataset.akcja;
  if (a === 'do-sklepu') pokazZakladke('sklep');
  if (a === 'wyczysc') { const l = doKupienia(); l.forEach(p => Object.assign(p, { trzeba: false, kupione: false, ile: p.ile_domyslnie })); rysuj(); for (const p of l) { try { await DB.zmien(p.id, { trzeba: false, kupione: false, ile: p.ile_domyslnie }); } catch (er) {} } }
  if (a === 'zakoncz') zakonczZakupy();
  if (a === 'recznie') otworzPrzeglad({ kiedy: dzis(), sklep: '', suma: '', zrodlo: 'recznie', uwagi: '', pozycje: [nowaPozycja()] });
  if (a === 'paragon-po') { pokazZakladke('paragony'); $('#f-zdjecia').click(); }
});

// ===================== KARTA PRODUKTU =====================
function otworzArkusz(nr, html, szeroki) {
  $('#ark-nr').textContent = nr; $('#ark-tresc').innerHTML = html;
  $('#arkusz').classList.toggle('ark-szeroki', !!szeroki);
  $('#tlo').hidden = false; $('#arkusz').hidden = false; $('#arkusz').scrollTop = 0;
}
function zamknijArkusz() { $('#tlo').hidden = true; $('#arkusz').hidden = true; S.edycja = null; rysuj(); }
$('#ark-zamknij').addEventListener('click', () => {
  const ed = S.edycja;
  if (ed && ed.zrodlo === 'ai' && !ed.id && ed.pozycje.length) { zachowajPola(ed); zapiszSzkic(ed); zamknijArkusz(); toast('Paragon został jako szkic: dokończysz go w zakładce Paragony', 4000); return; }
  if (ed && !confirm('Zamknąć bez zapisu paragonu?')) return; zamknijArkusz();
});
function zachowajPola(ed) { if (!$('#p-sklep')) return; ed.sklep = $('#p-sklep').value; ed.kiedy = $('#p-kiedy').value; ed.suma = $('#p-suma').value === '' ? '' : liczba($('#p-suma').value); }
$('#tlo').addEventListener('click', () => { if (S.edycja) return; zamknijArkusz(); });

function otworzProdukt(p) {
  const hist = S.pozycje.filter(x => x.produkt_id === p.id).slice(-8).reverse();
  otworzArkusz('Produkt', `<div class="ark-nazwa">${esc(p.nazwa)}</div>
    <label>Nazwa <input type="text" id="e-nazwa" maxlength="80" value="${esc(p.nazwa)}"></label>
    <div class="grid2">
      <label>Kategoria <select id="e-kat">${wszystkieKategorie().map(k => `<option${k === p.kategoria ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select></label>
      <label>Jednostka <select id="e-jedn">${[...new Set([...JEDNOSTKI, p.jednostka])].map(j => `<option${j === p.jednostka ? ' selected' : ''}>${esc(j)}</option>`).join('')}</select></label>
    </div>
    <div class="grid2">
      <label>Zwykle kupujemy <input type="text" inputmode="decimal" id="e-ile" value="${ileTxt(p.ile_domyslnie)}"></label>
      <label>Na liście <select id="e-staly"><option value="1"${p.staly ? ' selected' : ''}>📌 na stałe</option><option value="0"${!p.staly ? ' selected' : ''}>tylko tym razem</option></select></label>
    </div>
    <label>Uwagi (marka, gdzie najtaniej) <input type="text" id="e-uwagi" maxlength="200" value="${esc(p.uwagi)}"></label>
    <button class="btn btn-main" id="e-zapisz">Zapisz</button>
    ${hist.length ? `<div class="sekcja-tytul">Ostatnio na paragonach</div><ul class="lista-poz">${hist.map(x => `<li><span>${dataPL(x.kiedy)} · ${esc(x.sklep || '')} · ${ileTxt(x.ilosc)} ${esc(x.jednostka)}</span><span>${zl(x.wartosc)}</span></li>`).join('')}</ul>` : ''}
    ${(p.aliasy || []).length ? `<div class="small muted" style="margin-top:8px">Rozpoznawany na paragonach jako: ${p.aliasy.map(esc).join(', ')}</div>` : ''}
    <div class="akcje-dol"><button class="link czerwony" id="e-usun">Usuń z listy</button></div>`);
  $('#e-zapisz').onclick = async () => {
    const ile = liczba($('#e-ile').value), nazwa = $('#e-nazwa').value.trim();
    if (!nazwa) { toast('Wpisz nazwę'); return; }
    if (!(ile > 0)) { toast('Wpisz ile zwykle kupujecie'); return; }
    const zm = { nazwa: nazwa.slice(0, 80), kategoria: $('#e-kat').value, jednostka: $('#e-jedn').value, ile_domyslnie: ile, staly: $('#e-staly').value === '1', uwagi: $('#e-uwagi').value.trim() };
    if (!p.trzeba) zm.ile = ile;
    zamknijArkusz(); await zmien(p, zm); toast('Zapisane');
  };
  $('#e-usun').onclick = async () => {
    if (!confirm(`Usunąć „${p.nazwa}” z listy? Paragony zostają.`)) return;
    zamknijArkusz();
    try { await DB.usun(p.id); S.produkty = S.produkty.filter(x => x.id !== p.id); rysuj(); toast('Usunięte'); } catch (e) { toast('Nie udało się: ' + e.message, 5000); }
  };
}

// ===================== W SKLEPIE =====================
function rysujSklep() {
  const l = doKupienia(), kup = l.filter(p => p.kupione).length;
  if (!l.length) { $('#sklep-lista').innerHTML = '<div class="pusto">Nic do kupienia. Zaznacz produkty na zakładce 📝 Lista.</div>'; $('#sklep-dol').innerHTML = ''; return; }
  const grupy = wszystkieKategorie().map(k => [k, l.filter(p => p.kategoria === k)]).filter(([, x]) => x.length);
  $('#sklep-lista').innerHTML = `<div class="info postep"><b>${kup} z ${l.length}</b> w koszyku<div class="pasek"><i style="width:${Math.round(kup / l.length * 100)}%"></i></div></div>
    ${grupy.map(([k, x]) => `<div class="sekcja-tytul kat" ${kc(k)}>${esc(k)}</div>${x.sort((a, b) => a.kupione - b.kupione).map(p => `<button class="odhacz kat-pasek${p.kupione ? ' kupione' : ''}" ${kc(k)} data-kup="${p.id}">
      <span class="kratka">${p.kupione ? '✓' : ''}</span><span class="odhacz-nazwa">${esc(p.nazwa)}${okazjeProduktu(p.id).map(o => `<span class="poz-uwagi promo-txt">🏷️ ${okazjaTxt(o)}${o.warunek ? ', ' + esc(o.warunek) : ''}</span>`).join('')}${p.uwagi ? `<span class="poz-uwagi">${esc(p.uwagi)}</span>` : ''}</span><span class="odhacz-ile">${ileTxt(p.ile)} ${esc(p.jednostka)}</span></button>`).join('')}`).join('')}`;
  $('#sklep-dol').innerHTML = `<div class="card koniec"><div class="card-title">Po zakupach</div>
    <div class="small muted">Odhaczone stałe wrócą na listę jako „nie trzeba”, jednorazowe znikną, nieodhaczone zostaną na następny raz. Kwoty i produkty zapisze paragon.</div>
    <button class="btn btn-main" data-akcja="zakoncz"${kup ? '' : ' disabled'}>✅ Zakończ zakupy</button></div>`;
}
$('#sklep-lista').addEventListener('click', (e) => { const b = e.target.closest('[data-kup]'); if (!b) return; const p = produkt(b.dataset.kup); if (p) zmien(p, { kupione: !p.kupione }); });
async function zakonczZakupy() {
  try {
    await DB.zakoncz(); await odswiez();
    otworzArkusz('Zakupy zakończone', `<div class="ark-nazwa">Gotowe 👍</div><p>Lista wróciła do stanu wyjściowego. Dodaj teraz paragon, żeby raport policzył wydatki i podpowiadał, co się kończy.</p>
      <button class="btn btn-main btn-big" data-akcja="paragon-po">📷 Zdjęcie paragonu</button><button class="btn btn-ghost" id="z-pozniej">Później</button>`);
    $('#z-pozniej').onclick = () => { zamknijArkusz(); pokazZakladke('lista'); };
    $('[data-akcja="paragon-po"]').addEventListener('click', () => { $('#tlo').hidden = true; $('#arkusz').hidden = true; });
  } catch (e) { toast(e.message, 5000); }
}

// ===================== PARAGONY: ZDJĘCIE → ODCZYT =====================
// zdjęcie zmniejszone w telefonie (dłuższy bok 2000 px, JPEG), żeby szybko poszło i nie przekroczyło limitu
async function przygotujZdjecie(plik, bok = 2000) {
  const bmp = await createImageBitmap(plik);
  const skala = Math.min(1, bok / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * skala); c.height = Math.round(bmp.height * skala);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}
// PDF (e-paragon albo skan): każda strona idzie osobno, jak kolejne zdjęcie. Biblioteka ładuje się dopiero przy pierwszym PDF.
let pdfLib = null;
const zaladujPdfLib = () => pdfLib || (pdfLib = new Promise((ok, zle) => {
  if (window.PDFLib) return ok(window.PDFLib);
  const s = document.createElement('script'); s.src = 'vendor/pdf-lib.min.js';
  s.onload = () => ok(window.PDFLib); s.onerror = () => { pdfLib = null; zle(new Error('nie wczytała się obsługa PDF')); };
  document.head.appendChild(s);
}));
const naBase64 = (bajty) => { let t = ''; for (let i = 0; i < bajty.length; i += 0x8000) t += String.fromCharCode.apply(null, bajty.subarray(i, i + 0x8000)); return btoa(t); };
async function stronyPdf(plik) {
  const bajty = new Uint8Array(await plik.arrayBuffer());
  try {
    const { PDFDocument } = await zaladujPdfLib();
    const pdf = await PDFDocument.load(bajty, { ignoreEncryption: true });
    const n = pdf.getPageCount();
    if (n <= 1) return [{ typ: 'pdf', data: naBase64(bajty) }];
    const strony = [];
    for (let i = 0; i < n; i++) { const nowy = await PDFDocument.create(); const [s] = await nowy.copyPages(pdf, [i]); nowy.addPage(s); strony.push({ typ: 'pdf', data: naBase64(await nowy.save()) }); }
    return strony;
  } catch (e) { return [{ typ: 'pdf', data: naBase64(bajty) }]; } // nie dało się podzielić: cały PDF jednym kawałkiem
}
const czyPdf = (p) => p.type === 'application/pdf' || /\.pdf$/i.test(p.name || '');
async function naKawalki(pliki) {
  const out = [];
  for (const p of pliki) {
    if (czyPdf(p)) out.push(...await stronyPdf(p));
    else out.push({ typ: 'obraz', data: await przygotujZdjecie(p) });
  }
  return out;
}

// Każdy kawałek czytany OSOBNO, po kolei (10 zdjęć naraz AI czytało niedokładnie). Dalszy kawałek dostaje końcówkę poprzedniego,
// żeby pominąć zakładkę; drugi bezpiecznik: te same linie na styku usuwa sama aplikacja.
const kluczLinii = (x) => bezOgonkow(x.nazwa_paragon || x.nazwa).replace(/[^a-z0-9]/g, '') + '|' + grosze(x.wartosc);
function bezZakladki(stare, nowe) {
  for (let k = Math.min(5, stare.length, nowe.length); k > 0; k--) {
    const a = stare.slice(-k).map(kluczLinii), b = nowe.slice(0, k).map(kluczLinii);
    if (a.every((x, i) => x === b[i])) return nowe.slice(k);
  }
  return nowe;
}
async function czytajKawalki(kawalki, ed) {
  for (let i = 0; i < kawalki.length; i++) {
    const numer = (ed.kawalki || 0) + 1;
    czekaj(`Czytam ${kawalki.length > 1 ? `kawałek ${i + 1} z ${kawalki.length}` : numer > 1 ? `kawałek ${numer}` : 'paragon'}…${ed.pozycje.length ? ` (mam już ${ed.pozycje.length} poz.)` : ''} Zwykle 15–40 s.`);
    const kontekst = ed.pozycje.length ? { numer, poprzednie: ed.pozycje.slice(-4).map(x => `${x.nazwa_paragon || x.nazwa} · ${ileTxt(x.wartosc)}`) } : null;
    let d;
    try { d = await DB.odczytaj([kawalki[i]], S.produkty.map(p => p.nazwa), kontekst); }
    catch (err) {
      const reszta = kawalki.length - i;
      ed.uwagi = [ed.uwagi, `Kawałek ${numer} nie odczytany (${err.message}).${reszta > 1 ? ` Nie czytałem też ${reszta - 1} kolejnych.` : ''} Dodaj go jeszcze raz przyciskiem „Dodaj dalszy kawałek”.`].filter(Boolean).join(' ');
      return false;
    }
    const nowe = bezZakladki(ed.pozycje, (d.pozycje || []).map(x => ({ ...nowaPozycja(), ...x, produkt_id: dopasuj(x)?.id || '' })));
    ed.pozycje.push(...nowe);
    ed.kawalki = numer;
    if (!ed.sklep && d.sklep) ed.sklep = d.sklep;
    if (/^\d{4}-\d{2}-\d{2}$/.test(d.data || '') && (!ed.dataZAi)) { ed.kiedy = d.data; ed.dataZAi = true; }
    if (Number(d.suma) > 0) ed.suma = Number(d.suma);
    if (d.uwagi) ed.uwagi = [ed.uwagi, kawalki.length > 1 || numer > 1 ? `Kawałek ${numer}: ${d.uwagi}` : d.uwagi].filter(Boolean).join(' ');
    zapiszSzkic(ed);
  }
  return true;
}
async function dodajPliki(lista, ed) {
  const wszystkie = [...lista].slice(0, MAX_PLIKOW);
  if (!wszystkie.length) return;
  czekaj('Przygotowuję…');
  try {
    const kawalki = await naKawalki(wszystkie);
    await czytajKawalki(kawalki, ed);
  } catch (err) { ed.uwagi = [ed.uwagi, 'Nie udało się przygotować pliku: ' + err.message].filter(Boolean).join(' '); }
  czekaj('');
  if (!ed.pozycje.length) {
    usunSzkic();
    otworzArkusz('Odczyt się nie udał', `<p>${esc(ed.uwagi || 'Nic nie odczytano.')}</p><button class="btn btn-ghost" data-akcja="recznie">✍️ Wpisz ręcznie</button>`);
    $('#ark-tresc [data-akcja="recznie"]').addEventListener('click', () => { $('#tlo').hidden = true; $('#arkusz').hidden = true; });
    return;
  }
  otworzPrzeglad(ed);
}
const nowySzkic = () => ({ kiedy: dzis(), sklep: '', suma: '', zrodlo: 'ai', uwagi: '', pozycje: [], kawalki: 0 });
$('#f-zdjecia').addEventListener('change', (e) => {
  const pliki = [...e.target.files]; e.target.value = '';
  const ed = S.dokladaj || nowySzkic(); S.dokladaj = null;
  dodajPliki(pliki, ed);
});

// Szkic: niezapisany paragon zostaje w telefonie, można dokładać kawałki później albo dokończyć po zamknięciu aplikacji
const SZKIC = 'zd-szkic-paragonu';
function zapiszSzkic(ed) { if (ed && !ed.id && ed.pozycje.length) try { localStorage.setItem(SZKIC, JSON.stringify({ ...ed, zapisano: Date.now() })); } catch (e) {} }
function usunSzkic() { try { localStorage.removeItem(SZKIC); } catch (e) {} }
function wczytajSzkic() { try { const s = JSON.parse(localStorage.getItem(SZKIC)); return s && Array.isArray(s.pozycje) && s.pozycje.length ? s : null; } catch (e) { return null; } }
const nowaPozycja = () => ({ nazwa: '', nazwa_paragon: '', produkt_id: '', kategoria: 'Dom i inne', ilosc: 1, jednostka: 'szt.', cena: 0, wartosc: 0, rabat: 0, niepewne: false });
// pozycja z paragonu → produkt z listy: nazwa wskazana przez AI, wcześniejsze nazwy z paragonów (aliasy), ta sama nazwa
function dopasuj(x) {
  const ai = x.produkt && S.produkty.find(p => bezOgonkow(p.nazwa) === bezOgonkow(x.produkt));
  if (ai) return ai;
  const al = String(x.nazwa_paragon || '').toUpperCase().trim();
  return (al && S.produkty.find(p => (p.aliasy || []).includes(al))) || S.produkty.find(p => bezOgonkow(p.nazwa) === bezOgonkow(x.nazwa || '')) || null;
}

// ===================== PRZEGLĄD PARAGONU (przed zapisem) =====================
function otworzPrzeglad(ed) {
  S.edycja = ed;
  const opcjeProd = (sel) => `<option value="">— poza listą —</option><option value="+nowy"${sel === '+nowy' ? ' selected' : ''}>➕ dodaj do stałej listy</option>
    ${S.produkty.map(p => `<option value="${p.id}"${p.id === sel ? ' selected' : ''}>${esc(p.nazwa)}</option>`).join('')}`;
  otworzArkusz(ed.id ? 'Popraw paragon' : ed.zrodlo === 'ai' ? 'Sprawdź odczyt paragonu' : 'Nowy paragon', `
    <div class="pp-suma">
      <label>Sklep <input type="text" id="p-sklep" maxlength="80" list="p-sklepy" value="${esc(ed.sklep)}"></label>
      <datalist id="p-sklepy">${[...new Set([...SKLEPY, ...S.paragony.map(x => x.sklep).filter(Boolean)])].map(s => `<option value="${esc(s)}">`).join('')}</datalist>
    </div>
    <div class="pp-suma">
      <label>Data <input type="date" id="p-kiedy" value="${esc(ed.kiedy)}"></label>
      <label>SUMA z paragonu <input type="text" inputmode="decimal" id="p-suma" value="${ed.suma === '' ? '' : ileTxt(ed.suma)}" placeholder="0,00"></label>
    </div>
    <div class="zgodnosc" id="p-zgodnosc"></div>
    ${ed.uwagi ? `<div class="stan-box uwaga">${esc(ed.uwagi)}</div>` : ''}
    ${ed.pozycje.some(x => x.niepewne) ? '<div class="small muted">Żółte pozycje AI odczytało niepewnie, sprawdź je z paragonem.</div>' : ''}
    <div id="p-pozycje">${ed.pozycje.map((x, i) => `<div class="pp${x.niepewne ? ' niepewne' : ''}" data-i="${i}">
      <div class="pp-w"><input type="text" data-f="nazwa" maxlength="80" value="${esc(x.nazwa)}" placeholder="nazwa"><button class="pp-x" data-usun-poz="${i}" aria-label="Usuń pozycję">✕</button></div>
      <div class="pp-w"><input class="pp-ilosc" type="text" inputmode="decimal" data-f="ilosc" value="${ileTxt(x.ilosc)}" aria-label="Ilość">
        <select class="pp-jedn" data-f="jednostka">${[...new Set([...JEDNOSTKI, x.jednostka])].map(j => `<option${j === x.jednostka ? ' selected' : ''}>${esc(j)}</option>`).join('')}</select>
        <input class="pp-wart" type="text" inputmode="decimal" data-f="wartosc" value="${ileTxt(x.wartosc)}" aria-label="Zapłacono zł"><span class="small">zł</span></div>
      <div class="pp-w"><select class="pp-kat" data-f="kategoria">${wszystkieKategorie().map(k => `<option${k === x.kategoria ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select>
        <select class="pp-prod" data-f="produkt_id" aria-label="Produkt z listy">${opcjeProd(x.produkt_id)}</select></div>
      ${x.nazwa_paragon || x.rabat ? `<div class="pp-zrodlo">${x.nazwa_paragon ? 'na paragonie: ' + esc(x.nazwa_paragon) : ''}${x.rabat ? ` · rabat ${zl(x.rabat)}` : ''}</div>` : ''}
    </div>`).join('')}</div>
    ${ed.id ? '' : `<button class="btn btn-ghost" id="p-dalej">📷 Dodaj dalszy kawałek (zdjęcie albo PDF)</button>
    <div class="small muted srodek">${ed.kawalki ? `Odczytane kawałki: ${ed.kawalki}. ` : ''}Długi paragon? Fotografuj po kawałku i dokładaj tutaj, każdy AI czyta osobno.</div>`}
    <button class="btn btn-ghost" id="p-dodaj-poz">＋ Dodaj pozycję</button>
    <button class="btn btn-main btn-big" id="p-zapisz">💾 Zapisz paragon</button>
    <div class="small muted" style="margin-top:8px">„➕ dodaj do stałej listy” tworzy produkt na liście. Wybrany produkt zapamięta nazwę z paragonu i następnym razem dopasuje się sam.</div>`, true);
  liczZgodnosc();
}
function liczZgodnosc() {
  const ed = S.edycja; if (!ed) return;
  const razem = grosze(ed.pozycje.reduce((s, x) => s + (Number(x.wartosc) || 0), 0)), suma = liczba($('#p-suma').value);
  const el = $('#p-zgodnosc');
  if (!(suma > 0)) { el.className = 'zgodnosc zle'; el.textContent = `Pozycje razem: ${zl(razem)}. Wpisz SUMA z paragonu, sprawdzę zgodność.`; return; }
  const r = grosze(suma - razem);
  el.className = 'zgodnosc ' + (Math.abs(r) < 0.02 ? 'ok' : 'zle');
  el.textContent = Math.abs(r) < 0.02 ? `✓ Pozycje (${ed.pozycje.length}) zgadzają się z SUMA ${zl(suma)}` : `⚠ Pozycje razem ${zl(razem)}, SUMA ${zl(suma)}: różnica ${zl(r)}. Popraw kwotę albo dopisz brakującą pozycję.`;
}
$('#ark-tresc').addEventListener('input', (e) => {
  const ed = S.edycja; if (!ed) return;
  if (e.target.id === 'p-suma') { liczZgodnosc(); return; }
  const box = e.target.closest('.pp'), f = e.target.dataset.f; if (!box || !f) return;
  const x = ed.pozycje[Number(box.dataset.i)];
  if (f === 'ilosc' || f === 'wartosc') x[f] = liczba(e.target.value); else x[f] = e.target.value;
  if (f === 'produkt_id' && produkt(x.produkt_id)) { x.kategoria = produkt(x.produkt_id).kategoria; box.querySelector('[data-f="kategoria"]').value = x.kategoria; }
  if (f === 'wartosc') liczZgodnosc();
  if (ed.zrodlo === 'ai') { zachowajPola(ed); zapiszSzkic(ed); }
});
$('#ark-tresc').addEventListener('change', (e) => { if (S.edycja && e.target.matches('select')) e.target.dispatchEvent(new Event('input', { bubbles: true })); });
$('#ark-tresc').addEventListener('click', async (e) => {
  const ed = S.edycja; if (!ed) return;
  const zachowaj = () => zachowajPola(ed);
  if (e.target.id === 'p-dalej') { zachowaj(); ed.zrodlo = ed.zrodlo === 'recznie' && ed.pozycje.every(x => !String(x.nazwa).trim()) ? 'ai' : ed.zrodlo;
    if (ed.zrodlo === 'ai') ed.pozycje = ed.pozycje.filter(x => String(x.nazwa).trim());
    S.dokladaj = ed; $('#f-zdjecia').click(); return; }
  const u = e.target.closest('[data-usun-poz]');
  if (u) { zachowaj(); ed.pozycje.splice(Number(u.dataset.usunPoz), 1); otworzPrzeglad(ed); return; }
  if (e.target.id === 'p-dodaj-poz') { zachowaj(); ed.pozycje.push(nowaPozycja()); otworzPrzeglad(ed); setTimeout(() => $$('#p-pozycje .pp').pop()?.querySelector('input')?.focus(), 50); return; }
  if (e.target.id !== 'p-zapisz') return;
  zachowaj();
  const zle = ed.pozycje.findIndex(x => !String(x.nazwa).trim() || !Number.isFinite(x.wartosc) || !(x.ilosc > 0));
  if (!ed.pozycje.length) { toast('Paragon nie ma pozycji'); return; }
  if (zle >= 0) { toast(`Pozycja ${zle + 1}: wpisz nazwę, ilość i kwotę`, 4000); $$('#p-pozycje .pp')[zle]?.scrollIntoView({ block: 'center' }); return; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ed.kiedy)) { toast('Wpisz datę'); return; }
  const razem = grosze(ed.pozycje.reduce((s, x) => s + x.wartosc, 0));
  const suma = ed.suma > 0 ? ed.suma : razem;
  if (Math.abs(suma - razem) >= 0.02 && !confirm(`Pozycje dają ${zl(razem)}, a SUMA ${zl(suma)}. Zapisać mimo różnicy?`)) return;
  e.target.disabled = true;
  try {
    await DB.zapiszParagon({ id: ed.id || null, kiedy: ed.kiedy, sklep: ed.sklep.trim(), suma: grosze(suma), zrodlo: ed.zrodlo, uwagi: ed.uwagi || '',
      pozycje: ed.pozycje.map(x => ({ nazwa: String(x.nazwa).trim().slice(0, 80), nazwa_paragon: x.nazwa_paragon || '', produkt_id: produkt(x.produkt_id) ? x.produkt_id : null,
        nowy_produkt: x.produkt_id === '+nowy', staly: true, kategoria: x.kategoria, ilosc: x.ilosc, jednostka: x.jednostka,
        cena: grosze(x.cena || (x.ilosc ? x.wartosc / x.ilosc : 0)), wartosc: grosze(x.wartosc), rabat: grosze(x.rabat || 0) })) });
    if (!ed.id) usunSzkic();
    S.edycja = null; zamknijArkusz(); await odswiez(); pokazZakladke('paragony'); toast('Paragon zapisany');
  } catch (err) { e.target.disabled = false; toast('Nie zapisało się: ' + err.message, 6000); }
});

// ===================== PARAGONY: LISTA =====================
function rysujParagony() {
  const grupy = {};
  S.paragony.forEach(p => (grupy[mies(p.kiedy)] ||= []).push(p));
  const ile = (pid) => S.pozycje.filter(x => x.paragon_id === pid).length;
  const sz = wczytajSzkic();
  $('#szkic').innerHTML = sz ? `<div class="card szkic"><div><b>📝 Niedokończony paragon</b><div class="small muted">${esc(sz.sklep || 'Sklep?')} · ${sz.pozycje.length} poz. · ${zl(sz.pozycje.reduce((s, x) => s + (Number(x.wartosc) || 0), 0))}${sz.kawalki ? ' · kawałków: ' + sz.kawalki : ''}</div></div>
    <div class="szkic-akcje"><button class="btn btn-main" data-szkic="dokoncz">Dokończ</button><button class="link czerwony" data-szkic="usun">Usuń</button></div></div>` : '';
  $('#paragony-lista').innerHTML = Object.keys(grupy).length ? Object.entries(grupy).map(([mk, l]) => `<div class="sekcja-tytul">${nazwaMies(mk)} <span class="mies-suma">${zl(l.reduce((s, p) => s + Number(p.suma), 0))}</span></div>
    ${l.map(p => `<button class="card par" data-par="${p.id}"><span class="par-glowa"><b>${esc(p.sklep || 'Sklep')}</b><span class="small muted">${dataPL(p.kiedy)} · ${ile(p.id)} poz.${Number(p.rabaty) > 0 ? ' · rabaty ' + zl(p.rabaty) : ''}</span></span>
      ${p.zrodlo === 'ai' ? '<span class="znaczek ai">AI</span>' : ''}<span class="par-kwota">${zl(p.suma)}</span></button>`).join('')}`).join('')
    : '<div class="pusto">Nie ma jeszcze paragonów. Zrób zdjęcie po najbliższych zakupach.</div>';
}
$('#szkic').addEventListener('click', (e) => {
  const b = e.target.closest('[data-szkic]'); if (!b) return;
  if (b.dataset.szkic === 'usun') { if (confirm('Usunąć niedokończony paragon?')) { usunSzkic(); rysuj(); } return; }
  const sz = wczytajSzkic(); if (sz) otworzPrzeglad(sz);
});
$('#paragony-lista').addEventListener('click', (e) => {
  const b = e.target.closest('[data-par]'); if (!b) return;
  const p = S.paragony.find(x => x.id === b.dataset.par); if (!p) return;
  const poz = S.pozycje.filter(x => x.paragon_id === p.id);
  otworzArkusz('Paragon', `<div class="ark-nazwa">${esc(p.sklep || 'Sklep')} · ${zl(p.suma)}</div>
    <div class="muted">${dataPL(p.kiedy)} · ${poz.length} pozycji${p.zrodlo === 'ai' ? ' · odczytany przez AI' : ''}</div>
    <ul class="lista-poz">${poz.map(x => `<li><span>${esc(x.nazwa)} <span class="muted small">${ileTxt(x.ilosc)} ${esc(x.jednostka)} · ${esc(x.kategoria)}</span></span><span>${zl(x.wartosc)}</span></li>`).join('')}</ul>
    <button class="btn btn-ghost" id="par-popraw">✏️ Popraw</button>
    <div class="akcje-dol"><button class="link czerwony" id="par-usun">Usuń paragon</button></div>`);
  $('#par-popraw').onclick = () => otworzPrzeglad({ id: p.id, kiedy: p.kiedy, sklep: p.sklep, suma: Number(p.suma), zrodlo: p.zrodlo, uwagi: p.uwagi,
    pozycje: poz.map(x => ({ ...x, produkt_id: x.produkt_id || '', ilosc: Number(x.ilosc), wartosc: Number(x.wartosc), cena: Number(x.cena), rabat: Number(x.rabat), niepewne: false })) });
  $('#par-usun').onclick = async () => {
    if (!confirm('Usunąć ten paragon? Zniknie też z raportu.')) return;
    try { await DB.usunParagon(p.id); zamknijArkusz(); await odswiez(); toast('Usunięty'); } catch (err) { toast('Nie udało się: ' + err.message, 5000); }
  };
});

// ===================== RAPORT =====================
function rysujRaport() {
  const mk = S.raportMies, teraz = mies(dzis()), biezacy = mk === teraz;
  const miesiace = [...new Set([teraz, ...S.paragony.map(p => mies(p.kiedy))])].sort().reverse().slice(0, 12);
  const chipy = `<div class="filtr">${miesiace.map(m => `<button class="chip chip-mala${m === mk ? ' on' : ''}" data-mies="${m}">${nazwaMies(m)}</button>`).join('')}</div>`;
  const pozM = S.pozycje.filter(x => mies(x.kiedy) === mk), parM = S.paragony.filter(p => mies(p.kiedy) === mk);
  if (!parM.length) { $('#raport').innerHTML = chipy + '<div class="pusto">W tym miesiącu nie ma paragonów. Raport liczy się z zapisanych paragonów.</div>'; return; }

  // porównanie: średnia z 3 poprzednich miesięcy, w których są paragony; w bieżącym miesiącu „zwykle do tego dnia”
  const poprz = [1, 2, 3].map(i => przesunMies(mk, -i)).filter(m => S.paragony.some(p => mies(p.kiedy) === m));
  const nP = poprz.length, pozP = S.pozycje.filter(x => poprz.includes(mies(x.kiedy)));
  const dzien = Number(dzis().slice(8, 10)), czesc = biezacy ? dzien / dniWMies(mk) : 1;
  const sr = (v) => nP ? v / nP * czesc : 0;
  const suma = parM.reduce((s, p) => s + Number(p.suma), 0);
  const sumaP = sr(S.paragony.filter(p => poprz.includes(mies(p.kiedy))).reduce((s, p) => s + Number(p.suma), 0));
  const rabaty = parM.reduce((s, p) => s + Number(p.rabaty || 0), 0);

  // kategorie
  const kat = {};
  pozM.forEach(x => { (kat[x.kategoria] ||= { teraz: 0, zwykle: 0 }).teraz += Number(x.wartosc); });
  pozP.forEach(x => { (kat[x.kategoria] ||= { teraz: 0, zwykle: 0 }).zwykle += Number(x.wartosc); });
  const katL = Object.entries(kat).map(([k, v]) => ({ k, teraz: v.teraz, zwykle: sr(v.zwykle) })).filter(x => x.teraz > 0 || x.zwykle >= 5).sort((a, b) => b.teraz - a.teraz);
  const maxKat = Math.max(...katL.map(x => Math.max(x.teraz, x.zwykle)), 1);

  // produkty: ilość i kwota teraz vs zwykle
  const grp = (lista) => { const g = {}; lista.forEach(x => { const k = klucz(x); const o = (g[k] ||= { nazwa: nazwaKlucza(k, x), ilosc: 0, wartosc: 0, jedn: x.jednostka, mies: new Set(), ceny: [] }); o.ilosc += Number(x.ilosc); o.wartosc += Number(x.wartosc); o.mies.add(mies(x.kiedy)); if (Number(x.cena) > 0) o.ceny.push(Number(x.cena)); }); return g; };
  const gM = grp(pozM), gP = grp(pozP);
  const wiecej = Object.entries(gM).map(([k, o]) => ({ ...o, zwyklIl: sr(gP[k]?.ilosc || 0), zwyklW: sr(gP[k]?.wartosc || 0), byl: !!gP[k] }))
    .filter(o => o.byl && o.wartosc - o.zwyklW >= 15 && (o.ilosc >= o.zwyklIl * 1.5 || o.wartosc >= o.zwyklW * 1.5))
    .sort((a, b) => (b.wartosc - b.zwyklW) - (a.wartosc - a.zwyklW)).slice(0, 12);
  const nowe = nP ? Object.entries(gM).filter(([k]) => !gP[k]).map(([, o]) => o).sort((a, b) => b.wartosc - a.wartosc).slice(0, 10) : [];
  const brak = Object.entries(gP).filter(([k, o]) => !gM[k] && o.mies.size >= Math.min(2, nP)).map(([, o]) => ({ ...o, zwyklW: o.wartosc / nP })).sort((a, b) => b.zwyklW - a.zwyklW).slice(0, 10);
  const top = Object.values(gM).sort((a, b) => b.wartosc - a.wartosc).slice(0, 10);
  // ceny: średnia cena jednostkowa w miesiącu vs mediana z 6 poprzednich miesięcy
  const poprz6 = [1, 2, 3, 4, 5, 6].map(i => przesunMies(mk, -i)), g6 = grp(S.pozycje.filter(x => poprz6.includes(mies(x.kiedy))));
  const ceny = Object.entries(gM).filter(([k, o]) => o.ceny.length && g6[k]?.ceny.length >= 2).map(([k, o]) => ({ nazwa: o.nazwa, jedn: o.jedn, teraz: o.ceny.reduce((s, c) => s + c, 0) / o.ceny.length, bylo: mediana(g6[k].ceny) }))
    .filter(c => c.teraz - c.bylo >= 0.3 && c.teraz >= c.bylo * 1.08).sort((a, b) => (b.teraz / b.bylo) - (a.teraz / a.bylo)).slice(0, 10);
  const sklepy = {}; parM.forEach(p => { sklepy[p.sklep || 'bez nazwy'] = (sklepy[p.sklep || 'bez nazwy'] || 0) + Number(p.suma); });

  // werdykt w jednym zdaniu na górze
  const pr = proc(suma, sumaP), wzrosly = katL.filter(x => x.teraz - x.zwykle >= 20).sort((a, b) => (b.teraz - b.zwykle) - (a.teraz - a.zwykle)).slice(0, 2);
  const okres = biezacy ? `${nazwaMies(mk).split(' ')[0]} do ${dzien} ${MIES_D[Number(mk.slice(5)) - 1]}` : nazwaMies(mk);
  let werdykt = `<b>${okres[0].toUpperCase() + okres.slice(1)}: ${zl0(suma)}</b> na ${parM.length} paragon${parM.length === 1 ? 'ie' : 'ach'}. `;
  if (!nP) werdykt += 'Porównanie z poprzednimi miesiącami pojawi się, gdy będą w nich paragony.';
  else if (Math.abs(pr) < 5) werdykt += `To tyle, co zwykle${biezacy ? ' do tego dnia' : ''} (średnio ${zl0(sumaP)}).`;
  else werdykt += `To <b class="${pr > 0 ? 'plus' : 'minus'}">${pr > 0 ? 'o ' + pr + '% więcej' : 'o ' + -pr + '% mniej'}</b> niż zwykle${biezacy ? ' do tego dnia' : ''} (średnio ${zl0(sumaP)} z ${nP} mies.).`;
  if (nP && wzrosly.length) werdykt += ` Najbardziej urosło: ${wzrosly.map(x => `${esc(x.k)} (${roznica(x.teraz - x.zwykle)})`).join(', ')}.`;
  if (biezacy && dzien >= 7) werdykt += ` <span class="muted">W tym tempie cały miesiąc wyjdzie ok. ${zl0(suma / dzien * dniWMies(mk))}.</span>`;

  const karta = (tytul, opis, tresc) => tresc ? `<div class="card karta-r"><div class="card-title">${tytul}</div>${opis ? `<div class="opis">${opis}</div>` : ''}${tresc}</div>` : '';
  $('#raport').innerHTML = chipy + `
    <div class="card werdykt${nP && pr >= 5 ? ' gorzej' : nP && pr <= -5 ? ' lepiej' : ''}">${werdykt}</div>
    <div class="kafle"><div class="kafel"><b>${zl0(suma)}</b><span>wydane</span></div><div class="kafel"><b>${nP ? zl0(sumaP) : '–'}</b><span>zwykle${biezacy ? ' do tego dnia' : ''}</span></div>
      <div class="kafel"><b>${zl0(suma / parM.length)}</b><span>średni paragon</span></div><div class="kafel"><b>${zl0(rabaty)}</b><span>zaoszczędzone na rabatach</span></div></div>
    ${karta('🔺 Więcej niż zwykle', `Produkty, na które poszło wyraźnie więcej niż średnio${biezacy ? ' do tego dnia' : ''} w ${nP} poprzednich miesiącach.`,
      wiecej.length ? `<table class="tab-r"><tr><th>Produkt</th><th>teraz</th><th>zwykle</th><th>różnica</th></tr>${wiecej.map(o => `<tr><td>${esc(o.nazwa)}<small>${ileTxt(Math.round(o.ilosc * 10) / 10)} ${esc(o.jedn)} (zwykle ${ileTxt(Math.round(o.zwyklIl * 10) / 10)})</small></td><td>${zl0(o.wartosc)}</td><td>${zl0(o.zwyklW)}</td><td>${roznica(o.wartosc - o.zwyklW)}</td></tr>`).join('')}</table>`
      : nP ? '<div class="small muted">Nic nie odstaje, kupujecie jak zwykle.</div>' : '')}
    ${karta('📦 Kategorie', nP ? `Teraz i zwykle${biezacy ? ' do tego dnia' : ''} (średnia z ${nP} mies.).` : '',
      `<table class="tab-r"><tr><th>Kategoria</th><th>teraz</th>${nP ? '<th>zwykle</th><th>różnica</th>' : ''}</tr>${katL.map(x => `<tr><td><span class="kropka" ${kc(x.k)}></span>${esc(x.k)}<div class="pasek-r"><i style="width:${Math.round(x.teraz / maxKat * 100)}%;background:${kolor(x.k)}"></i></div></td><td>${zl0(x.teraz)}</td>${nP ? `<td>${zl0(x.zwykle)}</td><td>${Math.abs(x.teraz - x.zwykle) >= 1 ? roznica(x.teraz - x.zwykle) : '–'}</td>` : ''}</tr>`).join('')}</table>`)}
    ${karta('💸 Ceny w górę', 'Średnia cena za sztukę albo kilogram w tym miesiącu wobec zwykłej ceny z pół roku.',
      ceny.length ? `<table class="tab-r"><tr><th>Produkt</th><th>było</th><th>teraz</th><th>zmiana</th></tr>${ceny.map(c => `<tr><td>${esc(c.nazwa)}<small>za ${esc(c.jedn)}</small></td><td>${zl(c.bylo)}</td><td>${zl(c.teraz)}</td><td class="plus">+${proc(c.teraz, c.bylo)}%</td></tr>`).join('')}</table>` : '')}
    ${karta('🆕 Nowe w tym miesiącu', 'Nie było ich na paragonach w poprzednich miesiącach.',
      nowe.length ? `<ul class="lista-poz">${nowe.map(o => `<li><span>${esc(o.nazwa)} <span class="muted small">${ileTxt(Math.round(o.ilosc * 10) / 10)} ${esc(o.jedn)}</span></span><span>${zl(o.wartosc)}</span></li>`).join('')}</ul>` : '')}
    ${karta(biezacy ? '⏳ Zwykle kupujecie, w tym miesiącu jeszcze nie było' : '➖ Zwykle kupujecie, w tym miesiącu nie było', 'Kupowane w co najmniej dwóch z poprzednich miesięcy.',
      brak.length ? `<ul class="lista-poz">${brak.map(o => `<li><span>${esc(o.nazwa)}</span><span class="muted">zwykle ${zl0(o.zwyklW)}/mies.</span></li>`).join('')}</ul>` : '')}
    ${karta('🏆 Na co poszło najwięcej', '', `<ul class="lista-poz">${top.map(o => `<li><span>${esc(o.nazwa)} <span class="muted small">${ileTxt(Math.round(o.ilosc * 10) / 10)} ${esc(o.jedn)}</span></span><span>${zl(o.wartosc)}</span></li>`).join('')}</ul>`)}
    ${karta('🏪 Sklepy', '', `<ul class="lista-poz">${Object.entries(sklepy).sort((a, b) => b[1] - a[1]).map(([s, v]) => `<li><span>${esc(s)}</span><span>${zl(v)}</span></li>`).join('')}</ul>`)}`;
}
$('#raport').addEventListener('click', (e) => { const b = e.target.closest('[data-mies]'); if (b) { S.raportMies = b.dataset.mies; rysujRaport(); } });

// ===================== DOMOWNICY (⚙) =====================
$('#btn-ustawienia').addEventListener('click', async () => {
  try { S.czlonkowie = await DB.czlonkowie(); } catch (e) { S.czlonkowie = []; }
  otworzArkusz('Domownicy', `<div class="ark-nazwa">Kto widzi zakupy domowe</div>
    <ul class="lista-poz">${S.czlonkowie.map(c => `<li><span>${esc(c.imie || 'domownik')}</span><span class="muted small">${c.dodano ? 'od ' + dataPL(c.dodano) : ''}</span></li>`).join('')}</ul>
    <div class="sekcja-tytul">Dodaj domownika</div>
    <div class="small muted">1) Supabase › Authentication › Users › Add user: e-mail i hasło, zaznacz „Auto Confirm User”. 2) Tu wpisz ten e-mail.</div>
    <label>E-mail <input type="email" id="c-email" autocapitalize="off"></label>
    <label>Imię <input type="text" id="c-imie" maxlength="40"></label>
    <label class="chk"><input type="checkbox" id="c-tylko" checked> Tylko dom: bez dostępu do aplikacji biura</label>
    <button class="btn btn-main" id="c-dodaj">Dodaj</button>
    <div class="small muted" style="margin-top:12px">Biuro (Aneta i reszta zespołu) nie widzi tych danych. Odczyt paragonu przez AI kosztuje grosze za paragon z konta API Anthropic.</div>`);
  $('#c-dodaj').onclick = async () => {
    const email = $('#c-email').value.trim(); if (!email) { toast('Wpisz e-mail'); return; }
    try { await DB.dodajCzlonka(email, $('#c-imie').value.trim(), $('#c-tylko').checked); toast('Dodane'); zamknijArkusz(); } catch (e) { toast(e.message, 6000); }
  };
});

start();
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  let przeladowano = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (przeladowano || S.edycja || document.activeElement?.matches('input, select')) return;
    przeladowano = true; location.reload();
  });
}
// główny przycisk „Zdjęcie albo PDF” zawsze zaczyna NOWY paragon (gdyby wcześniej anulowano wybór dalszego kawałka)
$$('.plik-btn').forEach(el => el.addEventListener('click', () => { S.dokladaj = null; }));
