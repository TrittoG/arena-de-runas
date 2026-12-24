# Arena de Runas

Prueba de concepto de un juego de peleas por turnos, 3 contra 3, en castellano. Héroes, poderes y dibujos originales.

## Cómo jugar

Abrí `index.html` en el navegador (doble clic alcanza, no hay que instalar nada).

- Elegís 3 héroes de 6. El rival lo maneja la máquina.
- **Turnos simultáneos**: elegís los poderes de tus héroes, tocás *Resolver turno* y las dos jugadas se resuelven juntas. No hay espera.
- **Maná**: cada turno tu equipo gana 1 por héroe vivo (máximo 12). Cada héroe tiene 3 poderes y una ulti que cuesta 4 o 5.
- **Runa al azar** cada turno, igual para los dos: más daño, más maná, cura, escudo o menos espera.
- Actúan primero los poderes rápidos y después los héroes con más velocidad.
- Desde el turno 8 la arena se cierra y quema a todos, para que la pelea no se alargue.

## Archivos

- `js/data.js` — héroes, poderes y runas. Para ajustar números o agregar héroes se toca solo acá.
- `js/engine.js` — reglas del juego, sin pantalla.
- `js/ai.js` — el rival.
- `js/ui.js`, `style.css` — pantalla.
- `test/simular.js` — `node test/simular.js 3000` juega partidas máquina contra máquina y muestra duración y porcentaje de victorias por héroe.
