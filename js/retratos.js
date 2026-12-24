// Retratos de los héroes, dibujados en SVG sobre un lienzo de 100x100. La clave es el "id" del héroe.
window.RETRATOS = {
  candela:
    '<path d="M22 62c-8-22 4-34 10-44 2 10 8 10 10 4 4-10 2-14 8-18 2 12 12 14 14 26 4-4 4-8 4-12 10 12 14 28 6 44z" fill="#ff7a1a"/>' +
    '<path d="M32 60c-4-14 4-22 8-28 2 8 8 6 10-4 6 8 12 12 12 22 2-2 3-4 3-6 5 8 5 12 3 16z" fill="#ffd23f"/>' +
    '<circle cx="50" cy="64" r="22" fill="#ffd9b3"/>' +
    '<path d="M37 55l9 3M63 55l-9 3" stroke="#b34700" stroke-width="2.5" stroke-linecap="round"/>' +
    '<circle cx="42" cy="63" r="3.5" fill="#3b1d0a"/><circle cx="58" cy="63" r="3.5" fill="#3b1d0a"/>' +
    '<circle cx="43" cy="62" r="1.1" fill="#fff"/><circle cx="59" cy="62" r="1.1" fill="#fff"/>' +
    '<g fill="#e08a5b"><circle cx="35" cy="69" r="1.2"/><circle cx="38" cy="72" r="1.2"/><circle cx="65" cy="69" r="1.2"/><circle cx="62" cy="72" r="1.2"/></g>' +
    '<path d="M42 74q9 7 17-3" stroke="#3b1d0a" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
  nire:
    '<circle cx="50" cy="28" r="24" fill="#2e7d32"/><circle cx="29" cy="38" r="15" fill="#43a047"/><circle cx="71" cy="38" r="15" fill="#43a047"/><circle cx="50" cy="20" r="12" fill="#66bb6a"/>' +
    '<rect x="29" y="38" width="42" height="54" rx="15" fill="#8a5a3a"/>' +
    '<path d="M36 80v8M64 78v10M50 84v6" stroke="#6d4429" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M33 56q7-7 14 0M53 56q7-7 14 0" stroke="#f1f8e9" stroke-width="4.5" fill="none" stroke-linecap="round"/>' +
    '<circle cx="41" cy="61" r="2.6" fill="#2b1a10"/><circle cx="59" cy="61" r="2.6" fill="#2b1a10"/>' +
    '<ellipse cx="50" cy="67" rx="4.5" ry="5.5" fill="#6d4429"/>' +
    '<path d="M34 75q16-9 32 0q-16 8-32 0z" fill="#dcedc8"/>',
  garua:
    '<path d="M25 42l3-27 18 17zM75 42l-3-27-18 17z" fill="#1d1d2b"/><path d="M30 34l1-11 8 8zM70 34l-1-11-8 8z" fill="#ff8fa3"/>' +
    '<ellipse cx="50" cy="58" rx="29" ry="26" fill="#1d1d2b"/>' +
    '<path d="M21 54q29-14 58 0v9q-29-12-58 0z" fill="#4a2f8a"/>' +
    '<ellipse cx="38" cy="59" rx="6.5" ry="7.5" fill="#d6ff6b"/><ellipse cx="62" cy="59" rx="6.5" ry="7.5" fill="#d6ff6b"/>' +
    '<ellipse cx="38" cy="59" rx="1.8" ry="6.5" fill="#111"/><ellipse cx="62" cy="59" rx="1.8" ry="6.5" fill="#111"/>' +
    '<path d="M47 70h6l-3 4z" fill="#ff8fa3"/>' +
    '<path d="M50 74q-4 5-8 2M50 74q4 5 8 2" stroke="#cfcfe6" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
    '<path d="M31 71l-15-3M31 75l-15 3M69 71l15-3M69 75l15 3" stroke="#cfcfe6" stroke-width="1.4" stroke-linecap="round"/>',
  coral:
    '<circle cx="50" cy="18" r="11" fill="#eceff1"/><circle cx="50" cy="48" r="29" fill="#eceff1"/>' +
    '<path d="M18 100q4-24 32-24t32 24z" fill="#ff7f6e"/><path d="M40 78q10 8 20 0" stroke="#ffd6cf" stroke-width="3" fill="none"/>' +
    '<circle cx="50" cy="55" r="22" fill="#ffe0c2"/>' +
    '<circle cx="34" cy="63" r="4.5" fill="#ff8a80" opacity=".55"/><circle cx="66" cy="63" r="4.5" fill="#ff8a80" opacity=".55"/>' +
    '<circle cx="41" cy="54" r="7.5" fill="#ffffff66" stroke="#455a64" stroke-width="2"/><circle cx="59" cy="54" r="7.5" fill="#ffffff66" stroke="#455a64" stroke-width="2"/>' +
    '<path d="M48.5 54h3" stroke="#455a64" stroke-width="2"/>' +
    '<path d="M38 55q3-3.5 6 0M56 55q3-3.5 6 0" stroke="#37474f" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M42 67q8 7 16 0" stroke="#bf5b4b" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
  nimbo:
    '<g fill="#f5f7fa"><circle cx="34" cy="50" r="18"/><circle cx="58" cy="42" r="22"/><circle cx="50" cy="58" r="21"/><circle cx="73" cy="57" r="14"/><circle cx="26" cy="61" r="12"/></g>' +
    '<path d="M35 44l13 6M67 44l-13 6" stroke="#37474f" stroke-width="3.5" stroke-linecap="round"/>' +
    '<circle cx="43" cy="56" r="4.2" fill="#263238"/><circle cx="59" cy="56" r="4.2" fill="#263238"/>' +
    '<circle cx="44.3" cy="54.7" r="1.3" fill="#fff"/><circle cx="60.3" cy="54.7" r="1.3" fill="#fff"/>' +
    '<circle cx="35" cy="64" r="4" fill="#ff8a80" opacity=".6"/><circle cx="67" cy="64" r="4" fill="#ff8a80" opacity=".6"/>' +
    '<path d="M46 68q5-4.5 10 0" stroke="#263238" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
    '<path d="M55 76l-9 10h6l-4 11 13-14h-7l5-7z" fill="#ffd600" stroke="#f57f17" stroke-width="1.5" stroke-linejoin="round"/>',
  osvaldo:
    '<path d="M20 100q2-26 30-26t30 26z" fill="#eceff1"/><path d="M38 76l12 10 12-10" stroke="#b0bec5" stroke-width="2.5" fill="none"/>' +
    '<path d="M50 80l-5 5 5 15 5-15z" fill="#c62828"/>' +
    '<path d="M50 10c17 0 28 11 28 26 0 9-4 15-10 19v11H32V55c-6-4-10-10-10-19 0-15 11-26 28-26z" fill="#f4f1e8"/>' +
    '<ellipse cx="40" cy="37" rx="7.5" ry="8.5" fill="#2a2a33"/><ellipse cx="60" cy="37" rx="7.5" ry="8.5" fill="#2a2a33"/>' +
    '<path d="M32 30h16M52 30h16" stroke="#f4f1e8" stroke-width="5"/>' +
    '<circle cx="40" cy="40" r="2.2" fill="#9be7ff"/><circle cx="60" cy="40" r="2.2" fill="#9be7ff"/>' +
    '<path d="M33 49q7 3.5 13 0M54 49q7 3.5 13 0" stroke="#b9b3a3" stroke-width="1.6" fill="none"/>' +
    '<path d="M48 52l2-5 2 5z" fill="#2a2a33"/>' +
    '<path d="M38 59h24M42 56v8M50 56v8M58 56v8" stroke="#2a2a33" stroke-width="2"/>',
  tota:
    '<circle cx="50" cy="17" r="8" fill="#ff9f1c"/><path d="M50 10q5-6 10-3q-4 5-10 3z" fill="#2e7d32"/>' +
    '<ellipse cx="29" cy="32" rx="8" ry="7" fill="#7a4e2d"/><ellipse cx="71" cy="32" rx="8" ry="7" fill="#7a4e2d"/>' +
    '<rect x="22" y="24" width="56" height="66" rx="27" fill="#a9713f"/>' +
    '<rect x="29" y="56" width="42" height="31" rx="15" fill="#c58d57"/>' +
    '<ellipse cx="43" cy="64" rx="3.2" ry="2.2" fill="#3b2414"/><ellipse cx="57" cy="64" rx="3.2" ry="2.2" fill="#3b2414"/>' +
    '<path d="M32 47q5.500-4.500 11 0M57 47q5.500-4.500 11 0" stroke="#2b1a10" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<circle cx="30" cy="56" r="4" fill="#e98a6b" opacity=".55"/><circle cx="70" cy="56" r="4" fill="#e98a6b" opacity=".55"/>' +
    '<path d="M43 75q7 5 14 0" stroke="#3b2414" stroke-width="2.500" fill="none" stroke-linecap="round"/>',
  lupe:
    '<circle cx="20" cy="54" r="11" fill="#2d3a6b"/><circle cx="80" cy="54" r="11" fill="#2d3a6b"/>' +
    '<circle cx="50" cy="48" r="28" fill="#2d3a6b"/>' +
    '<circle cx="50" cy="60" r="21" fill="#f2c9a0"/>' +
    '<path d="M28 54q22-24 44 0q-22-10-44 0z" fill="#2d3a6b"/>' +
    '<rect x="23" y="29" width="54" height="6" rx="2" fill="#5b4636"/>' +
    '<circle cx="39" cy="32" r="8.500" fill="#9be7ff" stroke="#3b2f25" stroke-width="3"/><circle cx="61" cy="32" r="8.500" fill="#9be7ff" stroke="#3b2f25" stroke-width="3"/>' +
    '<path d="M35 30l4-3M57 30l4-3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' +
    '<circle cx="42" cy="61" r="3.200" fill="#2b1a10"/><circle cx="58" cy="61" r="3.200" fill="#2b1a10"/>' +
    '<circle cx="43" cy="60" r="1" fill="#fff"/><circle cx="59" cy="60" r="1" fill="#fff"/>' +
    '<path d="M42 69q8 10 16 0z" fill="#7a2e2e"/>' +
    '<path d="M62 67l6 2M33 66l4-1" stroke="#5b4636" stroke-width="2.500" stroke-linecap="round"/>',
  rulo:
    '<path d="M28 82q22 13 44 0l-3 12q-19 8-38 0z" fill="#e4572e"/>' +
    '<ellipse cx="23" cy="56" rx="10" ry="25" fill="#5a3418"/><ellipse cx="77" cy="56" rx="10" ry="25" fill="#5a3418"/>' +
    '<ellipse cx="50" cy="48" rx="25" ry="27" fill="#8b4f24"/>' +
    '<ellipse cx="50" cy="67" rx="16" ry="15" fill="#c98a4b"/>' +
    '<ellipse cx="40" cy="35" rx="4.500" ry="2.600" fill="#c98a4b" transform="rotate(22 40 35)"/><ellipse cx="60" cy="35" rx="4.500" ry="2.600" fill="#c98a4b" transform="rotate(-22 60 35)"/>' +
    '<circle cx="40" cy="45" r="4.200" fill="#1d1b16"/><circle cx="60" cy="45" r="4.200" fill="#1d1b16"/>' +
    '<circle cx="41.300" cy="43.700" r="1.300" fill="#fff"/><circle cx="61.300" cy="43.700" r="1.300" fill="#fff"/>' +
    '<ellipse cx="50" cy="60" rx="6.500" ry="4.800" fill="#1d1b16"/>' +
    '<path d="M50 65v6M42 72q8 6 16 0" stroke="#1d1b16" stroke-width="2.200" fill="none" stroke-linecap="round"/>' +
    '<path d="M46.500 75q3.500 9 7 0z" fill="#f28482"/>',
  bufo:
    '<ellipse cx="50" cy="63" rx="35" ry="27" fill="#6fbf3a"/>' +
    '<circle cx="31" cy="36" r="13" fill="#6fbf3a"/><circle cx="69" cy="36" r="13" fill="#6fbf3a"/>' +
    '<circle cx="31" cy="36" r="8" fill="#fff"/><circle cx="69" cy="36" r="8" fill="#fff"/>' +
    '<circle cx="32.500" cy="37" r="3.800" fill="#1d1b16"/><circle cx="67.500" cy="37" r="3.800" fill="#1d1b16"/>' +
    '<ellipse cx="50" cy="75" rx="25" ry="13" fill="#d9f0a3"/>' +
    '<path d="M22 60q28 15 56 0" stroke="#2f5d12" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<circle cx="20" cy="64" r="4.500" fill="#f28482" opacity=".65"/><circle cx="80" cy="64" r="4.500" fill="#f28482" opacity=".65"/>' +
    '<g fill="#4f9a25"><circle cx="41" cy="50" r="2.600"/><circle cx="60" cy="48" r="3.200"/><circle cx="50" cy="44" r="2"/></g>',
  lazaro:
    '<path d="M24 72q26 24 52 0l5 30H19z" fill="#f4a261"/><path d="M32 82l6 8 6-8 6 8 6-8 6 8 6-8" stroke="#e76f51" stroke-width="2.500" fill="none"/>' +
    '<path d="M33 30q-3-15 8-12q0-10 9-8q7-8 12 2q9 0 5 15z" fill="#d62828"/>' +
    '<ellipse cx="50" cy="52" rx="24" ry="27" fill="#fff4e0"/>' +
    '<path d="M32 39l11 4M68 39l-11 4" stroke="#1d1b16" stroke-width="2.800" stroke-linecap="round"/>' +
    '<circle cx="40" cy="48" r="4" fill="#1d1b16"/><circle cx="60" cy="48" r="4" fill="#1d1b16"/>' +
    '<circle cx="41.200" cy="46.800" r="1.200" fill="#fff"/><circle cx="61.200" cy="46.800" r="1.200" fill="#fff"/>' +
    '<path d="M45 72q5 13 10 0z" fill="#d62828"/>' +
    '<path d="M41 57h18l-9 14z" fill="#f77f00" stroke="#1d1b16" stroke-width="1.500" stroke-linejoin="round"/>',
  timba:
    '<path d="M23 42l2-24 19 13zM77 42l-2-24-19 13z" fill="#7d8597"/><path d="M28 35l1-10 8 6zM72 35l-1-10-8 6z" fill="#2b2d3a"/>' +
    '<ellipse cx="50" cy="58" rx="31" ry="27" fill="#9aa1b3"/>' +
    '<path d="M20 54q13-11 25-2q5 3 10 0q12-9 25 2q-4 15-21 12q-4-4-9-4t-9 4q-17 3-21-12z" fill="#2b2d3a"/>' +
    '<circle cx="36" cy="55" r="5.500" fill="#fff"/><circle cx="64" cy="55" r="5.500" fill="#fff"/>' +
    '<circle cx="37.500" cy="56" r="2.700" fill="#1d1b16"/><circle cx="62.500" cy="56" r="2.700" fill="#1d1b16"/>' +
    '<ellipse cx="50" cy="72" rx="13" ry="10" fill="#f1f1f4"/>' +
    '<ellipse cx="50" cy="67" rx="4.500" ry="3.200" fill="#1d1b16"/>' +
    '<path d="M42 74q8 7 16 0" stroke="#1d1b16" stroke-width="2.200" fill="none" stroke-linecap="round"/>' +
    '<path d="M20 40q30-20 60 0q-30-7-60 0z" fill="#2a9d8f"/><path d="M20 40q30-9 60 0" stroke="#1d6f66" stroke-width="3" fill="none" stroke-linecap="round"/>',
};
