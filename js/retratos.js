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
};
