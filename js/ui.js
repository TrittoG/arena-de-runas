// Pantallas: menú, elección de equipo y combate.
(function () {
  const D = window.DATA, E = window.ENGINE, AI = window.AI;
  const app = document.getElementById('app');
  const EMBLEMS = window.RETRATOS || {};
  const SPEEDS = [{ name: 'Lento', ms: 1700 }, { name: 'Normal', ms: 1100 }, { name: 'Rápido', ms: 550 }];

  // Preferencias que se recuerdan en este navegador (si se puede).
  const store = {
    get(k, d) { try { const v = localStorage.getItem('arena.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('arena.' + k, JSON.stringify(v)); } catch (e) { /* sin memoria, no pasa nada */ } },
  };
  let speed = store.get('speed', 1);
  if (!SPEEDS[speed]) speed = 1;
  let consoleOpen = store.get('console', true);

  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // Ícono de un poder: una imagen propia si el JSON trae "image", si no el emoji.
  const icon = (s) => (s.image ? `<img class="ico" src="${esc(s.image)}" alt="">` : s.icon);
  const RAYS = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<path transform="rotate(${k * 45} 50 50)" d="M50 50L150 30L150 70Z"/>`).join('');
  function portrait(id) {
    const h = D.BY_ID[id];
    if (h.image) return `<img class="portrait" src="${esc(h.image)}" alt="${esc(h.name)}">`;
    // Héroe sin dibujo propio: su inicial sobre su color.
    const emblem = EMBLEMS[id] || `<text x="50" y="70" font-size="56" font-weight="800" text-anchor="middle" fill="#fff" stroke="#1d1b16" stroke-width="2">${esc(h.name[0].toUpperCase())}</text>`;
    return `<svg class="portrait" viewBox="0 0 100 100" role="img" aria-label="${esc(h.name)}">
      <rect width="100" height="100" fill="${esc(h.color)}"/><g fill="#fff" opacity=".16">${RAYS}</g>${emblem}</svg>`;
  }
  const shuffled = (list) => [...list].sort(() => Math.random() - 0.5);

  // me = qué equipo soy (0 salvo el invitado de una partida online). net = conexión online, o null.
  let me = 0, net = null, screen = 'menu', lobby = {};
  // El motor marca cada nombre con su equipo; acá se le agrega "rival" al que no es mío.
  function loc(text) {
    return String(text)
      .replace(/\u27e6fin\u27e7/g, () => (state.winner === 'draw' ? 'Empate.' : state.winner === me ? '¡Ganaste!' : 'Perdiste.'))
      .replace(/\u27e6(\d)\|([^\u27e7]*)\u27e7/g, (m, t, name) => name + (+t === me ? '' : ' rival'));
  }

  // ---------- Menú ----------
  let howOpen = false;
  let level = store.get('level', 'normal');
  if (!AI.LEVELS.some((l) => l.id === level)) level = 'normal';

  // ---------- Cuenta y estadísticas (se guardan en este navegador) ----------
  const blankStats = () => ({ bot: { facil: [0, 0, 0], normal: [0, 0, 0], dificil: [0, 0, 0] }, online: [0, 0, 0], heroes: {}, streak: 0, best: 0 });
  let profile = store.get('profile', null);
  let stats = Object.assign(blankStats(), store.get('stats', {}));
  let recorded = false;
  // Anota el resultado de la partida que acaba de terminar: [ganadas, perdidas, empatadas].
  function recordGame() {
    if (recorded || !profile || state.winner === null) return;
    recorded = true;
    const k = state.winner === 'draw' ? 2 : state.winner === me ? 0 : 1;
    (net ? stats.online : stats.bot[level])[k]++;
    for (const h of state.teams[me].heroes) {
      const e = stats.heroes[h.id] || (stats.heroes[h.id] = [0, 0]);
      e[0]++;
      if (k === 0) e[1]++;
    }
    stats.streak = k === 0 ? stats.streak + 1 : 0;
    stats.best = Math.max(stats.best, stats.streak);
    store.set('stats', stats);
  }
  const pct = (w, n) => (n ? Math.round((100 * w) / n) + '%' : '—');
  let profileMsg = '';
  function renderProfile() {
    screen = 'profile';
    app.className = 'screen-profile';
    const row = (name, r) => `<tr><td>${name}</td><td>${r[0] + r[1] + r[2]}</td><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${pct(r[0], r[0] + r[1] + r[2])}</td></tr>`;
    const all = [...Object.values(stats.bot), stats.online].reduce((a, r) => [a[0] + r[0], a[1] + r[1], a[2] + r[2]], [0, 0, 0]);
    const heroes = Object.entries(stats.heroes).filter(([id]) => D.BY_ID[id]).sort((a, b) => b[1][0] - a[1][0]);
    app.innerHTML = `
      <header class="bar"><button class="btn small ghost" id="back">← Menú</button><h2>${profile ? esc(profile.name) : 'Crear cuenta'}</h2></header>
      <div class="profile">
        ${profile ? `
        <section class="panel">
          <div class="bigstats">
            <div><b>${all[0] + all[1] + all[2]}</b><span>partidas</span></div>
            <div><b>${pct(all[0], all[0] + all[1] + all[2])}</b><span>ganadas</span></div>
            <div><b>${stats.streak}</b><span>racha actual</span></div>
            <div><b>${stats.best}</b><span>mejor racha</span></div>
          </div>
          <table class="stats"><thead><tr><th>Contra</th><th>Jugadas</th><th>Ganadas</th><th>Perdidas</th><th>Empates</th><th>%</th></tr></thead><tbody>
            ${AI.LEVELS.map((l) => row('Bot ' + l.name.toLowerCase(), stats.bot[l.id])).join('')}
            ${row('Amigos online', stats.online)}
          </tbody></table>
        </section>
        <section class="panel">
          <h3>Tus personajes</h3>
          ${heroes.length ? `<div class="herostats">${heroes.map(([id, e]) => `<div class="herostat">${portrait(id)}<div><b>${esc(D.BY_ID[id].name)}</b><span>${e[0]} partidas · gana ${pct(e[1], e[0])}</span></div></div>`).join('')}</div>` : '<p>Todavía no jugaste ninguna partida con esta cuenta.</p>'}
        </section>
        <section class="panel">
          <h3>Cuenta</h3>
          <div class="link-row"><input id="pname" maxlength="16" value="${esc(profile.name)}" aria-label="Nombre"><button class="btn small" id="rename">Cambiar nombre</button></div>
          <p class="fine">Cuenta creada el ${new Date(profile.created).toLocaleDateString('es-AR')}. Se guarda solo en este navegador: en otro dispositivo, o si borrás los datos del navegador, arranca de cero.</p>
          <button class="btn small ghost" id="wipe">${profileMsg === 'wipe' ? '¿Seguro? Tocá de nuevo para borrar todo' : 'Borrar cuenta y estadísticas'}</button>
        </section>` : `
        <section class="panel">
          <h3>Elegí un nombre</h3>
          <p>Con una cuenta el juego te guarda las partidas ganadas y perdidas, contra qué nivel de bot, con qué personajes y tu mejor racha.</p>
          <div class="link-row"><input id="pname" maxlength="16" placeholder="Tu nombre" aria-label="Nombre"><button class="btn" id="create">Crear cuenta</button></div>
          ${profileMsg === 'name' ? '<p class="err">Escribí un nombre de al menos 2 letras.</p>' : ''}
          <p class="fine">No pide mail ni contraseña. Se guarda solo en este navegador: en otro dispositivo arranca de cero.</p>
        </section>`}
      </div>`;
    document.getElementById('back').onclick = () => { profileMsg = ''; renderMenu(); };
    const name = () => document.getElementById('pname').value.trim().slice(0, 16);
    const save = () => {
      if (name().length < 2) { profileMsg = 'name'; return renderProfile(); }
      profile = { name: name(), created: profile ? profile.created : Date.now() };
      store.set('profile', profile);
      profileMsg = '';
      renderProfile();
    };
    if (profile) {
      document.getElementById('rename').onclick = save;
      document.getElementById('wipe').onclick = () => {
        if (profileMsg !== 'wipe') { profileMsg = 'wipe'; return renderProfile(); }
        profile = null; stats = blankStats(); profileMsg = '';
        try { localStorage.removeItem('arena.profile'); localStorage.removeItem('arena.stats'); } catch (e) { /* nada */ }
        renderProfile();
      };
    } else {
      document.getElementById('create').onclick = save;
      document.getElementById('pname').onkeydown = (ev) => { if (ev.key === 'Enter') save(); };
    }
  }
  function renderMenu() {
    screen = 'menu';
    app.className = 'screen-menu';
    app.innerHTML = `
      <div class="menu">
        <div class="logo"><span class="l1">Arena</span><span class="l2">de</span><span class="l3">Runas</span></div>
        <p class="tagline">Peleas de 3 contra 3. Los dos eligen a la vez: acá nadie espera a nadie.</p>
        <div class="lineup">${D.HEROES.map((h, k) => `<div class="mug" style="--tilt:${(k % 2 ? 1 : -1) * (2 + (k % 3))}deg">${portrait(h.id)}<span>${esc(h.name)}</span></div>`).join('')}</div>
        <div class="menu-btns">
          <button class="btn big" id="play">Jugar</button>
          <button class="btn" id="quick">Partida rápida</button>
          <button class="btn teal" id="online">Jugar con un amigo</button>
          <button class="btn ghost" id="profile">${profile ? '👤 ' + esc(profile.name) : 'Crear cuenta'}</button>
          <button class="btn ghost" id="how">${howOpen ? 'Cerrar reglas' : 'Cómo se juega'}</button>
        </div>
        <div class="levels"><span>Bot:</span>${AI.LEVELS.map((l) => `<button class="lvl ${l.id === level ? 'on' : ''}" data-l="${l.id}">${l.name}</button>`).join('')}</div>
        ${howOpen ? `<ol class="how">
          <li><b>Armá un equipo de 3.</b> El rival lo maneja la máquina, o un amigo si jugás online.</li>
          <li><b>El primer poder de cada héroe es gratis</b>; los otros cuestan maná y son los que deciden la pelea.</li>
          <li><b>Cada turno ganás maná</b>: 1 por cada héroe tuyo que siga en pie.</li>
          <li><b>Elegí un poder por héroe</b> y tocá <i>Resolver turno</i>. Las dos jugadas salen juntas.</li>
          <li><b>Primero los poderes rápidos</b>, después los héroes con más velocidad.</li>
          <li><b>Cada turno aparece una runa.</b> Un héroe puede gastar su turno en agarrarla; si van los dos equipos, se la lleva el más rápido.</li>
          <li><b>Algunos héroes tienen una pasiva</b> (★): un rasgo propio que funciona solo.</li>
          <li><b>Desde el turno ${D.FATIGUE_FROM} la arena se cierra</b> y quema a todos, cada vez más.</li>
        </ol>` : ''}
      </div>`;
    document.getElementById('play').onclick = renderSelect;
    document.getElementById('online').onclick = () => { lobby = {}; renderLobby(); };
    document.getElementById('quick').onclick = () => { picks = shuffled(D.HEROES.map((h) => h.id)).slice(0, 3); startBattle(); };
    document.getElementById('how').onclick = () => { howOpen = !howOpen; renderMenu(); };
    document.getElementById('profile').onclick = () => { profileMsg = ''; renderProfile(); };
    app.querySelectorAll('.lvl').forEach((b) => (b.onclick = () => { level = b.dataset.l; store.set('level', level); renderMenu(); }));
  }

  // ---------- Elección de equipo ----------
  let picks = [], focus = null, nudge = false;

  // Ficha del personaje que se está mirando.
  function sheetHtml() {
    const f = D.BY_ID[focus];
    const maxHp = Math.max(...D.HEROES.map((h) => h.hp)), maxSp = Math.max(...D.HEROES.map((h) => h.speed));
    const picked = picks.includes(focus);
    return `
      <div class="sheet-head">
        ${portrait(f.id)}
        <div>
          <h3>${esc(f.name)}</h3>
          <p class="title">${esc(f.title)}</p>
          <div class="stat"><span>Vida</span><div class="meter"><i style="width:${(100 * f.hp) / maxHp}%"></i></div><b>${f.hp}</b></div>
          <div class="stat"><span>Velocidad</span><div class="meter sp"><i style="width:${(100 * f.speed) / maxSp}%"></i></div><b>${f.speed}</b></div>
        </div>
      </div>
      ${f.quote ? `<p class="quote">«${esc(f.quote)}»</p>` : ''}
      ${f.bio ? `<p class="bio">${esc(f.bio)}</p>` : ''}
      ${f.passive ? `<p class="passive"><b>Pasiva · ${esc(f.passive.name)}.</b> ${esc(f.passive.desc)}</p>` : ''}
      <ul class="moves">${f.skills.map((s) => `
        <li class="${s.ulti ? 'ulti' : ''}">
          <span class="move-ico">${icon(s)}</span>
          <div><b>${esc(s.name)}</b> <span class="pill">${s.cost ? s.cost + ' maná' : 'gratis'}</span>${s.cd ? ` <span class="pill grey">espera ${s.cd}</span>` : ''}${s.charge ? ' <span class="pill red">se carga 1 turno</span>' : ''}<br>${esc(s.desc)}</div>
        </li>`).join('')}
      </ul>
      <p class="hint ${picked ? 'in' : ''}">${picked ? '✓ Está en tu equipo.' : picks.length >= 3 ? 'Equipo completo: sacá a alguien para sumarlo.' : 'Todavía no está en tu equipo.'}</p>`;
  }

  function renderSelect() {
    picks = picks.filter((id) => D.BY_ID[id]);
    if (!D.BY_ID[focus]) focus = D.HEROES[0].id;
    screen = 'select';
    const waiting = !!(net && net.myPicks);
    app.className = 'screen-select';
    app.innerHTML = `
      <header class="bar">
        <button class="btn small ghost" id="back">${net ? '✕ Salir de la sala' : '← Menú'}</button>
        <h2>Armá tu equipo</h2>
        ${net ? `<span class="badge">Sala ${esc(net.code)}${net.theirPicks ? ' · tu amigo ya eligió' : ''}</span>` : ''}
        <span class="count">${picks.length}/3</span>
      </header>
      <p class="select-help">Tocá un personaje para sumarlo; tocalo de nuevo para sacarlo.</p>
      <div class="select">
        <div class="roster">${D.HEROES.map((h) => `
          <button class="tile ${h.id === focus ? 'focus' : ''} ${picks.includes(h.id) ? 'picked' : ''}" data-id="${h.id}" aria-pressed="${picks.includes(h.id)}">
            ${portrait(h.id)}<span>${esc(h.name)}</span>${picks.includes(h.id) ? '<i class="check">✓</i>' : ''}
          </button>`).join('')}
        </div>
        <section class="sheet" id="sheet">${sheetHtml()}</section>
      </div>
      <footer class="teambar ${nudge ? 'nudge' : ''}">
        <div class="slots">${[0, 1, 2].map((k) => picks[k]
          ? `<button class="slot full" data-id="${picks[k]}" title="Sacar del equipo">${portrait(picks[k])}<span>${esc(D.BY_ID[picks[k]].name)}</span><i class="x">✕</i></button>`
          : '<div class="slot">?</div>').join('')}
        </div>
        <button class="btn small ghost" id="random" ${waiting ? 'disabled' : ''}>Al azar</button>
        <button class="btn big" id="go" ${picks.length === 3 && !waiting ? '' : 'disabled'}>${waiting ? 'Esperando a tu amigo…' : net ? '¡Listo!' : '¡A pelear!'}</button>
      </footer>`;
    nudge = false;
    app.querySelectorAll('.tile').forEach((b) => {
      const id = b.dataset.id;
      // Un toque suma o saca. Si el equipo está lleno, solo muestra la ficha y avisa.
      b.onclick = () => {
        focus = id;
        if (!waiting) {
          if (picks.includes(id)) picks = picks.filter((x) => x !== id);
          else if (picks.length < 3) picks.push(id);
          else nudge = true;
        }
        renderSelect();
      };
      // Con mouse, pasar por arriba muestra la ficha sin tocar el equipo.
      b.onmouseenter = () => {
        if (focus === id) return;
        focus = id;
        app.querySelectorAll('.tile').forEach((t) => t.classList.toggle('focus', t.dataset.id === id));
        document.getElementById('sheet').innerHTML = sheetHtml();
      };
    });
    app.querySelectorAll('.slot.full').forEach((b) => (b.onclick = () => { if (waiting) return; picks = picks.filter((x) => x !== b.dataset.id); renderSelect(); }));
    document.getElementById('random').onclick = () => { picks = shuffled(D.HEROES.map((h) => h.id)).slice(0, 3); renderSelect(); };
    document.getElementById('back').onclick = () => { leaveNet(); renderMenu(); };
    document.getElementById('go').onclick = () => {
      if (!net) return startBattle();
      net.myPicks = picks.slice();
      send({ type: 'picks', picks: net.myPicks });
      if (net.host) maybeStart();
      if (screen === 'select') renderSelect();
    };
  }

  // ---------- Combate ----------
  let state, plan, pending, busy, view, logText, infoText, acting, logEntries, token = 0;

  // En celular el combate cambia: se elige un héroe y sus poderes se ven grandes, con su texto.
  // Poder número k de un héroe; 'rune' es la acción de agarrar la runa del turno.
  const SK = (h, k) => E.skillOf(state, h, k);
  const parseS = (v) => (v === 'rune' ? 'rune' : +v);
  const mq = window.matchMedia('(max-width: 760px)');
  const isMobile = () => mq.matches;
  let activeHero = 0;
  const usable = (i) => { const h = state.teams[me].heroes[i]; return !!h && h.alive && !h.status.stun && !h.charging; };
  function resetActive() { const i = [0, 1, 2].find(usable); activeHero = i === undefined ? 0 : i; }
  // Pasa al siguiente héroe que todavía no tiene jugada.
  function advance() {
    const n = state.teams[me].heroes.length;
    for (let k = 1; k <= n; k++) { const i = (activeHero + k) % n; if (usable(i) && !plan[i]) { activeHero = i; return; } }
  }
  function whyNot(h, d, k, mana) {
    if (!h.alive) return 'Caído';
    if (h.status.stun) return 'Aturdido';
    if (h.charging) return 'Cargando';
    if (k > 0 && h.status.silence > 0) return 'Silenciado';
    if (h.cds[k] > 0) return `Espera ${h.cds[k]} turno${h.cds[k] > 1 ? 's' : ''}`;
    if (d.skills[k].target === 'fallen' && state.teams[me].heroes.every((x) => x.alive)) return 'Nadie caído';
    if (d.skills[k].cost > mana) return 'Falta maná';
    return '';
  }
  function movePanelHtml() {
    const h = state.teams[me].heroes[activeHero];
    if (!h) return '';
    const d = E.def(h), a = plan[activeHero];
    const mana = state.teams[me].mana - (plannedCost() - (a ? SK(h, a.skill).cost : 0));
    const aim = pending && pending.hero === activeHero ? SK(h, pending.skill).target : null;
    return `<section class="movepanel ${frozen() ? 'frozen' : ''}">
      <h4>Poderes de ${esc(d.name)}</h4>
      ${d.passive ? `<p class="passive"><b>Pasiva · ${esc(d.passive.name)}.</b> ${esc(d.passive.desc)}</p>` : ''}
      ${aim ? `<p class="aim">👆 Tocá ${aim === 'enemy' ? 'a un enemigo' : aim === 'fallen' ? 'a un aliado caído' : 'a un aliado'}</p>` : ''}
      ${d.skills.map((sk, k) => {
        const ok = !frozen() && E.canUse(state, me, activeHero, k, mana);
        const sel = (a && a.skill === k) || (pending && pending.hero === activeHero && pending.skill === k);
        const why = ok || sel ? '' : whyNot(h, d, k, mana);
        return `<button class="mv ${sk.ulti ? 'ulti' : ''} ${sel ? 'sel' : ''} ${ok || sel ? '' : 'off'}" data-h="${activeHero}" data-s="${k}">
          <span class="move-ico">${icon(sk)}</span>
          <span><b>${esc(sk.name)}</b> <i class="pill">${sk.cost ? sk.cost + ' maná' : 'gratis'}</i>${sk.charge ? ' <i class="pill red">se carga</i>' : ''}${why ? ` <i class="pill grey">${why}</i>` : ''}<small>${esc(sk.desc)}</small></span>
        </button>`;
      }).join('')}
      ${(() => {
        const r = SK(h, 'rune'), ok = !frozen() && E.canUse(state, me, activeHero, 'rune', 0), sel = a && a.skill === 'rune';
        return `<button class="mv grab ${sel ? 'sel' : ''} ${ok || sel ? '' : 'off'}" data-h="${activeHero}" data-s="rune">
          <span class="move-ico">${r.icon}</span>
          <span><b>Agarrar la runa</b> <i class="pill">gasta el turno</i><small>${esc(r.desc)} Si un rival más rápido también va, se la lleva él.</small></span>
        </button>`;
      })()}
    </section>`;
  }

  function startBattle() {
    me = 0;
    state = E.newGame(picks, shuffled(D.HEROES.map((h) => h.id)).slice(0, 3));
    beginBattle();
  }

  // Arranca la pantalla de combate con el estado ya creado (local, o recibido del anfitrión).
  function beginBattle() {
    plan = {}; pending = null; busy = false; acting = null; token++; recorded = false;
    if (net) { net.plans = [null, null]; net.waiting = false; net.theirLocked = false; net.myPicks = null; net.theirPicks = null; }
    resetActive();
    view = { teams: state.teams, rune: state.rune, turn: state.turn };
    logText = state.intro[0].text;
    logEntries = [];
    addLog(state.intro[0]);
    infoText = 'Tocá un poder de tus héroes y, si hace falta, elegí a quién va.';
    renderBattle();
  }

  const heroName = (t, i) => D.BY_ID[state.teams[t].heroes[i].id].name + (t !== me ? ' rival' : '');
  const frozen = () => busy || !!(net && net.waiting);
  function addLog(step) {
    logEntries.push({ turn: step.turn, text: step.text, fx: step.floats.map((f) => `${heroName(f.t, f.i)} ${f.text}`) });
  }

  const plannedCost = () => Object.entries(plan).reduce((sum, [i, a]) => sum + SK(state.teams[me].heroes[i], a.skill).cost, 0);

  function manaHtml(total, spent) {
    let s = '';
    for (let k = 0; k < D.MAX_MANA; k++) s += `<i class="gem ${k < total - spent ? 'full' : k < total ? 'spent' : ''}"></i>`;
    return `<span class="mana">${s}<b>${total - spent}</b></span>`;
  }

  function tags(h) {
    const out = [];
    if (h.charging) out.push(`<span class="tag charge">⏳ ${esc(E.def(h).skills[h.charging.skill].name)}</span>`);
    if (h.shield) out.push(`<span class="tag good">🛡️ ${h.shield}</span>`);
    if (h.status.stun) out.push('<span class="tag bad">💫 Aturdido</span>');
    if (h.status.invul) out.push('<span class="tag good">💨 Esquiva</span>');
    if (h.status.buff) out.push('<span class="tag good">🔋 +50%</span>');
    if (h.status.curse) out.push('<span class="tag bad">👁️ Maldito</span>');
    if (h.status.silence) out.push('<span class="tag bad">🤐 Silenciado</span>');
    if (h.status.weaken) out.push('<span class="tag bad">🥀 Débil</span>');
    if (h.status.taunt) out.push('<span class="tag good">📣 Provoca</span>');
    if (h.status.reflect) out.push(`<span class="tag good">🌵 ${h.status.reflect}%</span>`);
    h.status.bombs.forEach((b) => out.push(`<span class="tag bad">💣 ${b.v} en ${b.turns}</span>`));
    const regen = h.status.regens.reduce((s, x) => s + x.v, 0);
    if (regen) out.push(`<span class="tag good">🌱 ${regen}/turno</span>`);
    const dot = h.status.dots.reduce((s, x) => s + x.v, 0);
    if (dot) out.push(`<span class="tag bad">♨️ ${dot}/turno</span>`);
    return out.join('');
  }

  function targetName(sk, idx) {
    return E.def(state.teams[sk.target === 'enemy' ? 1 - me : me].heroes[idx]).name;
  }

  function cardHtml(h, t, i) {
    const d = E.def(h);
    const pct = Math.max(0, (100 * h.hp) / h.maxHp);
    let cls = h.alive ? '' : 'dead';
    if (pending && !frozen()) {
      const sk = SK(state.teams[me].heroes[pending.hero], pending.skill);
      if (sk.target === 'enemy' && t !== me && h.alive) cls += ' targetable';
      if (sk.target === 'ally' && t === me && h.alive) cls += ' targetable ally';
      if (sk.target === 'fallen' && t === me && !h.alive) cls += ' targetable ally';
    }
    if (acting && acting.t === t && acting.i === i) cls += ' acting';
    let extra = '';
    if (t === me) {
      const a = plan[i];
      extra = `<div class="skills">${d.skills.map((s, k) => {
        const others = plannedCost() - (a ? SK(h, a.skill).cost : 0);
        const ok = !frozen() && E.canUse(state, me, i, k, state.teams[me].mana - others);
        const sel = (a && a.skill === k) || (pending && pending.hero === i && pending.skill === k);
        return `<button class="skill ${s.ulti ? 'ulti' : ''} ${sel ? 'sel' : ''}" data-h="${i}" data-s="${k}" ${ok || sel ? '' : 'disabled'} title="${esc(s.name)}: ${esc(s.desc)}">
          <span class="skill-ico">${icon(s)}</span><small>${s.cost}</small>${h.alive && h.cds[k] > 0 ? `<span class="cd">${h.cds[k]}</span>` : ''}</button>`;
      }).join('')}${(() => {
        const r = SK(h, 'rune'), ok = !frozen() && E.canUse(state, me, i, 'rune', 0), sel = a && a.skill === 'rune';
        return `<button class="skill grab ${sel ? 'sel' : ''}" data-h="${i}" data-s="rune" ${ok || sel ? '' : 'disabled'} title="${esc(r.desc)}">${r.icon} Agarrar la runa</button>`;
      })()}</div>
      <div class="choice ${a ? '' : 'none'}">${!h.alive ? 'Fuera de combate' : h.status.stun ? '💫 Aturdido: pierde el turno' : h.charging ? '⏳ Suelta ' + esc(d.skills[h.charging.skill].name) + ' este turno' : a ? '▶ ' + esc(SK(h, a.skill).name) + (a.target ? ' → ' + esc(targetName(SK(h, a.skill), a.target.idx)) : '') : h.status.silence ? '🤐 Silenciado: solo el primer poder' : 'Sin acción'}</div>`;
    }
    if (t === me && isMobile()) {
      // En celular la carta va sin botones: los poderes están en el panel de abajo.
      extra = extra.slice(extra.indexOf('<div class="choice'));
      if (i === activeHero && !frozen()) cls += ' active';
    }
    return `<div class="card ${t !== me ? 'foe' : 'mine'} ${cls}" id="card-${t}-${i}" data-t="${t}" data-i="${i}">
      <div class="card-head">${portrait(h.id)}
        <div><h4>${esc(d.name)}</h4>
          <div class="bar-hp ${pct <= 35 ? 'low' : ''}"><i style="width:${pct}%"></i><span>${h.hp} / ${h.maxHp}</span></div>
        </div>
      </div>
      ${d.passive ? `<div class="passive-line" title="${esc(d.passive.desc)}">★ ${esc(d.passive.name)}</div>` : ''}
      <div class="tags">${tags(h)}</div>${extra}</div>`;
  }

  function consoleHtml() {
    let last = null, rows = '';
    for (const e of logEntries) {
      if (e.turn !== last) { rows += `<div class="log-turn">Turno ${e.turn}</div>`; last = e.turn; }
      rows += `<div class="log-row">${esc(loc(e.text))}${e.fx.length ? `<small>${esc(e.fx.join(' · '))}</small>` : ''}</div>`;
    }
    return `<section class="console ${consoleOpen ? 'open' : ''}">
      <button class="console-head" id="console-toggle"><span>Registro de combate</span><span>${consoleOpen ? 'Ocultar ▾' : 'Mostrar ▴'}</span></button>
      ${consoleOpen ? `<div class="console-body" id="console-body">${rows}</div>` : ''}
    </section>`;
  }

  function renderBattle() {
    const rune = D.RUNES.find((r) => r.id === view.rune);
    const mine = view.teams[me], foe = view.teams[1 - me];
    const over = state.winner !== null && !busy;
    const waiting = !!(net && net.waiting);
    screen = 'battle';
    app.className = 'screen-battle';
    app.innerHTML = `
      <header class="bar">
        <button class="btn small ghost" id="quit">✕ Salir</button>
        <span class="turn">Turno ${view.turn}</span>
        <span class="rune">${rune.icon} <b>${rune.name}</b> ${rune.desc} Se la lleva el primero que la agarre.</span>
        <button class="btn small ghost" id="speed">Ritmo: ${SPEEDS[speed].name}</button>
      </header>
      <div class="side-label"><span>${net ? 'Tu amigo' : 'Rival · ' + AI.LEVELS.find((l) => l.id === level).name}${net && net.theirLocked && !busy ? ' <span class="badge">ya eligió</span>' : ''}</span>${manaHtml(foe.mana, 0)}</div>
      <div class="row">${foe.heroes.map((h, i) => cardHtml(h, 1 - me, i)).join('')}</div>
      <div class="announce" id="log">${esc(loc(logText))}</div>
      <div class="row">${mine.heroes.map((h, i) => cardHtml(h, me, i)).join('')}</div>
      ${isMobile() && !over ? movePanelHtml() : ''}
      <div class="side-label"><span>Tu equipo</span>${manaHtml(mine.mana, busy ? 0 : plannedCost())}</div>
      <div class="actions">
        <div class="info" id="info">${infoText}</div>
        <button class="btn big" id="ready" ${busy || over || waiting ? 'disabled' : ''}>${waiting ? 'Esperando a tu amigo…' : Object.keys(plan).length ? 'Resolver turno' : 'Pasar turno'}</button>
      </div>
      ${consoleHtml()}
      ${over ? `<div class="overlay"><div class="poster ${state.winner === me ? 'win' : ''}">
        <h2>${state.winner === 'draw' ? 'Empate' : state.winner === me ? '¡Ganaste!' : 'Perdiste'}</h2>
        <p>La pelea duró ${state.turn} turnos.</p>
        <div class="poster-btns">${net
          ? '<button class="btn big" id="change">Otra partida</button><button class="btn ghost" id="menu">Salir de la sala</button>'
          : '<button class="btn big" id="again">Revancha</button><button class="btn" id="change">Cambiar equipo</button><button class="btn ghost" id="menu">Menú</button>'}</div>
        </div></div>` : ''}`;

    const body = document.getElementById('console-body');
    if (body) body.scrollTop = body.scrollHeight;
    document.getElementById('console-toggle').onclick = () => { consoleOpen = !consoleOpen; store.set('console', consoleOpen); renderBattle(); };
    document.getElementById('speed').onclick = () => { speed = (speed + 1) % SPEEDS.length; store.set('speed', speed); renderBattle(); };
    document.getElementById('quit').onclick = () => { token++; busy = false; leaveNet(); renderMenu(); };

    app.querySelectorAll('.skill').forEach((b) => {
      const i = +b.dataset.h, k = parseS(b.dataset.s);
      const s = SK(state.teams[me].heroes[i], k);
      b.onmouseenter = () => { document.getElementById('info').innerHTML = `${icon(s)} <b>${esc(s.name)}</b> (${s.cost ? s.cost + ' de maná' : 'gratis'}${s.cd ? ', espera ' + s.cd : ''}) — ${esc(s.desc)}`; };
      b.onclick = () => clickSkill(i, k);
    });
    if (isMobile()) {
      app.querySelectorAll('.mv').forEach((b) => (b.onclick = () => { if (!b.classList.contains('off')) clickSkill(+b.dataset.h, parseS(b.dataset.s)); }));
      app.querySelectorAll('.card.mine:not(.targetable)').forEach((c) => (c.onclick = () => {
        if (frozen()) return;
        activeHero = +c.dataset.i; pending = null;
        renderBattle();
      }));
      // Si hay que elegir un enemigo, sube la pantalla hasta ellos.
      if (pending && SK(state.teams[me].heroes[pending.hero], pending.skill).target === 'enemy') {
        const top = app.querySelector('.side-label');
        if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: 'start' });
      }
    }
    app.querySelectorAll('.card.targetable').forEach((c) => (c.onclick = (ev) => {
      if (ev.target.closest('.skill')) return;
      plan[pending.hero] = { hero: pending.hero, skill: pending.skill, target: { idx: +c.dataset.i } };
      pending = null;
      advance();
      infoText = 'Listo. Elegí otro poder o resolvé el turno.';
      renderBattle();
    }));
    document.getElementById('ready').onclick = endTurn;
    if (over) {
      if (!net) document.getElementById('again').onclick = startBattle;
      document.getElementById('change').onclick = renderSelect;
      document.getElementById('menu').onclick = () => { leaveNet(); renderMenu(); };
    }
  }

  function clickSkill(i, k) {
    if (frozen()) return;
    const s = SK(state.teams[me].heroes[i], k);
    // Tocar de nuevo el poder elegido lo cancela.
    if ((plan[i] && plan[i].skill === k) || (pending && pending.hero === i && pending.skill === k)) {
      delete plan[i]; pending = null;
      infoText = `${esc(s.name)} cancelado.`;
      return renderBattle();
    }
    delete plan[i];
    if (s.target === 'enemy' || s.target === 'ally' || s.target === 'fallen') {
      pending = { hero: i, skill: k };
      infoText = `${icon(s)} <b>${esc(s.name)}</b> — elegí ${s.target === 'enemy' ? 'un enemigo' : s.target === 'fallen' ? 'un aliado caído' : 'un aliado'}. ${esc(s.desc)}`;
    } else {
      pending = null;
      plan[i] = { hero: i, skill: k, target: null };
      advance();
      infoText = `${icon(s)} <b>${esc(s.name)}</b> — ${esc(s.desc)}`;
    }
    renderBattle();
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function endTurn() {
    if (frozen() || state.winner !== null) return;
    const mine = Object.values(plan);
    pending = null;
    if (!net) return play(E.resolve(state, [mine, AI.plan(state, 1, null, { level })]));
    // Online: el anfitrión junta las dos jugadas y resuelve; el invitado manda la suya y espera.
    net.waiting = true;
    if (net.host) {
      net.plans[0] = mine;
      send({ type: 'locked' });
      maybeResolve();
    } else {
      send({ type: 'plan', plan: mine });
    }
    if (net && net.waiting) { infoText = 'Jugada enviada. Esperando a tu amigo…'; renderBattle(); }
  }

  function maybeResolve() {
    if (!net || !net.host || net.plans[0] === null || net.plans[1] === null) return;
    const plans = net.plans;
    net.plans = [null, null];
    const steps = E.resolve(state, plans);
    send({ type: 'turn', steps, state });
    play(steps);
  }

  async function play(steps) {
    busy = true; plan = {}; pending = null;
    if (net) { net.waiting = false; net.theirLocked = false; }
    const my = token;
    for (const st of steps) {
      view = { teams: st.snap, rune: st.rune, turn: st.turn };
      logText = st.text;
      acting = st.src;
      addLog(st);
      renderBattle();
      for (const f of st.floats) {
        const card = document.getElementById(`card-${f.t}-${f.i}`);
        if (!card) continue;
        const el = document.createElement('div');
        el.className = 'float ' + f.kind;
        el.textContent = f.text;
        el.style.left = 30 + Math.random() * 40 + '%';
        card.appendChild(el);
      }
      await sleep(SPEEDS[speed].ms);
      if (my !== token) return; // salió del combate en el medio
    }
    busy = false; acting = null;
    recordGame();
    resetActive();
    view = { teams: state.teams, rune: state.rune, turn: state.turn };
    infoText = 'Tocá un poder de tus héroes y, si hace falta, elegí a quién va.';
    renderBattle();
  }

  // ---------- Online: dos navegadores conectados directo entre sí (PeerJS) ----------
  const PEER_SRC = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
  const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  const peerId = (code) => 'arena-de-runas-sala-' + code;
  const roomLink = (code) => location.origin + location.pathname + '#sala-' + code;
  const send = (msg) => { try { if (net && net.conn && net.conn.open) net.conn.send(msg); } catch (e) { /* se cortó */ } };

  function loadPeer() {
    return new Promise((res, rej) => {
      if (window.Peer) return res();
      const el = document.createElement('script');
      el.src = PEER_SRC;
      el.onload = () => res();
      el.onerror = () => rej(new Error('No se pudo cargar la conexión. Revisá internet y probá de nuevo.'));
      document.head.appendChild(el);
    });
  }

  function leaveNet() {
    const old = net;
    net = null; me = 0;
    if (old) { try { old.peer.destroy(); } catch (e) { /* ya estaba cerrada */ } }
    if (/^#sala-/i.test(location.hash)) { try { history.replaceState(null, '', location.pathname); } catch (e) { location.hash = ''; } }
  }

  function netFail(text) {
    token++; busy = false;
    leaveNet();
    lobby = { status: text };
    renderLobby();
  }

  function netError(err) {
    const type = err && err.type;
    netFail(type === 'peer-unavailable' ? 'No encontré esa sala. Revisá el código, o pedile a tu amigo que la cree de nuevo.'
      : type === 'unavailable-id' ? 'Ese código de sala ya está en uso. Probá crear otra.'
      : 'Se cortó la conexión. Probá de nuevo.');
  }

  async function hostRoom() {
    lobby = { status: 'Creando sala…', busy: true };
    renderLobby();
    try { await loadPeer(); } catch (e) { return netFail(e.message); }
    let code = '';
    for (let k = 0; k < 4; k++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    const peer = new window.Peer(peerId(code));
    net = { peer, host: true, code, conn: null };
    peer.on('open', () => { lobby = { code, status: 'Esperando a tu amigo…', busy: true }; if (screen === 'lobby') renderLobby(); });
    peer.on('connection', (conn) => { if (net && !net.conn) wire(conn); else conn.close(); });
    peer.on('error', netError);
  }

  async function joinRoom(code) {
    code = String(code || '').trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(code)) { lobby = { status: 'El código son 4 letras.' }; return renderLobby(); }
    lobby = { status: `Entrando a la sala ${code}…`, busy: true };
    renderLobby();
    try { await loadPeer(); } catch (e) { return netFail(e.message); }
    const peer = new window.Peer();
    net = { peer, host: false, code, conn: null };
    peer.on('open', () => wire(peer.connect(peerId(code), { reliable: true })));
    peer.on('error', netError);
  }

  function wire(conn) {
    net.conn = conn;
    conn.on('open', () => {
      me = net.host ? 0 : 1;
      net.myPicks = null; net.theirPicks = null;
      picks = [];
      renderSelect();
    });
    conn.on('data', onData);
    conn.on('close', () => { if (net && net.conn === conn) netFail('Tu amigo se desconectó.'); });
    conn.on('error', netError);
  }

  const validPicks = (p) => Array.isArray(p) && p.length === 3 && new Set(p).size === 3 && p.every((id) => D.BY_ID[id]);

  function maybeStart() {
    if (!net || !net.host || !net.myPicks || !net.theirPicks) return;
    state = E.newGame(net.myPicks, net.theirPicks);
    send({ type: 'start', state });
    beginBattle();
  }

  function onData(msg) {
    if (!net || !msg || typeof msg !== 'object') return;
    if (msg.type === 'picks' && validPicks(msg.picks)) {
      net.theirPicks = msg.picks;
      if (net.host) maybeStart();
      if (screen === 'select') renderSelect();
    } else if (msg.type === 'start' && !net.host) {
      state = msg.state;
      beginBattle();
    } else if (msg.type === 'plan' && net.host && Array.isArray(msg.plan)) {
      net.plans[1] = msg.plan;
      net.theirLocked = true;
      maybeResolve();
      if (net && net.theirLocked && !busy && screen === 'battle') renderBattle();
    } else if (msg.type === 'locked' && !net.host) {
      net.theirLocked = true;
      if (!busy && screen === 'battle') renderBattle();
    } else if (msg.type === 'turn' && !net.host && Array.isArray(msg.steps)) {
      state = msg.state;
      play(msg.steps);
    }
  }

  function renderLobby() {
    screen = 'lobby';
    app.className = 'screen-lobby';
    const link = lobby.code ? roomLink(lobby.code) : '';
    app.innerHTML = `
      <header class="bar">
        <button class="btn small ghost" id="back">← Menú</button>
        <h2>Jugar con un amigo</h2>
      </header>
      ${lobby.code ? `
        <section class="sheet room">
          <p>Pasale este código o el enlace a tu amigo. Cuando entre, cada uno arma su equipo.</p>
          <div class="code">${esc(lobby.code)}</div>
          <div class="link-row"><input id="link" readonly value="${esc(link)}"><button class="btn small" id="copy">Copiar enlace</button></div>
        </section>` : `
        <div class="lobby">
          <section class="sheet">
            <h3>Crear sala</h3>
            <p>Te da un código y un enlace para pasarle a tu amigo.</p>
            <button class="btn" id="host" ${lobby.busy ? 'disabled' : ''}>Crear sala</button>
          </section>
          <section class="sheet">
            <h3>Unirme</h3>
            <p>Escribí el código de 4 letras que te pasó tu amigo.</p>
            <div class="link-row"><input id="code" maxlength="4" placeholder="ABCD" autocomplete="off" autocapitalize="characters"><button class="btn" id="join" ${lobby.busy ? 'disabled' : ''}>Entrar</button></div>
          </section>
        </div>`}
      ${lobby.status ? `<p class="status">${esc(lobby.status)}</p>` : ''}
      <p class="note">Los dos navegadores se conectan directo entre sí; no hay cuentas ni se guarda nada. La sala dura mientras el que la creó tenga la página abierta.</p>`;
    document.getElementById('back').onclick = () => { leaveNet(); renderMenu(); };
    if (lobby.code) {
      document.getElementById('link').onclick = (ev) => ev.target.select();
      document.getElementById('copy').onclick = (ev) => {
        const done = () => { ev.target.textContent = '¡Copiado!'; };
        try { navigator.clipboard.writeText(link).then(done, () => document.getElementById('link').select()); } catch (e) { document.getElementById('link').select(); }
      };
    } else {
      document.getElementById('host').onclick = hostRoom;
      const go = () => joinRoom(document.getElementById('code').value);
      document.getElementById('join').onclick = go;
      document.getElementById('code').onkeydown = (ev) => { if (ev.key === 'Enter') go(); };
    }
  }

  mq.addEventListener('change', () => { if (screen === 'battle') renderBattle(); });

  D.load().then(() => {
    // Un enlace de invitación (#sala-ABCD) entra directo a la sala.
    const m = location.hash.match(/^#sala-([a-z]{4})$/i);
    if (m) joinRoom(m[1]); else renderMenu();
  }).catch((e) => {
    app.innerHTML = `<div class="menu"><div class="logo"><span class="l1">Arena</span><span class="l2">de</span><span class="l3">Runas</span></div><p class="how"><b>No se pudo cargar el juego.</b><br>${esc(e.message)}</p></div>`;
  });
})();
