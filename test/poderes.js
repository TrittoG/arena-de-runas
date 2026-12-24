// Mide cuánto aporta cada poder: mismo equipo de los dos lados jugando normal, salvo el héroe medido,
// que de un lado solo tiene su primer poder y del otro tiene además el poder medido.
// Si ese lado no gana claramente más del 50%, el poder no vale el maná que cuesta.
// Uso: node test/poderes.js [partidas por poder] [héroes separados por coma]
// Uso: node test/poderes.js [partidas por poder]
const D = require('../js/data.js');
const E = require('../js/engine.js');
const AI = require('../js/ai.js');

const N = Number(process.argv[2]) || 1500;
const ids = D.HEROES.map((h) => h.id);

function medir(id, k) {
  let full = 0, sin = 0;
  const soloBasico = { ban: (h, s) => h === id && s !== 0 };
  const conPoder = { ban: (h, s) => h === id && s !== 0 && s !== k };
  for (let g = 0; g < N; g++) {
    const otros = ids.filter((x) => x !== id).sort(() => Math.random() - 0.5).slice(0, 2);
    const team = [id, ...otros].sort(() => Math.random() - 0.5);
    const flip = g % 2;
    const st = E.newGame(team, team);
    while (st.winner === null && st.turn < 200) {
      E.resolve(st, [AI.plan(st, 0, null, flip === 0 ? conPoder : soloBasico), AI.plan(st, 1, null, flip === 1 ? conPoder : soloBasico)]);
    }
    if (st.winner === flip) full++; else if (st.winner === 1 - flip) sin++;
  }
  return (100 * full) / (full + sin);
}

for (const h of D.HEROES) {
  if (process.argv[3] && !process.argv[3].split(',').includes(h.id)) continue;
  const out = h.skills.map((sk, k) => (k === 0 ? null : `${sk.name} ${medir(h.id, k).toFixed(0)}%`)).filter(Boolean);
  console.log(h.id.padEnd(8), out.join(' | '));
}
