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
      case 'silence': return x.status.silence ? 0 : 15;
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
        if (state.rune === 'poder') v *= 1.25;
        if (x.status.curse > 0) v *= 1.5;
        let s = v;
        if (v >= x.hp + x.shield) s += 40;
        if (fx.t === 'drain') s += Math.min(v, src.maxHp - src.hp) * 0.6;
        return s;
      }
      case 'heal': return Math.min(fx.v, x.maxHp - x.hp) * 1.1;
      case 'shield': return fx.v * (x.hp < x.maxHp * 0.6 ? 0.6 : 0.25);
      case 'stun': return x.status.stun ? 0 : 22;
      case 'invul': return x.hp < x.maxHp * 0.45 ? 24 : 5;
      case 'dot': return fx.v * fx.turns * (x.status.dots.length ? 0.5 : 0.8);
      case 'buff': return x.status.buff ? 0 : 13;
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
      if (fx.t === 'manaGain') { total += fx.v * 6; continue; }
      if (fx.on === 'random') {
        let v = E.dmgBase(fx, src, foe.heroes.find((x) => x.alive) || src, skillIdx) * (fx.hits || 1);
        if (src.status.weaken > 0) v *= 0.5;
        if (src.status.buff > 0) v *= 1.5;
        if (state.rune === 'poder') v *= 1.25;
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

  function plan(state, t, rng) {
    rng = rng || Math.random;
    const me = state.teams[t], foe = state.teams[1 - t];
    let mana = me.mana;
    const out = [];
    const order = me.heroes.map((h, i) => i).filter((i) => me.heroes[i].alive && !me.heroes[i].status.stun);
    order.sort(() => rng() - 0.5);

    for (const i of order) {
      const skills = E.def(me.heroes[i]).skills;
      let best = { score: 4 + rng() * 4, action: null }; // pasar y juntar maná
      skills.forEach((sk, s) => {
        if (!E.canUse(state, t, i, s, mana)) return;
        let targets = [null];
        if (sk.target === 'enemy') targets = foe.heroes.map((h, k) => k).filter((k) => foe.heroes[k].alive);
        if (sk.target === 'ally') targets = me.heroes.map((h, k) => k).filter((k) => me.heroes[k].alive);
        if (sk.target === 'fallen') targets = me.heroes.map((h, k) => k).filter((k) => !me.heroes[k].alive);
        for (const k of targets) {
          const score = scoreSkill(state, t, i, sk, k === null ? i : k, s) + rng() * 8;
          if (score > best.score) best = { score, action: { hero: i, skill: s, target: k === null ? null : { idx: k } } };
        }
      });
      if (best.action) {
        mana -= skills[best.action.skill].cost;
        out.push(best.action);
      }
    }
    return out;
  }

  const AI = { plan };
  if (node) module.exports = AI;
  else root.AI = AI;
})(this);
