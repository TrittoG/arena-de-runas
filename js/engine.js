// Motor del juego: sin DOM, se puede correr en node para probarlo.
// Los dos equipos eligen a la vez y el turno se resuelve junto.
(function (root) {
  const D = typeof module !== 'undefined' ? require('./data.js') : root.DATA;

  const def = (h) => D.BY_ID[h.id];
  const alive = (team) => team.heroes.filter((h) => h.alive);

  function newHero(id) {
    const d = D.BY_ID[id];
    return {
      id, hp: d.hp, maxHp: d.hp, shield: 0, shieldTurns: 0, alive: true,
      cds: d.skills.map(() => 0),
      status: { stun: false, invul: false, dots: [], buff: 0, curse: 0 },
    };
  }

  function newGame(picks0, picks1, rng) {
    rng = rng || Math.random;
    const state = {
      turn: 0, rune: null, winner: null,
      teams: [picks0, picks1].map((p) => ({ mana: 0, heroes: p.map(newHero) })),
    };
    const steps = [];
    startTurn(state, rng, steps);
    state.intro = steps;
    return state;
  }

  const snap = (state) => JSON.parse(JSON.stringify(state.teams));
  function push(state, steps, text, floats) {
    steps.push({ text, floats: floats || [], snap: snap(state), rune: state.rune, turn: state.turn });
  }

  function startTurn(state, rng, steps) {
    state.turn++;
    const rune = D.RUNES[Math.floor(rng() * D.RUNES.length)];
    state.rune = rune.id;
    const floats = [];
    state.teams.forEach((team, t) => {
      const gain = alive(team).length + (rune.id === 'mana' ? 2 : 0);
      team.mana = Math.min(D.MAX_MANA, team.mana + gain);
      team.heroes.forEach((h, i) => {
        if (!h.alive) return;
        if (rune.id === 'vida') {
          const v = Math.min(10, h.maxHp - h.hp);
          h.hp += v;
          if (v) floats.push({ t, i, text: '+' + v, kind: 'heal' });
        } else if (rune.id === 'escudo') {
          h.shield += 10;
          h.shieldTurns = Math.max(h.shieldTurns, 2);
          floats.push({ t, i, text: '🔰+10', kind: 'shield' });
        } else if (rune.id === 'prisa') {
          h.cds = h.cds.map((c) => Math.max(0, c - 1));
        }
      });
    });
    push(state, steps, `Turno ${state.turn} — ${rune.icon} ${rune.name}: ${rune.desc}`, floats);
  }

  function kill(h, t, i, floats) {
    h.alive = false;
    h.hp = 0;
    h.shield = 0;
    h.status = { stun: false, invul: false, dots: [], buff: 0, curse: 0 };
    floats.push({ t, i, text: 'K.O.', kind: 'ko' });
  }

  // Devuelve el daño que llegó a la vida.
  function damage(state, src, tgt, t, i, base, floats) {
    if (!tgt.alive) return 0;
    let mult = 1;
    if (src && src.status.buff > 0) mult *= 1.5;
    if (state.rune === 'poder') mult *= 1.25;
    if (tgt.status.curse > 0) mult *= 1.5;
    const amt = Math.round(base * mult);
    if (tgt.status.invul) {
      floats.push({ t, i, text: 'Esquiva', kind: 'miss' });
      return 0;
    }
    const absorbed = Math.min(tgt.shield, amt);
    tgt.shield -= absorbed;
    const rest = amt - absorbed;
    tgt.hp -= rest;
    floats.push({ t, i, text: '-' + amt + (absorbed ? ' 🛡️' : ''), kind: 'dmg' });
    if (tgt.hp <= 0) kill(tgt, t, i, floats);
    return rest;
  }

  function heal(h, t, i, v, floats) {
    if (!h.alive) return;
    const real = Math.min(v, h.maxHp - h.hp);
    h.hp += real;
    floats.push({ t, i, text: '+' + real, kind: 'heal' });
  }

  function cast(state, t, i, skillIdx, target, rng, steps) {
    const me = state.teams[t], foe = state.teams[1 - t];
    const h = me.heroes[i];
    const d = def(h), sk = d.skills[skillIdx];
    let tgt = null, tt = t, ti = i;

    if (sk.target === 'enemy') {
      tt = 1 - t;
      ti = target ? target.idx : -1;
      tgt = foe.heroes[ti];
      if (!tgt || !tgt.alive) {
        // El objetivo ya cayó: se redirige a otro enemigo vivo.
        const opts = foe.heroes.map((x, k) => k).filter((k) => foe.heroes[k].alive);
        if (!opts.length) return;
        ti = opts[Math.floor(rng() * opts.length)];
        tgt = foe.heroes[ti];
      }
    } else if (sk.target === 'ally') {
      ti = target ? target.idx : i;
      tgt = me.heroes[ti];
      if (!tgt || !tgt.alive) {
        me.mana = Math.min(D.MAX_MANA, me.mana + sk.cost);
        push(state, steps, `${d.name} no puede usar ${sk.name}: su aliado ya cayó.`, []);
        return;
      }
    } else if (sk.target === 'self') {
      tgt = h;
    }

    h.cds[skillIdx] = sk.cd + 1; // baja 1 al final de este mismo turno
    const floats = [];
    let killed = false;

    for (const fx of sk.fx) {
      let list = [];
      if (fx.on === 'target') list = [[tgt, tt, ti]];
      else if (fx.on === 'self') list = [[h, t, i]];
      else if (fx.on === 'enemies') list = foe.heroes.map((x, k) => [x, 1 - t, k]);
      else if (fx.on === 'allies') list = me.heroes.map((x, k) => [x, t, k]);
      list = list.filter(([x]) => x && x.alive);

      if (fx.t === 'manaSteal') {
        const v = Math.min(fx.v, foe.mana);
        foe.mana -= v;
        me.mana = Math.min(D.MAX_MANA, me.mana + v);
        if (v) floats.push({ t, i, text: '🔮+' + v, kind: 'mana' });
        continue;
      }
      if (fx.t === 'manaOnKill') {
        if (killed) {
          me.mana = Math.min(D.MAX_MANA, me.mana + fx.v);
          floats.push({ t, i, text: '🔷+' + fx.v, kind: 'mana' });
        }
        continue;
      }

      for (const [x, xt, xi] of list) {
        switch (fx.t) {
          case 'dmg': {
            const bonus = fx.lowBonus && x.hp <= x.maxHp / 2 ? fx.lowBonus : 0;
            damage(state, h, x, xt, xi, fx.v + bonus, floats);
            if (!x.alive) killed = true;
            break;
          }
          case 'drain': {
            const got = damage(state, h, x, xt, xi, fx.v, floats);
            if (!x.alive) killed = true;
            if (got > 0) heal(h, t, i, got, floats);
            break;
          }
          case 'heal': heal(x, xt, xi, fx.v, floats); break;
          case 'shield':
            x.shield += fx.v;
            x.shieldTurns = 2;
            floats.push({ t: xt, i: xi, text: '🛡️+' + fx.v, kind: 'shield' });
            break;
          case 'stun':
            x.status.stun = true;
            floats.push({ t: xt, i: xi, text: 'Aturdido', kind: 'status' });
            break;
          case 'invul':
            x.status.invul = true;
            floats.push({ t: xt, i: xi, text: 'Humo', kind: 'status' });
            break;
          case 'dot':
            x.status.dots.push({ v: fx.v, turns: fx.turns });
            floats.push({ t: xt, i: xi, text: sk.name, kind: 'status' });
            break;
          case 'buff':
            x.status.buff = Math.max(x.status.buff, fx.turns);
            floats.push({ t: xt, i: xi, text: '+50% daño', kind: 'status' });
            break;
          case 'curse':
            x.status.curse = Math.max(x.status.curse, fx.turns);
            floats.push({ t: xt, i: xi, text: 'Maldito', kind: 'status' });
            break;
          case 'cleanse':
            x.status.dots = [];
            x.status.curse = 0;
            x.status.stun = false;
            floats.push({ t: xt, i: xi, text: 'Purificado', kind: 'status' });
            break;
        }
      }
    }

    const who = tgt && tgt !== h && (sk.target === 'enemy' || sk.target === 'ally') ? ` sobre ${def(tgt).name}` : '';
    const side = t === 0 ? 'Tu' : 'El';
    const side2 = t === 0 ? '' : ' rival';
    push(state, steps, `${sk.icon} ${side} ${d.name}${side2} usa ${sk.name}${who}.`, floats);
  }

  function checkWinner(state) {
    const a = alive(state.teams[0]).length, b = alive(state.teams[1]).length;
    if (!a && !b) state.winner = 'draw';
    else if (!b) state.winner = 0;
    else if (!a) state.winner = 1;
    return state.winner !== null;
  }

  // ¿Puede este héroe usar este poder con este maná?
  function canUse(state, t, i, s, mana) {
    const h = state.teams[t].heroes[i];
    if (!h || !h.alive || h.status.stun) return false;
    const sk = def(h).skills[s];
    return !!sk && h.cds[s] === 0 && sk.cost <= mana;
  }

  // plans[t] = [{ hero, skill, target: { idx } }]
  function resolve(state, plans, rng) {
    rng = rng || Math.random;
    const steps = [];
    const slots = [];

    state.teams.forEach((team, t) => {
      let mana = team.mana;
      const byHero = {};
      for (const a of plans[t] || []) {
        if (byHero[a.hero] || !canUse(state, t, a.hero, a.skill, mana)) continue;
        mana -= def(team.heroes[a.hero]).skills[a.skill].cost;
        byHero[a.hero] = a;
      }
      team.mana = mana;
      team.heroes.forEach((h, i) => {
        if (!h.alive) return;
        const a = byHero[i] || null;
        slots.push({ t, i, a, prio: a ? def(h).skills[a.skill].prio || 0 : 0, speed: def(h).speed, r: rng() });
      });
    });

    slots.sort((x, y) => y.prio - x.prio || y.speed - x.speed || y.r - x.r);

    for (const s of slots) {
      if (state.winner !== null) break;
      const h = state.teams[s.t].heroes[s.i];
      if (!h.alive) continue;
      if (h.status.stun) {
        h.status.stun = false;
        push(state, steps, `💫 ${def(h).name}${s.t ? ' rival' : ''} está aturdido y pierde su acción.`, []);
        continue;
      }
      if (!s.a) continue;
      cast(state, s.t, s.i, s.a.skill, s.a.target, rng, steps);
      checkWinner(state);
    }

    if (state.winner === null) {
      // Fin del turno: quemaduras y venenos, y se gastan los efectos.
      const floats = [];
      state.teams.forEach((team, t) =>
        team.heroes.forEach((h, i) => {
          if (!h.alive) return;
          // Desde el turno FATIGUE_FROM la arena se cierra y quema a todos cada vez más.
          const fatigue = Math.max(0, state.turn - D.FATIGUE_FROM + 1) * D.FATIGUE_STEP;
          const total = h.status.dots.reduce((sum, x) => sum + x.v, 0) + fatigue;
          if (total) {
            h.hp -= total;
            floats.push({ t, i, text: '-' + total + (fatigue ? ' 🔥' : ' ♨️'), kind: 'dmg' });
            if (h.hp <= 0) return kill(h, t, i, floats);
          }
          h.status.dots.forEach((x) => x.turns--);
          h.status.dots = h.status.dots.filter((x) => x.turns > 0);
          h.status.invul = false;
          if (h.status.buff > 0) h.status.buff--;
          if (h.status.curse > 0) h.status.curse--;
          if (h.shieldTurns > 0 && --h.shieldTurns === 0) h.shield = 0;
          h.cds = h.cds.map((c) => Math.max(0, c - 1));
        })
      );
      if (floats.length) push(state, steps, state.turn >= D.FATIGUE_FROM ? '🔥 La arena se cierra y quema a todos.' : 'Quemaduras y venenos hacen efecto.', floats);
      checkWinner(state);
    }

    if (state.winner === null) startTurn(state, rng, steps);
    else push(state, steps, state.winner === 'draw' ? 'Empate.' : state.winner === 0 ? '¡Ganaste!' : 'Perdiste.', []);
    return steps;
  }

  const ENGINE = { newGame, resolve, canUse, def, alive };
  if (typeof module !== 'undefined') module.exports = ENGINE;
  else root.ENGINE = ENGINE;
})(this);
