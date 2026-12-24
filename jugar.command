#!/bin/bash
# Doble clic para jugar: levanta el juego y lo abre en el navegador. Cerrá esta ventana para apagarlo.
cd "$(dirname "$0")"
(sleep 1; open "http://localhost:5173") &
python3 -m http.server 5173 --bind 127.0.0.1
