// Motor del juego: sin DOM, se puede correr en node para probarlo.
// Los dos equipos eligen a la vez y el turno se resuelve junto.
(function (root) {
  const D = typeof module !== 'undefined' ? require('./data.js') : root.DATA;

  const def = (h) => D.BY_ID[h.id];
  const alive = (team) => team.heroes.filter((h) => h.alive);

  const blankStatus = () => ({
    stun: false, invul: false, taunt: false, dots: [], bombs: [], regens: [],
    buff: 0, curse: 0, silence: 0, weaken: 0, reflect: 0, reflectTurns: 0,
  });

  function newHero(id) {
    const d = D.BY_ID[id];
    return {
      id, hp: d.hp, maxHp: d.hp, shield: 0, shieldTurns: 0, alive: true,
      cds: d.skills.map(() => 0),
      uses: d.skills.map(() => 0),
      charging: null, // { skill, target } mientras carga un poder
      status: blankStatus(),
    };
  }

  function newGame(picks0, picks1, rng) {
    rng = rng || Math.random;
    const state = {
      turn: 0, rune: null, winner: null,
      teams: [picks0, picks1].map((p) => ({ mana: 0, heroes: p.map(newHero) })),
    };
    const steps = [];
    cur = state;
    startTurn(state, rng, steps);
    state.intro = steps;
    return state;
  }

  // Marca un nombre con su equipo: la pantalla le agrega "rival" si no es del que mira.
  const tag = (t, name) => `\u27e6${t}|${name}\u27e7`;
  const snap = (state) => JSON.parse(JSON.stringify(state.teams));
  function push(state, steps, text, floats, src) {
    steps.push({ text, floats: floats || [], src: src || null, snap: snap(state), rune: state.rune, turn: state.turn });
  }

  function startTurn(state, rng, steps) {
    state.turn++;
    const rune = D.RUNES[Math.floor(rng() * D.RUNES.length)];
    state.rune = rune.id;
    state.runeOwner = null;
    state.teams.forEach((team) => { team.mana = Math.min(D.MAX_MANA, team.mana + alive(team).length); });
    push(state, steps, `Turno ${state.turn} — aparece la ${rune.icon} ${rune.name}.`, []);
  }

  // La runa es de quien la agarra primero. Agarrarla ocupa la acción del héroe.
  const RUNE_SKILL = (state) => {
    const r = D.RUNES.find((x) => x.id === state.rune);
    return { name: 'Agarrar la runa', icon: r.icon, cost: 0, cd: 0, target: 'self', desc: r.desc, fx: [], rune: true };
  };
  const skillOf = (state, h, k) => (k === 'rune' ? RUNE_SKILL(state) : def(h).skills[k]);

  function grabRune(state, t, i, steps) {
    const team = state.teams[t], h = team.heroes[i], name = tag(t, def(h).name);
    const rune = D.RUNES.find((x) => x.id === state.rune);
    if (state.runeOwner !== null) {
      push(state, steps, `${name} va por la runa, pero ya se la llevaron.`, [{ t, i, text: 'Tarde', kind: 'miss' }], { t, i });
      return;
    }
    state.runeOwner = t;
    const floats = [];
    if (rune.id === 'poder') {
      h.status.buff = Math.max(h.status.buff, 3);
      floats.push({ t, i, text: '🔋 +50%', kind: 'status' });
    } else if (rune.id === 'mana') {
      team.mana = Math.min(D.MAX_MANA, team.mana + 3);
      floats.push({ t, i, text: '🔷+3', kind: 'mana' });
    } else if (rune.id === 'vida') {
      team.heroes.forEach((x, k) => heal(x, t, k, 12, floats));
    } else if (rune.id === 'escudo') {
      team.heroes.forEach((x, k) => {
        if (!x.alive) return;
        x.shield += 14;
        x.shieldTurns = Math.max(x.shieldTurns, 2);
        floats.push({ t, i: k, text: '🛡️+14', kind: 'shield' });
      });
    } else if (rune.id === 'prisa') {
      team.heroes.forEach((x, k) => {
        if (!x.alive || !x.cds.some((c) => c > 0)) return;
        x.cds = x.cds.map(() => 0);
        floats.push({ t, i: k, text: '⏩ Listo', kind: 'status' });
      });
    }
    push(state, steps, `${rune.icon} ${name} agarra la ${rune.name}.`, floats, { t, i });
  }

  const passive = (h, type) => { const p = def(h).passive; return p && p.t === type ? p : null; };
  let cur = null; // partida que se está resolviendo: la necesitan las pasivas que saltan al caer

  function kill(h, t, i, floats) {
    if (passive(h, 'cheatDeath') && !h.cheated) {
      h.cheated = true;
      h.hp = 1;
      floats.push({ t, i, text: '🐾 ' + def(h).passive.name, kind: 'status' });
      return;
    }
    h.alive = false;
    h.hp = 0;
    h.shield = 0;
    h.status = blankStatus();
    h.charging = null;
    floats.push({ t, i, text: 'K.O.', kind: 'ko' });
    const blast = passive(h, 'deathBlast'), gift = passive(h, 'deathMana');
    if (gift && cur) {
      cur.teams[t].mana = Math.min(D.MAX_MANA, cur.teams[t].mana + gift.v);
      floats.push({ t, i, text: '🔷+' + gift.v, kind: 'mana' });
    }
    if (blast && cur) {
      cur.teams[1 - t].heroes.forEach((x, k) => {
        if (!x.alive) return;
        const abs = Math.min(x.shield, blast.v);
        x.shield -= abs;
        x.hp -= blast.v - abs;
        floats.push({ t: 1 - t, i: k, text: '-' + blast.v + ' 🔥', kind: 'dmg' });
        if (x.hp <= 0) kill(x, 1 - t, k, floats);
      });
    }
  }

  // Devuelve el daño que llegó a la vida.
  function damage(state, src, tgt, t, i, base, floats, srcRef) {
    if (!tgt.alive) return 0;
    let mult = 1;
    if (src && src.status.buff > 0) mult *= 1.5;
    if (src && src.status.weaken > 0) mult *= 0.5;
    if (tgt.status.curse > 0) mult *= 1.5;
    const hunter = src && passive(src, 'hunter');
    if (hunter && tgt.hp <= tgt.maxHp / 2) mult *= 1 + hunter.v / 100;
    let amt = Math.round(base * mult);
    const armor = passive(tgt, 'armor');
    if (armor && amt > 0) amt = Math.max(1, amt - armor.v);
    if (tgt.status.invul) {
      floats.push({ t, i, text: 'Esquiva', kind: 'miss' });
      return 0;
    }
    const absorbed = Math.min(tgt.shield, amt);
    tgt.shield -= absorbed;
    const rest = amt - absorbed;
    tgt.hp -= rest;
    floats.push({ t, i, text: '-' + amt + (absorbed ? ' 🛡️' : ''), kind: 'dmg' });
    const thorns = passive(tgt, 'thorns');
    const back = srcRef && src.alive && src !== tgt ? (tgt.status.reflect ? Math.round((amt * tgt.status.reflect) / 100) : 0) + (thorns ? thorns.v : 0) : 0;
    if (tgt.hp <= 0) kill(tgt, t, i, floats);
    if (back > 0) {
      // Espinas: devuelve parte del daño. Pasa por el escudo y no se vuelve a devolver.
      const abs2 = Math.min(src.shield, back);
      src.shield -= abs2;
      src.hp -= back - abs2;
      floats.push({ t: srcRef.t, i: srcRef.i, text: '-' + back + (thorns ? ' ⚡' : ' 🌵'), kind: 'dmg' });
      if (src.hp <= 0) kill(src, srcRef.t, srcRef.i, floats);
    }
    return rest;
  }

  const hasStatus = (x, name) => (name === 'dot' ? x.status.dots.length > 0 : !!x.status[name]);

  // Daño base de un efecto antes de multiplicadores (lo usa también el rival para decidir).
  // Sin rng (el rival calculando) un daño al azar vale su promedio.
  function dmgBase(fx, src, x, skillIdx, rng) {
    let v = fx.v;
    if (fx.vMax) v = rng ? fx.v + Math.floor(rng() * (fx.vMax - fx.v + 1)) : (fx.v + fx.vMax) / 2;
    if (fx.lowBonus && x.hp <= x.maxHp / 2) v += fx.lowBonus;
    if (fx.perMissing) v += ((x.maxHp - x.hp) * fx.perMissing) / 100;
    if (fx.bonusIf && hasStatus(x, fx.bonusIf)) v += fx.bonus || 0;
    if (fx.stack) v += fx.stack * (src.uses[skillIdx] || 0);
    return Math.round(v);
  }

  function heal(h, t, i, v, floats) {
    if (!h.alive) return;
    const real = Math.min(v, h.maxHp - h.hp);
    h.hp += real;
    if (real > 0) floats.push({ t, i, text: '+' + real, kind: 'heal' });
  }

  function cast(state, t, i, skillIdx, target, rng, steps, release) {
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
      // Provocación: los poderes de un solo objetivo van al que provoca.
      const taunter = foe.heroes.findIndex((x) => x.alive && x.status.taunt);
      if (taunter >= 0) { ti = taunter; tgt = foe.heroes[ti]; }
    } else if (sk.target === 'ally') {
      ti = target ? target.idx : i;
      tgt = me.heroes[ti];
      if (!tgt || !tgt.alive) {
        me.mana = Math.min(D.MAX_MANA, me.mana + sk.cost);
        push(state, steps, `${tag(t, d.name)} no puede usar ${sk.name}: su aliado ya cayó.`, []);
        return;
      }
    } else if (sk.target === 'fallen') {
      ti = target ? target.idx : -1;
      tgt = me.heroes[ti];
      if (!tgt || tgt.alive) {
        if (!release) me.mana = Math.min(D.MAX_MANA, me.mana + sk.cost);
        push(state, steps, `${tag(t, d.name)} no puede usar ${sk.name}: no hay a quién levantar.`, []);
        return;
      }
    } else if (sk.target === 'self') {
      tgt = h;
    }

    // Poder que se carga: este turno solo se prepara y sale solo en el turno siguiente.
    if (sk.charge && !release) {
      h.charging = { skill: skillIdx, target: target || null };
      const fl = [{ t, i, text: '⏳ Carga', kind: 'status' }];
      if (sk.chargeShield) {
        h.shield += sk.chargeShield;
        h.shieldTurns = 2;
        fl.push({ t, i, text: '🛡️+' + sk.chargeShield, kind: 'shield' });
      }
      push(state, steps, `⏳ ${tag(t, d.name)} empieza a cargar ${sk.name}.`, fl, { t, i });
      return;
    }

    h.cds[skillIdx] = sk.cd + 1; // baja 1 al final de este mismo turno
    const floats = [];
    const usesBefore = h.uses[skillIdx];
    let killed = false;

    for (const fx of sk.fx) {
      if (fx.t === 'revive') {
        if (tgt && !tgt.alive) {
          tgt.alive = true;
          tgt.hp = Math.min(tgt.maxHp, fx.v);
          tgt.status = blankStatus();
          floats.push({ t: tt, i: ti, text: '¡De pie! +' + tgt.hp, kind: 'heal' });
        }
        continue;
      }
      if (fx.t === 'manaGain') {
        me.mana = Math.min(D.MAX_MANA, me.mana + fx.v);
        floats.push({ t, i, text: '🔷+' + fx.v, kind: 'mana' });
        continue;
      }
      if (fx.on === 'random') {
        // Varios golpes, cada uno a un enemigo vivo elegido al azar.
        for (let n = 0; n < (fx.hits || 1); n++) {
          const opts = foe.heroes.map((x, k) => k).filter((k) => foe.heroes[k].alive);
          if (!opts.length || !h.alive) break;
          const k = opts[Math.floor(rng() * opts.length)];
          damage(state, h, foe.heroes[k], 1 - t, k, dmgBase(fx, h, foe.heroes[k], skillIdx, rng), floats, { t, i });
          if (!foe.heroes[k].alive) killed = true;
        }
        continue;
      }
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
      if (fx.t === 'hpCost') {
        const v = Math.min(fx.v, h.hp - 1);
        h.hp -= v;
        if (v) floats.push({ t, i, text: '-' + v + ' 🩸', kind: 'dmg' });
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
            damage(state, h, x, xt, xi, dmgBase(fx, h, x, skillIdx, rng), floats, { t, i });
            if (x.alive && fx.executeBelow && x.hp <= (x.maxHp * fx.executeBelow) / 100 && !x.status.invul) {
              floats.push({ t: xt, i: xi, text: 'Rematado', kind: 'status' });
              kill(x, xt, xi, floats);
            }
            if (fx.splash) {
              state.teams[xt].heroes.forEach((o, oi) => { if (o !== x) damage(state, h, o, xt, oi, fx.splash, floats, { t, i }); });
            }
            if (!x.alive) killed = true;
            break;
          }
          case 'manaBurn': {
            const owner = state.teams[xt];
            const burned = Math.min(fx.v, owner.mana);
            owner.mana -= burned;
            floats.push({ t: xt, i: xi, text: '🔷-' + burned, kind: 'mana' });
            if (burned) damage(state, h, x, xt, xi, burned * fx.dmgPer, floats, { t, i });
            if (!x.alive) killed = true;
            break;
          }
          case 'drain': {
            const got = damage(state, h, x, xt, xi, dmgBase(fx, h, x, skillIdx, rng), floats, { t, i });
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
            // Quien se potencia a sí mismo ya gastó su acción: ese turno no se le cuenta.
            x.status.buff = Math.max(x.status.buff, fx.turns + (x === h ? 1 : 0));
            floats.push({ t: xt, i: xi, text: '+50% daño', kind: 'status' });
            break;
          case 'curse':
            x.status.curse = Math.max(x.status.curse, fx.turns);
            floats.push({ t: xt, i: xi, text: 'Maldito', kind: 'status' });
            break;
          case 'silence':
            x.status.silence = Math.max(x.status.silence, fx.turns);
            floats.push({ t: xt, i: xi, text: 'Silenciado', kind: 'status' });
            break;
          case 'weaken':
            x.status.weaken = Math.max(x.status.weaken, fx.turns);
            floats.push({ t: xt, i: xi, text: 'Debilitado', kind: 'status' });
            break;
          case 'taunt':
            x.status.taunt = true;
            floats.push({ t: xt, i: xi, text: '¡Vengan!', kind: 'status' });
            break;
          case 'reflect':
            x.status.reflect = fx.v;
            x.status.reflectTurns = fx.turns;
            floats.push({ t: xt, i: xi, text: '🌵 Espinas', kind: 'status' });
            break;
          case 'bomb':
            x.status.bombs.push({ v: fx.v, turns: fx.turns });
            floats.push({ t: xt, i: xi, text: '💣 ' + fx.turns, kind: 'status' });
            break;
          case 'regen':
            x.status.regens.push({ v: fx.v, turns: fx.turns });
            floats.push({ t: xt, i: xi, text: '🌱 Regenera', kind: 'status' });
            break;
          case 'cleanse':
            x.status.dots = [];
            x.status.bombs = [];
            x.status.curse = 0;
            x.status.silence = 0;
            x.status.weaken = 0;
            x.status.stun = false;
            floats.push({ t: xt, i: xi, text: 'Purificado', kind: 'status' });
            break;
        }
      }
    }

    if (h.alive) h.uses[skillIdx] = usesBefore + 1;
    const who = tgt && tgt !== h && (sk.target === 'enemy' || sk.target === 'ally' || sk.target === 'fallen') ? ` sobre ${tag(tt, def(tgt).name)}` : '';
    const shout = sk.ulti && d.quote ? ` «${d.quote}»` : '';
    push(state, steps, `${sk.icon} ${tag(t, d.name)} usa ${sk.name}${who}.${shout}`, floats, { t, i });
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
    if (!h || !h.alive || h.status.stun || h.charging) return false;
    if (s === 'rune') return state.runeOwner === null;
    const sk = def(h).skills[s];
    if (sk && sk.target === 'fallen' && !state.teams[t].heroes.some((x) => !x.alive)) return false;
    if (s > 0 && h.status.silence > 0) return false; // silenciado: solo el primer poder
    return !!sk && h.cds[s] === 0 && sk.cost <= mana;
  }

  // plans[t] = [{ hero, skill, target: { idx } }]
  function resolve(state, plans, rng) {
    rng = rng || Math.random;
    cur = state;
    const steps = [];
    const slots = [];

    state.teams.forEach((team, t) => {
      let mana = team.mana;
      const byHero = {};
      for (const a of plans[t] || []) {
        if (byHero[a.hero] || !canUse(state, t, a.hero, a.skill, mana)) continue;
        mana -= skillOf(state, team.heroes[a.hero], a.skill).cost;
        byHero[a.hero] = a;
      }
      team.mana = mana;
      team.heroes.forEach((h, i) => {
        if (!h.alive) return;
        // Quien está cargando suelta su poder este turno, sin elegir ni pagar de nuevo.
        const a = h.charging ? { hero: i, skill: h.charging.skill, target: h.charging.target, release: true } : byHero[i] || null;
        slots.push({ t, i, a, prio: a ? skillOf(state, h, a.skill).prio || 0 : 0, speed: def(h).speed, r: rng() });
      });
    });

    slots.sort((x, y) => y.prio - x.prio || y.speed - x.speed || y.r - x.r);

    for (const s of slots) {
      if (state.winner !== null) break;
      const h = state.teams[s.t].heroes[s.i];
      if (!h.alive) continue;
      if (h.status.stun) {
        h.status.stun = false;
        const lost = h.charging ? ` y pierde la carga de ${def(h).skills[h.charging.skill].name}` : ' y pierde su acción';
        h.charging = null;
        push(state, steps, `💫 ${tag(s.t, def(h).name)} está aturdido${lost}.`, []);
        continue;
      }
      if (!s.a) continue;
      if (s.a.skill > 0 && h.status.silence > 0) {
        const sk = def(h).skills[s.a.skill];
        if (!s.a.release) state.teams[s.t].mana = Math.min(D.MAX_MANA, state.teams[s.t].mana + sk.cost);
        h.charging = null;
        push(state, steps, `🤐 ${tag(s.t, def(h).name)} está silenciado y no puede usar ${sk.name}.`, []);
        continue;
      }
      h.charging = null;
      if (s.a.skill === 'rune') { grabRune(state, s.t, s.i, steps); continue; }
      cast(state, s.t, s.i, s.a.skill, s.a.target, rng, steps, !!s.a.release);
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
          h.status.bombs.forEach((x) => x.turns--);
          const boom = h.status.bombs.filter((x) => x.turns <= 0).reduce((sum, x) => sum + x.v, 0);
          h.status.bombs = h.status.bombs.filter((x) => x.turns > 0);
          const total = h.status.dots.reduce((sum, x) => sum + x.v, 0) + fatigue + boom;
          if (total) {
            h.hp -= total;
            floats.push({ t, i, text: '-' + total + (boom ? ' 💥' : fatigue ? ' 🔥' : ' ♨️'), kind: 'dmg' });
            if (h.hp <= 0) return kill(h, t, i, floats);
          }
          const regen = h.status.regens.reduce((sum, x) => sum + x.v, 0);
          if (regen) heal(h, t, i, regen, floats);
          for (const key of ['dots', 'regens']) {
            h.status[key].forEach((x) => x.turns--);
            h.status[key] = h.status[key].filter((x) => x.turns > 0);
          }
          h.status.invul = false;
          h.status.taunt = false;
          for (const key of ['buff', 'curse', 'silence', 'weaken']) if (h.status[key] > 0) h.status[key]--;
          if (h.status.reflectTurns > 0 && --h.status.reflectTurns === 0) h.status.reflect = 0;
          if (h.shieldTurns > 0 && --h.shieldTurns === 0) h.shield = 0;
          h.cds = h.cds.map((c) => Math.max(0, c - 1));
        })
      );
      // Pasivas que actúan al cerrar el turno.
      state.teams.forEach((team, t) =>
        team.heroes.forEach((h, i) => {
          if (!h.alive) return;
          const p = def(h).passive;
          if (!p) return;
          if (p.t === 'regenSelf') heal(h, t, i, p.v, floats);
          if (p.t === 'nurse') {
            const k = team.heroes.map((x, n) => n).filter((n) => team.heroes[n].alive && team.heroes[n].hp < team.heroes[n].maxHp)
              .sort((a, b) => team.heroes[a].hp / team.heroes[a].maxHp - team.heroes[b].hp / team.heroes[b].maxHp)[0];
            if (k !== undefined) heal(team.heroes[k], t, k, p.v, floats);
          }
          if (p.t === 'battery' && team.mana > 0) {
            const v = Math.min(p.max || 99, p.v * team.mana);
            h.shield += v;
            h.shieldTurns = Math.max(h.shieldTurns, 2);
            floats.push({ t, i, text: '🔋🛡️+' + v, kind: 'shield' });
          }
        })
      );
      if (floats.length) push(state, steps, state.turn >= D.FATIGUE_FROM ? '🔥 La arena se cierra y quema a todos.' : 'Efectos de fin de turno.', floats);
      checkWinner(state);
    }

    if (state.winner === null) startTurn(state, rng, steps);
    else push(state, steps, '\u27e6fin\u27e7', []);
    return steps;
  }

  const ENGINE = { newGame, resolve, canUse, def, alive, dmgBase, skillOf };
  if (typeof module !== 'undefined') module.exports = ENGINE;
  else root.ENGINE = ENGINE;
})(this);
