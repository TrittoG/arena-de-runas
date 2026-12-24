// Datos del juego: héroes, poderes y runas. Todo original.
// Cada poder: cost (maná), cd (turnos de espera), target, prio (los de prio alta salen primero), fx (efectos).
// fx.on: 'target' | 'self' | 'enemies' | 'allies'
(function (root) {
  const HEROES = [
    {
      id: 'brasa', name: 'Brasa', title: 'Maga de fuego', hp: 90, speed: 6, color: '#ff6b35',
      skills: [
        { name: 'Chispa', icon: '🔥', cost: 1, cd: 0, target: 'enemy', desc: '20 de daño a un enemigo.',
          fx: [{ t: 'dmg', on: 'target', v: 20 }] },
        { name: 'Llamarada', icon: '🌋', cost: 2, cd: 1, target: 'allEnemies', desc: '14 de daño a todos los enemigos.',
          fx: [{ t: 'dmg', on: 'enemies', v: 14 }] },
        { name: 'Quemadura', icon: '♨️', cost: 1, cd: 2, target: 'enemy', desc: 'Quema: 8 de daño por turno durante 3 turnos. Ignora escudos.',
          fx: [{ t: 'dot', on: 'target', v: 8, turns: 3 }] },
        { name: 'Sol Caído', icon: '☀️', cost: 5, cd: 4, ulti: true, target: 'enemy', desc: 'ULTI. 55 de daño a un enemigo.',
          fx: [{ t: 'dmg', on: 'target', v: 55 }] },
      ],
    },
    {
      id: 'roble', name: 'Roble', title: 'Guardián del bosque', hp: 130, speed: 2, color: '#4caf50',
      skills: [
        { name: 'Golpe de Tronco', icon: '🪵', cost: 1, cd: 0, target: 'enemy', desc: '15 de daño a un enemigo.',
          fx: [{ t: 'dmg', on: 'target', v: 15 }] },
        { name: 'Corteza', icon: '🛡️', cost: 1, cd: 2, prio: 2, target: 'ally', desc: 'Rápido. Escudo de 25 a un aliado por 2 turnos.',
          fx: [{ t: 'shield', on: 'target', v: 25 }] },
        { name: 'Raíces', icon: '🌿', cost: 2, cd: 3, target: 'enemy', desc: '8 de daño y aturde: el enemigo pierde su próxima acción.',
          fx: [{ t: 'dmg', on: 'target', v: 8 }, { t: 'stun', on: 'target' }] },
        { name: 'Bosque Vivo', icon: '🌳', cost: 5, cd: 4, ulti: true, prio: 2, target: 'allAllies', desc: 'ULTI. Rápido. Todo tu equipo gana 30 de escudo y cura 15.',
          fx: [{ t: 'shield', on: 'allies', v: 30 }, { t: 'heal', on: 'allies', v: 15 }] },
      ],
    },
    {
      id: 'sombra', name: 'Sombra', title: 'Asesina', hp: 75, speed: 9, color: '#9c5cff',
      skills: [
        { name: 'Puñalada', icon: '🗡️', cost: 1, cd: 0, target: 'enemy', desc: '18 de daño. +10 si el enemigo está a media vida o menos.',
          fx: [{ t: 'dmg', on: 'target', v: 18, lowBonus: 10 }] },
        { name: 'Humo', icon: '💨', cost: 1, cd: 3, prio: 2, target: 'self', desc: 'Rápido. Sombra esquiva todo el daño directo de este turno.',
          fx: [{ t: 'invul', on: 'self' }] },
        { name: 'Veneno', icon: '🧪', cost: 1, cd: 2, target: 'enemy', desc: 'Envenena: 6 de daño por turno durante 4 turnos. Ignora escudos.',
          fx: [{ t: 'dot', on: 'target', v: 6, turns: 4 }] },
        { name: 'Ejecución', icon: '💀', cost: 4, cd: 4, ulti: true, target: 'enemy', desc: 'ULTI. 45 de daño. Si mata, recuperás 2 de maná.',
          fx: [{ t: 'dmg', on: 'target', v: 45 }, { t: 'manaOnKill', v: 2 }] },
      ],
    },
    {
      id: 'marea', name: 'Marea', title: 'Sanadora', hp: 95, speed: 5, color: '#29b6f6',
      skills: [
        { name: 'Salpicón', icon: '💧', cost: 1, cd: 0, target: 'enemy', desc: '14 de daño a un enemigo.',
          fx: [{ t: 'dmg', on: 'target', v: 14 }] },
        { name: 'Agua Viva', icon: '💙', cost: 2, cd: 1, target: 'ally', desc: 'Cura 30 a un aliado.',
          fx: [{ t: 'heal', on: 'target', v: 30 }] },
        { name: 'Purificar', icon: '✨', cost: 1, cd: 2, prio: 1, target: 'ally', desc: 'Quita quemaduras, venenos, maldiciones y aturdimientos a un aliado y lo cura 10.',
          fx: [{ t: 'cleanse', on: 'target' }, { t: 'heal', on: 'target', v: 10 }] },
        { name: 'Maremoto', icon: '🌊', cost: 5, cd: 4, ulti: true, target: 'allEnemies', desc: 'ULTI. 22 de daño a todos los enemigos y cura 20 a todo tu equipo.',
          fx: [{ t: 'dmg', on: 'enemies', v: 22 }, { t: 'heal', on: 'allies', v: 20 }] },
      ],
    },
    {
      id: 'trueno', name: 'Trueno', title: 'Señor de la tormenta', hp: 95, speed: 8, color: '#ffd54f',
      skills: [
        { name: 'Descarga', icon: '⚡', cost: 1, cd: 0, target: 'enemy', desc: '20 de daño a un enemigo.',
          fx: [{ t: 'dmg', on: 'target', v: 20 }] },
        { name: 'Parálisis', icon: '🌀', cost: 2, cd: 3, target: 'enemy', desc: 'Aturde: el enemigo pierde su próxima acción.',
          fx: [{ t: 'stun', on: 'target' }] },
        { name: 'Sobrecarga', icon: '🔋', cost: 1, cd: 2, prio: 1, target: 'ally', desc: 'Un aliado hace +50% de daño este turno y el siguiente.',
          fx: [{ t: 'buff', on: 'target', turns: 2 }] },
        { name: 'Tormenta', icon: '⛈️', cost: 5, cd: 4, ulti: true, target: 'enemy', desc: 'ULTI. 24 de daño a todos los enemigos y aturde al elegido.',
          fx: [{ t: 'dmg', on: 'enemies', v: 24 }, { t: 'stun', on: 'target' }] },
      ],
    },
    {
      id: 'hueso', name: 'Hueso', title: 'Nigromante', hp: 100, speed: 4, color: '#b0bec5',
      skills: [
        { name: 'Drenar', icon: '🩸', cost: 1, cd: 0, target: 'enemy', desc: '14 de daño y Hueso se cura lo que quitó.',
          fx: [{ t: 'drain', on: 'target', v: 14 }] },
        { name: 'Maldición', icon: '👁️', cost: 2, cd: 2, prio: 1, target: 'enemy', desc: 'El enemigo recibe +50% de daño este turno y el siguiente.',
          fx: [{ t: 'curse', on: 'target', turns: 2 }] },
        { name: 'Robo de Maná', icon: '🔮', cost: 1, cd: 2, target: 'enemy', desc: '10 de daño. Le quita 1 de maná al rival y te lo da a vos.',
          fx: [{ t: 'dmg', on: 'target', v: 10 }, { t: 'manaSteal', v: 1 }] },
        { name: 'Segunda Muerte', icon: '☠️', cost: 5, cd: 4, ulti: true, target: 'enemy', desc: 'ULTI. 40 de daño a un enemigo y cura 15 a todo tu equipo.',
          fx: [{ t: 'dmg', on: 'target', v: 40 }, { t: 'heal', on: 'allies', v: 15 }] },
      ],
    },
  ];

  const RUNES = [
    { id: 'poder', name: 'Runa de Poder', icon: '💥', desc: 'Todo el daño directo de este turno es +25%.' },
    { id: 'mana', name: 'Runa de Maná', icon: '🔷', desc: 'Los dos equipos reciben +2 de maná extra.' },
    { id: 'vida', name: 'Runa de Vida', icon: '💚', desc: 'Todos los héroes vivos se curan 10.' },
    { id: 'prisa', name: 'Runa de Prisa', icon: '⏩', desc: 'Todas las esperas de poderes bajan 1 turno.' },
    { id: 'escudo', name: 'Runa de Escudo', icon: '🔰', desc: 'Todos los héroes vivos ganan 10 de escudo.' },
  ];

  const BY_ID = {};
  HEROES.forEach((h) => (BY_ID[h.id] = h));

  const DATA = { HEROES, RUNES, BY_ID, MAX_MANA: 12, FATIGUE_FROM: 8, FATIGUE_STEP: 5 };
  if (typeof module !== 'undefined') module.exports = DATA;
  else root.DATA = DATA;
})(this);
