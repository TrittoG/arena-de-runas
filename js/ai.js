// Rival controlado por la máquina: puntúa cada jugada posible y elige la mejor, con algo de azar.
(function (root) {
  const node = typeof module !== 'undefined';
  const D = node ? require('./data.js') : root.DATA;
  const E = node ? require('./engine.js') : root.ENGINE;

  function scoreFx(state, fx, src, x, skillIdx, others) {
    switch (fx.t) {
      case 'manaBurn': {
        const burned = Math.min(fx.v, state.teams.find((tm) => tm.heroes.includes(x)).mana);
        return burned * (5 + fx.dmgPer);
      }
      case 'silence': {
        if (x.status.silence) return 0;
        const m = state.teams.find((tm) => tm.heroes.includes(x)).mana;
        return 8 + Math.min(m, 6) * 2.5; // vale más cuando el rival tiene maná para gastar
      }
      case 'weaken': return x.status.weaken ? 0 : 13;
      case 'taunt': return x.hp + x.shield > x.maxHp * 0.5 ? 12 : 0;
      case 'reflect': return 9;
      case 'bomb': return fx.v * 0.75;
      case 'regen': return Math.min(fx.v * fx.turns, x.maxHp - x.hp + fx.v) * 0.7;
      case 'dmg':
      case 'drain': {
        let v = E.dmgBase(fx, src, x, skillIdx);
        if (fx.executeBelow && x.hp + x.shield - v <= (x.maxHp * fx.executeBelow) / 100) v = x.hp + x.shield;
        if (fx.splash) v += fx.splash * others;
        if (src.status.weaken > 0) v *= 0.5;
        if (src.status.buff > 0) v *= 1.5;
        if (x.status.curse > 0) v *= 1.5;
        let s = v;
        if (v >= x.hp + x.shield) s += 40;
        else s += 8 * (1 - x.hp / x.maxHp); // conviene rematar al que ya está golpeado
        if (fx.t === 'drain') s += Math.min(v, src.maxHp - src.hp) * 0.6;
        return s;
      }
      case 'heal': return Math.min(fx.v, x.maxHp - x.hp) * 1.1;
      case 'shield': return fx.v * (x.hp < x.maxHp * 0.6 ? 0.6 : 0.25);
      case 'stun': {
        if (x.status.stun) return 0;
        if (x.charging) return 45; // cortarle la carga es lo mejor que puede hacer un aturdimiento
        const m = state.teams.find((tm) => tm.heroes.includes(x)).mana;
        const sks = E.def(x).skills;
        const ultiLista = sks.some((sk, k) => sk.ulti && x.cds[k] === 0 && sk.cost <= m);
        return ultiLista ? 34 : 22;
      }
      case 'invul': return x.hp < x.maxHp * 0.45 ? 24 : 5;
      case 'dot': return fx.v * fx.turns * (x.status.dots.length ? 0.5 : 0.8);
      case 'buff': return x.status.buff ? 0 : 5 + fx.turns * 4;
      case 'curse': return x.status.curse ? 0 : 15;
      case 'cleanse': return x.status.dots.length * 10 + (x.status.curse ? 10 : 0) + (x.status.stun ? 18 : 0);
      default: return 0;
    }
  }

  function scoreSkill(state, t, i, sk, targetIdx, skillIdx) {
    const me = state.teams[t], foe = state.teams[1 - t];
    const src = me.heroes[i];
    let total = 0;
    for (const fx of sk.fx) {
      if (fx.t === 'manaSteal') { total += foe.mana > 0 ? 10 : 0; continue; }
      if (fx.t === 'manaOnKill') continue;
      if (fx.t === 'revive') { total += 50; continue; }
      if (fx.t === 'manaGain') { total += me.mana + fx.v > D.MAX_MANA ? 0 : fx.v * 4.5; continue; }
      if (fx.on === 'random') {
        let v = E.dmgBase(fx, src, foe.heroes.find((x) => x.alive) || src, skillIdx) * (fx.hits || 1);
        if (src.status.weaken > 0) v *= 0.5;
        if (src.status.buff > 0) v *= 1.5;
        total += v * 0.9;
        continue;
      }
      if (fx.t === 'hpCost') { total -= src.hp > fx.v * 2 ? fx.v * 0.4 : 30; continue; }
      let list = [];
      if (fx.on === 'target') list = [sk.target === 'enemy' ? foe.heroes[targetIdx] : me.heroes[targetIdx]];
      else if (fx.on === 'self') list = [src];
      else if (fx.on === 'enemies') list = foe.heroes;
      else if (fx.on === 'allies') list = me.heroes;
      const others = foe.heroes.filter((x) => x.alive).length - 1;
      for (const x of list) if (x && x.alive) total += scoreFx(state, fx, src, x, skillIdx, others);
    }
    if (sk.charge) total = total * 0.75 + (sk.chargeShield || 0) * 0.3; // tarda un turno y se puede cortar
    return total - sk.cost * 4;
  }

  // opts.ban(idHéroe, índice) deja afuera un poder: sirve para medir cuánto aporta cada uno.
  function planBase(state, t, rng, opts) {
    rng = rng || Math.random;
    const ban = opts && opts.ban;
    const me = state.teams[t], foe = state.teams[1 - t];
    let mana = me.mana;
    let runeTaken = false;
    const noise = opts && opts.noise !== undefined ? opts.noise : 8;
    const out = [];
    const order = me.heroes.map((h, i) => i).filter((i) => me.heroes[i].alive && !me.heroes[i].status.stun);
    order.sort(() => rng() - 0.5);

    for (const i of order) {
      const skills = E.def(me.heroes[i]).skills;
      let best = { score: 4 + rng() * 4, action: null }; // pasar y juntar maná
      skills.forEach((sk, s) => {
        if (!E.canUse(state, t, i, s, mana)) return;
        if (ban && ban(me.heroes[i].id, s)) return;
        let targets = [null];
        if (sk.target === 'enemy') targets = foe.heroes.map((h, k) => k).filter((k) => foe.heroes[k].alive);
        if (sk.target === 'ally') targets = me.heroes.map((h, k) => k).filter((k) => me.heroes[k].alive);
        if (sk.target === 'fallen') targets = me.heroes.map((h, k) => k).filter((k) => !me.heroes[k].alive);
        for (const k of targets) {
          const score = scoreSkill(state, t, i, sk, k === null ? i : k, s) + rng() * noise;
          if (score > best.score) best = { score, action: { hero: i, skill: s, target: k === null ? null : { idx: k } } };
        }
      });
      // ¿Conviene gastar la acción en la runa? Vale menos si un rival más rápido puede ganársela.
      if (E.canUse(state, t, i, 'rune', mana) && !runeTaken && !(opts && opts.noRune)) {
        const h = me.heroes[i];
        let v = 0;
        if (state.rune === 'mana') v = me.mana + 3 <= D.MAX_MANA ? 21 : 6;
        else if (state.rune === 'vida') v = me.heroes.reduce((sum, x) => sum + (x.alive ? Math.min(12, x.maxHp - x.hp) : 0), 0) * 0.8;
        else if (state.rune === 'escudo') v = me.heroes.filter((x) => x.alive).length * 6;
        else if (state.rune === 'poder') v = h.status.buff ? 0 : 17;
        else if (state.rune === 'prisa') v = me.heroes.reduce((sum, x) => sum + (x.alive ? x.cds.reduce((a, c) => a + c, 0) : 0), 0) * 4;
        const faster = foe.heroes.some((x) => x.alive && !x.status.stun && E.def(x).speed > E.def(h).speed);
        v = v * (faster ? 0.65 : 1) + rng() * noise;
        if (v > best.score) best = { score: v, action: { hero: i, skill: 'rune', target: null } };
      }
      if (best.action) {
        if (best.action.skill === 'rune') { runeTaken = true; out.push(best.action); continue; }
        mana -= skills[best.action.skill].cost;
        out.push(best.action);
      }
    }
    return out;
  }

  // ----- Niveles -----
  // Todas las jugadas que puede hacer un héroe ahora (sin mirar el maná de sus compañeros).
  function options(state, t, i) {
    const me = state.teams[t], foe = state.teams[1 - t];
    const out = [null];
    if (E.canUse(state, t, i, 'rune', me.mana)) out.push({ hero: i, skill: 'rune', target: null });
    E.def(me.heroes[i]).skills.forEach((sk, s) => {
      if (!E.canUse(state, t, i, s, me.mana)) return;
      let targets = [null];
      if (sk.target === 'enemy') targets = foe.heroes.map((h, k) => k).filter((k) => foe.heroes[k].alive);
      if (sk.target === 'ally') targets = me.heroes.map((h, k) => k).filter((k) => me.heroes[k].alive);
      if (sk.target === 'fallen') targets = me.heroes.map((h, k) => k).filter((k) => !me.heroes[k].alive);
      for (const k of targets) out.push({ hero: i, skill: s, target: k === null ? null : { idx: k } });
    });
    return out;
  }

  // Qué tan bien quedó parado el equipo t.
  function evaluate(state, t) {
    if (state.winner === t) return 1000;
    if (state.winner === 1 - t) return -1000;
    if (state.winner === 'draw') return -300;
    const side = (team) => team.heroes.reduce((sum, h) => sum + (h.alive ? 35 + h.hp + h.shield * 0.5 - (h.status.stun ? 12 : 0) : 0), 0) + team.mana * 4;
    return side(state.teams[t]) - side(state.teams[1 - t]);
  }

  // Difícil: arma un plan, imagina varias jugadas posibles del rival y prueba cambiar la de cada héroe
  // jugando el turno entero en una copia. No ve lo que eligió el rival: lo supone.
  function planHard(state, t, rng) {
    const base = JSON.stringify(Object.assign({}, state, { intro: null }));
    const guesses = [0, 1, 2].map(() => planBase(state, 1 - t, rng, { noise: 10 }));
    const seeds = guesses.map(() => Math.floor(rng() * 1e9));
    const score = (plan) => {
      let total = 0;
      guesses.forEach((g, n) => {
        const copy = JSON.parse(base);
        let x = seeds[n];
        const r = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
        E.resolve(copy, t === 0 ? [plan, g] : [g, plan], r);
        total += evaluate(copy, t);
      });
      return total / guesses.length;
    };
    let plan = planBase(state, t, rng, { noise: 2 });
    let best = score(plan);
    const me = state.teams[t];
    for (let pass = 0; pass < 2; pass++) {
      let changed = false;
      me.heroes.forEach((h, i) => {
        if (!h.alive || h.status.stun || h.charging) return;
        const rest = plan.filter((a) => a.hero !== i);
        for (const opt of options(state, t, i)) {
          const cand = opt ? [...rest, opt] : rest;
          const cost = cand.reduce((sum, a) => sum + E.skillOf(state, me.heroes[a.hero], a.skill).cost, 0);
          if (cost > me.mana) continue;
          const v = score(cand);
          if (v > best + 0.01) { best = v; plan = cand; changed = true; }
        }
      });
      if (!changed) break;
    }
    return plan;
  }

  // Fácil: se distrae seguido y elige con mucho azar.
  function planEasy(state, t, rng) {
    const plan = planBase(state, t, rng, { noise: 30, noRune: rng() < 0.6 });
    return plan.filter(() => rng() > 0.12);
  }

  const LEVELS = [
    { id: 'facil', name: 'Fácil' },
    { id: 'normal', name: 'Normal' },
    { id: 'dificil', name: 'Difícil' },
  ];
  function plan(state, t, rng, opts) {
    rng = rng || Math.random;
    const level = opts && opts.level;
    if (level === 'dificil') return planHard(state, t, rng);
    if (level === 'facil') return planEasy(state, t, rng);
    return planBase(state, t, rng, opts);
  }

  const AI = { plan, LEVELS };
  if (node) module.exports = AI;
  else root.AI = AI;
})(this);
