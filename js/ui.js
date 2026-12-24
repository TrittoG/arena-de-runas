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

  // ---------- Menú ----------
  let howOpen = false;
  function renderMenu() {
    app.className = 'screen-menu';
    app.innerHTML = `
      <div class="menu">
        <div class="logo"><span class="l1">Arena</span><span class="l2">de</span><span class="l3">Runas</span></div>
        <p class="tagline">Peleas de 3 contra 3. Los dos eligen a la vez: acá nadie espera a nadie.</p>
        <div class="lineup">${D.HEROES.map((h, k) => `<div class="mug" style="--tilt:${(k % 2 ? 1 : -1) * (2 + (k % 3))}deg">${portrait(h.id)}<span>${esc(h.name)}</span></div>`).join('')}</div>
        <div class="menu-btns">
          <button class="btn big" id="play">Jugar</button>
          <button class="btn" id="quick">Partida rápida</button>
          <button class="btn ghost" id="how">${howOpen ? 'Cerrar reglas' : 'Cómo se juega'}</button>
        </div>
        ${howOpen ? `<ol class="how">
          <li><b>Armá un equipo de 3.</b> El rival lo maneja la máquina.</li>
          <li><b>Cada turno ganás maná</b>: 1 por cada héroe tuyo que siga en pie.</li>
          <li><b>Elegí un poder por héroe</b> y tocá <i>Resolver turno</i>. Las dos jugadas salen juntas.</li>
          <li><b>Primero los poderes rápidos</b>, después los héroes con más velocidad.</li>
          <li><b>Cada turno sale una runa al azar</b> que cambia las reglas para los dos.</li>
          <li><b>Desde el turno ${D.FATIGUE_FROM} la arena se cierra</b> y quema a todos, cada vez más.</li>
        </ol>` : ''}
      </div>`;
    document.getElementById('play').onclick = renderSelect;
    document.getElementById('quick').onclick = () => { picks = shuffled(D.HEROES.map((h) => h.id)).slice(0, 3); startBattle(); };
    document.getElementById('how').onclick = () => { howOpen = !howOpen; renderMenu(); };
  }

  // ---------- Elección de equipo ----------
  let picks = [], focus = null;
  function renderSelect() {
    picks = picks.filter((id) => D.BY_ID[id]);
    if (!D.BY_ID[focus]) focus = D.HEROES[0].id;
    const f = D.BY_ID[focus];
    const maxHp = Math.max(...D.HEROES.map((h) => h.hp)), maxSp = Math.max(...D.HEROES.map((h) => h.speed));
    const picked = picks.includes(focus);
    app.className = 'screen-select';
    app.innerHTML = `
      <header class="bar">
        <button class="btn small ghost" id="back">← Menú</button>
        <h2>Armá tu equipo</h2>
        <span class="count">${picks.length}/3</span>
      </header>
      <div class="select">
        <div class="roster">${D.HEROES.map((h) => `
          <button class="tile ${h.id === focus ? 'focus' : ''} ${picks.includes(h.id) ? 'picked' : ''}" data-id="${h.id}">
            ${portrait(h.id)}<span>${esc(h.name)}</span>${picks.includes(h.id) ? '<i class="check">✓</i>' : ''}
          </button>`).join('')}
        </div>
        <section class="sheet">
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
          <ul class="moves">${f.skills.map((s) => `
            <li class="${s.ulti ? 'ulti' : ''}">
              <span class="move-ico">${icon(s)}</span>
              <div><b>${esc(s.name)}</b> <span class="pill">${s.cost} maná</span>${s.cd ? ` <span class="pill grey">espera ${s.cd}</span>` : ''}<br>${esc(s.desc)}</div>
            </li>`).join('')}
          </ul>
          <button class="btn ${picked ? 'ghost' : ''}" id="toggle" ${!picked && picks.length >= 3 ? 'disabled' : ''}>
            ${picked ? 'Sacar del equipo' : picks.length >= 3 ? 'Equipo completo' : 'Sumar al equipo'}</button>
        </section>
      </div>
      <footer class="teambar">
        <div class="slots">${[0, 1, 2].map((k) => picks[k]
          ? `<button class="slot full" data-id="${picks[k]}" title="Sacar">${portrait(picks[k])}<span>${esc(D.BY_ID[picks[k]].name)}</span></button>`
          : '<div class="slot">?</div>').join('')}
        </div>
        <button class="btn small ghost" id="random">Al azar</button>
        <button class="btn big" id="go" ${picks.length === 3 ? '' : 'disabled'}>¡A pelear!</button>
      </footer>`;
    app.querySelectorAll('.tile').forEach((b) => (b.onclick = () => { focus = b.dataset.id; renderSelect(); }));
    app.querySelectorAll('.slot.full').forEach((b) => (b.onclick = () => { picks = picks.filter((x) => x !== b.dataset.id); renderSelect(); }));
    document.getElementById('toggle').onclick = () => {
      if (picks.includes(focus)) picks = picks.filter((x) => x !== focus);
      else if (picks.length < 3) picks.push(focus);
      renderSelect();
    };
    document.getElementById('random').onclick = () => { picks = shuffled(D.HEROES.map((h) => h.id)).slice(0, 3); renderSelect(); };
    document.getElementById('back').onclick = renderMenu;
    document.getElementById('go').onclick = startBattle;
  }

  // ---------- Combate ----------
  let state, plan, pending, busy, view, logText, infoText, acting, logEntries, token = 0;

  function startBattle() {
    const foe = shuffled(D.HEROES.map((h) => h.id)).slice(0, 3);
    state = E.newGame(picks, foe);
    plan = {}; pending = null; busy = false; acting = null; token++;
    view = { teams: state.teams, rune: state.rune, turn: state.turn };
    logText = state.intro[0].text;
    logEntries = [];
    addLog(state.intro[0]);
    infoText = 'Tocá un poder de tus héroes y, si hace falta, elegí a quién va.';
    renderBattle();
  }

  const heroName = (t, i) => D.BY_ID[state.teams[t].heroes[i].id].name + (t ? ' rival' : '');
  function addLog(step) {
    logEntries.push({ turn: step.turn, text: step.text, fx: step.floats.map((f) => `${heroName(f.t, f.i)} ${f.text}`) });
  }

  const plannedCost = () => Object.entries(plan).reduce((sum, [i, a]) => sum + E.def(state.teams[0].heroes[i]).skills[a.skill].cost, 0);

  function manaHtml(total, spent) {
    let s = '';
    for (let k = 0; k < D.MAX_MANA; k++) s += `<i class="gem ${k < total - spent ? 'full' : k < total ? 'spent' : ''}"></i>`;
    return `<span class="mana">${s}<b>${total - spent}</b></span>`;
  }

  function tags(h) {
    const out = [];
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
    return E.def(state.teams[sk.target === 'enemy' ? 1 : 0].heroes[idx]).name;
  }

  function cardHtml(h, t, i) {
    const d = E.def(h);
    const pct = Math.max(0, (100 * h.hp) / h.maxHp);
    let cls = h.alive ? '' : 'dead';
    if (pending && h.alive && !busy) {
      const sk = E.def(state.teams[0].heroes[pending.hero]).skills[pending.skill];
      if (sk.target === 'enemy' && t === 1) cls += ' targetable';
      if (sk.target === 'ally' && t === 0) cls += ' targetable ally';
    }
    if (acting && acting.t === t && acting.i === i) cls += ' acting';
    let extra = '';
    if (t === 0) {
      const a = plan[i];
      extra = `<div class="skills">${d.skills.map((s, k) => {
        const others = plannedCost() - (a ? d.skills[a.skill].cost : 0);
        const ok = !busy && E.canUse(state, 0, i, k, state.teams[0].mana - others);
        const sel = (a && a.skill === k) || (pending && pending.hero === i && pending.skill === k);
        return `<button class="skill ${s.ulti ? 'ulti' : ''} ${sel ? 'sel' : ''}" data-h="${i}" data-s="${k}" ${ok || sel ? '' : 'disabled'} title="${esc(s.name)}: ${esc(s.desc)}">
          <span class="skill-ico">${icon(s)}</span><small>${s.cost}</small>${h.alive && h.cds[k] > 0 ? `<span class="cd">${h.cds[k]}</span>` : ''}</button>`;
      }).join('')}</div>
      <div class="choice ${a ? '' : 'none'}">${!h.alive ? 'Fuera de combate' : h.status.stun ? '💫 Aturdido: pierde el turno' : a ? '▶ ' + esc(d.skills[a.skill].name) + (a.target ? ' → ' + esc(targetName(d.skills[a.skill], a.target.idx)) : '') : h.status.silence ? '🤐 Silenciado: solo el primer poder' : 'Sin acción'}</div>`;
    }
    return `<div class="card ${t ? 'foe' : 'mine'} ${cls}" id="card-${t}-${i}" data-t="${t}" data-i="${i}">
      <div class="card-head">${portrait(h.id)}
        <div><h4>${esc(d.name)}</h4>
          <div class="bar-hp ${pct <= 35 ? 'low' : ''}"><i style="width:${pct}%"></i><span>${h.hp} / ${h.maxHp}</span></div>
        </div>
      </div>
      <div class="tags">${tags(h)}</div>${extra}</div>`;
  }

  function consoleHtml() {
    let last = null, rows = '';
    for (const e of logEntries) {
      if (e.turn !== last) { rows += `<div class="log-turn">Turno ${e.turn}</div>`; last = e.turn; }
      rows += `<div class="log-row">${esc(e.text)}${e.fx.length ? `<small>${esc(e.fx.join(' · '))}</small>` : ''}</div>`;
    }
    return `<section class="console ${consoleOpen ? 'open' : ''}">
      <button class="console-head" id="console-toggle"><span>Registro de combate</span><span>${consoleOpen ? 'Ocultar ▾' : 'Mostrar ▴'}</span></button>
      ${consoleOpen ? `<div class="console-body" id="console-body">${rows}</div>` : ''}
    </section>`;
  }

  function renderBattle() {
    const rune = D.RUNES.find((r) => r.id === view.rune);
    const [me, foe] = view.teams;
    const over = state.winner !== null && !busy;
    app.className = 'screen-battle';
    app.innerHTML = `
      <header class="bar">
        <button class="btn small ghost" id="quit">✕ Salir</button>
        <span class="turn">Turno ${view.turn}</span>
        <span class="rune">${rune.icon} <b>${rune.name}</b> ${rune.desc}</span>
        <button class="btn small ghost" id="speed">Ritmo: ${SPEEDS[speed].name}</button>
      </header>
      <div class="side-label"><span>Rival</span>${manaHtml(foe.mana, 0)}</div>
      <div class="row">${foe.heroes.map((h, i) => cardHtml(h, 1, i)).join('')}</div>
      <div class="announce" id="log">${esc(logText)}</div>
      <div class="row">${me.heroes.map((h, i) => cardHtml(h, 0, i)).join('')}</div>
      <div class="side-label"><span>Tu equipo</span>${manaHtml(me.mana, busy ? 0 : plannedCost())}</div>
      <div class="actions">
        <div class="info" id="info">${infoText}</div>
        <button class="btn big" id="ready" ${busy || over ? 'disabled' : ''}>${Object.keys(plan).length ? 'Resolver turno' : 'Pasar turno'}</button>
      </div>
      ${consoleHtml()}
      ${over ? `<div class="overlay"><div class="poster ${state.winner === 0 ? 'win' : ''}">
        <h2>${state.winner === 'draw' ? 'Empate' : state.winner === 0 ? '¡Ganaste!' : 'Perdiste'}</h2>
        <p>La pelea duró ${state.turn} turnos.</p>
        <div class="poster-btns"><button class="btn big" id="again">Revancha</button><button class="btn" id="change">Cambiar equipo</button><button class="btn ghost" id="menu">Menú</button></div>
        </div></div>` : ''}`;

    const body = document.getElementById('console-body');
    if (body) body.scrollTop = body.scrollHeight;
    document.getElementById('console-toggle').onclick = () => { consoleOpen = !consoleOpen; store.set('console', consoleOpen); renderBattle(); };
    document.getElementById('speed').onclick = () => { speed = (speed + 1) % SPEEDS.length; store.set('speed', speed); renderBattle(); };
    document.getElementById('quit').onclick = () => { token++; busy = false; renderMenu(); };

    app.querySelectorAll('.skill').forEach((b) => {
      const i = +b.dataset.h, k = +b.dataset.s;
      const s = E.def(state.teams[0].heroes[i]).skills[k];
      b.onmouseenter = () => { document.getElementById('info').innerHTML = `${icon(s)} <b>${esc(s.name)}</b> (${s.cost} de maná${s.cd ? ', espera ' + s.cd : ''}) — ${esc(s.desc)}`; };
      b.onclick = () => clickSkill(i, k);
    });
    app.querySelectorAll('.card.targetable').forEach((c) => (c.onclick = (ev) => {
      if (ev.target.closest('.skill')) return;
      plan[pending.hero] = { hero: pending.hero, skill: pending.skill, target: { idx: +c.dataset.i } };
      pending = null;
      infoText = 'Listo. Elegí otro poder o resolvé el turno.';
      renderBattle();
    }));
    document.getElementById('ready').onclick = endTurn;
    if (over) {
      document.getElementById('again').onclick = startBattle;
      document.getElementById('change').onclick = renderSelect;
      document.getElementById('menu').onclick = renderMenu;
    }
  }

  function clickSkill(i, k) {
    if (busy) return;
    const s = E.def(state.teams[0].heroes[i]).skills[k];
    // Tocar de nuevo el poder elegido lo cancela.
    if ((plan[i] && plan[i].skill === k) || (pending && pending.hero === i && pending.skill === k)) {
      delete plan[i]; pending = null;
      infoText = `${esc(s.name)} cancelado.`;
      return renderBattle();
    }
    delete plan[i];
    if (s.target === 'enemy' || s.target === 'ally') {
      pending = { hero: i, skill: k };
      infoText = `${icon(s)} <b>${esc(s.name)}</b> — elegí ${s.target === 'enemy' ? 'un enemigo' : 'un aliado'}. ${esc(s.desc)}`;
    } else {
      pending = null;
      plan[i] = { hero: i, skill: k, target: null };
      infoText = `${icon(s)} <b>${esc(s.name)}</b> — ${esc(s.desc)}`;
    }
    renderBattle();
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function endTurn() {
    if (busy || state.winner !== null) return;
    busy = true; pending = null;
    const mine = Object.values(plan);
    const theirs = AI.plan(state, 1);
    plan = {};
    const my = token;
    const steps = E.resolve(state, [mine, theirs]);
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
    view = { teams: state.teams, rune: state.rune, turn: state.turn };
    infoText = 'Tocá un poder de tus héroes y, si hace falta, elegí a quién va.';
    renderBattle();
  }

  D.load().then(renderMenu).catch((e) => {
    app.innerHTML = `<div class="menu"><div class="logo"><span class="l1">Arena</span><span class="l2">de</span><span class="l3">Runas</span></div><p class="how"><b>No se pudo cargar el juego.</b><br>${esc(e.message)}</p></div>`;
  });
})();
