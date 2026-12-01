// report.js — escribe un resumen legible de la corrida en el Summary de GitHub Actions.
// Lee data.json (ya mergeado) y dice, por circuito+mes, qué quedó AL DÍA y qué sigue PENDIENTE.
// Funciona igual en "Todos" y en "Solo bloqueados": siempre refleja el estado real del archivo.
const fs = require('fs');

// MODO ALARMA (2026-12-01): con ALARM_H=8 no escribe el resumen; si algo lleva >= 8 h sin refrescar,
// sale con error -> la corrida queda en rojo y GitHub avisa por correo.
const ALARM_H = parseFloat(process.env.ALARM_H || '');
const ALARM = ALARM_H > 0;
const TH = ALARM ? ALARM_H : 14; // horas: un mes se considera "al día" si se confirmó hace menos de esto
const MON = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];

let d;
try { d = JSON.parse(fs.readFileSync('data.json', 'utf8')); }
catch (e) { console.log('No pude leer data.json'); process.exit(0); }

const now = Date.now();
const n = new Date(), y = n.getFullYear();
// misma ventana movil que plan.js: mes actual + 6 siguientes
const months = []; for (let i = 0; i < 7; i++) { const t = new Date(y, n.getMonth() + i, 1); months.push(`${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`); }

const rows = [], pend = [];
(d.routes || []).filter(r => r.group && r.group.startsWith('Circuito')).forEach(r => {
  const fresh = [], stale = [];
  months.forEach(mk => {
    const c = r.conf && r.conf[mk];
    const h = c ? (now - new Date(c).getTime()) / 3.6e6 : Infinity;
    (h < TH ? fresh : stale).push(MON[+mk.slice(5, 7) - 1]);
  });
  rows.push(`| ${r.id} | ${fresh.length}/${months.length} | ${stale.length ? stale.join(', ') : '—'} |`);
  if (stale.length) pend.push(`${r.id}: ${stale.join(', ')}`);
});

let out = `## Robot Machu Picchu — resumen de la corrida\n\n`;
out += `Archivo actualizado: \`${d.updated}\`\n\n`;
out += `| Ruta | Meses al día | Sin refrescar (≥${TH}h) |\n|---|---|---|\n` + rows.join('\n') + `\n\n`;
out += pend.length
  ? `### ⚠ Pendientes: ${pend.length} ruta(s)\nVuelve a correr el robot con la opción **"Solo bloqueados"** para completar:\n\n` + pend.map(p => `- ${p}`).join('\n') + '\n'
  : `### ✅ Todo al día — ningún circuito quedó pendiente.\n`;

if (ALARM) {
  if (pend.length) {
    console.log(`ALARMA: ${pend.length} ruta(s) llevan >= ${TH} h sin refrescar:\n` + pend.map(p => `- ${p}`).join('\n'));
    console.log(`::error::Machu Picchu: ${pend.length} ruta(s) sin refrescar hace >= ${TH} h (${pend.join(' · ')})`);
    process.exit(1);
  }
  console.log(`OK: todo refrescado en las últimas ${TH} h.`);
  process.exit(0);
}

const f = process.env.GITHUB_STEP_SUMMARY;
if (f) { try { fs.appendFileSync(f, out); } catch (e) {} }
console.log(out);
