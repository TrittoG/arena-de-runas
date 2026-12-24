// Simula partidas máquina contra máquina para ver que el motor termina siempre y que los héroes están parejos.
// Uso: node test/simular.js [cantidad]
const D = require('../js/data.js');
const E = require('../js/engine.js');
const AI = require('../js/ai.js');

const N = Number(process.argv[2]) || 2000;
const ids = D.HEROES.map((h) => h.id);
const pick3 = () => [...ids].sort(() => Math.random() - 0.5).slice(0, 3);

const stats = {};
ids.forEach((id) => (stats[id] = { games: 0, wins: 0 }));
let turns = 0, maxTurns = 0, draws = 0, stuck = 0;
const wins = [0, 0];

for (let g = 0; g < N; g++) {
  const picks = [pick3(), pick3()];
  const st = E.newGame(picks[0], picks[1]);
  while (st.winner === null && st.turn < 200) {
    E.resolve(st, [AI.plan(st, 0), AI.plan(st, 1)]);
    for (const team of st.teams) {
      if (team.mana < 0 || team.mana > D.MAX_MANA) throw new Error('maná fuera de rango: ' + team.mana);
      for (const h of team.heroes) {
        if (h.hp > h.maxHp || (h.alive && h.hp <= 0) || (!h.alive && h.hp !== 0)) throw new Error('vida inválida: ' + JSON.stringify(h));
      }
    }
  }
  if (st.winner === null) { stuck++; continue; }
  turns += st.turn;
  maxTurns = Math.max(maxTurns, st.turn);
  if (st.winner === 'draw') { draws++; continue; }
  wins[st.winner]++;
  picks.forEach((p, t) => p.forEach((id) => { stats[id].games++; if (t === st.winner) stats[id].wins++; }));
}

console.log(`Partidas: ${N} | sin terminar: ${stuck} | empates: ${draws} | gana equipo 0: ${wins[0]} | gana equipo 1: ${wins[1]}`);
console.log(`Turnos promedio: ${(turns / (N - stuck)).toFixed(1)} | máximo: ${maxTurns}`);
for (const id of ids) console.log(`${id.padEnd(8)} gana ${((100 * stats[id].wins) / stats[id].games).toFixed(1)}%`);
if (stuck) process.exit(1);
