// ==UserScript==
// @name         Necessary Only
// @namespace    urn:userscript:necessary-only
// @version      1.1.0
// @description  Reject optional cookies using visible consent controls in iPhone and iPad Safari.
// @match        https://*/*
// @match        http://*/*
// @run-at       document-start
// @inject-into  content
// @grant        none
// ==/UserScript==

(() => {
  'use strict';

  // iPhone/iPad: save this .user.js file in the folder selected in the
  // Userscripts app. Enable its Safari extension on the websites you choose.
  // Edit CONFIG in the file to change the defaults for future page visits.
  const CONFIG = {
    // DNS hostnames only. An entry covers itself and its subdomains.
    // Example: ['example.org', 'checkout.example.net']
    excludedHosts: [],
    // false limits the script to refusal and explicit nonconsenting dismissal.
    managePreferences: true,
    // Repair only recognized CMP-owned locks left after a native action.
    repairLocks: true,
    // Console messages contain the provider and action, never page or form text.
    debug: false,
  };

  const host = location.hostname.toLowerCase().replace(/\.$/, '');
  const under = (name, domain) => name === domain || name.endsWith('.' + domain);
  const exclusions = CONFIG.excludedHosts.filter(s => typeof s === 'string').map(s => s.trim().toLowerCase().replace(/\.$/, '')).filter(Boolean);
  const excluded = name => exclusions.some(domain => under(name.toLowerCase().replace(/\.$/, ''), domain));
  function sourcepointFrame() {
    try { return /^sp_message_iframe_[\w-]+$/.test(window.frameElement?.id || ''); }
    catch { return false; }
  }
  const sourcepoint = under(host, 'privacy-mgmt.com') || under(host, 'sp-prod.net') || sourcepointFrame();
  const cmpFrame = sourcepoint || ['consent.trustarc.com', 'consent-pref.trustarc.com',
    'consent.cookiebot.com', 'cmp.quantcast.com', 'cmp.inmobi.com',
    'privacy-center.org', 'app.usercentrics.eu', 'cmp.usercentrics.eu'].some(d => under(host, d));

  // A separate instance runs in each permitted document. If an exclusion cannot
  // be checked across an origin boundary, leave that frame to the user.
  let opaqueFrame = false;
  function permittedFrame() {
    if (excluded(host)) return false;
    let w = window;
    while (w !== w.parent) {
      try {
        w = w.parent;
        if (excluded(w.location.hostname)) return false;
      } catch {
        opaqueFrame = true;
        if (!cmpFrame) return false;
        if (!exclusions.length) return true;
        const origins = location.ancestorOrigins;
        return !!origins?.length && Array.from(origins).every(origin => {
          const url = new URL(origin);
          return /^https?:$/.test(url.protocol) && !excluded(url.hostname);
        });
      }
    }
    return true;
  }
  try {
    if (!permittedFrame()) return;
  } catch { return; }

  // Surfaces, not whole SDK hosts. Button order, colour and "secondary" styles
  // do not identify an action. Inside a foreign dialog ownership starts over.
  const adapters = [
    ['OneTrust', '#onetrust-banner-sdk,#onetrust-pc-sdk'],
    ['Cookiebot', '#CybotCookiebotDialog'],
    ['Didomi', '#didomi-notice,#didomi-consent-popup,.didomi-popup-container'],
    ['Usercentrics', '[data-testid="uc-default-wall"],[data-testid="uc-banner"],[data-testid="uc-container"],[data-testid="uc-privacy-settings"]'],
    ['TrustArc', '#truste-consent-track,#truste-consent-banner,.trustarc-banner-content'],
    ['Quantcast', '#qc-cmp2-ui,.qc-cmp2-ui,#qc-cmp2-container'],
    ['CookieYes', '.cky-consent-bar,.cky-preference-center'],
    ['Complianz', '.cmplz-cookiebanner'],
    ['Osano', '.osano-cm-dialog,.osano-cm-info-dialog'],
    ['CookieConsent', '#cc-main .cm,#cc-main .pm'],
  ];
  if (sourcepoint) adapters.push(['Sourcepoint', '#notice,.message-container,.message']);
  const cookieSurfaces = '#cookie-banner,.cookie-banner,#cookie-consent,.cookie-consent,' +
    '#cookie-notice,.cookie-notice,#cookie-preferences,.cookie-preferences';
  const GENERIC = 'dialog,[popover],[role="dialog"],[aria-modal="true"],' + cookieSurfaces;
  const SURFACE = adapters.map(a => a[1]).concat(GENERIC).join(',');
  const HOSTS = '#usercentrics-root,#usercentrics-cmp-ui,usercentrics-root,usercentrics-cmp-ui,' +
    '#didomi-host,#cmpwrapper,cookie-banner,cookie-consent,consent-dialog';
  const DISCOVER = SURFACE + ',' + HOSTS;
  const ACTION = 'button,[role="button"],a,input[type="button"],input[type="submit"]';
  const TOGGLE = 'input[type="checkbox"],[role="switch"],[role="checkbox"]';
  const HEADING = 'h1,h2,h3,h4,h5,h6,[role="heading"]';
  const BAD_FIELD = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"])' +
    ':not([type="submit"]):not([type="hidden"]),textarea,[contenteditable="true"],[role="alertdialog"]';
  const GROUP = 'fieldset,details,[role="group"],[role="tabpanel"],[role="listitem"],li,tr';
  const normalize = str => (str || '').normalize('NFKC').toLowerCase()
    .replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().replace(/[.!。]+$/, '').trim();
  // Most documents have no consent UI. Build each vocabulary on first use.
  function words(str) {
    let set;
    return { has(value) { set ??= new Set(str.split('|').map(normalize)); return set.has(value); } };
  }
  const labels = {
    deny: words('reject all|decline all|deny all|refuse all|required only|required cookies only|essential only|strictly necessary only|accept necessary only|accept required only|use only essential cookies|reject all cookies|decline all cookies|reject optional cookies|reject all optional cookies|decline optional cookies|only necessary|necessary cookies only|only necessary cookies|use necessary cookies only|accept only necessary cookies|essential cookies only|only essential cookies|allow essential cookies only|reject non-essential cookies|tout refuser|refuser tout|uniquement les cookies nécessaires|alle ablehnen|alles ablehnen|nur notwendige cookies|nur erforderliche cookies|rechazar todo|rechazar todas|solo cookies necesarias|rifiuta tutto|rifiuta tutti|solo cookie necessari|rejeitar tudo|rejeitar todos|apenas cookies necessários|alles weigeren|alle cookies weigeren|alleen noodzakelijke cookies|odrzuć wszystkie|tylko niezbędne pliki cookie|odmítnout vše|odmietnuť všetky|avvisa alla|neka alla|avvis alle|afvis alle|hylkää kaikki|respinge tot|összes elutasítása|tümünü reddet|απόρριψη όλων|отклонить все|відхилити всі|すべて拒否|全て拒否|すべて拒否する|모두 거부|全部拒绝|全部拒絕'),
    shortDeny: words('reject|decline|deny|disagree|do not consent|i do not agree|refuser|ablehnen|rechazar|rifiuta|rejeitar|weigeren'),
    manage: words('cookie settings|cookie preferences|manage cookies|manage cookie preferences|manage cookie settings|manage preferences|manage choices|manage options|customize cookies|customise cookies|paramétrer les cookies|gérer mes choix|personnaliser mes choix|cookie-einstellungen|einstellungen verwalten|configurar cookies|gestionar preferencias|impostazioni cookie|gestisci preferenze|gerenciar preferências|gerir preferências|cookie-instellingen|voorkeuren beheren|ustawienia plików cookie|nastavení cookies'),
    save: words('save choices|save my choices|save preferences|save my preferences|save cookie preferences|save settings|confirm my choices|confirm selection|allow selection|enregistrer mes choix|enregistrer les préférences|auswahl speichern|einstellungen speichern|guardar preferencias|guardar selección|salva preferenze|salva le mie scelte|salvar preferências|guardar preferências|voorkeuren opslaan|zapisz preferencje|uložit nastavení'),
    dismiss: words('close without accepting cookies|dismiss without giving consent|continue without accepting cookies|fermer sans accepter les cookies'),
    accept: words('accept all|accept all cookies|allow all|allow all cookies|agree to all|tout accepter|alle akzeptieren|aceptar todo|aceptar todas|accetta tutti|accetta tutto|aceitar todos|alles accepteren|zaakceptuj wszystkie'),
  };
  const shortManage = words('settings|more information|more options|customize|customise|learn more|personnaliser|einstellungen|opciones|opzioni');
  const cookieTitle = words('cookies|cookie consent|cookie notice|cookie banner|cookie settings|cookie preferences|cookie policy|cookie choices|your cookie choices|your cookie preferences|manage cookies|manage cookie preferences|we use cookies|this website uses cookies|this site uses cookies|consentement aux cookies|paramètres des cookies|préférences de cookies|nous utilisons des cookies|cookie-einstellungen|wir verwenden cookies|configuración de cookies|preferencias de cookies|utilizamos cookies|impostazioni cookie|preferenze cookie|preferências de cookies|cookie-instellingen|we gebruiken cookies|ustawienia plików cookie|nastavení cookies');
  const groupTitle = words('cookie categories|categories of cookies|catégories de cookies|cookie-kategorien|categorías de cookies|categorie di cookie|categorias de cookies|cookiecategorieën');
  const allowGroup = words('select which cookies to allow|choose which cookies to allow|allow cookies in these categories|catégories de cookies à autoriser|zugelassene cookie-kategorien|categorías de cookies permitidas');
  const necessary = words('necessary|strictly necessary|essential|required|necessary cookies|strictly necessary cookies|essential cookies|nécessaires|strictement nécessaires|notwendig|unbedingt erforderlich|necesarias|estrictamente necesarias|necessari|strettamente necessari|necessários|noodzakelijk');
  const optional = words('analytics|statistics|marketing|advertising|personalization|personalisation|preferences|performance|tracking|targeting|social media|functional|analytics cookies|statistics cookies|marketing cookies|advertising cookies|personalization cookies|personalisation cookies|functional cookies|statistiques|publicité|personnalisation|préférences|statistik|werbung|präferenzen|estadísticas|publicidad|preferencias|statistiche|pubblicità|preferenze|estatísticas|publicidade|estatistieken|voorkeuren');
  const safeNotice = words('closing this notice does not grant consent|all optional cookies remain disabled when you close this notice|we only use strictly necessary cookies|nous utilisons uniquement des cookies strictement nécessaires');
  const riskyTitle = /\b(sign[ -]?in|log[ -]?in|password|checkout|payment|pay|security (?:check|warning)|verify your (?:age|identity)|age (?:check|verification)|subscribe|subscription|consent or pay|abonnement|paiement|mot de passe|altersprüfung|anmelden|pagar|suscri(?:bir|pción))\b/i;

  function names(el, includeText = true) {
    const list = [];
    if (includeText) list.push(el.localName === 'input' ? el.value : el.textContent);
    list.push(el.getAttribute('aria-label'), el.getAttribute('title'));
    const refs = el.getAttribute('aria-labelledby');
    if (refs) {
      const ids = refs.trim().split(/\s+/);
      if (ids.length > 8) return ['?'];
      const nodes = ids.map(id => el.getRootNode().getElementById(id));
      const surface = el.closest(SURFACE);
      if (nodes.some(node => !node || (surface && !surface.contains(node)))) return ['?'];
      list.push(nodes.map(node => node.textContent).join(' '));
    }
    return list.filter(s => s?.trim()).map(s => s.length <= 180 ? normalize(s) : '?');
  }
  const signatures = {
    OneTrust: '#onetrust-reject-all-handler,.ot-pc-refuse-all-handler,#onetrust-pc-btn-handler',
    Cookiebot: '#CybotCookiebotDialogBodyButtonDecline,#CybotCookiebotDialogBodyLevelButtonLevelOptinDeclineAll',
    Didomi: '#didomi-notice-disagree-button,#didomi-notice-learn-more-button',
    Usercentrics: '[data-testid="uc-deny-all-button"],[data-testid="uc-more-button"]',
    TrustArc: '#truste-consent-required,#truste-show-consent',
    Quantcast: '.qc-cmp2-summary-buttons,.qc-cmp2-footer',
    Sourcepoint: '.sp_choice_type_13,.sp_choice_type_REJECT_ALL,.sp_choice_type_12',
    CookieYes: '.cky-btn-reject', Complianz: '.cmplz-deny', Osano: '.osano-cm-denyAll',
    CookieConsent: '[data-role="necessary"]',
  };
  function provider(root) {
    const enclosing = adapters.find(a => root.matches(a[1]));
    if (enclosing) return enclosing[0];
    const signature = adapters.find(([name, selector]) => root.closest(selector) && root.querySelector(signatures[name]));
    if (signature) return signature[0];
    const hostEl = root.getRootNode().host;
    if (hostEl?.matches('#usercentrics-root,#usercentrics-cmp-ui,usercentrics-root,usercentrics-cmp-ui')) return 'Usercentrics';
    return 'Generic';
  }
  function headings(root) {
    const first = root.querySelector(HEADING);
    return names(root, false).concat(first && first.closest(SURFACE) === root ? names(first) : []);
  }
  function hasContext(root, vendor) {
    if (root.matches('html,body') || root.closest('[role="alertdialog"],[contenteditable="true"]')) return false;
    const titles = headings(root);
    const outer = root.parentElement?.closest('dialog,[role="dialog"],[aria-modal="true"]');
    if (titles.some(t => riskyTitle.test(t)) || root.querySelector(BAD_FIELD)
        || root.closest('form')?.querySelector(BAD_FIELD) || (outer && headings(outer).some(t => riskyTitle.test(t)))) return false;
    if (vendor === 'Generic') {
      if (!titles.length || !titles.every(t => cookieTitle.has(t))) return false;
      if (root.matches(cookieSurfaces) || titles.some(t => t !== 'cookies' && t !== 'cookie policy')) return true;
      const buttons = root.querySelectorAll(ACTION);
      return buttons.length <= 60 && Array.from(buttons).some(b => b.closest(SURFACE) === root &&
        names(b).some(n => n.includes('cookie') && (labels.deny.has(n) || labels.accept.has(n) || labels.manage.has(n))));
    }
    // A vendor container can be repurposed too. With a title present, require
    // a consent topic; with no informative title, require a second vendor hook.
    const named = titles.filter(t => !['dialog', 'modal', 'notice', 'banner'].includes(t));
    if (!named.length) return !!root.querySelector(signatures[vendor]);
    return named.every(t => cookieTitle.has(t) || labels.manage.has(t) ||
      /cookies?|consent|privacy|privacidade|privacidad|confidentialité|datenschutz|prywatnoś|soukromí|integritet|personvern|プライバシー|クッキー|개인정보|쿠키|隐私|隱私/.test(t));
  }

  // A DOM node can exist, have a bounding box and still be behind a different
  // modal. Check the composed ancestry and hit-test the actual action.
  function parentOf(el) { return el.assignedSlot || el.parentElement || el.getRootNode().host || null; }
  function visible(el) {
    if (!el.isConnected) return false;
    const nativeCheck = typeof el.checkVisibility === 'function';
    for (let p = el; p; p = parentOf(p)) {
      if (p.hidden || p.hasAttribute('inert') || p.getAttribute('aria-hidden') === 'true' ||
          (p.localName === 'dialog' && !p.hasAttribute('open'))) return false;
      if (!nativeCheck) {
        const css = p.ownerDocument.defaultView.getComputedStyle(p);
        if (css.display === 'none' || css.visibility !== 'visible' || css.opacity === '0') return false;
      }
    }
    if (nativeCheck && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true,
      opacityProperty: true, visibilityProperty: true })) return false;
    return Array.from(el.getClientRects()).some(r => r.width > 0 && r.height > 0);
  }
  function hit(el, state, point) {
    if (!visible(el)) return null;
    const r = el.getBoundingClientRect();
    const view = el.ownerDocument.defaultView;
    const vp = view.visualViewport;
    // A keyboard can cover part of the layout viewport. During a pinch or
    // pan, use only coordinates inside both possible client-coordinate ranges.
    const left = Math.max(r.left, 0, vp?.offsetLeft ?? 0);
    const top = Math.max(r.top, 0, vp?.offsetTop ?? 0);
    let right = Math.min(r.right, view.innerWidth);
    let bottom = Math.min(r.bottom, view.innerHeight);
    if (vp) {
      right = Math.min(right, vp.width, vp.offsetLeft + vp.width);
      bottom = Math.min(bottom, vp.height, vp.offsetTop + vp.height);
    }
    const x = point ? point.x : (left + right) / 2;
    const y = point ? point.y : (top + bottom) / 2;
    if (!(x >= left && x < right && y >= top && y < bottom)) {
      if (vp) state.nextViewport = vp;
      return null;
    }
    for (let node = el; node;) {
      const tree = node.getRootNode();
      const front = tree.elementFromPoint?.(x, y);
      if (!front || !node.contains(front)) return null;
      node = tree.host;
    }
    return { x, y };
  }
  function parentPoint(frame, child, point) {
    const parent = frame.ownerDocument.defaultView;
    const style = parent.getComputedStyle(frame);
    for (let n = frame; n; n = parentOf(n)) {
      const css = n === frame ? style : parent.getComputedStyle(n);
      if ((css.rotate && css.rotate !== 'none') || (css.scale && css.scale !== 'none') ||
          (css.perspective && css.perspective !== 'none')) return null;
      if (css.transform && css.transform !== 'none') {
        if (!parent.DOMMatrixReadOnly) return null;
        const m = new parent.DOMMatrixReadOnly(css.transform);
        if (!m.is2D || m.b !== 0 || m.c !== 0 || !(m.a > 0 && m.d > 0)) return null;
      }
    }
    const pl = parseFloat(style.paddingLeft), pt = parseFloat(style.paddingTop);
    const width = frame.clientWidth - pl - parseFloat(style.paddingRight);
    const height = frame.clientHeight - pt - parseFloat(style.paddingBottom);
    if (!(frame.offsetWidth > 0 && frame.offsetHeight > 0 &&
          Math.abs(width - child.innerWidth) <= 1 && Math.abs(height - child.innerHeight) <= 1)) return null;
    const r = frame.getBoundingClientRect();
    return {
      x: r.left + (frame.clientLeft + pl + point.x) * r.width / frame.offsetWidth,
      y: r.top + (frame.clientTop + pt + point.y) * r.height / frame.offsetHeight,
    };
  }
  const editingTypes = new Set(['text', 'search', 'url', 'tel', 'email', 'password', 'number',
    'date', 'datetime-local', 'time', 'week', 'month']);
  function activeEditor(doc) {
    let el = doc.activeElement;
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    if (el && (el.isContentEditable || el.localName === 'textarea' || el.localName === 'select' ||
        (el.localName === 'input' && editingTypes.has(el.type)))) return el;
    return null;
  }
  function readyToClick(el, state) {
    let point = hit(el, state);
    let doc = el.ownerDocument;
    while (point && !doc.hidden) {
      const editor = activeEditor(doc);
      if (editor) {
        state.nextEditor = editor;
        return false;
      }
      const view = doc.defaultView;
      if (view === view.parent) return true;
      let frame;
      try { frame = view.frameElement; } catch { return opaqueFrame && cmpFrame; }
      if (!frame) return opaqueFrame && cmpFrame;
      point = parentPoint(frame, view, point);
      if (point) point = hit(frame, state, point);
      doc = frame.ownerDocument;
    }
    return false;
  }
  function disabled(el) {
    for (let p = el; p; p = parentOf(p)) {
      if (p.getAttribute('aria-disabled') === 'true' || p.hasAttribute('inert')) return true;
    }
    return el.matches(':disabled');
  }
  function safeButton(el, root) {
    const group = el.closest(GROUP);
    if (group && root.contains(group)) return false;
    if (el.closest('a[href],[download],[target],[formaction],[data-href],[data-url],[onclick],[popovertarget],[commandfor],label')) return false;
    if (el.matches('input') && el.type !== 'button') return false;
    if (el.form && el.type !== 'button') return false;
    if (el.querySelector('a[href],input,button,[role="button"]') || disabled(el)) return false;
    return typeof el.click === 'function';
  }

  // Contradictory visible and accessible names veto even a known provider ID.
  // A Sourcepoint action code, if present, must also match the action.
  const semantic = {
    accept: '#onetrust-accept-btn-handler,#accept-recommended-btn-handler,#CybotCookiebotDialogBodyButtonAccept,' +
      '#CybotCookiebotDialogBodyLevelButtonLevelOptinAllowAll,#didomi-notice-agree-button,#truste-consent-button,' +
      '[data-testid="uc-accept-all-button"],.cky-btn-accept,.cmplz-accept,.osano-cm-accept-all,[data-role="all"],[data-cc="accept-all"]',
    deny: '#onetrust-reject-all-handler,.ot-pc-refuse-all-handler,#CybotCookiebotDialogBodyButtonDecline,' +
      '#CybotCookiebotDialogBodyLevelButtonLevelOptinDeclineAll,#didomi-notice-disagree-button,#truste-consent-required,' +
      '[data-testid="uc-deny-all-button"],.cky-btn-reject,.cmplz-deny,.osano-cm-denyAll,[data-role="necessary"]',
    manage: '#onetrust-pc-btn-handler,#didomi-notice-learn-more-button,#truste-show-consent,' +
      '[data-testid="uc-more-button"],.cky-btn-customize,.cmplz-view-preferences,[data-cc="show-preferencesModal"]',
    save: '.save-preference-btn-handler,#CybotCookiebotDialogBodyLevelButtonLevelOptinAllowallSelection,' +
      '#CybotCookiebotDialogBodyLevelButtonAccept,[data-testid="uc-save-button"],.cky-btn-preferences,.cmplz-save-preferences',
  };
  const actionCodes = {
    deny: /^(?:reject|refuse|deny|decline)(?:all|optional|allcookies)?$|^(?:necessary|necessaryonly|acceptnecessary|essentialonly)$/,
    manage: /^(?:manage(?:preferences|options|choices)?|settings|customize|preferences|showpreferencesmodal)$/,
    save: /^(?:save(?:choices|preferences|settings|selection)?|confirmselection|allowselection)$/,
    dismiss: /^(?:dismisswithoutconsent|closewithoutaccepting)$/,
  };
  function intent(el, vendor, ns) {
    if (!ns.length) return null;
    const kind = ['deny', 'manage', 'save', 'dismiss'].find(k => ns.every(n =>
      labels[k].has(n) || (k === 'deny' && vendor !== 'Generic' && labels.shortDeny.has(n)) ||
      (k === 'manage' && shortManage.has(n) && (el.matches(semantic.manage) ||
        (vendor === 'Quantcast' && el.closest('.qc-cmp2-summary-buttons'))))));
    if (!kind) return null;
    for (const [other, selector] of Object.entries(semantic)) {
      if (kind !== other && el.matches(selector)) return null;
    }
    for (const attr of ['data-action', 'data-consent-action', 'data-cookie-action', 'data-cc']) {
      const code = el.getAttribute(attr);
      if (code !== null && !actionCodes[kind].test(code.toLowerCase().replace(/[\s_-]+/g, ''))) return null;
    }
    // Publisher-supplied machine hints can veto a name, never authorize a click.
    const cookiebotSave = kind === 'save' && ['CybotCookiebotDialogBodyLevelButtonAccept',
      'CybotCookiebotDialogBodyLevelButtonLevelOptinAllowallSelection'].includes(el.id);
    const hints = [cookiebotSave ? '' : el.id, el.getAttribute('class'), el.getAttribute('name'), el.getAttribute('data-action'),
      el.getAttribute('data-consent-action'), el.getAttribute('data-cookie-action'), el.getAttribute('data-testid')].filter(Boolean).join(' ')
      .replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
    if (/(?:^|[^a-z])(?:accept(?:-?all)?|agree|subscribe|purchase|checkout|allow-?all)(?:[^a-z]|$)/.test(hints)) return null;
    const codes = Array.from(el.classList).filter(c => c.startsWith('sp_choice_type_'));
    if (codes.length || vendor === 'Sourcepoint') {
      const valid = kind === 'deny' ? ['sp_choice_type_13', 'sp_choice_type_REJECT_ALL']
        : kind === 'manage' ? ['sp_choice_type_12', 'sp_choice_type_SHOW_PRIVACY_MANAGER'] : [];
      if (!codes.length || !codes.every(c => valid.includes(c))) return null;
    }
    return kind;
  }

  function actions(state) {
    const { root, vendor } = state;
    const buttons = root.querySelectorAll(ACTION);
    if (buttons.length > 60) return {};
    const found = {};
    const rank = {};
    for (const el of buttons) {
      if (el.closest(SURFACE) !== root) continue;
      const ns = names(el);
      if (ns.some(n => riskyTitle.test(n))) return {};
      const kind = intent(el, vendor, ns);
      if (!kind || !safeButton(el, root) || !hit(el, state)) continue;
      const score = semantic[kind] && el.matches(semantic[kind]) ? 2 : 1;
      if (score > (rank[kind] || 0)) {
        found[kind] = el;
        rank[kind] = score;
      } else if (score === rank[kind]) found[kind] = null; // ambiguous scope
    }
    return found;
  }

  // Known Cookiebot schema, or a flat fieldset explicitly titled Cookie
  // categories. Inventory the entire panel, including hidden controls. A
  // partial panel, inverted label, second tab, or extra switch vetoes saving.
  const cbPrefix = 'CybotCookiebotDialogBodyLevelButton';
  const cbGroups = ['Necessary', 'Preferences', 'Statistics', 'Marketing'];
  function categoryNames(el) {
    const ns = names(el, el.localName !== 'input');
    if (el.labels) for (const label of el.labels) ns.push(...names(label));
    return ns;
  }
  function checked(el) {
    const aria = el.getAttribute('aria-checked');
    if (el.matches('input[type="checkbox"]')) {
      if (el.indeterminate || (aria !== null && aria !== String(el.checked))) return null;
      return el.checked;
    }
    return aria === 'true' ? true : aria === 'false' ? false : null;
  }
  function inventory(root, vendor, save) {
    const all = Array.from(root.querySelectorAll(TOGGLE));
    if (all.length < 2 || all.length > 20 || root.querySelector('select,iframe,details,[role="tab"],[role="combobox"],[role="listbox"],[role="slider"],[role="radio"],input[type="radio"],[aria-expanded],[aria-pressed],input[type="hidden"]')) return null;
    const cookiebot = vendor === 'Cookiebot' && [
      cbPrefix + 'LevelOptinAllowallSelection', cbPrefix + 'Accept',
    ].includes(save.id);
    let positiveGroup = false;
    if (cookiebot) {
      if (all.length !== cbGroups.length || !cbGroups.every(g => all.some(e => e.id === cbPrefix + g))) return null;
    } else {
      const sets = root.querySelectorAll('fieldset');
      if (sets.length !== 1 || sets[0].disabled || !all.every(el => sets[0].contains(el))) return null;
      const legend = normalize(sets[0].querySelector(':scope > legend')?.textContent);
      positiveGroup = allowGroup.has(legend);
      if (!positiveGroup && !groupTitle.has(legend)) return null;
      // Explanatory text and extra widgets can reverse the meaning of a switch.
      // Accept only the legend, category labels and simple presentation markup.
      if (sets[0].matches('[aria-describedby],[aria-description]') ||
          sets[0].querySelector('[aria-describedby],[aria-description],p,small,aside,[role="note"]')) return null;
      // Refuse custom widgets, unlabeled focus targets and unaccounted-for copy
      // (for example, an instruction that checking a category means opting out).
      const fields = sets[0].querySelectorAll('*');
      if (fields.length > 100) return null;
      for (const field of fields) {
        if (!['legend', 'label', 'input', 'button', 'span', 'div', 'strong', 'b'].includes(field.localName)
            || field.shadowRoot || (field.localName === 'label' && !all.includes(field.control))
            || (field.hasAttribute('role') && !all.includes(field))
            || (field.hasAttribute('tabindex') && !all.includes(field))) return null;
      }
      const walker = document.createTreeWalker(root, 5); // SHOW_ELEMENT | SHOW_TEXT
      let count = 0;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (++count > 240) return null;
        if (node.nodeType === 1) {
          if (node.localName.includes('-') || node.shadowRoot || node.hasAttribute('onclick')) return null;
          continue;
        }
        if (!node.textContent.trim()) continue;
        const parent = node.parentElement;
        if (sets[0].contains(parent)) {
          if (!parent.closest('legend,label,[role="checkbox"],[role="switch"]')) return null;
        } else if (!parent.closest(ACTION)) {
          const heading = parent.closest(HEADING);
          if (!heading || !cookieTitle.has(normalize(heading.textContent))) return null;
        }
      }
    }
    // A separate vendor screen or unnamed action can conceal additional choices.
    for (const el of root.querySelectorAll(ACTION)) {
      if (all.includes(el) || el === save) continue;
      const ns = names(el);
      if (!ns.length || !ns.every(n => labels.accept.has(n))) return null;
    }
    const result = [];
    const keys = new Set();
    let requiredCount = 0;
    for (const el of all) {
      if (el.localName === 'input' && !el.matches('input[type="checkbox"]')) return null;
      if (!['input', 'button', 'span', 'div'].includes(el.localName) || el.closest('a[href],[onclick],[data-href],[data-url]')) return null;
      const wrapper = el.closest('a,button');
      if (el.closest(SURFACE) !== root || (wrapper && wrapper !== el)
          || (el.form && el.localName === 'button' && el.type !== 'button')
          || el.matches('[onfocus],[formaction],[popovertarget],[commandfor]')) return null;
      const raw = categoryNames(el);
      const ns = raw.map(n => n.replace(/^(?:allow|enable) /, ''));
      const hints = [el.id, el.getAttribute('name'), el.getAttribute('data-action')].join(' ');
      if (/opt[-_ ]?out|object|disable|reject|block|deny/i.test(hints)) return null;
      const required = cookiebot ? el.id === cbPrefix + 'Necessary' : ns.length && ns.every(n => necessary.has(n));
      const dictionary = required ? necessary : optional;
      if ((!cookiebot && !ns.length) || ns.some(n => !dictionary.has(n))) return null;
      if (cookiebot && !el.matches('input[type="checkbox"]')) return null;
      const key = cookiebot ? el.id : ns[0];
      const on = checked(el);
      if (keys.has(key) || on === null) return null;
      keys.add(key);
      if (required) {
        if (!on || (!cookiebot && !disabled(el))) return null;
        requiredCount++;
      } else {
        // A positive, interactive representation is required even for OFF.
        if ((!cookiebot && !positiveGroup && !raw.every(n => /^(allow|enable) /.test(n)))
            || disabled(el) || !visible(el)) return null;
        result.push({ el, key, on });
      }
    }
    return requiredCount === 1 && result.length ? result : null;
  }

  const trace = (vendor, action) => {
    if (CONFIG.debug) console.debug('[Necessary Only]', vendor, action);
  };
  const panels = new Map();        // connected surfaces only
  const trees = new Map();         // document and connected open shadow roots
  const pending = new Set();
  const repairedVeils = new Map(); // at most one captured OneTrust veil per panel
  const recent = new Map();        // bounded by the document action quota
  const attributes = ['hidden', 'open', 'inert', 'style', 'class', 'role', 'disabled',
    'checked', 'aria-hidden', 'aria-disabled', 'aria-checked', 'aria-label',
    'aria-labelledby', 'aria-busy', 'aria-expanded', 'value', 'id', 'type', 'href'];
  let running = false;
  let manuallyControlled = false;
  let actionCount = 0;
  let frame = 0;
  let intersections;

  function schedule(state) {
    if (!running || manuallyControlled || !state || document.hidden) return;
    pending.add(state);
    if (!frame) frame = requestAnimationFrame(flush);
  }
  // Listen only while a candidate is clipped or a person is editing a field.
  // Resize and scroll notifications share the panel's existing animation frame.
  function mobileListeners(state, viewport, editor) {
    if (state.viewport !== viewport) {
      for (const type of ['resize', 'scroll']) {
        state.viewport?.removeEventListener(type, state.wake);
        viewport?.addEventListener(type, state.wake, { passive: true });
      }
      state.viewport = viewport;
    }
    if (state.editor !== editor) {
      state.editor?.removeEventListener('blur', state.wake);
      editor?.addEventListener('blur', state.wake, { passive: true });
      state.editor = editor;
    }
  }
  function flush() {
    frame = 0;
    const batch = Array.from(pending);
    pending.clear();
    for (const state of batch) {
      if (!running || !panels.has(state.root)) continue;
      state.nextViewport = null;
      state.nextEditor = null;
      try { process(state); }
      catch { trace(state.vendor, 'unsupported interface'); }
      const active = running && panels.get(state.root) === state && !state.finished;
      mobileListeners(state, active ? state.nextViewport : null, active ? state.nextEditor : null);
      state.nextViewport = null;
      state.nextEditor = null;
    }
  }
  function observePanel(state, live) {
    state.observer.disconnect();
    state.live = live;
    state.observer.observe(state.root, live
      ? { attributes: true, attributeFilter: attributes, subtree: true, characterData: true }
      : { attributes: true, attributeFilter: ['hidden', 'open', 'style', 'class', 'aria-hidden', 'inert'] });
    // The tree observer already supplies childList for both modes.
  }
  function shown(root) {
    if (visible(root)) return true;
    // Some SDK wrappers have no box of their own and position their panel children.
    const first = root.querySelector(ACTION);
    return !!first && visible(first);
  }
  function captureLocks(state) {
    if (!CONFIG.repairLocks) return null;
    const cls = { OneTrust: 'ot-overflow-hidden', Didomi: 'didomi-popup-open' }[state.vendor];
    if (!cls) return null;
    const locked = [document.body, document.documentElement].filter(el => el?.classList.contains(cls));
    const sdk = state.root.closest('#onetrust-consent-sdk');
    const veil = sdk?.querySelector('.onetrust-pc-dark-filter');
    const backdrop = veil && !veil.hidden && visible(veil) ? veil : null;
    return locked.length || backdrop ? { cls, locked, backdrop, sdk } : null;
  }
  function finishLocks(state) {
    const locks = state.locks;
    state.locks = null;
    if (!locks) return;
    // Native code gets the first opportunity to clean up. A competing modal
    // keeps ownership of the page. Never clear generic overflow, inert or focus.
    for (const [tree] of trees) {
      for (const dialog of tree.querySelectorAll(SURFACE + ',[role="alertdialog"]')) {
        if (dialog !== state.root && shown(dialog)) return;
      }
    }
    for (const el of locks.locked) {
      if (el.classList.contains(locks.cls)) el.classList.remove(locks.cls);
    }
    const veil = locks.backdrop;
    if (veil?.isConnected && locks.sdk.contains(veil) && !veil.hidden && visible(veil) && !veil.childElementCount) {
      veil.hidden = true;
      repairedVeils.set(veil, locks.sdk);
    }
  }
  function returnVeils(root) {
    for (const [veil, sdk] of repairedVeils) {
      if (!veil.isConnected || !veil.hidden) repairedVeils.delete(veil);
      else if (sdk.contains(root) && provider(root) === 'OneTrust' && shown(root)) {
        veil.hidden = false;
        repairedVeils.delete(veil);
      }
    }
  }

  // Record intent before native click(), which can synchronously rerender.
  // Replaced DOM nodes cannot reset the short action cooldown. The hard quota
  // also bounds a faulty CMP that continually constructs new category names.
  function act(state, kind, el, key = kind) {
    const token = state.vendor + '|' + location.pathname + '|' + key;
    const now = performance.now();
    if (actionCount >= 40) { stop(); return; }
    if (state.steps.has(key) || (recent.has(token) && now - recent.get(token) < 8000)) return;
    if (document.hidden || !el.isConnected || el.ownerDocument !== document || disabled(el)
        || (opaqueFrame && !state.intersects) || !readyToClick(el, state)) return;
    state.steps.add(key);
    recent.set(token, now);
    actionCount++;
    if (['deny', 'save', 'dismiss'].includes(kind)) {
      state.finished = true;
      state.locks = captureLocks(state);
      observePanel(state, false);
    }
    trace(state.vendor, kind);
    el.click();
    schedule(state); // one settlement frame; further retries need fresh evidence
  }

  function process(state) {
    const { root } = state;
    if (!root.isConnected || root.ownerDocument !== document || document.hidden) return;
    // SPA frameworks can recycle a consent element for a completely different
    // task. No provider identity or cleanup authority survives such a change.
    if (!root.matches(SURFACE)) {
      state.locks = null;
      forget(state);
      return;
    }
    const vendor = provider(root);
    if (vendor !== state.vendor) {
      state.vendor = vendor;
      state.locks = null;
      state.finished = false;
      state.steps.clear();
      state.snapshot = null;
    }
    if (!shown(root)) {
      if (state.finished) finishLocks(state);
      state.finished = false;
      state.steps.clear();
      state.snapshot = null;
      if (state.live) observePanel(state, false);
      return;
    }
    if (state.finished) return;
    if (!state.live) observePanel(state, true);
    if (repairedVeils.size) returnVeils(root);
    if (!hasContext(root, vendor) || root.closest('[aria-busy="true"]') || root.querySelector('[aria-busy="true"]')) return;
    const found = actions(state);
    if (found.deny) { act(state, 'deny', found.deny); return; }
    if (CONFIG.managePreferences && found.save) {
      const group = inventory(root, vendor, found.save);
      if (!group) { state.snapshot = null; return; }
      const enabled = group.find(item => item.on);
      if (enabled) {
        state.snapshot = null;
        act(state, 'disable category', enabled.el, 'off:' + enabled.key);
        return;
      }
      // Re-read every value, the controls' identities and their labels on a
      // subsequent paint. A detached toggle or a partial rerender invalidates it.
      const last = state.snapshot;
      if (last?.save === found.save && group.length === last.group.length &&
          group.every((item, i) => item.el === last.group[i].el && item.key === last.group[i].key)) {
        act(state, 'save', found.save);
      } else {
        state.snapshot = { save: found.save, group };
        schedule(state);
      }
      return;
    }
    state.snapshot = null;
    if (CONFIG.managePreferences && found.manage) { act(state, 'manage', found.manage); return; }
    if (found.dismiss && !found.save && !found.manage && !root.querySelector(TOGGLE)) {
      const notes = Array.from(root.querySelectorAll('p,[role="note"]'));
      if (!notes.length || notes.length > 8 || root.querySelectorAll(ACTION).length !== 1 ||
          !notes.every(n => n.closest(SURFACE) === root && visible(n) && safeNotice.has(normalize(n.textContent)))) return;
      // An extra line of implied-consent wording contradicts a safe-looking close.
      const walker = document.createTreeWalker(root, 4);
      for (let text = walker.nextNode(); text; text = walker.nextNode()) {
        if (!text.textContent.trim()) continue;
        const parent = text.parentElement;
        const title = parent.closest(HEADING);
        if (!found.dismiss.contains(parent) && !notes.some(n => n.contains(parent)) &&
            !(title && cookieTitle.has(normalize(title.textContent)))) return;
      }
      act(state, 'dismiss', found.dismiss);
    }
  }

  function remember(root) {
    if (!running || !root.isConnected || root.ownerDocument !== document) return;
    let state = panels.get(root);
    if (!state) {
      if (panels.size >= 20) return;
      const vendor = provider(root);
      // A generic modal can get its heading in a later mutation. The discovery
      // observer will revisit it then, without a permanent observer on every modal.
      if (vendor === 'Generic' && !hasContext(root, vendor)) return;
      state = { root, vendor, observer: new MutationObserver(() => schedule(state)),
        steps: new Set(), finished: false, live: false, snapshot: null, locks: null };
      panels.set(root, state);
      state.wake = () => schedule(state);
      for (const type of panelEvents) root.addEventListener(type, state.wake, true);
      observePanel(state, false);
      intersections?.observe(root);
    }
    schedule(state);
  }
  const panelEvents = ['transitionend', 'animationend', 'change', 'toggle'];
  function disconnectPanel(state) {
    mobileListeners(state, null, null);
    state.observer.disconnect();
    for (const type of panelEvents) state.root.removeEventListener(type, state.wake, true);
  }
  function forget(state) {
    disconnectPanel(state);
    intersections?.unobserve(state.root);
    panels.delete(state.root);
    pending.delete(state);
    if (state.finished) finishLocks(state);
  }
  function detachMissing() {
    for (const [tree, observer] of trees) {
      if (tree.host && (!tree.host.isConnected || tree.host.ownerDocument !== document)) {
        observer.disconnect();
        trees.delete(tree);
      }
    }
    for (const state of panels.values()) {
      if (!state.root.isConnected || state.root.ownerDocument !== document) forget(state);
      else if (state.editor && !state.editor.isConnected) schedule(state);
    }
    for (const veil of repairedVeils.keys()) if (!veil.isConnected) repairedVeils.delete(veil);
  }
  function inspect(el) {
    if (el.shadowRoot) watchTree(el.shadowRoot);
    if (el.matches(SURFACE)) remember(el);
  }
  function scan(branch) {
    if (branch.nodeType === 1) inspect(branch);
    if (branch.childElementCount) for (const el of branch.querySelectorAll(DISCOVER)) inspect(el);
  }
  function watchTree(tree) {
    if (trees.has(tree) || trees.size >= 32) return;
    const observer = new MutationObserver(records => {
      const added = new Set();
      const changed = new Set();
      const targets = new Set();
      let removed = false;
      for (const record of records) {
        const target = record.target;
        if (target.nodeType === 1) targets.add(target);
        for (const node of record.addedNodes) if (node.nodeType === 1) added.add(node);
        if (!removed && record.removedNodes.length) removed = true;
      }
      if (removed && (panels.size || trees.size > 1 || repairedVeils.size)) detachMissing();
      for (const target of targets) {
        const root = target.closest(SURFACE);
        if (root) changed.add(root);
        if (target.shadowRoot) watchTree(target.shadowRoot);
      }
      for (const root of changed) remember(root);
      // Frameworks may report both a wrapper and its inserted descendants.
      // Query each outer added subtree once. Never rescan the page in this path.
      for (const node of added) {
        if (!node.isConnected) continue;
        if (added.size > 1) {
          let p = node.parentElement;
          while (p && !added.has(p)) p = p.parentElement;
          if (p) continue;
        }
        scan(node);
      }
    });
    trees.set(tree, observer);
    observer.observe(tree, { subtree: true, childList: true });
    scan(tree);
  }

  function stop(keepVeils = false) {
    running = false;
    cancelAnimationFrame(frame);
    frame = 0;
    pending.clear();
    for (const o of trees.values()) o.disconnect();
    trees.clear();
    for (const state of panels.values()) disconnectPanel(state);
    panels.clear();
    intersections?.disconnect();
    // Undo only our temporary veil repair when giving up the document.
    if (!keepVeils) {
      for (const veil of repairedVeils.keys()) if (veil.isConnected && veil.hidden) veil.hidden = false;
      repairedVeils.clear();
    }
  }
  function start() {
    if (running || manuallyControlled || !document.documentElement) return;
    running = true;
    if (typeof IntersectionObserver === 'function') {
      intersections = new IntersectionObserver(entries => {
        for (const entry of entries) {
          const state = panels.get(entry.target);
          if (state) {
            state.intersects = entry.isIntersecting && entry.intersectionRect.width > 0 && entry.intersectionRect.height > 0;
            schedule(state);
          }
        }
      });
    }
    watchTree(document);
  }
  function userInput(event) {
    if (!event.isTrusted || manuallyControlled) return;
    if (event.type === 'keydown' && !['Enter', ' ', 'Escape', 'Tab'].includes(event.key)) return;
    const path = event.composedPath();
    const inPanel = path.some(node => panels.has(node) || (node.nodeType === 1 && node.matches(SURFACE) &&
      hasContext(node, provider(node))));
    const control = path.find(node => node.nodeType === 1 && node.matches(ACTION));
    // Respect a person deliberately reopening settings from a footer or widget.
    const external = !inPanel && control && (control.matches('.ot-sdk-show-settings,#ot-sdk-btn,.cky-btn-revisit,.cmplz-manage-consent,[data-testid="uc-privacy-button"]') ||
      names(control).some(n => n.includes('cookie') && (cookieTitle.has(n) || labels.manage.has(n))));
    if (inPanel || external) {
      manuallyControlled = true;
      for (const type of inputEvents) document.removeEventListener(type, userInput, true);
      stop();
      trace('Document', 'manual control');
    }
  }
  const inputEvents = ['PointerEvent' in window ? 'pointerdown' : 'touchstart', 'keydown', 'click'];
  for (const type of inputEvents) {
    document.addEventListener(type, userInput, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) for (const state of panels.values()) schedule(state);
  });
  // An SDK can attach an open shadow root to an existing host without a
  // light-DOM mutation. Use its ready event; never wrap attachShadow or history.
  window.addEventListener('UC_UI_INITIALIZED', () => {
    if (running) for (const hostEl of document.querySelectorAll(HOSTS)) inspect(hostEl);
  });
  window.addEventListener('pagehide', event => stop(event.persisted));
  window.addEventListener('pageshow', event => { if (event.persisted) start(); });
  // Observe after parsing. This avoids watching every parser insertion and
  // clicking static server markup before deferred scripts attach their handlers.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
