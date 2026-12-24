// Pantallas: elección de equipo y batalla.
(function () {
  const D = window.DATA, E = window.ENGINE, AI = window.AI;
  const app = document.getElementById('app');
  const STEP_MS = 750;

  const EMBLEMS = window.RETRATOS || {};
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // Ícono de un poder: una imagen propia si el JSON trae "image", si no el emoji.
  const icon = (s) => (s.image ? `<img class="ico" src="${esc(s.image)}" alt="">` : s.icon);
  function portrait(id) {
    const h = D.BY_ID[id], c = h.color;
    if (h.image) return `<img class="portrait" src="${esc(h.image)}" alt="${esc(h.name)}">`;
    // Héroe sin dibujo propio: su inicial sobre su color.
    const emblem = EMBLEMS[id] || `<text x="50" y="68" font-size="52" font-weight="800" text-anchor="middle" fill="#fff">${esc(h.name[0].toUpperCase())}</text>`;
    return `<svg class="portrait" viewBox="0 0 100 100" role="img" aria-label="${D.BY_ID[id].name}">
      <defs><radialGradient id="g-${id}" cx="50%" cy="35%"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="#10131f"/></radialGradient></defs>
      <rect width="100" height="100" rx="14" fill="url(#g-${id})"/>${emblem}</svg>`;
  }

  // ---------- Elección ----------
  let picks = [];
  function renderPick() {
    picks = picks.filter((id) => D.BY_ID[id]);
    app.innerHTML = `
      <h1>Arena de <span>Runas</span></h1>
      <p class="sub">Elegí 3 héroes. Los dos equipos eligen su jugada a la vez y el turno se resuelve junto: no hay que esperar.</p>
      <div class="pick-grid">${D.HEROES.map((h) => `
        <button class="pick ${picks.includes(h.id) ? 'on' : ''}" data-id="${h.id}">
          ${portrait(h.id)}
          <div><h3>${h.name}</h3><small>${h.title}</small><br><small>❤️ ${h.hp} · 👟 ${h.speed}</small></div>
          ${h.quote ? `<p class="quote">«${esc(h.quote)}»</p>` : ''}${h.bio ? `<p class="bio">${esc(h.bio)}</p>` : ''}
          <ul>${h.skills.map((s) => `<li class="${s.ulti ? 'ulti' : ''}">${icon(s)} <b>${s.name}</b><span class="cost">${s.cost}</span> ${s.desc}</li>`).join('')}</ul>
        </button>`).join('')}
      </div>
      <div class="pick-foot">
        <button class="big" id="go" ${picks.length === 3 ? '' : 'disabled'}>¡A pelear!</button>
        <span>${picks.length}/3 elegidos</span>
      </div>
      <div class="rules">
        <b>Cómo se juega.</b> Cada turno tu equipo gana 1 de <b>maná</b> por héroe vivo y sale una <b>runa al azar</b> que cambia el turno para los dos.
        Cada héroe puede usar un poder; la <b>ulti</b> cuesta más, así que hay que juntar maná.
        Actúan primero los poderes rápidos y después los héroes con más velocidad (👟).
        Desde el turno ${D.FATIGUE_FROM} la arena se cierra y quema a todos, cada turno más.
      </div>`;
    app.querySelectorAll('.pick').forEach((b) => (b.onclick = () => {
      const id = b.dataset.id;
      if (picks.includes(id)) picks = picks.filter((x) => x !== id);
      else if (picks.length < 3) picks.push(id);
      renderPick();
    }));
    document.getElementById('go').onclick = startBattle;
  }

  // ---------- Batalla ----------
  let state, plan, pending, busy, view, logText, infoText;

  function startBattle() {
    const foe = D.HEROES.map((h) => h.id).sort(() => Math.random() - 0.5).slice(0, 3);
    state = E.newGame(picks, foe);
    plan = {}; pending = null; busy = false;
    view = { teams: state.teams, rune: state.rune, turn: state.turn };
    logText = state.intro[0].text;
    infoText = 'Tocá un poder de tus héroes y, si hace falta, elegí a quién va.';
    renderBattle();
  }

  const plannedCost = () => Object.entries(plan).reduce((sum, [i, a]) => sum + E.def(state.teams[0].heroes[i]).skills[a.skill].cost, 0);

  function manaHtml(total, spent) {
    let s = '';
    for (let k = 0; k < D.MAX_MANA; k++) s += `<i class="pip ${k < total - spent ? 'full' : k < total ? 'spent' : ''}"></i>`;
    return `<span class="mana">${s}<b>${total - spent} maná</b></span>`;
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

  function cardHtml(h, t, i) {
    const d = E.def(h);
    const pct = Math.max(0, (100 * h.hp) / h.maxHp);
    let targetable = '';
    if (pending && h.alive && !busy) {
      const sk = E.def(state.teams[0].heroes[pending.hero]).skills[pending.skill];
      if (sk.target === 'enemy' && t === 1) targetable = 'targetable';
      if (sk.target === 'ally' && t === 0) targetable = 'targetable ally';
    }
    let extra = '';
    if (t === 0) {
      const a = plan[i];
      extra = `<div class="skills">${d.skills.map((s, k) => {
        const others = plannedCost() - (a ? d.skills[a.skill].cost : 0);
        const ok = !busy && E.canUse(state, 0, i, k, state.teams[0].mana - others);
        const sel = (a && a.skill === k) || (pending && pending.hero === i && pending.skill === k);
        return `<button class="skill ${s.ulti ? 'ulti' : ''} ${sel ? 'sel' : ''}" data-h="${i}" data-s="${k}" ${ok || sel ? '' : 'disabled'} title="${s.name}: ${s.desc}">
          ${icon(s)}<small>${s.cost}</small>${h.alive && h.cds[k] > 0 ? `<span class="cd">${h.cds[k]}</span>` : ''}</button>`;
      }).join('')}</div>
      <div class="choice ${a ? '' : 'none'}">${!h.alive ? '' : h.status.stun ? '💫 Aturdido: pierde el turno' : h.status.silence && !a ? '🤐 Silenciado: solo el primer poder' : a ? '▶ ' + d.skills[a.skill].name + (a.target ? ' → ' + targetName(d.skills[a.skill], a.target.idx) : '') : 'Sin acción'}</div>`;
    }
    return `<div class="card ${h.alive ? '' : 'dead'} ${targetable}" id="card-${t}-${i}" data-t="${t}" data-i="${i}">
      <div class="card-head">${portrait(h.id)}
        <div><h4>${d.name}</h4>
          <div class="bar ${pct <= 35 ? 'low' : ''}"><i style="width:${pct}%"></i><span>${h.hp} / ${h.maxHp}</span></div>
        </div>
      </div>
      <div class="tags">${tags(h)}</div>${extra}</div>`;
  }

  function targetName(sk, idx) {
    const team = sk.target === 'enemy' ? 1 : 0;
    return E.def(state.teams[team].heroes[idx]).name;
  }

  function renderBattle() {
    const rune = D.RUNES.find((r) => r.id === view.rune);
    const [me, foe] = view.teams;
    app.innerHTML = `
      <div class="topbar">
        <span class="turn">Turno ${view.turn}</span>
        <span class="rune">${rune.icon} <b>${rune.name}</b> — ${rune.desc}</span>
      </div>
      <div class="side-label"><span>Rival</span>${manaHtml(foe.mana, 0)}</div>
      <div class="row">${foe.heroes.map((h, i) => cardHtml(h, 1, i)).join('')}</div>
      <div class="mid">
        <div class="log" id="log">${logText}</div>
        <button class="big" id="ready" ${busy ? 'disabled' : ''}>${Object.keys(plan).length ? 'Resolver turno' : 'Pasar turno'}</button>
      </div>
      <div class="side-label"><span>Tu equipo</span>${manaHtml(me.mana, busy ? 0 : plannedCost())}</div>
      <div class="row">${me.heroes.map((h, i) => cardHtml(h, 0, i)).join('')}</div>
      <div class="info" id="info">${infoText}</div>
      ${state.winner !== null && !busy ? `<div class="overlay"><div>
        <h2>${state.winner === 'draw' ? 'Empate' : state.winner === 0 ? '¡Ganaste! 🏆' : 'Perdiste 💀'}</h2>
        <p>La pelea duró ${state.turn} turnos.</p>
        <button class="big" id="again">Jugar de nuevo</button></div></div>` : ''}`;

    app.querySelectorAll('.skill').forEach((b) => {
      const i = +b.dataset.h, k = +b.dataset.s;
      const s = E.def(state.teams[0].heroes[i]).skills[k];
      b.onmouseenter = () => { document.getElementById('info').innerHTML = `${s.icon} <b>${s.name}</b> (${s.cost} de maná${s.cd ? ', espera ' + s.cd : ''}) — ${s.desc}`; };
      b.onclick = () => clickSkill(i, k);
    });
    app.querySelectorAll('.card.targetable').forEach((c) => (c.onclick = (ev) => {
      if (ev.target.closest('.skill')) return;
      plan[pending.hero] = { hero: pending.hero, skill: pending.skill, target: { idx: +c.dataset.i } };
      pending = null;
      infoText = 'Listo. Elegí otro poder o resolvé el turno.';
      renderBattle();
    }));
    const ready = document.getElementById('ready');
    if (ready) ready.onclick = endTurn;
    const again = document.getElementById('again');
    if (again) again.onclick = renderPick;
  }

  function clickSkill(i, k) {
    if (busy) return;
    const s = E.def(state.teams[0].heroes[i]).skills[k];
    // Tocar de nuevo el poder elegido lo cancela.
    if ((plan[i] && plan[i].skill === k) || (pending && pending.hero === i && pending.skill === k)) {
      delete plan[i]; pending = null;
      infoText = `${s.name} cancelado.`;
      return renderBattle();
    }
    delete plan[i];
    if (s.target === 'enemy' || s.target === 'ally') {
      pending = { hero: i, skill: k };
      infoText = `${s.icon} <b>${s.name}</b> — elegí ${s.target === 'enemy' ? 'un enemigo' : 'un aliado'}. ${s.desc}`;
    } else {
      pending = null;
      plan[i] = { hero: i, skill: k, target: null };
      infoText = `${s.icon} <b>${s.name}</b> — ${s.desc}`;
    }
    renderBattle();
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function endTurn() {
    if (busy) return;
    busy = true; pending = null;
    const mine = Object.values(plan);
    const theirs = AI.plan(state, 1);
    plan = {};
    const steps = E.resolve(state, [mine, theirs]);
    for (const st of steps) {
      view = { teams: st.snap, rune: st.rune, turn: st.turn };
      logText = st.text;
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
      await sleep(STEP_MS);
    }
    busy = false;
    view = { teams: state.teams, rune: state.rune, turn: state.turn };
    infoText = 'Tocá un poder de tus héroes y, si hace falta, elegí a quién va.';
    renderBattle();
  }

  D.load().then(renderPick).catch((e) => {
    app.innerHTML = `<h1>Arena de <span>Runas</span></h1><div class="rules"><b>No se pudo cargar el juego.</b><br>${esc(e.message)}</div>`;
  });
})();
