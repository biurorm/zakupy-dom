// Wspólne ikony aplikacji RM: emotikony wypisane przez aplikację zamienia na ikony w jednym stylu.
// Kod aplikacji zostaje bez zmian; nieznana emotikona zostaje taka, jaka jest. Plik wspólny: projekty/wyglad-rm (kopiuje go wydaj.py).
(() => {
  const D = {
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    okk: '<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.8 2.8L16 9.5"/>', xk: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    uwaga: '<path d="M12 3.5l9.5 16.5h-19zM12 10v4.5M12 17.3v.2"/>', klucz: '<circle cx="8" cy="15.5" r="4.5"/><path d="M11.3 12.3L20 3.5M16 7.5l3 3"/>',
    pudlo: '<path d="M4 8h16v12H4zM3 4h18v4H3zM10 12h4"/>', biuro: '<path d="M5 21V4h10v17M15 9h4v12M3 21h18M8.5 8h3M8.5 12h3M8.5 16h3"/>', dom: '<path d="M4 11l8-7 8 7v9h-5.5v-5.5h-5V20H4z"/>',
    pin: '<path d="M12 21.5s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="9.5" r="2.5"/>', auto: '<path d="M4 16v-3.5l2-5.5a2 2 0 0 1 2-1.3h8a2 2 0 0 1 2 1.3l2 5.5V16zM4.5 12h15M6 16v2.5M18 16v2.5"/>',
    mega: '<path d="M4 10v4h3l9 5V5l-9 5zM19 9.5a4 4 0 0 1 0 5M8 14.5l1.5 5H12l-1.3-3.7"/>', szescian: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',
    oczko: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M6.5 9.5v.1M17.5 9.5v.1M6.5 14.5v.1M17.5 14.5v.1"/>', tablica: '<rect x="4" y="4" width="16" height="10" rx="2"/><path d="M8 14v7M16 14v7"/>',
    metka: '<path d="M3.5 11.5v-8h8l9 9-8 8zM8 8v.1"/>', reka: '<path d="M3 8l4-2.5 5 1.5 5-1.5L21 8v7l-3 1-5.5 4L6 16l-3-1zM12 7L8.5 11.5c1.5 1.5 3.5 1 4.5-.5l5 5"/>',
    kal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 2.5V6M16 2.5V6"/>', zegar: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    aparat: '<path d="M4 8h3.5L9 5.5h6L16.5 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.4"/>',
    obraz: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4 3.5 2.5L16 12l4.5 4"/>', mapa: '<path d="M9 4L3.5 6.5V20L9 17.5l6 2.5 5.5-2.5V4L15 6.5zM9 4v13.5M15 6.5V20"/>',
    pisak: '<path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z"/>', lista: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 3h6v3H9zM9 11h6M9 15h6"/>', kompas: '<path d="M12 3l7 17-7-4-7 4z"/>',
    dol: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', gora: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>', plik: '<path d="M6 3h8l4.5 4.5V21H6zM9 12h6M9 16h6"/>',
    osoba: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>', ludzie: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5a6 6 0 0 1 3.5 5.5"/>',
    tel: '<path d="M6 3h3.5l1.5 5-2.2 1.6a13 13 0 0 0 5.6 5.6L16 13l5 1.5V18a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/>', bez: '<path d="M6 3h3.5l1.5 5-2.2 1.6a13 13 0 0 0 5.6 5.6L16 13l5 1.5V18a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3zM15 4l5 5M20 4l-5 5"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>', ogien: '<path d="M12 3c1 4 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.5 1.5-3.5 2-5.5 1.5 1 2 2 2 3.5C12 10 12.5 6 12 3z"/>',
    powt: '<path d="M4 11a8 8 0 0 1 14-4.5L20 9M20 4v5h-5M20 13a8 8 0 0 1-14 4.5L4 15M4 20v-5h5"/>', zapis: '<path d="M5 4h11l3.5 3.5V20H5zM8.5 4v5h6V4M8.5 20v-6h7v6"/>', wykres: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
    ust: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>', teczka: '<rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V5h6v2.5M3.5 12.5h17"/>',
    paragon: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>', stop: '<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>', druk: '<path d="M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z"/>', wdol: '<path d="M6 9l6 6 6-6"/>', wbok: '<path d="M9 6l6 6-6 6"/>',
    kosz: '<path d="M3 4h2.5l2 11h10l2.5-8H6.5"/><circle cx="9" cy="19" r="1.5"/><circle cx="16" cy="19" r="1.5"/>', serce: '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>', dzwig: '<path d="M7 21V3M4 21h6M3 7h18l-4-4H7M17 7v6M15 13h4v3h-4z"/>',
    glob: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/>', sklep: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-6h4v6"/>', miks: '<path d="M4 7h4l8 10h4M4 17h4l2.5-3M13.5 10L16 7h4M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5"/>',
    kwadrat: '<rect x="4" y="4" width="16" height="16" rx="4"/>', gwiazda: '<path d="M12 3.5l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.8l6-.8z"/>', gwiazdaP: '<path fill="currentColor" d="M12 3.5l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.8l6-.8z"/>',
    slonce: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>', sofa: '<path d="M5 11V8a2.5 2.5 0 0 1 2.5-2.5h9A2.5 2.5 0 0 1 19 8v3M3 11.5h3V15h12v-3.5h3V19H3zM6 19v2M18 19v2"/>',
    pauza: '<path d="M8.5 5v14M15.5 5v14"/>', graj: '<path d="M7 4.5v15l12.5-7.5z"/>', dlon: '<path d="M8 13V6a1.5 1.5 0 0 1 3 0v5V4.5a1.5 1.5 0 0 1 3 0V11V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-12.5 4L3 14.5a1.5 1.5 0 0 1 2.5-1.7L8 15"/>', klodka: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    kosz2: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>', nozyczki: '<circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M8 8.5L20 17M8 15.5L20 7"/>', rogi: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', lewo: '<path d="M4 5v5h5M4.5 10a8 8 0 1 1-.5 4"/>', prawo: '<path d="M20 5v5h-5M19.5 10a8 8 0 1 0 .5 4"/>',
    wstecz: '<path d="M15 5l-7 7 7 7"/>', dalej: '<path d="M9 5l7 7-7 7"/>', lupa: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
    drzwi: '<path d="M6 21V3h12v18M3.5 21h17M14.5 12v.2"/>', sciana: '<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><path d="M3.5 9.7h17M3.5 14.3h17M9 5v4.7M15 9.7v4.6M9 14.3V19"/>', podloga: '<path d="M3 17l5-10h8l5 10zM8.5 17l2-10M15.5 17l-2-10"/>', okno: '<rect x="4.5" y="3.5" width="15" height="17" rx="1.5"/><path d="M12 3.5v17M4.5 12h15"/>',
    kropla: '<path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z"/>', snieg: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/>', chmura: '<path d="M7 18.5a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.5 3.8 3.8 0 0 1-.5 7.5z"/>', piorun: '<path d="M13 3L5 13.5h6L10 21l8.5-11h-6z"/>', dymek: '<path d="M4 5h16v11H11l-4.5 4v-4H4z"/>',
    mik: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>', wanna: '<path d="M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM6 12V6a2 2 0 0 1 4 0M7 19v2M17 19v2"/>', lozko: '<path d="M3 19v-8h14a4 4 0 0 1 4 4v4M3 6v13M3 16h18M6.5 11V8.5H11V11"/>', garnek: '<path d="M5 9h14v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM2.5 11H5M19 11h2.5M8 6h8"/>', schody: '<path d="M4 20h4v-4h4v-4h4V8h4"/>',
    przekaz: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
    poczatek: '<path d="M6 5v14M19 5.5v13L9 12z"/>', cofnij: '<path d="M9 6L4 11l5 5M4.5 11H14a5 5 0 0 1 0 10h-3"/>',
    hantel: '<path d="M7 6v12M4 9v6M17 6v12M20 9v6M7 12h10"/>', waga: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 10a5.5 5.5 0 0 1 8 0l-2 2h-4z"/>', probowka: '<path d="M9 3h6M10 3v6l-5 9.5A1.8 1.8 0 0 0 6.6 21h10.8a1.8 1.8 0 0 0 1.6-2.5L14 9V3M7.5 15h9"/>',
    cel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12v.1"/>', wzrost: '<path d="M4 17l6-6 4 4 6-8M15 7h5v5"/>', nowe: '<path d="M12 3l2 6.5L20.5 12 14 14.5 12 21l-2-6.5L3.5 12 10 9.5z"/>', zarowka: '<path d="M9 18h6M10 21h4M8.5 15a6 6 0 1 1 7 0v1h-7z"/>',
    kciuk: '<path d="M4 11h3.5v9H4zM7.5 12l3.5-8c2 0 2.5 1 2.5 2.5V10H19a1.5 1.5 0 0 1 1.5 1.8l-1.5 7a1.5 1.5 0 0 1-1.5 1.2h-10"/>', puchar: '<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.5 5M17 6h3c0 3-1 5-3.5 5M12 15v5M8 20h8"/>', satelita: '<circle cx="12" cy="12" r="9"/><path d="M4 9c4 1 6-1 7-5M20 14c-5-1-8 1-9 7"/>'
  };
  const M = { '＋': 'plus', '➕': 'plus', '➖': 'minus', '✓': 'ok', '✔': 'ok', '✅': 'okk', '✕': 'x', '✖': 'x', '❌': 'xk', '⚠': 'uwaga', '🗝': 'klucz', '🔑': 'klucz', '📦': 'pudlo', '🏢': 'biuro', '🏠': 'dom', '🏡': 'dom', '📍': 'pin', '📌': 'pin', '🚗': 'auto', '📣': 'mega', '🧊': 'szescian', '🔘': 'oczko', '🪧': 'tablica', '🏷': 'metka', '🤝': 'reka', '📅': 'kal', '⏳': 'zegar', '⏱': 'zegar', '📷': 'aparat', '🖼': 'obraz', '🗺': 'mapa', '✏': 'pisak', '✍': 'pisak', '📋': 'lista', '📝': 'lista', '🧭': 'kompas', '⬇': 'dol', '📥': 'dol', '📤': 'gora', '📄': 'plik', '👤': 'osoba', '🙋': 'osoba', '👥': 'ludzie', '📞': 'tel', '📵': 'bez', '🔗': 'link', '🔥': 'ogien', '🔁': 'powt', '💾': 'zapis', '📊': 'wykres', '⚙': 'ust', '💼': 'teczka', '🧾': 'paragon', '⛔': 'stop', '🖨': 'druk', '▾': 'wdol', '▸': 'wbok', '🛒': 'kosz', '❤': 'serce', '🏗': 'dzwig', '🌐': 'glob', '🏬': 'sklep', '🏪': 'sklep', '🔀': 'miks', '☐': 'kwadrat', '★': 'gwiazdaP', '☆': 'gwiazda', '🎯': 'cel', '🔺': 'wzrost', '💸': 'paragon', '🆕': 'nowe', '💡': 'zarowka', '👍': 'kciuk', '🏆': 'puchar', '🛰': 'satelita', '☀': 'slonce', '🛋': 'sofa', '⏸': 'pauza', '▶': 'graj', '✋': 'dlon', '🔒': 'klodka', '🗑': 'kosz2', '✂': 'nozyczki', '✨': 'nowe', '⛶': 'rogi', '↺': 'lewo', '↻': 'prawo', '◀': 'wstecz', '✗': 'x', '🔍': 'lupa', '🔎': 'lupa', '←': 'wstecz', '🚪': 'drzwi', '🧱': 'sciana', '🟫': 'podloga', '⬜': 'kwadrat', '◻': 'kwadrat', '🪟': 'okno', '💧': 'kropla', '❄': 'snieg', '☁': 'chmura', '⚡': 'piorun', '💬': 'dymek', '🎤': 'mik', '⏹': 'kwadrat', '🔄': 'powt', '🔐': 'klodka', '📂': 'teczka', '📭': 'pudlo', '↪': 'przekaz', '🛁': 'wanna', '🚿': 'wanna', '🚽': 'wanna', '🛏': 'lozko', '🍳': 'garnek', '🍽': 'garnek', '🪜': 'schody', '🌿': 'slonce', '🌇': 'slonce', '👔': 'teczka', '⏮': 'poczatek', '↩': 'cofnij', '✎': 'pisak', '⬆': 'gora', '🎬': '', '🏋': 'hantel', '📈': 'wzrost', '⚖': 'waga', '🧪': 'probowka', '🎉': '', '👏': '' };
  const R = new RegExp('(' + Object.keys(M).join('|') + ')\\uFE0F? ?', 'gu');
  const POMIN = 'script,style,textarea,option,title,svg,[contenteditable],[data-emoji]';
  const svg = (n) => `<svg class="ik ik-${n}" viewBox="0 0 24 24" aria-hidden="true">${D[n]}</svg>`;
  window.IKONA = (n) => svg(n);
  function tekst(t) {
    R.lastIndex = 0;
    if (t.parentElement?.matches('option[value]')) { const c = t.data.replace(R, ''); if (c !== t.data) t.data = c; return; } // lista wyboru nie pokaże ikony
    if (!R.test(t.data) || !t.parentElement || t.parentElement.closest(POMIN)) return;
    const s = document.createElement('template');
    s.innerHTML = t.data.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(R, (_, e) => (M[e] ? svg(M[e]) + ' ' : ''));
    t.replaceWith(s.content);
  }
  function przejdz(n) {
    if (n.nodeType === 3) return tekst(n);
    if (n.nodeType !== 1) return;
    const w = document.createTreeWalker(n, 4), l = [];
    while (w.nextNode()) l.push(w.currentNode);
    l.forEach(tekst);
  }
  przejdz(document.body);
  new MutationObserver((z) => z.forEach((m) => (m.type === 'characterData' ? tekst(m.target) : m.addedNodes.forEach(przejdz)))).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
