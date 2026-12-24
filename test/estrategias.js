// Compara estrategias con equipos espejo: ¿alcanza con repetir el primer poder para ganarle a quien usa todo?
// Uso: node test/estrategias.js [cantidad]
const D = require('../js/data.js');
const E = require('../js/engine.js');
const AI = require('../js/ai.js');

const N = Number(process.argv[2]) || 4000;
const ids = D.HEROES.map((h) => h.id);
const pick3 = () => [...ids].sort(() => Math.random() - 0.5).slice(0, 3);

// Solo el primer poder, todos al enemigo con menos vida.
function basico(st, t) {
  const me = st.teams[t], foe = st.teams[1 - t];
  let mana = me.mana;
  const out = [];
  me.heroes.forEach((h, i) => {
    if (!E.canUse(st, t, i, 0, mana)) return;
    const sk = E.def(h).skills[0];
    let target = null;
    if (sk.target === 'enemy') {
      const vivos = foe.heroes.map((x, k) => k).filter((k) => foe.heroes[k].alive);
      if (!vivos.length) return;
      vivos.sort((a, b) => foe.heroes[a].hp + foe.heroes[a].shield - foe.heroes[b].hp - foe.heroes[b].shield);
      target = { idx: vivos[0] };
    }
    mana -= sk.cost;
    out.push({ hero: i, skill: 0, target });
  });
  return out;
}
const POL = {
  todo: (st, t) => AI.plan(st, t), basico,
  facil: (st, t) => AI.plan(st, t, null, { level: 'facil' }),
  normal: (st, t) => AI.plan(st, t, null, { level: 'normal' }),
  dificil: (st, t) => AI.plan(st, t, null, { level: 'dificil' }),
  sinRuna: (st, t) => AI.plan(st, t, null, { noRune: true }),
};

function duelo(a, b, n) {
  let wa = 0, wb = 0, dr = 0, turns = 0;
  const per = {};
  for (let g = 0; g < n; g++) {
    const team = pick3();
    const flip = g % 2; // alterna de lado
    const st = E.newGame(team, team);
    while (st.winner === null && st.turn < 200) {
      const plans = flip ? [POL[b](st, 0), POL[a](st, 1)] : [POL[a](st, 0), POL[b](st, 1)];
      E.resolve(st, plans);
    }
    turns += st.turn;
    const ganoA = st.winner === (flip ? 1 : 0), ganoB = st.winner === (flip ? 0 : 1);
    if (ganoA) wa++; else if (ganoB) wb++; else dr++;
    team.forEach((id) => { per[id] = per[id] || [0, 0]; per[id][1]++; if (ganoA) per[id][0]++; else if (!ganoB) per[id][0] += 0.5; });
  }
  console.log(`${a} vs ${b}: gana "${a}" ${(100 * wa / n).toFixed(1)}% | gana "${b}" ${(100 * wb / n).toFixed(1)}% | empate ${(100 * dr / n).toFixed(1)}% | ${(turns / n).toFixed(1)} turnos`);
  return per;
}
module.exports = { duelo, POL };
if (require.main === module && process.argv[3]) {
  duelo(process.argv[3], process.argv[4], N);
} else if (require.main === module) {
  const per = duelo('todo', 'basico', N);
  console.log('Con cada héroe en el equipo, cuánto gana "todo":');
  for (const id of ids) console.log(`  ${id.padEnd(8)} ${(100 * per[id][0] / per[id][1]).toFixed(1)}%`);
}
