// months.js — qué meses mira el robot (lo usan plan.js y report.js, para que nunca se contradigan).
// (2026-12-31) Desde el mes actual hasta diciembre del mismo año, y nunca menos de 7 meses.
// En diciembre se suma TODO el año siguiente: el Ministerio lo pone a la venta a fines de diciembre.
// Un mes que aún no sale a la venta no hace daño: scrape.js lo marca "nosale" y el dashboard no lo muestra.
module.exports = function (now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth(); // 0 = enero
  const total = m === 11 ? 13 : Math.max(12 - m, 7);
  return Array.from({ length: total }, (_, i) => {
    const t = new Date(y, m + i, 1);
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`;
  });
};
