# Arena de Runas

Prueba de concepto de un juego de peleas por turnos, 3 contra 3, en castellano. Héroes, poderes y dibujos originales.

## Cómo jugar

Doble clic en `jugar.command`: levanta el juego y lo abre en el navegador. (Con doble clic en `index.html` no anda, porque el navegador no deja leer `heroes.json` desde un archivo suelto.)

- Elegís 3 héroes de 12. El rival lo maneja la máquina, o un amigo en el modo online.
- **Jugar con un amigo**: uno crea una sala y le pasa el código de 4 letras o el enlace al otro. Los dos navegadores se conectan directo entre sí con [PeerJS](https://peerjs.com); no hay servidor propio ni cuentas. El que crea la sala resuelve los turnos y le manda el resultado al otro.
- **Turnos simultáneos**: elegís los poderes de tus héroes, tocás *Resolver turno* y las dos jugadas se resuelven juntas. No hay espera.
- **Maná**: cada turno tu equipo gana 1 por héroe vivo (máximo 12). Cada héroe tiene 3 poderes y una ulti que cuesta 4 o 5.
- **El primer poder de cada héroe es gratis y flojo**; el maná es para los demás. Repetir el primero pierde contra quien usa todo (`node test/estrategias.js`), y `node test/poderes.js` mide cuánto aporta cada poder.
- **Runa en disputa**: cada turno aparece una (poder, maná, vida, escudo o prisa). Un héroe puede gastar su acción en agarrarla; si van los dos equipos, se la lleva el más rápido y el otro pierde el turno.
- **Pasivas**: un rasgo propio por personaje, en el campo `passive` de `heroes.json` (`name`, `desc`, `t` y a veces `v`). Tipos: `deathBlast` (daño a los enemigos al caer), `deathMana` (maná al equipo al caer), `cheatDeath` (sobrevive una vez con 1), `regenSelf` (se cura por turno), `nurse` (cura al aliado más lastimado), `thorns` (daña a quien le pega), `armor` (recibe menos por golpe), `battery` (escudo por maná sin gastar, con `max`), `hunter` (+% de daño a enemigos con media vida o menos).
- **Bot con tres niveles** (Fácil, Normal, Difícil). Difícil prueba cada jugada en una copia del turno contra lo que supone que hará el rival; `node test/estrategias.js 600 dificil normal` los compara.
- **Cuenta local**: nombre y estadísticas guardados en el navegador (sin servidor).
- Actúan primero los poderes rápidos y después los héroes con más velocidad.
- Desde el turno 8 la arena se cierra y quema a todos, para que la pelea no se alargue.

## Archivos

- `heroes.json` — héroes, poderes y números. Es lo único que hay que tocar para cambiarlos.
- `js/data.js` — lee y revisa `heroes.json`; también tiene las runas.
- `js/engine.js` — reglas del juego, sin pantalla.
- `js/ai.js` — el rival.
- `js/ui.js`, `style.css` — pantallas (menú, elección de equipo, combate con registro plegable) y estilo.
- `js/retratos.js` — dibujos de los personajes.
- `test/simular.js` — `node test/simular.js 3000` juega partidas máquina contra máquina y muestra duración y porcentaje de victorias por héroe.

## Editar héroes (`heroes.json`)

Se edita con cualquier editor de texto y se recarga la página. Si hay un error, el juego lo dice en pantalla con el héroe y el poder donde está.

`config`: `maxMana` (tope de maná), `fatigueFrom` (turno en que empieza a cerrarse la arena), `fatigueStep` (daño que suma por turno).

Cada héroe:

| Campo | Qué es |
|---|---|
| `id` | Texto único sin espacios. |
| `name`, `title` | Nombre y subtítulo. |
| `quote`, `bio` | Opcionales. Frase (la grita al usar la ulti) y descripción del personaje. |
| `hp`, `speed` | Vida y velocidad (el más rápido actúa primero). |
| `color` | Color del retrato, por ejemplo `"#ff6b35"`. |
| `image` | Opcional. Ruta a una imagen para el retrato, por ejemplo `"img/mago.png"`. Sin esto se usa el dibujo de `js/retratos.js` con el mismo `id`, o la inicial si no hay. |
| `skills` | De 1 a 4 poderes. |

Cada poder:

| Campo | Qué es |
|---|---|
| `name`, `desc` | Nombre y texto que ve el jugador. El texto no se calcula solo: hay que mantenerlo al día con los números. |
| `icon` / `image` | Un emoji, o la ruta a una imagen. |
| `cost`, `cd` | Maná que cuesta y turnos de espera. |
| `ulti` | `true` para marcarlo como ulti (solo cambia el color). |
| `prio` | Opcional. 1 o 2 hace que salga antes que los poderes normales. |
| `target` | A quién se apunta: `enemy`, `ally`, `self`, `allEnemies`, `allAllies`, `fallen` (un aliado caído). |
| `charge` | Opcional. `true` hace que el poder se cargue: el héroe lo prepara este turno y sale solo en el siguiente. Si lo aturden antes, lo pierde. `chargeShield` le da ese escudo mientras carga. |
| `fx` | Lista de efectos, en orden. |

Cada efecto tiene `t` (tipo) y `on` (sobre quién: `target`, `self`, `enemies`, `allies`, o `random` para golpes de `dmg` a enemigos al azar, con `hits` como cantidad de golpes):

| `t` | Hace | Números |
|---|---|---|
| `dmg` | Daño directo. Admite los extras de la tabla de abajo. | `v` |
| `drain` | Daño, y quien lo usa se cura lo que quitó. | `v` |
| `heal` | Cura. | `v` |
| `shield` | Escudo por 2 turnos. | `v` |
| `dot` | Daño por turno que ignora escudos. | `v`, `turns` |
| `stun` | El objetivo pierde su próxima acción. | — |
| `invul` | Esquiva el daño directo de este turno. | — |
| `buff` | +50% de daño hecho. | `turns` |
| `curse` | +50% de daño recibido. | `turns` |
| `cleanse` | Quita daño por turno, maldición y aturdimiento. | — |
| `manaSteal` | Le quita maná al rival y te lo da (sin `on`). | `v` |
| `manaOnKill` | Devuelve maná si el poder mató a alguien (sin `on`). | `v` |
| `silence` | El objetivo solo puede usar su primer poder. | `turns` |
| `weaken` | El objetivo hace la mitad de daño. | `turns` |
| `taunt` | Este turno los poderes enemigos de un solo objetivo van a este héroe. | — |
| `reflect` | Devuelve un porcentaje (`v`) del daño directo recibido. | `v`, `turns` |
| `bomb` | Explota después de `turns` turnos. Ignora escudos. | `v`, `turns` |
| `regen` | Cura por turno. | `v`, `turns` |
| `manaBurn` | Quema hasta `v` de maná del rival y hace `dmgPer` de daño por cada uno. | `v`, `dmgPer` |
| `hpCost` | Quien lo usa paga vida (nunca lo mata; sin `on`). | `v` |
| `revive` | Levanta al aliado caído elegido con `v` de vida (sin `on`; necesita `target: "fallen"`). | `v` |
| `manaGain` | Da maná al equipo (sin `on`). | `v` |

Extras opcionales de `dmg` (y `drain`, salvo los dos últimos):

| Extra | Hace |
|---|---|
| `lowBonus` | Daño extra si el objetivo está a media vida o menos. |
| `perMissing` | Suma ese porcentaje de la vida que le falta al objetivo. |
| `bonusIf` + `bonus` | Daño extra si el objetivo tiene ese estado: `dot`, `stun`, `curse`, `silence` o `weaken`. |
| `stack` | Daño extra por cada vez que el héroe ya usó ese poder. |
| `splash` | Daño a los demás enemigos. |
| `executeBelow` | Si el objetivo queda con ese porcentaje de vida o menos, muere. |
| `vMax` | El daño sale al azar entre `v` y `vMax`. |

Los efectos con `turns` cuentan el turno en que se aplican: `turns: 2` es este turno y el siguiente. La excepción es `buff` sobre quien lo usa: como ese héroe ya gastó su acción, el turno en que lo tira no se cuenta.

Después de cambiar números conviene correr `node test/simular.js 3000` para ver cómo quedó el balance.
