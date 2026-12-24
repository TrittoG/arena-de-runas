// Carga y valida heroes.json. Los héroes, poderes y números se editan en ese archivo, no acá.
(function (root) {
  const node = typeof module !== 'undefined';

  // Las runas quedan en el código porque cada una tiene su regla en engine.js.
  // Cada turno aparece una. Se la queda el primer héroe que gaste su acción en agarrarla.
  const RUNES = [
    { id: 'poder', name: 'Runa de Poder', icon: '💥', desc: 'Quien la agarra hace +50% de daño en sus próximos 2 turnos.' },
    { id: 'mana', name: 'Runa de Maná', icon: '🔷', desc: 'El equipo de quien la agarra gana 3 de maná.' },
    { id: 'vida', name: 'Runa de Vida', icon: '💚', desc: 'Cura 12 a todo el equipo de quien la agarra.' },
    { id: 'prisa', name: 'Runa de Prisa', icon: '⏩', desc: 'Quita todas las esperas de poderes al equipo de quien la agarra.' },
    { id: 'escudo', name: 'Runa de Escudo', icon: '🔰', desc: 'Da 14 de escudo a todo el equipo de quien la agarra.' },
  ];
  // Pasivas: tipo -> si necesita un número "v".
  const PASSIVES = { deathBlast: true, deathMana: true, cheatDeath: false, regenSelf: true, nurse: true, thorns: true, armor: true, battery: true, hunter: true };

  const TARGETS = ['enemy', 'ally', 'self', 'allEnemies', 'allAllies', 'fallen'];
  const ON = ['target', 'self', 'enemies', 'allies', 'random'];
  const NO_ON = ['manaSteal', 'manaOnKill', 'hpCost', 'manaGain', 'revive'];
  const BONUS_IF = ['dot', 'stun', 'curse', 'silence', 'weaken'];
  // Tipo de efecto -> números que necesita.
  const FX = {
    dmg: ['v'], drain: ['v'], heal: ['v'], shield: ['v'], dot: ['v', 'turns'], buff: ['turns'], curse: ['turns'],
    stun: [], invul: [], cleanse: [], manaSteal: ['v'], manaOnKill: ['v'],
    silence: ['turns'], weaken: ['turns'], taunt: [], reflect: ['v', 'turns'], bomb: ['v', 'turns'], regen: ['v', 'turns'],
    hpCost: ['v'], manaBurn: ['v', 'dmgPer'], revive: ['v'], manaGain: ['v'],
  };

  const DATA = { HEROES: [], RUNES, BY_ID: {}, MAX_MANA: 12, FATIGUE_FROM: 8, FATIGUE_STEP: 5 };

  const isNum = (x) => typeof x === 'number' && isFinite(x);
  function fail(msg) { throw new Error('heroes.json: ' + msg); }

  function apply(json) {
    if (!json || !Array.isArray(json.heroes)) fail('falta la lista "heroes".');
    if (json.heroes.length < 3) fail('tiene que haber al menos 3 héroes.');
    const seen = {};
    json.heroes.forEach((h, n) => {
      const w = `héroe ${n + 1} (${h.name || h.id || 'sin nombre'})`;
      if (!h.id || !/^[a-z0-9_-]+$/i.test(h.id)) fail(`${w}: "id" tiene que ser texto sin espacios.`);
      if (seen[h.id]) fail(`${w}: el id "${h.id}" está repetido.`);
      if (h.passive) {
        if (!(h.passive.t in PASSIVES)) fail(`${w}: la pasiva "${h.passive.t}" no existe. Valen: ${Object.keys(PASSIVES).join(', ')}.`);
        if (!h.passive.name || !h.passive.desc) fail(`${w}: la pasiva necesita "name" y "desc".`);
        if (PASSIVES[h.passive.t] && !isNum(h.passive.v)) fail(`${w}: la pasiva "${h.passive.t}" necesita un número en "v".`);
      }
      seen[h.id] = true;
      if (!h.name) fail(`${w}: falta "name".`);
      if (!isNum(h.hp) || h.hp <= 0) fail(`${w}: "hp" tiene que ser un número mayor a 0.`);
      if (!isNum(h.speed)) fail(`${w}: "speed" tiene que ser un número.`);
      if (!Array.isArray(h.skills) || h.skills.length < 1 || h.skills.length > 4) fail(`${w}: tiene que tener entre 1 y 4 poderes en "skills".`);
      h.skills.forEach((s, k) => {
        const ws = `${w}, poder ${k + 1} (${s.name || 'sin nombre'})`;
        if (!s.name) fail(`${ws}: falta "name".`);
        if (!isNum(s.cost) || s.cost < 0) fail(`${ws}: "cost" tiene que ser un número.`);
        if (!isNum(s.cd) || s.cd < 0) fail(`${ws}: "cd" tiene que ser un número.`);
        if (!TARGETS.includes(s.target)) fail(`${ws}: "target" tiene que ser uno de: ${TARGETS.join(', ')}.`);
        if (!Array.isArray(s.fx) || !s.fx.length) fail(`${ws}: falta la lista de efectos "fx".`);
        s.fx.forEach((fx) => {
          if (!FX[fx.t]) fail(`${ws}: efecto "${fx.t}" desconocido. Valen: ${Object.keys(FX).join(', ')}.`);
          if (!NO_ON.includes(fx.t) && !ON.includes(fx.on)) fail(`${ws}: en el efecto "${fx.t}", "on" tiene que ser uno de: ${ON.join(', ')}.`);
          if (fx.on === 'target' && (s.target === 'allEnemies' || s.target === 'allAllies')) fail(`${ws}: el efecto "${fx.t}" va sobre "target" pero el poder no elige a nadie.`);
          if (fx.on === 'random' && fx.t !== 'dmg') fail(`${ws}: "on": "random" solo vale para el efecto "dmg".`);
          if (fx.t === 'revive' && s.target !== 'fallen') fail(`${ws}: el efecto "revive" necesita "target": "fallen".`);
          if (fx.bonusIf && !BONUS_IF.includes(fx.bonusIf)) fail(`${ws}: "bonusIf" tiene que ser uno de: ${BONUS_IF.join(', ')}.`);
          FX[fx.t].forEach((key) => { if (!isNum(fx[key])) fail(`${ws}: al efecto "${fx.t}" le falta el número "${key}".`); });
        });
        s.icon = s.icon || '✴️';
        s.desc = s.desc || '';
      });
      h.title = h.title || '';
      h.color = h.color || '#7986cb';
    });

    const c = json.config || {};
    if (isNum(c.maxMana)) DATA.MAX_MANA = c.maxMana;
    if (isNum(c.fatigueFrom)) DATA.FATIGUE_FROM = c.fatigueFrom;
    if (isNum(c.fatigueStep)) DATA.FATIGUE_STEP = c.fatigueStep;
    DATA.HEROES = json.heroes;
    DATA.BY_ID = {};
    json.heroes.forEach((h) => (DATA.BY_ID[h.id] = h));
  }
  DATA.apply = apply;

  if (node) {
    apply(require('../heroes.json'));
    module.exports = DATA;
  } else {
    DATA.load = () =>
      fetch('heroes.json', { cache: 'no-store' })
        .catch(() => { throw new Error('No se pudo leer heroes.json. Abrí el juego con jugar.command, no con doble clic en index.html.'); })
        .then((r) => {
          if (!r.ok) throw new Error('No se encontró heroes.json.');
          return r.text();
        })
        .then((text) => {
          let json;
          try { json = JSON.parse(text); } catch (e) { fail('tiene un error de formato (' + e.message + ').'); }
          apply(json);
        });
    root.DATA = DATA;
  }
})(this);
