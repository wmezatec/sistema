/* Diseñador del frente de un tablero: caja, rieles DIN, dispositivos a escala, cableado y simulación.
   Un módulo DIN = 18 mm. Uso: Frente.montar(elemento, tablero, alCambiar). */
(function () {
  "use strict";
  const M = 18, H = 116, PASO = 180, MX = 26, MY = 30, TOP0 = 74, LW = 48, LH = 56, GAP = 34, ISC = 3000;
  /* GAPX: espacio extra debajo de la caja cuando hay muchos circuitos que bajan a las cargas */
  let TOP = TOP0, GAPX = 0;
  /* aparatos angostos cuyos bornes se despliegan al tocarlos (testigos de fase) */
  const ABIERTOS = new Set();
  const CLS = { termo: "prot", difer: "prot", general: "prot", fusible: "prot", guardamotor: "prot", contactor: "sw", rele: "sw", temporizador: "sw", horario: "sw", relewifi: "sw", voltimetro: "tap", amperimetro: "med", medidor1: "med", medidor3: "med", bornera: "junc", barraN: "junc", barraT: "junc", distrib: "junc", bornT: "junc", dps: "tap", monitor: "tap", detfase: "tap", testigo: "tap", piloto: "tap", fuente: "carga", reserva: "none", acometida: "src" , testigom: "tap", testigod: "tap" };
  /* Polos: 1, "1N" (fase + neutro), 2, 3 y 4. Cada polo ocupa un módulo DIN de 18 mm. */
  const polN = p => (p && p.polos === "1N" ? 2 : Math.max(1, Math.round(+(p && p.polos) || 1)));
  const POL_TXT = { 1: "1P", "1N": "1P+N", 2: "2P", 3: "3P", 4: "4P" };
  const POL_LARGO = { 1: "1P · unipolar", "1N": "1P+N · fase y neutro", 2: "2P · bipolar", 3: "3P · tripolar", 4: "4P · tetrapolar (3P+N)" };
  const polTxt = p => POL_TXT[p.polos] || (p.polos + "P");

  /* ---------- Dibujos (vista frontal, en mm). v = estado en la simulación ---------- */
  const t = (x, y, s, txt, o) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" font-family="Archivo,Arial,sans-serif" ${o || 'fill="#222"'}>${txt}</text>`;
  const cuerpo = (w, base) => `<rect x=".5" y=".5" width="${w - 1}" height="${H - 1}" rx="3" fill="${base || "#f6f6f3"}" stroke="#9fa19a" stroke-width=".9"/><rect x="1.6" y="1.6" width="${w - 3.2}" height="${H - 3.2}" rx="2.3" fill="none" stroke="#fff" stroke-width=".7"/><line x1="2" y1="22" x2="${w - 2}" y2="22" stroke="#e1e2dd" stroke-width=".6"/><line x1="2" y1="${H - 22}" x2="${w - 2}" y2="${H - 22}" stroke="#e1e2dd" stroke-width=".6"/>`;
  /* banda negra de la palanca: n palancas repartidas en el ancho; e = on, off o trip */
  const banda = (w, n, e, col, y, h) => {
    y = y || 50; h = h || 16; let s2 = `<rect x="2.6" y="${y}" width="${w - 5.2}" height="${h}" rx="2" fill="#242424"/>`;
    for (let i = 0; i < n; i++) { const pw = w / n, kw = Math.min(11, pw - 6), kx = i * pw + (pw - kw) / 2, ky = e === "off" ? y + h - 9.6 : e === "trip" ? y + 3.4 : y + 1.2;
      s2 += `<rect x="${kx}" y="${ky}" width="${kw}" height="8.4" rx="1.6" fill="${e === "trip" ? "#c23b2c" : (col || "#4a4a4a")}" stroke="#0d0d0d" stroke-width=".5"/><rect x="${kx + 1.4}" y="${ky + 1.2}" width="${kw - 2.8}" height="1.2" fill="#fff" opacity=".35"/>`; }
    /* varias palancas van unidas por una barra, como en las térmicas de 2, 3 y 4 polos */
    if (n > 1) { const pw = w / n, kw = Math.min(11, pw - 6), ky = e === "off" ? y + h - 9.6 : e === "trip" ? y + 3.4 : y + 1.2; s2 += `<rect x="${(pw - kw) / 2 + kw - 1}" y="${ky + 3.4}" width="${(n - 1) * pw - kw + 2}" height="1.8" fill="${e === "trip" ? "#c23b2c" : (col || "#4a4a4a")}" stroke="#0d0d0d" stroke-width=".3"/>`; }
    return s2;
  };
  const lcd = (w, y, h, txt, fg, sub) => `<rect x="3" y="${y}" width="${w - 6}" height="${h}" rx="1.6" fill="#101a14" stroke="#4a4a4a" stroke-width=".6"/>` + t(w / 2 - (sub ? 3 : 0), y + h * .72, h * .5, txt, `fill="${fg}" font-family="Consolas,monospace" font-weight="700"`) + (sub ? t(w - 6, y + h * .72, h * .28, sub, `fill="${fg}"`) : "");
  const led = (x, y, v, col) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${v && v.sim ? (v.on ? col : "#6b6d66") : col}"/>`;
  const gris = 'fill="#6b6d66"', negro = 'fill="#1f201d" font-weight="800"';
  /* tornillos de los bornes: arriba entra el cable con el tornillo en un hueco, abajo la cabeza negra */
  const tornilloSup = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#dcddd7" stroke="#a3a59d" stroke-width=".8"/><circle cx="${x}" cy="${y}" r="3.8" fill="#8d8f88"/><line x1="${x - 2.6}" y1="${y}" x2="${x + 2.6}" y2="${y}" stroke="#3b3c38" stroke-width=".9"/>`;
  const tornilloInf = (x, y) => `<circle cx="${x}" cy="${y}" r="5.8" fill="#161616" stroke="#000" stroke-width=".6"/><circle cx="${x}" cy="${y}" r="4" fill="#2b2b2b"/><line x1="${x - 2.8}" y1="${y}" x2="${x + 2.8}" y2="${y}" stroke="#bdbdbd" stroke-width=".9"/>`;
  /* bornes del distribuidor bipolar (por polo) y de la bornera de tierra de 15 bornes */
  const DIST_N = 7;
  const BORNT_POS = Array.from({ length: 15 }, (_, i) => [M / 2 + (i % 2 ? 2.6 : -2.6), i < 7 ? 10 + i * 7 : 66 + (i - 7) * 5.6]);
  const D = {
    termo: (w, p, v) => { const n = w / M; let s2 = cuerpo(w) + t(M / 2, 35, 7, `${p.curva}${p.amp}`, negro) + t(M / 2, 41, 2.7, "230/400 V~", gris) + t(M / 2, 45, 2.7, "IEC 60898", gris);
      /* en la 1P+N el segundo módulo es el neutro; en la tetrapolar el último polo también */
      for (let i = 1; i < n; i++) s2 += (p.polos === "1N" ? t(i * M + M / 2, 39, 7, "N", 'fill="#3b7fc4" font-weight="800"') : t(i * M + M / 2, 37, 4.8, "ITM", 'fill="#3b3c38" font-weight="700"') + `<path d="M${i * M + 5} 44h3l2-3 2 3h3" fill="none" stroke="#6b6d66" stroke-width=".7"/>`);
      return s2 + t(w / 2, 26.8, 2.8, polTxt(p), 'fill="#55574f" font-weight="800"') + banda(w, n, v.e); },
    difer: (w, p, v) => cuerpo(w) + t(w / 2, 31, 6.4, "ID", negro) + t(w / 2, 37, 2.9, `In ${p.amp} A`, gris) + t(w / 2, 41.4, 2.9, `IΔn ${p.sens} mA`, gris) +
      `<rect x="3.6" y="44.5" width="9.4" height="8.4" rx="1.4" fill="#2b5bd7" stroke="#173a8a" stroke-width=".5"/>` + t(8.3, 51, 5, "T", 'fill="#fff" font-weight="700"') +
      `<rect x="${w - 13.4}" y="44.5" width="10" height="8.4" rx="1.4" fill="#fff" stroke="#232323" stroke-width=".6"/>` + t(w - 8.4, 50.8, (p.clase || "A").length > 1 ? 3.8 : 5, p.clase || "A", 'fill="#232323" font-weight="800"') +
      t(w / 2, 71.4, 3, `Tipo ${p.clase || "A"}`, 'fill="#55574f" font-weight="800"') + banda(w, 1, v.e, "#2b5bd7", 55, 12),
    /* testigo de fase trifásico (ojo de buey): tres pilotos L1-L2-L3 en un módulo, se apagan si falta la fase */
    testigo: (w, p, v) => { const ok = !v.sim || v.on, cx = w / 2, lw = Math.min(11, w - 6), cols = ["#ff6a5c", "#2fe06b", "#4cc3ff"], apag = "#8a8c86";
      return cuerpo(w, "#eceae6") + ["L1", "L2", "L3"].map((x, i) => { const y = 24 + i * 15; return t(cx, y - .8, 2.6, x, 'fill="#55574f" font-weight="800"') + (ok ? `<rect x="${cx - lw / 2 - 1.6}" y="${y}" width="${lw + 3.2}" height="11.4" rx="3.4" fill="${cols[i]}" opacity=".28"/>` : "") + `<rect x="${cx - lw / 2}" y="${y + 1.4}" width="${lw}" height="8.6" rx="2.4" fill="${ok ? cols[i] : apag}" stroke="#d9d9d4" stroke-width=".6"/><rect x="${cx - lw / 2 + 1.6}" y="${y + 2.6}" width="${lw - 3.2}" height="1.8" rx=".9" fill="#fff" opacity="${ok ? .55 : .25}"/>`; }).join("");
    },
    /* testigo de fase monofásico: un piloto entre fase y neutro */
    testigom: (w, p, v) => { const ok = !v.sim || v.on, cx = w / 2, lw = Math.min(11, w - 6);
      return cuerpo(w, "#eceae6") + t(cx, 25, 2.8, "L-N", 'fill="#55574f" font-weight="800"') + (ok ? `<rect x="${cx - lw / 2 - 1.6}" y="28" width="${lw + 3.2}" height="13" rx="3.6" fill="#2fe06b" opacity=".28"/>` : "") +
        `<rect x="${cx - lw / 2}" y="29.4" width="${lw}" height="10.4" rx="2.6" fill="${ok ? "#2fe06b" : "#8a8c86"}" stroke="#d9d9d4" stroke-width=".6"/><rect x="${cx - lw / 2 + 1.6}" y="30.8" width="${lw - 3.2}" height="2" rx="1" fill="#fff" opacity="${ok ? .55 : .25}"/>` + t(cx, 50, 2.8, "230 V", gris); },
    /* testigo digital monofásico (tester): display con la tensión */
    testigod: (w, p, v) => { const cx = w / 2;
      return cuerpo(w, "#eceae6") + t(cx, 24, 2.7, "Tester", 'fill="#55574f" font-weight="800"') + lcd(w, 28, 16, v.txt != null ? v.txt : "230", "#7CFF9B") + t(cx, 52, 3.2, "V ~", 'fill="#232323" font-weight="800"') + `<circle cx="${cx}" cy="60" r="2.2" fill="${v.sim && !v.on ? "#6b6d66" : "#2fe06b"}"/>`; },
    /* monitor de fase trifásico: secuencia L1-L2-L3 y falta de fase, con contacto de salida 11-12-14 */
    detfase: (w, p, v) => { const ok = !v.sim || v.on, cx = w / 2;
      return cuerpo(w, "#e9ecef") + t(cx, 27, w < 30 ? 3 : 3.6, "Monitor de fase", negro) +
        ["L1", "L2", "L3"].map((x, i) => { const lx = cx + (i - 1) * Math.min(10, w / 3.6); return led(lx, 34, v, "#2fe06b") + t(lx, 40, 2.8, x, gris); }).join("") +
        `<circle cx="${cx}" cy="50" r="6.4" fill="none" stroke="${ok ? "#f9a01b" : "#8d8f88"}" stroke-width="1.3"/><path d="M${cx + 6.4} 47.4l.4 3.6-3.2-1.6" fill="${ok ? "#f9a01b" : "#8d8f88"}"/>` + t(cx, 51.6, 3.6, "123", 'fill="#232323" font-weight="800"') +
        `<rect x="4" y="59" width="${w - 8}" height="6" rx="1.4" fill="#c9cbc5"/>` + t(cx, 63.4, 2.8, "11 12 14", 'fill="#232323" font-weight="700"'); },
    /* distribuidor bipolar (tipo BAW R207-100): caja azul transparente con dos barras, fase arriba y neutro abajo, bornes M5 */
    distrib: (w, p, v) => { const n = DIST_N, paso = (w - 8) / n; let s2 = `<rect x=".5" y="4" width="${w - 1}" height="${H - 8}" rx="4" fill="#3b82f6" fill-opacity=".22" stroke="#2b6cd8" stroke-width="1"/><rect x="2" y="5.6" width="${w - 4}" height="5" rx="2" fill="#fff" opacity=".35"/>`;
      [["L", 30, "#7a4a21"], ["N", 62, "#3b7fc4"]].forEach(([nm, y, col]) => { s2 += `<rect x="3" y="${y - 6}" width="${w - 6}" height="12" rx="1.6" fill="#d9a441" stroke="#8a5a14" stroke-width=".6"/>`;
        for (let i = 0; i < n; i++) { const x = 4 + paso * (i + .5); s2 += `<circle cx="${x}" cy="${y}" r="3.4" fill="#e9c27e" stroke="#7a4a1d" stroke-width=".6"/><line x1="${x - 2}" y1="${y}" x2="${x + 2}" y2="${y}" stroke="#5b3714" stroke-width=".8"/>`; }
        s2 += `<rect x="${w / 2 - 5}" y="${y - 14.4}" width="10" height="6.4" rx="1.4" fill="${col}"/>` + t(w / 2, y - 9.6, 4.6, nm, 'fill="#fff" font-weight="800"'); });
      return s2 + t(w / 2, 46.4, 3.4, `Distribuidor ${p.amp || "100"} A`, 'fill="#1e3a8a" font-weight="800"') + t(w / 2, 79, 2.8, "Ui 500 V · M5", 'fill="#1e3a8a"'); },
    /* bornera distribuidora de tierra (tipo BAW BT115-80): verde, 15 bornes de 5 mm en un módulo */
    bornT: (w) => { let s2 = `<rect x="1" y="2" width="${w - 2}" height="${H - 4}" rx="2.4" fill="#2f8a4c" stroke="#1d5c31" stroke-width=".8"/><rect x="${w / 2 - 3.4}" y="5" width="6.8" height="${H - 10}" rx="1.4" fill="#d9a441" stroke="#8a5a14" stroke-width=".5"/>`;
      BORNT_POS.forEach(([x, y]) => { s2 += `<circle cx="${x}" cy="${y}" r="2.2" fill="#e9c27e" stroke="#5b3714" stroke-width=".5"/><line x1="${x - 1.3}" y1="${y}" x2="${x + 1.3}" y2="${y}" stroke="#5b3714" stroke-width=".6"/>`; });
      return s2 + `<rect x="2.4" y="${H / 2 - 3}" width="${w - 4.8}" height="6" rx="1.2" fill="#f0c419"/>` + t(w / 2, H / 2 + 1.6, 3.8, "PE", 'fill="#1d5c31" font-weight="800"'); },
    general: (w, p, v) => cuerpo(w, "#f1f1ed") + t(w / 2, 36, 7.8, `${p.amp} A`, negro) + t(w / 2, 42, 2.8, "Interruptor general", gris) + t(w / 2, 46, 2.8, "IEC 60947-3", gris) + banda(w, 1, v.e, "#b32d22", 50, 16),
    dps: (w, p, v) => cuerpo(w) + t(w / 2, 30, 5, "DPS", negro) + `<rect x="4" y="34" width="${w - 8}" height="14" rx="2" fill="#2f8a4c"/>` + t(w / 2, 44, 6, "OK", 'fill="#fff" font-weight="700"') + t(w / 2, 58, 3.2, "Tipo 2", gris),
    guardamotor: (w, p, v) => cuerpo(w) + t(w / 2, 29, 5, "GM", negro) + t(w / 2, 34, 3, `${p.rango || ""} A`, gris) + `<circle cx="${w / 2}" cy="46" r="9" fill="#222" stroke="#666" stroke-width="1"/><line x1="${w / 2}" y1="46" x2="${w / 2 + 5}" y2="40" stroke="#fff" stroke-width="1.5"/>` +
      `<rect x="${w / 2 - 14}" y="58" width="12" height="8" rx="1.4" fill="${v.e === "on" || !v.sim ? "#2f8a4c" : "#3f6b4f"}"/><rect x="${w / 2 + 2}" y="58" width="12" height="8" rx="1.4" fill="${v.e === "on" || !v.sim ? "#8c3a32" : "#c23b2c"}"/>` + t(w / 2 - 8, 64, 4.6, "I", 'fill="#fff" font-weight="700"') + t(w / 2 + 8, 64, 4.6, "O", 'fill="#fff" font-weight="700"'),
    fusible: (w, p, v) => cuerpo(w) + t(w / 2, 30, 5.2, `${p.amp} A`, negro) + `<rect x="3.6" y="35" width="${w - 7.2}" height="28" rx="2" fill="${v.e === "trip" ? "#f3d3cf" : "#e6e6df"}" stroke="#9a9b95" stroke-width=".6"/><rect x="${w / 2 - 2}" y="39" width="4" height="${v.e === "trip" ? 8 : 20}" rx="1.4" fill="${v.e === "trip" ? "#c23b2c" : "#b7b8b2"}"/>`,
    voltimetro: (w, p, v) => cuerpo(w, "#ececE8") + lcd(w, 26, 22, v.txt != null ? v.txt : "230", "#7CFF9B", "V") + `<circle cx="${w / 3}" cy="55" r="2.6" fill="#bdbeb8" stroke="#777" stroke-width=".5"/><circle cx="${w * .66}" cy="55" r="2.6" fill="#bdbeb8" stroke="#777" stroke-width=".5"/>` + t(w / 2, 63, 3.4, "Voltímetro", gris),
    amperimetro: (w, p, v) => cuerpo(w, "#ececE8") + lcd(w, 26, 22, v.txt != null ? v.txt : "16.4", "#ffb84d", "A") + `<circle cx="${w / 3}" cy="55" r="2.6" fill="#bdbeb8" stroke="#777" stroke-width=".5"/><circle cx="${w * .66}" cy="55" r="2.6" fill="#bdbeb8" stroke="#777" stroke-width=".5"/>` + t(w / 2, 63, 3.4, "Amperímetro", gris),
    medidor1: (w, p, v) => cuerpo(w, "#f1f1ed") + t(w / 2, 30, 4.6, "Medidor 1~", negro) + `<rect x="6" y="33" width="${w - 12}" height="16" rx="1.6" fill="#cbd9c4" stroke="#777" stroke-width=".6"/>` + t(w / 2, 45, 8, v.txt != null ? v.txt : "0012345.6", 'fill="#1d2b1d" font-family="Consolas,monospace" font-weight="700"') + t(w - 11, 48, 3.4, v.sub || "kWh", 'fill="#1d2b1d"') +
      t(w / 2, 56, 3.4, "230 V  ~  50 Hz", gris) + `<circle cx="${w - 8}" cy="60" r="1.8" fill="${v.on ? "#e11d1d" : "#8c3a32"}"/><rect x="${w / 2 - 16}" y="58" width="12" height="5.6" rx="1.2" fill="#bdbeb8" stroke="#777" stroke-width=".5"/><rect x="${w / 2 + 4}" y="58" width="12" height="5.6" rx="1.2" fill="#bdbeb8" stroke="#777" stroke-width=".5"/>`,
    medidor3: (w, p, v) => cuerpo(w, "#f1f1ed") + t(w / 2, 30, 4.6, "Medidor 3~", negro) + `<rect x="6" y="33" width="${w - 12}" height="16" rx="1.6" fill="#cbd9c4" stroke="#777" stroke-width=".6"/>` + t(w / 2, 45, 9, v.txt != null ? v.txt : "0012345.6", 'fill="#1d2b1d" font-family="Consolas,monospace" font-weight="700"') + t(w - 12, 48, 3.4, v.sub || "kWh", 'fill="#1d2b1d"') +
      t(w / 2, 55, 3.4, "3 x 230/400 V", gris) + ["L1", "L2", "L3"].map((x, i) => `<circle cx="${w / 2 - 14 + i * 14}" cy="60" r="1.6" fill="${v.sim && !v.on ? "#6b6d66" : "#2fe06b"}"/>` + t(w / 2 - 14 + i * 14, 65, 3, x, gris)).join(""),
    rele: (w, p, v) => cuerpo(w, "#e8edf5") + led(w / 2, 28, v, "#2fe06b") + `<rect x="3.6" y="33" width="${w - 7.2}" height="20" rx="1.6" fill="#2e5aac" stroke="#1b3a74" stroke-width=".6"/>` + t(w / 2, 46, 4, "RELÉ", 'fill="#fff" font-weight="700"') + t(w / 2, 60, 3.4, "A1  A2", gris),
    contactor: (w, p, v) => cuerpo(w, "#d9dad5") + t(w / 2, 30, 4.6, `${p.polos}P ${p.amp}A`, negro) + `<rect x="${w / 2 - 8}" y="${v.e === "off" ? 38 : 34}" width="16" height="12" rx="1.8" fill="${v.e === "off" ? "#7a7a7a" : "#3a3a3a"}" stroke="#111" stroke-width=".5"/>` + t(w / 2, 54, 3.4, "A1   A2", 'fill="#222"') + t(w / 2, 60, 3.2, p.bobina, gris) + led(w - 6, 28, v, "#2fe06b"),
    temporizador: (w, p, v) => cuerpo(w, "#f1f1ed") + t(w / 2, 28, 3.6, "Temporizador", negro) + `<circle cx="${w / 2}" cy="43" r="9.5" fill="#fafaf7" stroke="#333" stroke-width="1"/>` + Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<line x1="${w / 2 + 7.4 * Math.sin(a)}" y1="${43 - 7.4 * Math.cos(a)}" x2="${w / 2 + 9 * Math.sin(a)}" y2="${43 - 9 * Math.cos(a)}" stroke="#333" stroke-width=".6"/>` }).join("") +
      `<line x1="${w / 2}" y1="43" x2="${w / 2 + 5}" y2="39" stroke="#c23b2c" stroke-width="1.4"/>` + led(w - 7, 28, v, "#f59e0b") + t(w / 2, 60, 3.4, "0 - 10 min", gris),
    horario: (w, p, v) => cuerpo(w, "#f1f1ed") + t(w / 2, 28, 3.6, "Horario", negro) + lcd(w, 31, 13, "12:30", "#7CFF9B") + `<circle cx="${w / 2}" cy="55" r="7" fill="#fafaf7" stroke="#333" stroke-width="1"/><line x1="${w / 2}" y1="55" x2="${w / 2}" y2="49.5" stroke="#333" stroke-width="1.1"/><line x1="${w / 2}" y1="55" x2="${w / 2 + 4}" y2="57" stroke="#c23b2c" stroke-width="1.1"/>`,
    relewifi: (w, p, v) => cuerpo(w, "#fbfbf9") + led(w / 2, 28, v, "#3b82f6") + [12, 8, 4].map(r => `<path d="M ${w / 2 - r} 48 A ${r} ${r} 0 0 1 ${w / 2 + r} 48" fill="none" stroke="#2563eb" stroke-width="1.7" stroke-linecap="round"/>`).join("") + `<circle cx="${w / 2}" cy="51" r="1.7" fill="#2563eb"/>` + t(w / 2, 62, 3.4, "Relé WiFi", gris),
    fuente: (w, p, v) => cuerpo(w, "#dfe0db") + [27, 31, 35, 39].map(y => `<line x1="8" y1="${y}" x2="${w - 8}" y2="${y}" stroke="#9a9b95" stroke-width="1"/>`).join("") + t(w / 2, 52, 7.5, p.salida, negro) + led(w - 9, 60, v, "#2fe06b") + t(w / 2, 62, 3.2, "Fuente", gris),
    monitor: (w, p, v) => cuerpo(w, "#e8edf2") + t(w / 2, 28, 3.6, "Falta de fase", negro) + ["L1", "L2", "L3"].map((x, i) => led(w / 2 - 10 + i * 10, 36, v, "#2fe06b") + t(w / 2 - 10 + i * 10, 43, 3.2, x, gris)).join("") + `<rect x="5" y="49" width="${w - 10}" height="10" rx="1.6" fill="#c9cbc5"/>`,
    piloto: (w, p, v) => { const c = ({ rojo: "#d6342a", verde: "#2fb15a", "ámbar": "#f0a30a", azul: "#2563eb", blanco: "#f4f4f4" })[p.color] || "#d6342a"; return cuerpo(w) + t(w / 2, 29, 4, "Piloto", negro) + `<circle cx="${w / 2}" cy="46" r="7" fill="${v.sim && !v.on ? "#5c5d58" : c}" stroke="#222" stroke-width="1"/>` + (v.sim && v.on ? `<circle cx="${w / 2}" cy="46" r="10.5" fill="${c}" opacity=".3"/>` : "") + `<circle cx="${w / 2 - 2.4}" cy="43.4" r="1.8" fill="#fff" opacity=".55"/>`; },
    bornera: (w) => { const n = Math.round(w / 9); let s2 = ""; for (let i = 0; i < n; i++) { const x = i * 9 + 4.5; s2 += `<rect x="${i * 9 + .6}" y="10" width="7.8" height="68" rx="1.4" fill="${i % 2 ? "#d4d6d0" : "#cdd0ca"}" stroke="#8d8f88" stroke-width=".6"/>` + tornilloSup(x, 22) + `<rect x="${x - 2.5}" y="34" width="5" height="22" rx="1" fill="#9a9c95"/>` + tornilloInf(x, 66); } return s2; },
    barraN: (w) => barra(w, "#3b7fc4", "N"),
    barraT: (w) => barra(w, "#2f8a4c", "PE"),
    reserva: (w) => `<rect x="1" y="6" width="${w - 2}" height="${H - 12}" rx="2.4" fill="none" stroke="#9a9b95" stroke-width="1" stroke-dasharray="3 2.4"/>` + t(w / 2, 48, 5, "libre", 'fill="#9a9b95"')
  };
  /* barra de cobre con tapas de colores y los tornillos al frente, como las de tierra y neutro de un tablero */
  function barra(w, tapa, txt) {
    let s2 = `<rect x="1" y="30" width="${w - 2}" height="28" rx="2.4" fill="#c9783a" stroke="#8a4f21" stroke-width=".8"/><rect x="1" y="30" width="${w - 2}" height="9" rx="2.4" fill="#e0985a" opacity=".7"/><rect x="0" y="27" width="5" height="34" rx="1.6" fill="${tapa}"/><rect x="${w - 5}" y="27" width="5" height="34" rx="1.6" fill="${tapa}"/>`;
    const n = Math.round(w / M);
    for (let i = 0; i < n; i++) { const x = (i + .5) * M; s2 += `<circle cx="${x}" cy="44" r="4.6" fill="#e9c27e" stroke="#7a4a1d" stroke-width=".7"/><circle cx="${x}" cy="44" r="3" fill="#b98a4a"/><line x1="${x - 2}" y1="42.2" x2="${x + 2}" y2="45.8" stroke="#5b3714" stroke-width=".9"/><line x1="${x + 2}" y1="42.2" x2="${x - 2}" y2="45.8" stroke="#5b3714" stroke-width=".9"/>`; }
    return s2 + t(w / 2, 70, 5, txt, `fill="${tapa}" font-weight="800"`);
  }

  /* Cargas (fuera del tablero) y acometida */
  const LOAD = {
    lampara: { n: "Iluminación", w: 300, cos: 1 }, toma: { n: "Tomacorrientes", w: 2200, cos: 1 }, aire: { n: "Aire acondicionado", w: 1500, cos: .85 },
    heladera: { n: "Heladera", w: 300, cos: .8 }, calefactor: { n: "Estufa / termotanque", w: 2000, cos: 1 }, motor1: { n: "Motor monofásico", w: 1100, cos: .8 },
    motor3: { n: "Motor trifásico", w: 3000, cos: .85, tri: 1 }, bomba: { n: "Bomba de agua", w: 750, cos: .8 }
  };
  function motor(v, txt) {
    return `<rect x="4" y="11" width="24" height="20" rx="4" fill="#4a6fa5" stroke="#274a7a" stroke-width="1"/>` + [9, 13, 17, 21].map(x => `<line x1="${x}" y1="11" x2="${x}" y2="31" stroke="#274a7a" stroke-width=".9"/>`).join("") + `<rect x="28" y="18" width="8" height="6" fill="#b7b8b2" stroke="#7d7f78" stroke-width=".6"/>` + t(16, 24.5, 6.4, txt, 'fill="#fff" font-weight="700"') + (v.on ? `<g class="fr-giro" style="transform-origin:34px 21px"><line x1="34" y1="14" x2="34" y2="28" stroke="#555" stroke-width="1.2"/><line x1="27" y1="21" x2="41" y2="21" stroke="#555" stroke-width="1.2"/></g>` : "");
  }
  const icono = {
    lampara: v => `<circle cx="20" cy="17" r="11" fill="${v.on ? "#ffe27a" : "#ececE8"}" stroke="#7d7f78" stroke-width="1"/><rect x="15" y="28" width="10" height="8" rx="1.5" fill="#9a9b95"/><path d="M15 19 l3 -5 l2 5 l2 -5 l3 5" fill="none" stroke="#a36a00" stroke-width="1"/>` + (v.on ? [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<line x1="${20 + 14 * Math.cos(a * Math.PI / 180)}" y1="${17 + 14 * Math.sin(a * Math.PI / 180)}" x2="${20 + 18 * Math.cos(a * Math.PI / 180)}" y2="${17 + 18 * Math.sin(a * Math.PI / 180)}" stroke="#f5b400" stroke-width="1.4"/>`).join("") : ""),
    toma: v => `<rect x="6" y="3" width="28" height="30" rx="4" fill="#f6f6f2" stroke="#7d7f78" stroke-width="1"/><rect x="13" y="10" width="3" height="9" fill="#333"/><rect x="24" y="10" width="3" height="9" fill="#333"/><rect x="18.5" y="23" width="3" height="5" fill="#333"/><circle cx="31" cy="7" r="1.5" fill="${v.on ? "#2fe06b" : "#9a9b95"}"/>`,
    aire: v => `<rect x="2" y="6" width="36" height="16" rx="4" fill="#f1f1ee" stroke="#7d7f78" stroke-width="1"/><line x1="6" y1="17" x2="34" y2="17" stroke="#9a9b95" stroke-width="1"/><circle cx="32" cy="11" r="1.4" fill="${v.on ? "#2fe06b" : "#9a9b95"}"/>` + (v.on ? `<path d="M8 26 q4 4 0 8 M16 26 q4 4 0 8 M24 26 q4 4 0 8 M32 26 q4 4 0 8" fill="none" stroke="#3b82f6" stroke-width="1.4" class="fr-aire"/>` : ""),
    heladera: v => `<rect x="10" y="2" width="20" height="34" rx="3" fill="#e8eef2" stroke="#7d7f78" stroke-width="1"/><line x1="10" y1="14" x2="30" y2="14" stroke="#7d7f78" stroke-width=".8"/><rect x="26" y="6" width="2" height="5" fill="#7d7f78"/><rect x="26" y="18" width="2" height="9" fill="#7d7f78"/>` + (v.on ? `<circle cx="14" cy="8" r="1.4" fill="#2fe06b"/>` : ""),
    calefactor: v => `<rect x="7" y="5" width="26" height="28" rx="3" fill="#d6d6d2" stroke="#7d7f78" stroke-width="1"/>` + [11, 18, 25].map(y => `<path d="M11 ${y} q3 -3 6 0 t6 0 t6 0" fill="none" stroke="${v.on ? "#e11d1d" : "#8d8f88"}" stroke-width="1.6"/>`).join(""),
    motor1: v => motor(v, "M"), motor3: v => motor(v, "M 3~"),
    bomba: v => `<circle cx="16" cy="20" r="10" fill="#4a79b5" stroke="#274a7a" stroke-width="1"/><circle cx="16" cy="20" r="4" fill="#cfe0f4"/><rect x="24" y="16" width="14" height="8" fill="#9bb6d6" stroke="#274a7a" stroke-width=".8"/><path d="M28 20 h7 m-2 -2 l2 2 l-2 2" fill="none" stroke="#1e3a5f" stroke-width="1.1"/>`
  };
  const dibujarCarga = (o, v) => {
    const d = LOAD[o.k], w = +o.p.w || d.w;
    let s = `<g transform="translate(4,0)">${icono[o.k](v)}</g>`;
    if (v.f === "cc") s += `<rect x="-2" y="-4" width="${LW - 2}" height="46" rx="6" fill="none" stroke="#e11d1d" stroke-width="2" class="fr-alarma"/><polygon points="22,-6 14,16 22,16 18,36 34,10 25,10 30,-6" fill="#ffd400" stroke="#e11d1d" stroke-width="1" class="fr-chispa"/>`;
    else if (v.f === "sobre") s += `<rect x="-2" y="-4" width="${LW - 2}" height="46" rx="6" fill="none" stroke="#f59e0b" stroke-width="2" class="fr-alarma"/>`;
    else if (v.f === "fuga") s += `<rect x="-2" y="-4" width="${LW - 2}" height="46" rx="6" fill="none" stroke="#2563eb" stroke-width="2" stroke-dasharray="3 2" class="fr-alarma"/><path d="M22 36 v6 m-3 0 h6 m-4.5 3 h3" stroke="#2563eb" stroke-width="1.2" fill="none"/>`;
    if (v.sim && !v.on && !v.f) s += `<rect x="-2" y="-4" width="${LW - 2}" height="46" rx="6" fill="rgba(255,255,255,.55)"/>`;
    if (v.motivo) s += t(LW / 2 - 2, 22, 5.6, v.motivo, 'fill="#c23b2c" font-weight="700"');
    s += t(LW / 2 - 2, 49, 5.2, d.n, 'fill="#1f201d" font-weight="700"') + t(LW / 2 - 2, 55, 4.6, (v.i != null && v.sim ? v.i.toFixed(v.i >= 100 ? 0 : 1) + " A · " : "") + w + " W", 'fill="#55574f"');
    return s;
  };
  const dibujarAcom = (o, v) => {
    const tri = o.p.tipo === "tri", cut = v.sim && !v.on;
    return `<g opacity="${cut ? ".45" : 1}"><rect x="32" y="2" width="5" height="22" fill="#8a6a43"/><rect x="17" y="8" width="35" height="3.4" rx="1" fill="#8a6a43"/>` + [20, 34.5, 49].map(x => `<circle cx="${x}" cy="7" r="1.8" fill="#b7d3e8" stroke="#6b8aa5" stroke-width=".5"/>`).join("") +
      `<path d="M20 7 q-10 6 -19 6 M49 7 q10 6 19 6" fill="none" stroke="#333" stroke-width=".9"/></g>` +
      t(35, 36, 5.4, tri ? "380 V trifásica" : "220 V monofásica", `fill="${cut ? "#c23b2c" : "#1f201d"}" font-weight="700"`) + t(35, 43, 4.2, cut ? "SIN RED" : "Bajada de línea", `fill="${cut ? "#c23b2c" : "#55574f"}" font-weight="700"`);
  };

    /* ---------- Catálogo ---------- */
  const AMP_T = ["2", "4", "6", "10", "16", "20", "25", "32", "40", "50", "63"], AMP_G = ["25", "32", "40", "63", "80", "100", "125"], AMP_C = ["16", "25", "40", "63"];
  const POL = [1, 2, 3, 4];
  const K = {
    acometida: { n: "Acometida (bajada de línea)", cat: "acom", z: "a", def: { tipo: "mono" }, campos: ["tipo"], d: () => "" },
    termo: { n: "Térmica", cat: "prot", polos: [1, "1N", 2, 3, 4], mod: polN, def: { polos: 1, amp: "16", curva: "C" }, campos: ["polos", "amp", "curva"], d: p => `Térmica ${polTxt(p)} ${p.curva}${p.amp} A` },
    difer: { n: "Diferencial", cat: "prot", polos: [2, 4], mod: polN, def: { polos: 2, amp: "40", sens: "30", clase: "A" }, campos: ["polos", "amp", "sens", "clase"], d: p => `Diferencial ${polTxt(p)} ${p.amp} A ${p.sens} mA tipo ${p.clase || "A"}` },
    general: { n: "Interruptor general", cat: "prot", polos: [2, 4], mod: polN, def: { polos: 2, amp: "63" }, campos: ["polos", "amp"], d: p => `Interruptor general ${polTxt(p)} ${p.amp} A` },
    dps: { n: "Protector de sobretensión", cat: "prot", polos: POL, mod: polN, def: { polos: 2 }, campos: ["polos"], d: p => `Protector de sobretensión ${polTxt(p)}` },
    guardamotor: { n: "Guardamotor", cat: "prot", mod: () => 3, def: { rango: "4-6.3" }, campos: ["rango"], d: p => `Guardamotor ${p.rango} A` },
    fusible: { n: "Portafusible", cat: "prot", polos: [1, 2, 3], mod: polN, def: { polos: 1, amp: "16" }, campos: ["polos", "amp"], d: p => `Portafusible ${polTxt(p)} ${p.amp} A` },
    detfase: { n: "Monitor de fase", cat: "prot", mod: p => Math.max(1, Math.min(3, +p.n || 2)), def: { n: 2 }, campos: ["n"], nmax: 3, d: p => `Monitor de fase trifásico (secuencia y falta de fase) ${p.n || 2} módulos` },
    testigo: { n: "Testigo de fase trifásico", cat: "med", mod: () => 1, def: {}, campos: [], d: () => "Testigo de fase trifásico (ojo de buey) 3 LED L1 L2 L3" },
    testigom: { n: "Testigo de fase monofásico", cat: "med", mod: () => 1, def: {}, campos: [], d: () => "Testigo de fase monofásico (ojo de buey) 1 LED" },
    testigod: { n: "Testigo digital monofásico (tester)", cat: "med", mod: () => 1, def: {}, campos: [], d: () => "Testigo digital monofásico con display de tensión (tester)" },
    voltimetro: { n: "Voltímetro", cat: "med", mod: () => 2, def: {}, campos: [], d: () => "Voltímetro digital" },
    amperimetro: { n: "Amperímetro", cat: "med", mod: () => 2, def: {}, campos: [], d: () => "Amperímetro digital" },
    medidor1: { n: "Medidor monofásico", cat: "med", mod: () => 4, def: {}, campos: [], d: () => "Medidor de energía monofásico" },
    medidor3: { n: "Medidor trifásico", cat: "med", mod: () => 6, def: {}, campos: [], d: () => "Medidor de energía trifásico" },
    rele: { n: "Relé", cat: "ctl", mod: () => 1, def: { bobina: "220 V" }, campos: ["bobina"], d: p => `Relé modular bobina ${p.bobina}` },
    contactor: { n: "Contactor", cat: "ctl", polos: [2, 4], mod: polN, def: { polos: 2, amp: "25", bobina: "220 V" }, campos: ["polos", "amp", "bobina"], d: p => `Contactor ${polTxt(p)} ${p.amp} A bobina ${p.bobina}` },
    temporizador: { n: "Temporizador", cat: "ctl", mod: () => 2, def: {}, campos: [], d: () => "Temporizador (relé de tiempo)" },
    horario: { n: "Reloj horario", cat: "ctl", mod: () => 2, def: {}, campos: [], d: () => "Reloj programador horario" },
    relewifi: { n: "Relé WiFi", cat: "ctl", mod: () => 2, def: {}, campos: [], d: () => "Relé WiFi" },
    monitor: { n: "Monitor de tensión", cat: "ctl", mod: () => 2, def: {}, campos: [], d: () => "Relé monitor de tensión (falta de fase)" },
    fuente: { n: "Fuente", cat: "ctl", mod: () => 4, def: { salida: "24 V DC" }, campos: ["salida"], d: p => `Fuente ${p.salida}` },
    piloto: { n: "Luz piloto", cat: "ctl", mod: () => 1, def: { color: "verde" }, campos: ["color"], d: p => `Luz piloto ${p.color}` },
    distrib: { n: "Distribuidor bipolar", cat: "con", mod: () => 4, def: { amp: "100" }, campos: [], d: () => `Distribuidor bipolar 100 A, Ui 500 V, bornes M5 (tipo BAW R207-100)` },
    bornT: { n: "Bornera de tierra", cat: "con", mod: () => 1, def: {}, campos: [], d: () => "Bornera distribuidora de tierra 15 x 5 mm (tipo BAW BT115-80)" },
    bornera: { n: "Bornera", cat: "con", mod: p => p.n, def: { n: 2 }, campos: ["n"], nmax: 12, d: p => `Bornera ${p.n * 2} bornes` },
    barraN: { n: "Barra de neutro", cat: "con", mod: p => p.n, def: { n: 4 }, campos: ["n"], nmax: 12, d: p => `Barra de neutro ${p.n} módulos` },
    barraT: { n: "Barra de tierra", cat: "con", mod: p => p.n, def: { n: 4 }, campos: ["n"], nmax: 12, d: p => `Barra de tierra ${p.n} módulos` },
    reserva: { n: "Espacio libre", cat: "otro", mod: p => p.n, def: { n: 2 }, campos: ["n"], nmax: 12, d: p => `Reserva ${p.n} módulos`, sinLista: true }
  };
  Object.keys(LOAD).forEach(k => { K[k] = { n: LOAD[k].n, cat: "acom", z: "c", def: { w: LOAD[k].w }, campos: ["w"], d: () => "" }; CLS[k] = "load"; });
  const CAT = [["prot", "Protecciones"], ["med", "Medición"], ["ctl", "Control"], ["con", "Conexión"], ["acom", "Acometida y cargas"], ["otro", "Otros"]];
  /* Subcategorías dentro de cada categoría del catálogo */
  const SUB = { termo: "Térmicas (disyuntores)", difer: "Diferenciales", general: "Interruptores generales", fusible: "Fusibles", dps: "Protecciones especiales", guardamotor: "Protecciones especiales", detfase: "Protecciones especiales",
    voltimetro: "Instrumentos", testigo: "Instrumentos", testigom: "Instrumentos", testigod: "Instrumentos", amperimetro: "Instrumentos", medidor1: "Medidores de energía", medidor3: "Medidores de energía",
    rele: "Maniobra", contactor: "Maniobra", monitor: "Maniobra", temporizador: "Temporización", horario: "Temporización", relewifi: "Temporización", fuente: "Alimentación", piloto: "Señalización",
    distrib: "Distribución", bornera: "Distribución", bornT: "Tierra y neutro", barraN: "Tierra y neutro", barraT: "Tierra y neutro",
    acometida: "Acometida", lampara: "Iluminación y tomas", toma: "Iluminación y tomas" };
  const subDe = k => SUB[k] || (K[k] && K[k].cat === "acom" ? "Equipos" : "");
  /* Catálogo que se muestra: cada variante es un elemento con sus valores de arranque (por ejemplo, térmica tripolar) */
  const VARS = [];
  const VAR_EXTRA = {
    termo: [["Térmica 1P", { polos: 1 }], ["Térmica 1P+N", { polos: "1N" }], ["Térmica bipolar", { polos: 2 }], ["Térmica tripolar", { polos: 3 }], ["Térmica tetrapolar", { polos: 4 }]],
    difer: [["Diferencial bipolar", { polos: 2 }], ["Diferencial tetrapolar", { polos: 4 }]]
  };
  CAT.forEach(([cat]) => Object.keys(K).filter(k => K[k].cat === cat).forEach(k => (VAR_EXTRA[k] || [[K[k].n, {}]]).forEach(([n, p]) => VARS.push({ k, n, p, cat }))));
  const pDe = v => Object.assign({}, K[v.k].def, v.p);
  const OPC = { polos: ["Polos", k => k.polos], amp: ["Corriente (A)", k => (k === K.general ? AMP_G : k === K.contactor ? AMP_C : AMP_T)], curva: ["Curva", () => ["B", "C", "D"]], sens: ["Sensibilidad (mA)", () => ["10", "30", "100", "300"]], clase: ["Tipo", () => ["AC", "A", "F", "B"]], bobina: ["Bobina", () => ["12 V", "24 V", "110 V", "220 V"]], salida: ["Salida", () => ["12 V DC", "24 V DC", "48 V DC"]], color: ["Color", () => ["rojo", "verde", "ámbar", "azul", "blanco"]], tipo: ["Red", () => ["mono", "tri"]] };
  const PRESETS = [["12", "12 módulos (1 fila de 12)", 1, 12], ["18", "18 módulos (1 fila de 18)", 1, 18], ["24", "24 módulos (2 filas de 12)", 2, 12], ["36", "36 módulos (3 filas de 12)", 3, 12], ["48", "48 módulos (2 filas de 24)", 2, 24], ["72", "72 módulos (3 filas de 24)", 3, 24], ["x", "Personalizado", 0, 0]];

  const enRiel = o => !o.z || o.z === "r";
  const modOf = o => Math.max(1, Math.round(K[o.k].mod(o.p)));

  /* ---------- Estado del tablero ---------- */
  function iniciar(tb) {
    if (!tb.frente) tb.frente = { preset: "24", filas: 2, mpf: 12, ancho: "", alto: "", prof: "110", items: [], cables: [] };
    const f = tb.frente; f.items = f.items || []; f.cables = (f.cables || []).filter(c => tipoDe(c.a) && tipoDe(c.b)); return f;
  }
  const libre = (f, fila, x, mod, ignorar) => {
    if (fila < 0 || fila >= f.filas || x < 0 || x + mod > f.mpf) return false;
    return !f.items.some(o => enRiel(o) && !(ignorar instanceof Set ? ignorar.has(o.id) : o.id === ignorar) && o.f === fila && x < o.x + modOf(o) && o.x < x + mod);
  };
  const hueco = (f, mod, desde) => { for (let i = 0; i < f.filas; i++) { const fi = ((desde || 0) + i) % f.filas; for (let x = 0; x + mod <= f.mpf; x++) if (libre(f, fi, x, mod)) return { f: fi, x }; } return null; };
  /* Corre hacia la derecha los elementos de la fila a partir de la columna "desde" para dejar "ancho" módulos libres.
     Devuelve la lista de movimientos [elemento, x nueva] o null si no entra en la fila. */
  const correr = (f, fila, desde, ancho, ignorar) => {
    const l = f.items.filter(q => enRiel(q) && q.f === fila && q.id !== ignorar && q.x + modOf(q) > desde).sort((a, b) => a.x - b.x), mov = [];
    let cur = desde + ancho;
    for (const q of l) { const nx = Math.max(q.x, cur); if (nx !== q.x) mov.push([q, nx]); cur = nx + modOf(q); }
    return cur > f.mpf ? null : mov;
  };
  /* Lugar para un elemento nuevo pedido en (fila, x): ahí mismo, dentro del hueco libre que contiene x, o corriendo los de la derecha */
  function ubicar(f, fila, x, mod) {
    if (fila < 0 || fila >= f.filas) return null;
    x = Math.max(0, Math.min(f.mpf - 1, x));
    if (libre(f, fila, x, mod)) return { f: fila, x, mov: [] };
    const tapa = f.items.find(q => enRiel(q) && q.f === fila && q.x <= x && x < q.x + modOf(q));
    if (!tapa) { let a = x, b = x; while (a > 0 && libre(f, fila, a - 1, 1)) a--; while (b + 1 < f.mpf && libre(f, fila, b + 1, 1)) b++;
      if (b - a + 1 >= mod) return { f: fila, x: Math.min(x, b - mod + 1), mov: [] }; }
    const x0 = tapa ? tapa.x : x, mov = correr(f, fila, x0, mod);
    return mov ? { f: fila, x: x0, mov } : null;
  }
  const uid = () => Math.random().toString(36).slice(2, 9);
  const medidas = f => ({ ancho: f.ancho || String(Math.round(f.mpf * M + 90)), alto: f.alto || String(Math.round(f.filas * PASO * .96 + 80)), prof: f.prof || "110" });
  const usados = f => f.items.filter(o => enRiel(o) && o.k !== "reserva").reduce((a, o) => a + modOf(o), 0);

  /* Geometría y terminales */
  function G(f) {
    TOP = f.items.some(o => o.z === "a") ? TOP0 : 22;
    const nC = f.items.filter(o => o.z === "c").length, cajaW = f.mpf * M + 2 * MX, W = Math.max(cajaW, nC * LW + 2 * MX, 220), OX = (W - cajaW) / 2, cajaH = f.filas * PASO + 2 * MY, LY = TOP + cajaH + GAP + GAPX;
    return { nC, cajaW, W, OX, cajaH, LY, Hh: nC ? LY + LH + 14 : TOP + cajaH + 10 };
  }
  function pos(o, g, f) {
    if (o.z === "c") { const i = f.items.filter(q => q.z === "c").indexOf(o); return { x: (g.W - g.nC * LW) / 2 + i * LW, y: g.LY }; }
    if (o.z === "a") return { x: g.W / 2 - 35, y: 4 };
    return { x: g.OX + MX + o.x * M, y: TOP + MY + o.f * PASO + PASO / 2 - H / 2 };
  }
  /* Bornes de los elementos de conexión, relativos al dispositivo. g: grupo de bornes unidos entre sí (una barra, un par de la bornera). */
  function juncBornes(o) {
    const n = modOf(o), w = n * M, r = [];
    if (o.k === "bornera") { for (let i = 0; i < n * 2; i++) { const x = w * (i + .5) / (n * 2); r.push({ s: `tX${i}`, tipo: "X", lado: "t", x, y: 22, g: i }); r.push({ s: `bX${i}`, tipo: "X", lado: "b", x, y: 66, g: i }); } return r; }
    if (o.k === "distrib") { const paso = (w - 8) / DIST_N; for (let i = 0; i < DIST_N; i++) { const x = 4 + paso * (i + .5); r.push({ s: `tL1${i}`, tipo: "L1", lado: "t", x, y: 30, g: "L" }); r.push({ s: `bN${i}`, tipo: "N", lado: "b", x, y: 62, g: "N" }); } return r; }
    if (o.k === "bornT") { BORNT_POS.forEach(([x, y], i) => r.push({ s: `${i < 2 ? "t" : "b"}PE${i}`, tipo: "PE", lado: i < 2 ? "t" : "b", x, y, g: 0 })); return r; }
    const tp = o.k === "barraN" ? "N" : "PE";
    for (let i = 0; i < n; i++) { const x = (i + .5) * M; r.push({ s: `t${tp}${i}`, tipo: tp, lado: "t", x, y: 39, g: 0 }); r.push({ s: `b${tp}${i}`, tipo: tp, lado: "b", x, y: 49, g: 0 }); }
    return r;
  }
  /* ---------- Conductores: fases, neutro y tierra (AEA 90364, esquema TT) ---------- */
  const POLOS_T = { 1: ["L1"], "1N": ["L1", "N"], 2: ["L1", "N"], 3: ["L1", "L2", "L3"], 4: ["L1", "L2", "L3", "N"] };
  const COLOR_AUTO = { L1: "marron", L2: "negro", L3: "rojo", N: "celeste", PE: "verdeamarillo", X: "gris" };
  const COLORES = { marron: ["Marrón", "#7a4a21"], negro: ["Negro", "#1c1c1c"], rojo: ["Rojo", "#c9302c"], celeste: ["Celeste", "#5bb8e8"], verdeamarillo: ["Verde-amarillo", "bi"], blanco: ["Blanco", "#f2f2f2"], gris: ["Gris", "#8d8f88"], azul: ["Azul", "#2b4fb3"] };
  const PUNTO = { L1: "#7a4a21", L2: "#1c1c1c", L3: "#c9302c", N: "#5bb8e8", PE: "#2f8a4c", X: "#f9a01b" };
  const tipoDe = id => { const m = /:[tb](L1|L2|L3|N|PE|X)/.exec(id || ""); return m ? m[1] : null; };
  function polosDe(o) {
    switch (o.k) {
      case "termo": case "difer": case "general": case "dps": case "fusible": case "contactor": return POLOS_T[o.p.polos] || ["L1"];
      case "guardamotor": case "detfase": case "testigo": return ["L1", "L2", "L3"];
      case "medidor1": return ["L1", "N"];
      case "medidor3": case "monitor": return ["L1", "L2", "L3", "N"];
      case "amperimetro": case "rele": case "temporizador": case "horario": case "relewifi": return ["L1"];
      case "voltimetro": case "piloto": case "fuente": case "testigom": case "testigod": return ["L1", "N"];
      case "acometida": return o.p.tipo === "tri" ? ["L1", "L2", "L3", "N", "PE"] : ["L1", "N", "PE"];
      default: return CLS[o.k] === "load" ? (LOAD[o.k].tri ? ["L1", "L2", "L3", "PE"] : ["L1", "N", "PE"]) : [];
    }
  }
  function terminales(o, g, f) {
    const p = pos(o, g, f), c = CLS[o.k], r = [], T = (lado, tipo, x, y, id) => ({ id: id || `${o.id}:${lado}${tipo}`, x, y, tipo, lado });
    if (c === "src") { const pl = polosDe(o); return pl.map((tp, i) => T("b", tp, p.x + 5 + i * (60 / (pl.length - 1)), TOP - 8)); }
    if (c === "load") { const pl = polosDe(o); return pl.map((tp, i) => T("t", tp, p.x + 6 + i * (34 / (pl.length - 1)), p.y - 8)); }
    const w = enRiel(o) ? modOf(o) * M : 0, top = p.y + 10, bot = p.y + H - 10;
    if (c === "prot" || c === "sw" || c === "med") { const pl = polosDe(o); pl.forEach((tp, i) => { const x = p.x + w * (i + .5) / pl.length; r.push(T("t", tp, x, top)); r.push(T("b", tp, x, bot)); }); return r; }
    if (c === "tap" || c === "carga") { const pl = polosDe(o), abre = c === "tap" && pl.length >= 2 && w / pl.length < 12 && ABIERTOS.has(o.id);
      pl.forEach((tp, i) => r.push(T("t", tp, abre ? p.x + w / 2 + (i - (pl.length - 1) / 2) * 17 : p.x + w * (i + .5) / pl.length, abre ? top - 14 : top))); return r; }
    if (c === "junc") { juncBornes(o).forEach(b => r.push(T(b.lado, b.tipo, p.x + b.x, p.y + b.y, `${o.id}:${b.s}`))); return r; }
    return r;
  }

  /* ---------- Circuitos: cada protección de rama (térmica, fusible, guardamotor) arma un circuito con su color y número ---------- */
  const CABEZA = new Set(["termo", "fusible", "guardamotor"]);
  const RAMA = new Set(["contactor", "rele", "temporizador", "horario", "relewifi", "dps", "voltimetro", "piloto", "monitor", "detfase", "testigo", "testigom", "testigod", "fuente"]);
  const CIRC_COL = ["#2b6cd8", "#2f9e57", "#d6336c", "#7c3aed", "#0e9aa7", "#b45309", "#65a30d", "#475569", "#db2777", "#0891b2", "#9333ea", "#a16207"];
  function circuitos(f) {
    const porId = new Map(f.items.map(o => [o.id, o])), vec = new Map(), memo = new Map();
    f.cables.forEach(c => { (vec.get(c.a) || vec.set(c.a, []).get(c.a)).push(c.b); (vec.get(c.b) || vec.set(c.b, []).get(c.b)).push(c.a); });
    /* sube desde un borne de entrada hasta la protección que lo alimenta (pasa por borneras, contactores y relés) */
    const subir = (term, vis) => {
      if (vis.has(term)) return null; vis.add(term);
      for (const otro of vec.get(term) || []) {
        const id = otro.split(":")[0], suf = otro.split(":")[1] || "", o = porId.get(id); if (!o) continue;
        const lado = suf[0], tp = tipoDe(otro);
        if (o.k === "bornera") { const r = subir(`${id}:${lado === "t" ? "b" : "t"}${suf.slice(1)}`, vis); if (r) return r; continue; }
        if (lado !== "b") continue;
        if (CABEZA.has(o.k)) return o.id;
        if (CLS[o.k] === "sw") { const r = subir(`${id}:t${tp}`, vis); if (r) return r; }
      }
      return null;
    };
    const circ = o => {
      if (!o || CLS[o.k] === "junc" || CLS[o.k] === "src") return null;
      if (memo.has(o.id)) return memo.get(o.id);
      memo.set(o.id, null); let r = null;
      if (CABEZA.has(o.k)) r = o.id;
      else if (CLS[o.k] === "load" || RAMA.has(o.k)) { const fase = polosDe(o).find(x => x !== "N" && x !== "PE"); r = fase ? subir(`${o.id}:t${fase}`, new Set()) : null; if (!r && RAMA.has(o.k)) r = o.id; }
      memo.set(o.id, r); return r;
    };
    const de = new Map();
    f.cables.forEach(c => {
      const ends = [c.a, c.b].map(x => ({ o: porId.get(x.split(":")[0]), lado: (x.split(":")[1] || "")[0] }));
      let k = null;
      for (const e of ends) if (!k && e.o && e.lado === "t" && CLS[e.o.k] !== "junc") k = circ(e.o);
      for (const e of ends) if (!k && e.o && e.lado === "b" && (CABEZA.has(e.o.k) || RAMA.has(e.o.k))) k = circ(e.o);
      if (k) de.set(c.id, k);
    });
    /* numerados por posición en el tablero: fila y módulo */
    const ids = [...new Set([...de.values(), ...f.items.filter(o => CABEZA.has(o.k)).map(o => o.id)])].map(id => porId.get(id)).filter(Boolean)
      .sort((a, b) => (enRiel(a) ? 0 : 1) - (enRiel(b) ? 0 : 1) || (a.f || 0) - (b.f || 0) || (a.x || 0) - (b.x || 0));
    const info = new Map(ids.map((o, i) => [o.id, { n: i + 1, col: CIRC_COL[i % CIRC_COL.length], o }]));
    return { de, info, lista: ids.map(o => info.get(o.id)) };
  }

  /* ---------- Recorrido de los cables: cada circuito tiene su propio carril (altura) en cada pasillo entre filas ---------- */
  const ORD_T = { L1: 0, L2: 1, L3: 2, N: 3, PE: 4, X: 5 };
  function pasillos(f, g) {
    const dy = r => TOP + MY + r * PASO + PASO / 2 - H / 2, B = [];
    for (let k = 0; k <= f.filas; k++) {
      if (k === 0) B.push([TOP + 12, dy(0) - 5]);
      else if (k < f.filas) B.push([dy(k - 1) + H + 14, dy(k) - 5]);
      else B.push([dy(f.filas - 1) + H + 14, g.nC ? g.LY - 14 : TOP + g.cajaH + 40]);
    }
    return B;
  }
  function rutas(f, g, TM, C) {
    const B = pasillos(f, g), filaDe = tt => tt.y < TOP ? "a" : tt.y > TOP + g.cajaH ? "c" : Math.max(0, Math.min(f.filas - 1, Math.floor((tt.y - TOP - MY) / PASO)));
    const arriba = tt => { const r = filaDe(tt); return r === "a" ? 0 : r === "c" ? f.filas : r; }, abajo = tt => { const r = filaDe(tt); return r === "a" ? 0 : r === "c" ? f.filas : r + 1; };
    const planes = [], uso = B.map(() => []);
    f.cables.forEach((c, ci) => {
      const a = TM.get(c.a), b = TM.get(c.b); if (!a || !b) return;
      const T = (a.tipo === "X" ? b.tipo : a.tipo) || "L1", dA = a.lado === "t" ? -1 : 1, dB = b.lado === "t" ? -1 : 1, key = C.de.get(c.id), cn = key ? C.info.get(key) : null;
      let bs, arma;
      if (dA === dB) { const k = dA === -1 ? arriba(a.y <= b.y ? a : b) : abajo(a.y >= b.y ? a : b); bs = [k]; arma = ys => [[a.x, a.y], [a.x, ys[0]], [b.x, ys[0]], [b.x, b.y]]; }
      else {
        const s0 = dA === 1 ? a : b, e = dA === 1 ? b : a;
        if (e.y - s0.y >= 40) { if (Math.abs(s0.x - e.x) < .5) { bs = []; arma = () => [[s0.x, s0.y], [e.x, e.y]]; } else { bs = [arriba(e)]; arma = ys => [[s0.x, s0.y], [s0.x, ys[0]], [e.x, ys[0]], [e.x, e.y]]; } }
        else { const xs = Math.abs(s0.x - e.x) > 8 ? (s0.x + e.x) / 2 : Math.max(s0.x, e.x) + 16; bs = [abajo(s0), arriba(e)]; arma = ys => [[s0.x, s0.y], [s0.x, ys[0]], [xs, ys[0]], [xs, ys[1]], [e.x, ys[1]], [e.x, e.y]]; }
      }
      const pl = { c, T, cn, arma, ys: [], xm: (a.x + b.x) / 2 }; planes.push(pl);
      bs.forEach((k, j) => uso[k].push({ pl, j, n: cn ? cn.n : 0, o: ORD_T[T] || 0 }));
    });
    /* en cada pasillo: los de un mismo circuito van juntos (fase y neutro pegados) y entre circuitos queda un espacio */
    const S1 = 3.4, S2 = 2.8, largo = [];
    uso.forEach((l, k) => {
      l.sort((p, q) => p.n - q.n || p.o - q.o || p.pl.xm - q.pl.xm);
      const ofs = []; let y = 0; l.forEach((u, i) => { if (i) y += S1 + (u.n !== l[i - 1].n ? S2 : 0); ofs.push(y); });
      largo[k] = y;
      const [lo, hi] = B[k], L = hi - lo, esc = y > L ? L / y : 1, y0 = lo + Math.max(0, (L - y) / 2);
      l.forEach((u, i) => { u.pl.ys[u.j] = y0 + ofs[i] * esc; if (u.n && (!i || l[i - 1].n !== u.n)) (u.pl.tagY = u.pl.tagY || []).push(u.pl.ys[u.j]); });
    });
    planes.forEach(pl => { pl.pts = pl.arma(pl.ys); });
    return { planes, falta: g.nC ? Math.max(0, largo[f.filas] + 6 - (B[f.filas][1] - B[f.filas][0])) : 0 };
  }
  /* Texto en renglones que entran en el ancho; las palabras muy largas se cortan con guion */
  function envolver(txt, maxC, maxL) {
    const ls = []; let cur = "";
    String(txt || "").trim().split(/\s+/).filter(Boolean).forEach(p => {
      while (p.length > maxC) { if (cur) { ls.push(cur); cur = ""; } ls.push(p.slice(0, maxC - 1) + "-"); p = p.slice(maxC - 1); }
      if (!cur) cur = p; else if ((cur + " " + p).length <= maxC) cur += " " + p; else { ls.push(cur); cur = p; }
    });
    if (cur) ls.push(cur);
    if (ls.length > maxL) { const r = ls.slice(0, maxL); r[maxL - 1] = r[maxL - 1].slice(0, Math.max(1, maxC - 1)) + "…"; return r; }
    return ls;
  }

    /* ---------- Simulación ---------- */
  const mk = () => ({ on: false, t: 0, red: true, cerrado: {}, disparo: {}, heat: {}, falla: {}, extra: {}, fuga: {}, kwh: {}, log: [], flash: null });
  const nominal = o => { const p = o.p; if (o.k === "guardamotor") { const r = String(p.rango || "4-6.3").split("-"); return parseFloat(r[r.length - 1]) || 6.3; } return parseFloat(p.amp) || 16; };
  const magMult = o => (o.k === "guardamotor" ? 12 : o.k === "fusible" ? 6 : ({ B: 5, C: 10, D: 20 })[o.p.curva] || 10);
  function corrienteCarga(o, sim) {
    const d = LOAD[o.k], w = +o.p.w || d.w, f = sim.falla[o.id];
    if (sim.cerrado[o.id] === false) return 0;
    if (f === "cc") return ISC;
    const I = d.tri ? w / (Math.sqrt(3) * 380 * d.cos) : w / (220 * d.cos);
    return f === "sobre" ? I * (1 + (sim.extra[o.id] || 70) / 100) : I;
  }
  function evaluar(f, sim) {
    const items = f.items, adj = new Map();
    const add = (a, b) => { (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); };
    f.cables.forEach(c => add(c.a, c.b));
    const conduce = o => { const c = CLS[o.k]; if (c === "prot") return sim.cerrado[o.id] !== false && !sim.disparo[o.id]; if (c === "sw") return sim.cerrado[o.id] !== false; return true; };
    items.forEach(o => {
      const c = CLS[o.k];
      if ((c === "prot" || c === "sw" || c === "med") && conduce(o)) polosDe(o).forEach(tp => add(`${o.id}:t${tp}`, `${o.id}:b${tp}`));
      if (c === "junc") { const pri = {}; juncBornes(o).forEach(b => { const id = `${o.id}:${b.s}`; if (pri[b.g] == null) pri[b.g] = id; else add(id, pri[b.g]); }); }
    });
    const src = items.find(o => CLS[o.k] === "src"), V = 220, runs = {};
    if (src && sim.red) polosDe(src).forEach(tp => {
      const s0 = `${src.id}:b${tp}`, vis = new Set([s0]), parent = new Map(), depth = new Map([[s0, 0]]), order = [s0];
      for (let i = 0; i < order.length; i++) { const n = order[i]; (adj.get(n) || []).forEach(m => { if (!vis.has(m)) { vis.add(m); parent.set(m, n); depth.set(m, depth.get(n) + 1); order.push(m); } }); }
      runs[tp] = { vis, parent, depth, order, acc: new Map(), accL: new Map(), own: new Map(), leak: new Map() };
    });
    const has = (tp, id) => !!(runs[tp] && runs[tp].vis.has(id));
    /* cables mal conectados: fase con neutro, fase con fase o fase con tierra */
    const cortos = [];
    Object.keys(runs).forEach(T => { if (T === "PE") return; runs[T].order.forEach(id => { const U = tipoDe(id); if (!U || U === "X" || U === T) return; if (U === "PE") { runs[T].leak.set(id, 5); cortos.push({ k: "tierra", id, T }); } else { runs[T].own.set(id, ISC); cortos.push({ k: U === "N" ? "fn" : "ff", id, T, U }); } }); });
    /* cargas: necesitan fase y neutro (o las tres fases) para funcionar */
    const estados = {};
    items.filter(o => CLS[o.k] === "load").forEach(o => {
      const d = LOAD[o.k], ph = d.tri ? ["L1", "L2", "L3"] : ["L1"];
      const okF = ph.every(tp => has(tp, `${o.id}:t${tp}`)), okN = d.tri || has("N", `${o.id}:tN`), enc = sim.cerrado[o.id] !== false, okT = has("PE", `${o.id}:tPE`);
      const I = okF && okN && enc ? corrienteCarga(o, sim) : 0;
      estados[o.id] = { okF, okN, okT, I };
      if (I > 0) {
        ph.forEach(tp => runs[tp].own.set(`${o.id}:t${tp}`, (runs[tp].own.get(`${o.id}:t${tp}`) || 0) + I));
        if (!d.tri) runs.N.own.set(`${o.id}:tN`, (runs.N.own.get(`${o.id}:tN`) || 0) + I);
        if (sim.falla[o.id] === "fuga" && okT) ph.forEach(tp => runs[tp].leak.set(`${o.id}:t${tp}`, (sim.fuga[o.id] || 100) / 1000));
      }
    });
    items.filter(o => o.k === "piloto" || o.k === "fuente").forEach(o => { if (has("L1", `${o.id}:tL1`) && has("N", `${o.id}:tN`)) { const I = o.k === "fuente" ? .4 : .02; runs.L1.own.set(`${o.id}:tL1`, I); runs.N.own.set(`${o.id}:tN`, I); } });
    Object.keys(runs).forEach(T => { const Rn = runs[T]; for (let i = Rn.order.length - 1; i >= 0; i--) { const n = Rn.order[i]; Rn.acc.set(n, (Rn.acc.get(n) || 0) + (Rn.own.get(n) || 0)); Rn.accL.set(n, (Rn.accL.get(n) || 0) + (Rn.leak.get(n) || 0)); const p = Rn.parent.get(n); if (p) { Rn.acc.set(p, (Rn.acc.get(p) || 0) + Rn.acc.get(n)); Rn.accL.set(p, (Rn.accL.get(p) || 0) + Rn.accL.get(n)); } } });
    const dev = new Map();
    items.forEach(o => {
      const c = CLS[o.k];
      if (c === "prot" || c === "sw" || c === "med") {
        const pl = polosDe(o), fases = pl.filter(t => t !== "N"); let vivo = false, I = 0, L = 0, prof = 0; const Iph = [];
        fases.forEach(tp => { const Rn = runs[tp], t = `${o.id}:t${tp}`, b = `${o.id}:b${tp}`; if (Rn && Rn.vis.has(t)) { vivo = true; prof = Math.max(prof, Rn.depth.get(t) || 0); } if (Rn && Rn.vis.has(b)) { const i = Rn.acc.get(b) || 0; I = Math.max(I, i); Iph.push(i); L = Math.max(L, Rn.accL.get(b) || 0); } });
        dev.set(o.id, { vivo, I, L, prof, P: Iph.reduce((a, x) => a + x, 0) * V });
      } else if (c === "tap" || c === "carga") dev.set(o.id, { vivo: polosDe(o).every(tp => has(tp, `${o.id}:t${tp}`)), I: 0 });
      else if (c === "load") { const e = estados[o.id]; dev.set(o.id, { vivo: e.okF && e.okN && sim.cerrado[o.id] !== false, I: e.I }); }
    });
    const cable = new Map();
    f.cables.forEach(c => { const T = tipoDe(c.a) === "X" ? tipoDe(c.b) : tipoDe(c.a), Rn = runs[T]; let vivo = false, I = 0; if (Rn && Rn.vis.has(c.a) && Rn.vis.has(c.b)) { vivo = true; if (Rn.parent.get(c.b) === c.a) I = Rn.acc.get(c.b) || 0; else if (Rn.parent.get(c.a) === c.b) I = Rn.acc.get(c.a) || 0; } cable.set(c.id, { vivo, I }); });
    const vis = new Set(); Object.keys(runs).forEach(T => runs[T].vis.forEach(x => vis.add(x)));
    return { vis, dev, cable, V, src, estados, cortos, runs };
  }
  function avisos(f, sim, R) {
    const a = [];
    if (!R.src) a.push("Falta la acometida (bajada de línea)."); else if (!f.cables.length) a.push("No hay cables conectados."); else if (!sim.red) a.push("No hay red.");
    if (R.src && sim.red && f.cables.length) {
      R.cortos.forEach(c => a.push(c.k === "fn" ? "Un cable une una fase con el neutro: cortocircuito." : c.k === "ff" ? "Un cable une dos fases: cortocircuito." : "Un cable une una fase con la tierra: fuga a tierra."));
      f.items.filter(o => CLS[o.k] === "load").forEach(o => {
        const d = LOAD[o.k], e = R.estados[o.id];
        if (!e.okF) a.push(`${d.n}: no le llega ${d.tri ? "alguna fase" : "la fase"}.`);
        else if (!e.okN) a.push(`${d.n}: falta el neutro, el circuito no cierra y no funciona.`);
        else if (!e.okT) a.push(`${d.n}: sin puesta a tierra, hay riesgo de contacto y el diferencial no puede actuar.`);
        if (d.tri && !f.items.some(q => CLS[q.k] === "prot" && polN(q.p) >= 3)) a.push(`${d.n}: un motor trifásico necesita protección de 3 o 4 polos.`);
      });
      if (!f.items.some(q => q.k === "difer")) a.push("Falta el interruptor diferencial.");
    }
    return a;
  }

  /* ---------- Rótulo con sugerencias: se escribe libre o se elige de la lista, que se filtra por aproximación ---------- */
  const ROTULOS = ["Tomas", "Iluminación interior", "Iluminación exterior", "Aire acondicionado", "Garage", "Cocina", "Living", "Tomas exteriores"];
  const sinTildes = s => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const escM = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  /* letras en orden dentro de una palabra que empieza igual (para errores de tipeo como "ilumn") */
  const enOrden = (t, s) => { let j = 0; for (const ch of s) if (ch === t[j]) j++; return j === t.length; };
  /* cada palabra escrita tiene que ser el comienzo de una palabra de la opción, estar dentro de ella o tener sus letras en orden */
  function filtrarRotulos(q, lista) {
    const qs = sinTildes(q).split(/\s+/).filter(Boolean);
    if (!qs.length) return lista.slice();
    return lista.map((op, i) => {
      const n = sinTildes(op), ws = n.split(/[\s\-/.,()]+/); let p = 0;
      for (const t of qs) { if (ws.some(w => w.startsWith(t))) p += 3; else if (n.includes(t)) p += 2; else if (t.length >= 4 && ws.some(w => w[0] === t[0] && enOrden(t, w))) p += 1; else return null; }
      if (n === qs.join(" ")) p += 5;
      return { op, p, i };
    }).filter(Boolean).sort((a, b) => b.p - a.p || a.i - b.i).map(x => x.op);
  }
  const marcar = (op, q) => { const qs = sinTildes(q).split(/\s+/).filter(Boolean); if (!qs.length) return escM(op); const n = sinTildes(op);
    let out = "", i = 0; while (i < op.length) { const t = qs.find(x => n.startsWith(x, i) && (i === 0 || /[\s\-/.,()]/.test(n[i - 1]))); if (t) { out += "<b>" + escM(op.slice(i, i + t.length)) + "</b>"; i += t.length; } else { out += escM(op[i]); i++; } } return out; };
  /* buscarRotulo(input, { extra: [rótulos ya usados], alElegir: valor => ... }): agrega la lista desplegable debajo del campo */
  function buscarRotulo(input, opc) {
    opc = opc || {};
    if (!input || input._rotulo) return input && input._rotulo;
    if (!document.getElementById("fr-css")) { const st = document.createElement("style"); st.id = "fr-css"; st.textContent = CSS; document.head.appendChild(st); }
    const base = () => { const l = (opc.lista || ROTULOS).slice(); (opc.extra || []).forEach(x => { x = String(x || "").trim(); if (x && !l.some(y => sinTildes(y) === sinTildes(x))) l.push(x); }); return l; };
    const caja = document.createElement("div"); caja.className = "fr-sug"; caja.setAttribute("role", "listbox"); caja.hidden = true; caja.id = (input.id || "fr-rot") + "-sug";
    input.setAttribute("role", "combobox"); input.setAttribute("aria-autocomplete", "list"); input.setAttribute("aria-expanded", "false"); input.setAttribute("aria-controls", caja.id); input.setAttribute("autocomplete", "off");
    const cont = input.parentNode; if (getComputedStyle(cont).position === "static") cont.style.position = "relative";
    input.after(caja);
    let act = -1, l = [];
    const cerrar = () => { caja.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); act = -1; };
    const mostrar = () => { l = filtrarRotulos(input.value, base()); act = -1; if (!l.length) return cerrar(); caja.innerHTML = l.map((x, i) => `<div role="option" id="${caja.id}-${i}" data-i="${i}">${marcar(x, input.value)}</div>`).join(""); caja.hidden = false; input.setAttribute("aria-expanded", "true"); };
    const elegir = i => { const v = l[i]; if (v == null) return; input.value = v; cerrar(); if (opc.alElegir) opc.alElegir(v); };
    const resaltar = () => { [...caja.children].forEach((d, i) => d.classList.toggle("on", i === act)); if (act >= 0) { input.setAttribute("aria-activedescendant", caja.id + "-" + act); caja.children[act].scrollIntoView({ block: "nearest" }); } else input.removeAttribute("aria-activedescendant"); };
    input.addEventListener("input", mostrar); input.addEventListener("focus", mostrar);
    input.addEventListener("keydown", e => {
      if (caja.hidden) { if (e.key === "ArrowDown") { e.preventDefault(); mostrar(); } return; }
      if (e.key === "ArrowDown") { e.preventDefault(); act = Math.min(l.length - 1, act + 1); resaltar(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); act = Math.max(-1, act - 1); resaltar(); }
      else if (e.key === "Enter") { if (act >= 0) { e.preventDefault(); elegir(act); } else cerrar(); }
      else if (e.key === "Escape" || e.key === "Tab") cerrar();
    });
    /* pointerdown no saca el foco del campo; el click elige (así se puede desplazar la lista con el dedo) */
    caja.addEventListener("pointerdown", e => e.preventDefault());
    caja.addEventListener("click", e => { const d = e.target.closest("[data-i]"); if (d) elegir(+d.dataset.i); });
    input.addEventListener("blur", () => setTimeout(cerrar, 150));
    return (input._rotulo = { cerrar, mostrar });
  }

    /* ---------- Interfaz ---------- */
  const CSS = `.fr{display:grid;grid-template-columns:210px minmax(0,1fr);gap:16px;align-items:start}
  .fr-pal{background:#f7f7f3;border:1px solid #c9cbc4;border-radius:20px;padding:12px;max-height:calc(100vh - 220px);overflow:auto;position:sticky;top:12px}
  .fr-sub{margin:8px 4px 4px;font-size:.66rem;color:#8a8c84;font-weight:800;text-transform:uppercase;letter-spacing:.04em}.fr-pal h4{margin:10px 4px 6px;font-size:.74rem;color:#55574f;font-weight:800}.fr-pal h4:first-child{margin-top:2px}
  .fr-tiles{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  .fr-tile{background:#fff;border:1px solid #dcded6;border-radius:12px;padding:5px 3px 4px;text-align:center;cursor:grab;display:flex;flex-direction:column;align-items:center;gap:2px;font:inherit;color:#1f201d}
  .fr-tile:hover{border-color:#f9a01b;box-shadow:0 0 0 2px rgba(249,160,27,.35)}
  .fr-tile svg{width:100%;height:46px}.fr-tile span{font-size:.66rem;font-weight:700;line-height:1.1}
  .fr-cab{display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-bottom:8px}
  .fr-cab label{margin:0 0 3px .2em;font-size:.76rem}
  .fr-cab input,.fr-cab select{width:auto;min-width:0;padding:.4em .7em;font-size:.9rem}.fr-cab input{width:74px}.fr-cab input[type=range]{width:110px;padding:0;box-shadow:none;background:none}
  .fr-modo{display:inline-flex;background:#d9dbd3;border-radius:99px;padding:3px}
  .fr-modo button{border:0;background:none;padding:.35em 1em;border-radius:99px;font-weight:800;color:#55574f;font-size:.88rem}.fr-modo button.on{background:#232323;color:#fff}.fr-modo button.on.sim{background:#c23b2c}
  .fr-info{font-size:.84rem;color:#55574f;margin:0 0 6px}
  .fr-lienzo{background:#e3e4df;border-radius:20px;padding:10px;border:1px solid #c9cbc4;overflow:auto}
  .fr-lienzo svg{display:block;margin:0 auto;height:auto;touch-action:none;user-select:none}
  .fr-dev{cursor:grab}.fr-dev.sel>rect:first-child{stroke:#f9a01b;stroke-width:1.6}.fr-sim .fr-dev,.fr-sim .fr-carga{cursor:pointer}
  .fr-term{cursor:crosshair}.fr-term circle{transition:r .1s}.fr-term:hover circle{r:4.6}
  .fr-cable{fill:none;stroke:#3b3b3b;stroke-width:2.2;stroke-linecap:round}.fr-cable.sel{stroke:#f9a01b;stroke-width:3}
  .fr-flujo{fill:none;stroke:#fff;stroke-opacity:.9;stroke-width:1;stroke-linecap:round;stroke-dasharray:5 6;animation:fr-flow .55s linear infinite}
  .fr-flujo.alto{stroke:#ffd54f;stroke-width:1.4;animation-duration:.3s}.fr-flujo.cc{stroke:#ff3b30;stroke-width:2.2;stroke-opacity:1;animation-duration:.12s}
  @keyframes fr-flow{to{stroke-dashoffset:-11}}
  .fr-giro{animation:fr-spin .5s linear infinite}@keyframes fr-spin{to{transform:rotate(360deg)}}
  .fr-chispa{animation:fr-chispa .18s steps(2) infinite}@keyframes fr-chispa{50%{opacity:.25}}
  .fr-alarma{animation:fr-alarma .5s ease-in-out infinite alternate}@keyframes fr-alarma{to{opacity:.3}}
  .fr-aire{animation:fr-alarma .8s ease-in-out infinite alternate}
  .fr-prop,.fr-simp,.fr-lista{background:#f7f7f3;border:1px solid #c9cbc4;border-radius:20px;padding:14px;margin-top:12px}
  .fr-prop .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}
  .fr-lista table{width:100%;border-collapse:collapse;font-size:.9rem}.fr-lista td{padding:6px 8px;border-bottom:1px solid #e3e4de}.fr-lista td:last-child{text-align:right;font-weight:800;width:60px}
  .fr-alerta{background:#f8e0dc;border-left:5px solid #c23b2c;border-radius:12px;padding:10px 12px;font-weight:700;margin-bottom:8px;animation:fr-alarma .6s ease-in-out infinite alternate}
  .fr-log{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:4px;font-size:.88rem;max-height:200px;overflow:auto}.fr-log li{background:#fff;border-radius:10px;padding:5px 10px}
  .fr-log li b{font-variant-numeric:tabular-nums;color:#55574f;margin-right:6px}
  @media print{.fr-pal,.fr-cab,.fr-prop,.fr-simp{display:none}.fr{display:block}.fr-lienzo,.fr-lista{border:0;background:#fff}}
  .fr2{display:grid;grid-template-columns:50px minmax(0,1fr) 300px;gap:10px;height:100%;min-height:0}
  .fr-ttip{position:fixed;z-index:9999;pointer-events:none;background:#232323;color:#fff;padding:7px 11px;border-radius:12px;font:600 12px/1.35 Archivo,Arial,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35);max-width:260px;border-left:4px solid #f9a01b}.fr-ttip[hidden]{display:none}
  .fr-rail{display:flex;flex-direction:column;gap:3px;padding:6px 5px;background:#f7f7f3;border:1px solid #c9cbc4;border-radius:18px;align-self:start;max-height:100%;overflow:visible}
  .fr-rail button{position:relative;width:36px;height:36px;border:0;border-radius:12px;background:none;color:#3a3b36;display:grid;place-items:center;padding:0;cursor:pointer}
  .fr-rail button:hover{background:#ececE6}.fr-rail button.on{background:#232323;color:#fff}.fr-rail button.on.sim{background:#c23b2c}
  .fr-rail button:disabled{opacity:.3;cursor:default}.fr-rail button:disabled:hover{background:none}
  .fr-rail hr{border:0;border-top:1px solid #d6d8d0;margin:2px 4px;width:26px}
  .fr-rail svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
  .fr-rail [data-tip]:hover::after,.fr-rail [data-tip]:focus-visible::after{left:calc(100% + 10px);top:50%;transform:translateY(-50%)}
  .fr-mid{display:flex;flex-direction:column;min-height:0;min-width:0}
  .fr2 .fr-lienzo{flex:1;min-height:0;padding:8px}
  .fr-estado{font-size:.8rem;color:#55574f;margin:6px 4px 0}
  .fr-lado{display:flex;flex-direction:column;min-height:0;background:#f7f7f3;border:1px solid #c9cbc4;border-radius:18px;overflow:hidden}
  .fr-tabs{display:flex;gap:2px;padding:6px;border-bottom:1px solid #dcded6}
  .fr-tabs button{flex:1;border:0;background:none;padding:.45em .1em;border-radius:10px;font-weight:700;font-size:.76rem;color:#55574f;cursor:pointer}
  .fr-tabs button:hover{background:#ececE6}.fr-tabs button.on{background:#232323;color:#fff}
  .fr-panes{flex:1;min-height:0;overflow:auto;padding:10px}
  .fr-lado .fr-panes>div{display:none}
  .fr-lado[data-t=comp] .p-comp,.fr-lado[data-t=prop] .p-prop,.fr-lado[data-t=sim] .p-sim,.fr-lado[data-t=caja] .p-caja,.fr-lado[data-t=lista] .p-lista{display:block}
  .fr-lado .fr-pal{position:static;max-height:none;overflow:visible;border:0;background:none;padding:0}
  .fr-lado .fr-tiles{grid-template-columns:repeat(3,1fr)}
  .fr-lado .fr-prop,.fr-lado .fr-simp,.fr-lado .fr-lista{border:0;background:none;padding:0;margin:0}
  .fr-lado .fr-cab{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0}.fr-lado .fr-cab>div:first-child{grid-column:1/-1}
  .fr-lado .fr-cab input,.fr-lado .fr-cab select{width:100%}
  .fr-lado .fr-prop .g{grid-template-columns:1fr 1fr}
  @media (min-width:901px) and (max-height:820px){.fr-rail button{height:31px}.fr-rail hr{margin:1px 4px}}
  @media print{.fr-rail,.fr-lado{display:none}.fr2{display:block;height:auto}}
  @media (max-width:900px){.fr2{grid-template-columns:1fr;height:auto}.fr-rail{flex-direction:row;flex-wrap:wrap;align-self:stretch}.fr-rail hr{width:1px;height:28px;border-top:0;border-left:1px solid #d6d8d0;margin:5px 3px}.fr2 .fr-lienzo{min-height:60vh}.fr-lado{max-height:70vh}}
  @media (max-width:900px){.fr{grid-template-columns:1fr}.fr-pal{position:static;max-height:none}}
  .fr-tile small{font-size:.6rem;color:#7a7c74;font-weight:700;line-height:1}
  .fr-mas{cursor:pointer}.fr-mas:hover circle:nth-child(2),.fr-mas:focus circle:nth-child(2){fill:#f9a01b}
  .fr-lista th{text-align:left;font-size:.72rem;color:#55574f;padding:4px 8px;border-bottom:2px solid #232323}
  .fr-lista td:nth-child(n+2),.fr-lista th:nth-child(n+2){text-align:center;white-space:nowrap;width:auto;font-weight:700}
  .fr-lista tbody tr{cursor:pointer}.fr-lista tbody tr:hover td{background:#fff}.fr-lista tbody tr.on td{background:#fff3df}
  .fr-lista tfoot td{font-weight:800;border-bottom:0;border-top:2px solid #232323}.fr-lista small{color:#55574f}
  .fr-cn{display:inline-block;color:#fff;border-radius:6px;padding:0 .35em;font-size:.72rem;line-height:1.5}
  .fr-sug{position:absolute;left:0;right:0;top:100%;z-index:30;margin-top:3px;background:#fff;border:1px solid #232323;border-radius:12px;box-shadow:0 8px 22px rgba(0,0,0,.18);max-height:220px;overflow:auto;padding:4px}
  .fr-sug div{padding:.45em .7em;border-radius:8px;cursor:pointer;font-size:.9rem}.fr-sug div:hover,.fr-sug div.on{background:#232323;color:#fff}.fr-sug div b{color:#e07b00}.fr-sug div:hover b,.fr-sug div.on b{color:#f9a01b}
  .fr-menu{position:fixed;z-index:60;width:320px;max-width:calc(100vw - 16px);max-height:min(70vh,560px);display:flex;flex-direction:column;background:#f7f7f3;border:1px solid #232323;border-radius:18px;box-shadow:0 14px 40px rgba(0,0,0,.28);overflow:hidden}
  .fr-menu header{display:flex;align-items:center;gap:8px;padding:10px 10px 8px 14px;background:#232323;color:#fff}
  .fr-menu header b{flex:1;font-size:.86rem}.fr-menu header b span{color:#f9a01b}
  .fr-menu header button{border:0;background:none;color:#fff;width:32px;height:32px;border-radius:10px;display:grid;place-items:center;cursor:pointer}.fr-menu header button:hover{background:rgba(255,255,255,.14)}
  .fr-menu header svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
  .fr-menu .fr-mbus{margin:8px 10px 0;padding:.45em .8em;border:1px solid #c9cbc4;border-radius:10px;font:inherit;font-size:.9rem}
  .fr-menu .fr-mbody{overflow:auto;padding:4px 10px 10px}.fr-menu h4{margin:10px 2px 6px;font-size:.74rem;color:#55574f;font-weight:800}
  .fr-menu .fr-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
  .fr-menu .fr-tile.no{opacity:.4}
  @media (max-width:600px){.fr-menu{left:0!important;right:0;top:auto!important;bottom:0;width:auto;max-width:none;border-radius:18px 18px 0 0;max-height:75vh}}
  @media print{.fr-mas,.fr-menu,.fr-sug{display:none!important}}`;

  function montar(el, tb, alCambiar) {
    if (!document.getElementById("fr-css")) { const s = document.createElement("style"); s.id = "fr-css"; s.textContent = CSS; document.head.appendChild(s); }
    const f = iniciar(tb); let sel = null, selC = null, arrastre = null, sim = mk(), modo = "armar", mano = false, zt = 0, R = null, ultimaSig = "", timer = null, previa = null;
    let zoom = innerWidth < 900 ? 100 : 62; try { zoom = +localStorage.getItem("fr-zoom") || zoom; } catch (e) { }
    let multi = new Set(), marco = null, clip = null, hist = [], hpos = -1, hsig = "", ht = null, restaurando = false;
    const guardar = () => { alCambiar && alCambiar(); if (!restaurando) { clearTimeout(ht); ht = setTimeout(pushHist, 350); } };
    /* Historial (Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z): una copia de la caja, los dispositivos y los cables después de cada cambio terminado */
    const snap = () => JSON.stringify({ preset: f.preset, filas: f.filas, mpf: f.mpf, ancho: f.ancho, alto: f.alto, prof: f.prof, items: f.items, cables: f.cables });
    function pushHist() {
      clearTimeout(ht); ht = null; const sg = snap(); if (sg === hsig) return;
      hsig = sg; hist = hist.slice(0, hpos + 1); hist.push(sg); if (hist.length > 80) hist.shift(); hpos = hist.length - 1; syncHist();
    }
    function restaurar(p) {
      if (p < 0 || p >= hist.length) return;
      hpos = p; restaurando = true; Object.assign(f, JSON.parse(hist[p])); restaurando = false; hsig = hist[p];
      multi = new Set(); sel = null; selC = null; previa = null; alCambiar && alCambiar(); pintarCab(); info(); pintar(); lista(); prop(); panelSim();
    }
    const deshacer = () => { if (ht) pushHist(); restaurar(hpos - 1); };
    const rehacer = () => restaurar(hpos + 1);
    function syncHist() { const u = el.querySelector("#fr-undo"), r2 = el.querySelector("#fr-redo"); if (u) u.disabled = hpos <= 0; if (r2) r2.disabled = hpos >= hist.length - 1; }
    const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const aviso = txt => { const x = document.createElement("div"); x.className = "toast"; x.textContent = txt; document.body.appendChild(x); setTimeout(() => x.remove(), 2400); };

    el.innerHTML = `<div class="fr2"><div class="fr-rail" id="fr-rail"></div><div class="fr-mid"><div class="fr-lienzo" id="fr-lz"><svg id="fr-svg" xmlns="http://www.w3.org/2000/svg"></svg></div><p class="fr-estado" id="fr-info"></p></div><aside class="fr-lado" id="fr-lado" data-t="comp"><div class="fr-tabs" id="fr-tabs"></div><div class="fr-panes"><div class="p-comp"><div class="fr-pal" id="fr-pal"></div></div><div class="p-prop"><div class="fr-prop" id="fr-prop"></div></div><div class="p-sim"><div class="fr-simp" id="fr-simp" hidden></div></div><div class="p-caja"><div class="fr-cab" id="fr-cab"></div></div><div class="p-lista"><div class="fr-lista" id="fr-lista"></div></div></div></aside></div>`;
    const $ = id => el.querySelector("#" + id), svg = $("fr-svg");

    /* Paleta: cada ficha es una variante del catálogo (data-v = índice en VARS) */
    const ficha = (v, i) => {
      const k = v.k; let inner, w, h;
      if (K[k].z === "c") { inner = `<g transform="translate(4,0)">${icono[k]({})}</g>`; w = 46; h = 42; }
      else if (K[k].z === "a") { inner = dibujarAcom({ p: K[k].def }, {}); w = 70; h = 40; }
      else { const o = { k, p: pDe(v) }; w = modOf(o) * M; h = H; inner = `<g>${D[k](w, o.p, {})}</g>`; }
      const mods = K[k].z ? "" : `<small>${modOf({ k, p: pDe(v) })} mód.</small>`;
      return `<button type="button" class="fr-tile" draggable="${K[k].z ? "false" : "true"}" data-v="${i}" title="Agregar ${esc(v.n)}"><svg viewBox="-2 -2 ${w + 4} ${h + 4}" preserveAspectRatio="xMidYMid meet">${inner}</svg><span>${esc(v.n)}</span>${mods}</button>`;
    };
    const fichas = soloRiel => CAT.map(([id, nombre]) => { const l = VARS.map((v, i) => [v, i]).filter(([v]) => v.cat === id && (!soloRiel || !K[v.k].z)); if (!l.length) return "";
      const subs = []; l.forEach(([v, i]) => { const n = subDe(v.k); let g = subs.find(q => q.n === n); if (!g) subs.push(g = { n, l: [] }); g.l.push([v, i]); });
      return `<h4>${nombre}</h4>` + subs.map(g => (g.n && subs.length > 1 ? `<h5 class="fr-sub">${g.n}</h5>` : "") + `<div class="fr-tiles">${g.l.map(([v, i]) => ficha(v, i)).join("")}</div>`).join(""); }).join("");
    $("fr-pal").innerHTML = fichas(false);

    function pintarCab() {
      const m = medidas(f);
      $("fr-cab").innerHTML = `<div><label for="fr-pre">Caja</label><select id="fr-pre">${PRESETS.map(p => `<option value="${p[0]}"${p[0] === f.preset ? " selected" : ""}>${p[1]}</option>`).join("")}</select></div>
      <div><label for="fr-fil">Filas</label><input id="fr-fil" type="number" min="1" max="6" value="${f.filas}"></div>
      <div><label for="fr-mpf">Módulos por fila</label><input id="fr-mpf" type="number" min="4" max="36" value="${f.mpf}"></div>
      <div><label for="fr-an">Ancho (mm)</label><input id="fr-an" inputmode="numeric" value="${esc(f.ancho)}" placeholder="${m.ancho}"></div>
      <div><label for="fr-al">Alto (mm)</label><input id="fr-al" inputmode="numeric" value="${esc(f.alto)}" placeholder="${m.alto}"></div>
      <div><label for="fr-pr">Prof. (mm)</label><input id="fr-pr" inputmode="numeric" value="${esc(f.prof)}" placeholder="110"></div>`;
    }
    /* Barra de herramientas (iconos con descripción al pasar el mouse) y pestañas del panel lateral */
    const IC = {
      puntero: '<path d="m4 4 7 17 2.2-7.2L20.5 11.5z"/>', play: '<path d="M7 4.5v15l12-7.5z"/>',
      undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>', redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13"/>',
      copiar: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>', cortar: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
      pegar: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>', duplicar: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16V5a1 1 0 0 1 1-1h11M14.5 12.5v6M11.5 15.5h6"/>',
      todo: '<rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="3 3"/>', basura: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>',
      rayo: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>', cortacable: '<path d="M18.8 13.2l1.4-1.4a4 4 0 0 0-5.7-5.7l-1.4 1.4M5.2 10.8l-1.4 1.4a4 4 0 0 0 5.7 5.7l1.4-1.4M8 8 4 4M16 16l4 4"/>',
      masz: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M8 11h6M11 8v6"/>', menosz: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M8 11h6"/>', ajustar: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', mano: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V11m0-4.5a1.5 1.5 0 0 1 3 0V13m0-3.5a1.5 1.5 0 0 1 3 0V15c0 4-2.5 6-6 6h-1.5c-2 0-3.2-.8-4.3-2.3L4 14.5a1.6 1.6 0 0 1 2.6-1.8L8 14"/>'
    };
    const ico = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
    function pintarRail() {
      const b = (ac, ic, tip, cls, id) => `<button type="button" data-ac="${ac}" data-tip="${tip}" aria-label="${tip}"${id ? ` id="${id}"` : ""}${cls ? ` class="${cls}"` : ""}>${ico(ic)}</button>`;
      $("fr-rail").innerHTML = b("armar", "puntero", "Armar: mover dispositivos y unir cables (A)", modo === "armar" ? "on" : "") + b("sim", "play", "Simular: ver la corriente y provocar fallas (S)", modo === "sim" ? "on sim" : "") +
        (modo === "armar" ? "<hr>" + b("undo", "undo", "Deshacer (Ctrl+Z)", "", "fr-undo") + b("redo", "redo", "Rehacer (Ctrl+Y)", "", "fr-redo") +
          "<hr>" + b("copy", "copiar", "Copiar lo seleccionado (Ctrl+C)") + b("cut", "cortar", "Cortar (Ctrl+X)") + b("paste", "pegar", "Pegar (Ctrl+V)") + b("dup", "duplicar", "Duplicar (Ctrl+D)") +
          "<hr>" + b("selall", "todo", "Seleccionar todo (Ctrl+A)") + b("del", "basura", "Quitar lo seleccionado (Suprimir)") +
          "<hr>" + b("auto", "rayo", "Cablear solo: acometida, protecciones y cargas") + b("quitarc", "cortacable", "Quitar todos los cables") : "") +
        "<hr>" + b("zin", "masz", "Acercar (Z + clic)", zt > 0 ? "on" : "") + b("zout", "menosz", "Alejar (Shift + Z + clic)", zt < 0 ? "on" : "") + b("fit", "ajustar", "Ajustar a la pantalla") + b("mano", "mano", "Mano: arrastrá para desplazarte por el tablero (H). También: rueda apretada", mano ? "on" : "");
      syncHist();
    }
    let ptab = "comp", ultSel = "", noAuto = false;
    /* en el celular el panel queda debajo del tablero: ahí no va el catálogo (se agrega con el botón + de cada lugar libre) */
    const angosto = window.matchMedia ? matchMedia("(max-width:900px)") : { matches: false };
    function pintarTabs() {
      const t = modo === "sim" ? [["sim", "Simulación"], ["lista", "Lista"]] : (angosto.matches ? [] : [["comp", "Componentes"]]).concat([["prop", "Propiedades"], ["caja", "Caja"], ["lista", "Lista"]]);
      if (!t.some(x => x[0] === ptab)) ptab = t[0][0];
      $("fr-tabs").innerHTML = t.map(x => `<button type="button" data-ptab="${x[0]}" class="${x[0] === ptab ? "on" : ""}">${x[1]}</button>`).join(""); $("fr-lado").dataset.t = ptab;
    }
    const verTab = n => { ptab = n; pintarTabs(); };
    function zoomPor(d) { zoom = Math.max(20, Math.min(400, zoom + d)); svg.style.width = zoom + "%"; try { localStorage.setItem("fr-zoom", zoom); } catch (e) { } }
    function ajustar() {
      const lz = $("fr-lz"), vb = svg.viewBox.baseVal; if (!vb || !vb.height) return;
      const cw = lz.clientWidth - 16, ch = lz.clientHeight - 16; zoom = Math.max(20, Math.min(100, Math.floor(ch * (vb.width / vb.height) / cw * 100))); svg.style.width = zoom + "%";
      try { localStorage.setItem("fr-zoom", zoom); } catch (e) { }
    }
    /* Zoom con Ctrl + rueda (centrado en el puntero) y desplazamiento con la rueda apretada o la herramienta mano */
    function zoomEn(nz, cx, cy) {
      const lz = $("fr-lz"), r = lz.getBoundingClientRect(), px = cx - r.left, py = cy - r.top, k = Math.max(20, Math.min(400, nz)) / zoom;
      const fx = lz.scrollLeft + px, fy = lz.scrollTop + py; zoom = Math.max(20, Math.min(400, nz)); svg.style.width = zoom + "%";
      lz.scrollLeft = fx * k - px; lz.scrollTop = fy * k - py;
      try { localStorage.setItem("fr-zoom", zoom); } catch (e) { }
    }
    const lzEl = $("fr-lz");
    lzEl.addEventListener("wheel", e => { if (!e.ctrlKey) return; e.preventDefault(); zoomEn(zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), e.clientX, e.clientY); }, { passive: false });
    lzEl.addEventListener("mousedown", e => { if (e.button === 1) e.preventDefault(); });
    lzEl.addEventListener("pointerdown", e => {
      if (!(e.button === 1 || (mano && (e.button === 0 || e.pointerType === "touch")))) return;
      e.preventDefault(); e.stopPropagation();
      const x0 = e.clientX, y0 = e.clientY, sx = lzEl.scrollLeft, sy = lzEl.scrollTop; lzEl.style.cursor = "grabbing";
      const mv = q => { lzEl.scrollLeft = sx - (q.clientX - x0); lzEl.scrollTop = sy - (q.clientY - y0); };
      const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); lzEl.style.cursor = mano ? "grab" : ""; };
      window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    }, true);
    /* Herramienta lupa: Z (clic acerca, Shift + clic aleja) o Shift + Z (clic aleja, Shift + clic acerca) */
    const cursorHerr = (shift) => { lzEl.style.cursor = mano ? "grab" : zt ? ((zt > 0) !== !!shift ? "zoom-in" : "zoom-out") : ""; };
    function alternarMano() { mano = !mano; if (mano) zt = 0; cursorHerr(); pintarRail(); }
    function alternarZoom(sentido) { zt = zt === sentido ? 0 : sentido; if (zt) mano = false; cursorHerr(); pintarRail(); aviso(zt > 0 ? "Lupa: clic acerca, Shift + clic aleja (Esc o Z para salir)" : zt < 0 ? "Lupa: clic aleja, Shift + clic acerca (Esc o Shift + Z para salir)" : "Lupa desactivada"); }
    lzEl.addEventListener("pointerdown", e => {
      if (!zt || e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      const acerca = (zt > 0) !== e.shiftKey; zoomEn(zoom * (acerca ? 1.35 : 1 / 1.35), e.clientX, e.clientY);
    }, true);
    const shiftCur = e => { if (e.key === "Shift" && zt) cursorHerr(e.type === "keydown"); };
    document.addEventListener("keydown", shiftCur); document.addEventListener("keyup", shiftCur);
    function info() {
      const m = medidas(f), u = usados(f), tot = f.filas * f.mpf;
      $("fr-info").textContent = `Caja de ${tot} módulos (${f.filas} ${f.filas === 1 ? "fila" : "filas"} de ${f.mpf}) · ${m.ancho} x ${m.alto} x ${m.prof} mm · ocupados ${u} de ${tot} módulos (${tot ? Math.round(u / tot * 100) : 0} %)`;
    }

    /* Lienzo */
    function estadoVista(o) {
      const c = CLS[o.k];
      if (modo !== "sim" || !R) return {};
      const d = R.dev.get(o.id) || {}, v = { sim: 1, on: !!d.vivo };
      if (c === "prot" || c === "sw") v.e = sim.disparo[o.id] ? "trip" : sim.cerrado[o.id] === false ? "off" : "on";
      if (o.k === "voltimetro" || o.k === "testigod") v.txt = d.vivo ? "220" : "0";
      if (o.k === "amperimetro") v.txt = d.vivo ? d.I.toFixed(d.I >= 100 ? 0 : 1) : "0.0";
      if (o.k === "medidor1" || o.k === "medidor3") { v.txt = ((d.vivo ? d.P || 0 : 0) / 1000).toFixed(2); v.sub = "kW"; }
      if (c === "load") { const e = R.estados[o.id] || {}; v.f = sim.falla[o.id]; v.i = d.I; v.on = !!d.vivo && sim.cerrado[o.id] !== false; if (R.src && sim.red && sim.cerrado[o.id] !== false) v.motivo = !e.okF ? "sin fase" : !e.okN ? "sin neutro" : ""; }
      if (c === "src") v.on = sim.red;
      return v;
    }
    const tornillos = (o, g2, f2, p) => { const c = CLS[o.k]; if (!(c === "prot" || c === "sw" || c === "med" || c === "tap" || c === "carga")) return ""; const ts = terminales(o, g2, f2); if (agrupado(o) && !ABIERTOS.has(o.id) && ts.length) return tornilloSup(ts.reduce((a2, q) => a2 + q.x, 0) / ts.length - p.x, ts[0].y - p.y); return ts.map(tt => (tt.lado === "t" ? tornilloSup : tornilloInf)(tt.x - p.x, tt.y - p.y)).join(""); };
    const redondo = (pts, r) => {
      pts = pts.filter((q, k) => k === 0 || Math.hypot(q[0] - pts[k - 1][0], q[1] - pts[k - 1][1]) > .01);
      let d = `M${pts[0][0]} ${pts[0][1]}`;
      for (let i = 1; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1], l1 = Math.hypot(x1 - x0, y1 - y0), l2 = Math.hypot(x2 - x1, y2 - y1), rr = Math.min(r, l1 / 2, l2 / 2);
        d += `L${x1 + (x0 - x1) / l1 * rr} ${y1 + (y0 - y1) / l1 * rr}Q${x1} ${y1} ${x1 + (x2 - x1) / l2 * rr} ${y1 + (y2 - y1) / l2 * rr}`;
      }
      return d + `L${pts[pts.length - 1][0]} ${pts[pts.length - 1][1]}`;
    };
    /* vista previa mientras se arrastra: sale del borne hacia su lado y llega al puntero con ángulos rectos */
    const caminoLibre = (x1, y1, d, x2, y2) => {
      const st = 28, enLado = (y2 - y1) * d >= st, ym = enLado ? y1 + (y2 - y1) / 2 : y1 + d * st;
      return redondo(Math.abs(x1 - x2) < .5 && enLado ? [[x1, y1], [x2, y2]] : [[x1, y1], [x1, ym], [x2, ym], [x2, y2]], 6);
    };
    /* cable: por fuera el color del circuito (o carbón si es la alimentación general), por dentro el color del conductor */
    const cableSvg = (d, col, sel, borde) => {
      const c = COLORES[col] || COLORES.gris;
      return (sel ? `<path d="${d}" fill="none" stroke="#f9a01b" stroke-width="6.4" stroke-linejoin="round" opacity=".55"/>` : "") + `<path d="${d}" fill="none" stroke="${borde || "#1d1d1d"}" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round"/>` +
        (c[1] === "bi" ? `<path d="${d}" fill="none" stroke="#2f8a4c" stroke-width="2.1" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#f0c419" stroke-width="2.1" stroke-dasharray="4 4" stroke-linejoin="round"/>` : `<path d="${d}" fill="none" stroke="${c[1]}" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="butt"/>`);
    };
    /* etiqueta "C1" sobre el tramo horizontal más largo: se lee también impreso en blanco y negro */
    const etiquetaC = (pts, cn, ys, col) => {
      let mejor = null; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; if (Math.abs(y0 - y1) < .01 && (!ys || ys.some(y => Math.abs(y - y0) < .01)) && (!mejor || Math.abs(x1 - x0) > mejor.l)) mejor = { l: Math.abs(x1 - x0), x: (x0 + x1) / 2, y: y0 }; }
      if (!mejor || mejor.l < 14) return "";
      const tx = `C${cn.n}`, w = 3 + tx.length * 2.1;
      const cc = (COLORES[col] || COLORES.gris)[1], bi = cc === "bi", x0 = mejor.x - w / 2, y0 = mejor.y - 2.2, claro = bi || cc === "#5bb8e8" || cc === "#f2f2f2" || cc === "#8d8f88";
      const fondo = bi ? `<rect x="${x0}" y="${y0}" width="${w}" height="4.4" rx="1.2" fill="#2f8a4c"/><rect x="${x0 + w * .38}" y="${y0}" width="${w * .24}" height="4.4" fill="#f0c419"/>` : `<rect x="${x0}" y="${y0}" width="${w}" height="4.4" rx="1.2" fill="${cc}"/>`;
      return `<g class="fr-tag">${fondo}<rect x="${x0}" y="${y0}" width="${w}" height="4.4" rx="1.2" fill="none" stroke="${cn.col}" stroke-width=".9"/><text x="${mejor.x}" y="${mejor.y + 1.15}" font-size="3.1" text-anchor="middle" font-family="Archivo,Arial,sans-serif" font-weight="800" fill="${claro ? "#1f201d" : "#fff"}"${bi ? ' stroke="#fff" stroke-width=".5" paint-order="stroke"' : ""}>${tx}</text></g>`;
    };
    /* rótulo del circuito debajo del dispositivo: número del circuito y el nombre en renglones dentro de su ancho */
    /* rótulo del circuito DENTRO del dispositivo, en la zona libre entre la palanca y los bornes de abajo */
    const rotuloSvg = (o, w, cn) => {
      const ZT = 74, ZB = H - 18; let y = ZT, s2 = "";
      if (cn) { s2 += `<rect x="${w / 2 - 5.4}" y="${y}" width="10.8" height="5.4" rx="1.4" fill="${cn.col}" stroke="#232323" stroke-width=".4"/><text x="${w / 2}" y="${y + 4}" font-size="3.6" text-anchor="middle" font-family="Archivo,Arial,sans-serif" font-weight="800" fill="#fff">C${cn.n}</text>`; y += 6.6; }
      if (o.rot) {
        const fs = w <= M ? 3.6 : 4.4, maxC = Math.max(3, Math.floor((w - 2.4) / (fs * .6))), lh = fs * 1.2, maxL = Math.max(1, Math.floor((ZB - y - 1.8) / lh)), ls = envolver(o.rot, maxC, maxL);
        s2 += `<rect x="1.6" y="${y}" width="${w - 3.2}" height="${ls.length * lh + 1.8}" rx="1.6" fill="#fff" stroke="#9a9b95" stroke-width=".5"/>` +
          ls.map((l, i) => `<text x="${w / 2}" y="${y + .9 + lh * (i + 1) - lh * .24}" font-size="${fs}" text-anchor="middle" font-family="Archivo,Arial,sans-serif" font-weight="700" fill="#1f201d">${esc(l)}</text>`).join("");
        y += ls.length * lh + 2.6;
      }
      return { s: s2, y: ZB - 3 };
    };
    /* aparato angosto con varios bornes (testigos de fase): se ve UNA bornera partida en sectores de colores y al tocarla se despliega */
    const agrupado = o => CLS[o.k] === "tap" && polosDe(o).length >= 2 && modOf(o) * M / polosDe(o).length < 12;
    /* una sola bornera como las demás (tornillo plateado) con el aro dividido en arcos de los colores de cada fase */
    const marcaGrupo = ts => {
      const n = ts.length, cx = ts.reduce((a2, q) => a2 + q.x, 0) / n, cy = ts[0].y, r = 7.2, usado = ts.some(q => f.cables.some(c => c.a === q.id || c.b === q.id)), en = R && ts.some(q => R.vis.has(q.id)), gap = .09;
      const pt = k => [cx + r * Math.cos(k), cy + r * Math.sin(k)];
      const arcos = ts.map((q, i) => { const a0 = -Math.PI / 2 + i * 2 * Math.PI / n + gap, a1 = -Math.PI / 2 + (i + 1) * 2 * Math.PI / n - gap, [x1, y1] = pt(a0), [x2, y2] = pt(a1); return `<path d="M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}" fill="none" stroke="${en ? "#ffb300" : PUNTO[q.tipo] || "#f9a01b"}" stroke-width="${en ? 2.6 : 2.2}"/>`; }).join("");
      return `<g class="fr-term" data-term="${ts[0].id}" data-multi="${ts.map(q => q.tipo).join(" · ")}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(255,255,255,.01)"/>${arcos}${usado ? `<circle cx="${cx}" cy="${cy}" r="1.4" fill="#232323" stroke="#fff" stroke-width=".5"/>` : ""}</g>`;
    };
    function pintar() {
      R = modo === "sim" ? evaluar(f, sim) : null;
      /* primero se calcula el recorrido; si los circuitos que bajan a las cargas no entran, se agranda el espacio debajo de la caja */
      GAPX = 0; let g = G(f), TM = new Map(); const C = circuitos(f);
      const mapa = () => { TM = new Map(); f.items.forEach(o => terminales(o, g, f).forEach(tt => TM.set(tt.id, tt))); };
      mapa(); let RT = rutas(f, g, TM, C);
      if (RT.falta > 0) { GAPX = Math.ceil(RT.falta); g = G(f); mapa(); RT = rutas(f, g, TM, C); }
      let s = `<defs><linearGradient id="fr-riel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe1e4"/><stop offset=".5" stop-color="#b9bcc2"/><stop offset="1" stop-color="#d4d6da"/></linearGradient></defs>`;
      s += `<rect x="${g.OX}" y="${TOP}" width="${g.cajaW}" height="${g.cajaH}" rx="7" fill="#f2f2ee" stroke="#8d8f88" stroke-width="1.6"/><rect x="${g.OX + 8}" y="${TOP + 8}" width="${g.cajaW - 16}" height="${g.cajaH - 16}" rx="4" fill="#eceae4" stroke="#c9cbc4" stroke-width=".8"/>`;
      const mas = []; let filasTxt = "";
      for (let r = 0; r < f.filas; r++) {
        const cy = TOP + MY + r * PASO + PASO / 2, rx = g.OX + MX - 5, rw = f.mpf * M + 10, dy = cy - H / 2;
        s += `<rect x="${rx}" y="${cy - 17.5}" width="${rw}" height="35" fill="url(#fr-riel)" stroke="#8d8f88" stroke-width=".6"/>`;
        /* una ranura y un número por módulo de 18 mm, así se cuentan los módulos a simple vista */
        for (let i = 0; i < f.mpf; i++) { const mx = g.OX + MX + i * M; s += `<rect x="${mx + M / 2 - 3.5}" y="${cy - 2.2}" width="7" height="4.4" rx="2.2" fill="#8d8f88" opacity=".55"/><text x="${mx + M / 2}" y="${dy - 1.6}" font-size="2.8" text-anchor="middle" font-family="Archivo,Arial,sans-serif" fill="#9a9b95">${i + 1}</text>`; }
        for (let i = 0; i <= f.mpf; i++) s += `<line x1="${g.OX + MX + i * M}" y1="${cy - H / 2 - 2}" x2="${g.OX + MX + i * M}" y2="${cy + H / 2 + 2}" stroke="#bdbeb8" stroke-width=".35" stroke-dasharray="1.2 2.4"/>`;
        const ocup = f.items.filter(o => enRiel(o) && o.f === r && o.k !== "reserva").reduce((a, o) => a + modOf(o), 0);
        filasTxt += `<text x="${g.OX + 12}" y="${cy - H / 2 - 40}" font-size="5.4" fill="#7a7c74" stroke="#eceae4" stroke-width="2.4" paint-order="stroke" font-family="Archivo,Arial,sans-serif" font-weight="700">Fila ${r + 1} · ${ocup}/${f.mpf} módulos</text>`;
        /* botón + en cada módulo libre: abre el catálogo y coloca ahí el elemento */
        if (modo === "armar") for (let x = 0; x < f.mpf; x++) if (libre(f, r, x, 1)) { const px = g.OX + MX + x * M + M / 2;
          mas.push(`<g class="fr-mas" data-mas="${r}:${x}" role="button" aria-label="Agregar en la fila ${r + 1}, módulo ${x + 1}"><circle cx="${px}" cy="${cy}" r="7.4" fill="transparent"/><circle cx="${px}" cy="${cy}" r="5.4" fill="#fff" stroke="#f9a01b" stroke-width="1.1"/><path d="M${px - 2.6} ${cy}h5.2M${px} ${cy - 2.6}v5.2" stroke="#232323" stroke-width="1.3" stroke-linecap="round"/></g>`); }
      }
      const hayCC = Object.values(sim.falla).includes("cc"); let tags = "", maxY = 0;
      RT.planes.forEach(pl => {
        const c = pl.c, T = pl.T, d = redondo(pl.pts, 4), cs = R && R.cable.get(c.id); pl.pts.forEach(q => { maxY = Math.max(maxY, q[1]); });
        s += cableSvg(d, c.color || COLOR_AUTO[T] || "gris", c.id === selC, pl.cn ? pl.cn.col : null) + `<path d="${d}" fill="none" stroke="transparent" stroke-width="7" data-cable="${c.id}" style="cursor:pointer"/>`;
        if (sim.flash && sim.t < sim.flash.hasta && sim.flash.ids.includes(c.id)) s += `<path class="fr-flujo cc" d="${d}"/>`;
        else if (cs && cs.vivo && (cs.I > 0 || T === "N" || T === "PE" ? cs.I > 0 : true)) s += `<path class="fr-flujo${hayCC && cs.I >= ISC * .5 ? " cc" : cs.I > 16 ? " alto" : ""}" d="${d}"/>`;
        if (pl.cn && pl.tagY) tags += etiquetaC(pl.pts, pl.cn, pl.tagY, c.color || COLOR_AUTO[T] || "gris");
      });
      s += tags + filasTxt + mas.join("");
      f.items.forEach(o => {
        const p = pos(o, g, f), v = estadoVista(o);
        if (o.z === "c") { s += `<g class="fr-carga fr-dev${multi.has(o.id) ? " sel" : ""}" data-id="${o.id}" transform="translate(${p.x},${p.y})"><rect x="0" y="-4" width="${LW}" height="${LH}" rx="6" fill="transparent"/>${dibujarCarga(o, v)}</g>`; return; }
        if (o.z === "a") { s += `<g class="fr-dev${multi.has(o.id) ? " sel" : ""}" data-id="${o.id}" transform="translate(${p.x},${p.y})"><rect x="0" y="0" width="70" height="${TOP - 18}" rx="6" fill="transparent"/>${dibujarAcom(o, v)}</g>`; return; }
        const w = modOf(o) * M, heat = sim.heat[o.id] || 0, rt = rotuloSvg(o, w, CABEZA.has(o.k) || RAMA.has(o.k) ? C.info.get(o.id) : null);
        s += `<g class="fr-dev${multi.has(o.id) ? " sel" : ""}" data-id="${o.id}" transform="translate(${p.x},${p.y})">${D[o.k](w, o.p, v)}${tornillos(o, g, f, p)}<rect x="0" y="0" width="${w}" height="${H}" fill="transparent"/>` +
          (v.e === "trip" ? `<circle cx="${w - 5}" cy="5.5" r="3" fill="#c23b2c" class="fr-alarma"/>` : "") + rt.s +
          (modo === "sim" && heat > .05 ? `<rect x="3" y="${rt.y + 1}" width="${w - 6}" height="2.6" rx="1.3" fill="#ddd"/><rect x="3" y="${rt.y + 1}" width="${Math.min(1, heat) * (w - 6)}" height="2.6" rx="1.3" fill="${heat > .7 ? "#c23b2c" : "#f59e0b"}"/>` : "") + `</g>`;
      });
      f.items.forEach(o => { const ts = terminales(o, g, f);
        if (agrupado(o) && !ABIERTOS.has(o.id) && ts.length) { s += marcaGrupo(ts); return; }
        ts.forEach(tt => {
        const cl = CLS[o.k], usado = f.cables.some(c => c.a === tt.id || c.b === tt.id), activo = previa === tt.id, en = R && R.vis.has(tt.id), ac = PUNTO[tt.tipo] || "#f9a01b";
        const sobre = cl === "prot" || cl === "sw" || cl === "med" || cl === "tap" || cl === "carga" || cl === "junc", chico = cl === "junc" ? (o.k === "bornT" ? 2.6 : 3.4) : 7.2;
        let marca;
        if (sobre) marca = `<circle cx="${tt.x}" cy="${tt.y}" r="${activo ? 8.4 : chico}" fill="rgba(255,255,255,.01)" stroke="${en ? "#ffb300" : ac}" stroke-width="${en ? 2.4 : cl === "junc" ? 1.1 : 1.7}"/>${usado ? `<circle cx="${tt.x}" cy="${tt.y}" r="1.4" fill="${ac}" stroke="#fff" stroke-width=".5"/>` : ""}`;
        else marca = `<circle cx="${tt.x}" cy="${tt.y}" r="${activo ? 4.8 : 3.4}" fill="${ac}" stroke="${en ? "#ffb300" : "#232323"}" stroke-width="${en ? 1.8 : .9}"/>${usado ? `<circle cx="${tt.x}" cy="${tt.y}" r="1.2" fill="#fff"/>` : ""}`;
        const ly = sobre ? (tt.lado === "t" ? tt.y + 11.4 : tt.y - 8.4) : (cl === "src" ? tt.y - 5.6 : tt.y + 8);
        s += `<g class="fr-term" data-term="${tt.id}">${marca}` + (tt.tipo !== "X" && !(cl === "junc") ? `<text x="${tt.x}" y="${ly}" font-size="3.2" text-anchor="middle" font-family="Archivo,Arial,sans-serif" font-weight="700" fill="#55574f">${tt.tipo}</text>` : "") + `</g>`;
        });
      });
      s += `<path id="fr-prev" d="" fill="none" stroke="#f9a01b" stroke-width="1.2" stroke-dasharray="3 2.4" stroke-linejoin="round"/>`;
      if (!f.items.some(o => CLS[o.k] === "src")) s += `<text x="${g.W / 2}" y="13" text-anchor="middle" font-size="5" fill="#9a9b95" font-family="Archivo,Arial,sans-serif" font-weight="700">Sumá la acometida (bajada de línea) desde Componentes</text>`;
      /* referencias de los circuitos (también para el impreso) */
      let Hh = Math.max(g.Hh, maxY + 8);
      const conCable = new Set(C.de.values()), usadosC = C.lista.filter(cn => conCable.has(cn.o.id) || cn.o.rot);
      if (usadosC.length) {
        const colW = 100, nCol = Math.max(1, Math.floor((g.W - 16) / colW)), x0 = (g.W - Math.min(nCol, usadosC.length) * colW) / 2, y0 = Hh + 6;
        s += `<text x="${x0}" y="${y0}" font-size="4.6" font-family="Archivo,Arial,sans-serif" font-weight="800" fill="#232323">Circuitos</text>`;
        usadosC.forEach((cn, i) => {
          const x = x0 + (i % nCol) * colW, y = y0 + 5 + Math.floor(i / nCol) * 8, tx = (cn.o.rot || K[cn.o.k].n) + " · " + K[cn.o.k].d(cn.o.p);
          s += `<path d="M${x} ${y + 2}h12" stroke="${cn.col}" stroke-width="3.6" stroke-linecap="round"/><path d="M${x} ${y + 2}h12" stroke="#fff" stroke-width="1" opacity=".6"/><rect x="${x + 14}" y="${y - .2}" width="9.4" height="4.4" rx="1.2" fill="#fff" stroke="${cn.col}" stroke-width=".7"/>` +
            `<text x="${x + 18.7}" y="${y + 3.1}" font-size="3.1" text-anchor="middle" font-family="Archivo,Arial,sans-serif" font-weight="800" fill="#1f201d">C${cn.n}</text><text x="${x + 26}" y="${y + 3.4}" font-size="3.8" font-family="Archivo,Arial,sans-serif" fill="#1f201d">${esc(tx.length > 40 ? tx.slice(0, 39) + "…" : tx)}</text>`;
        });
        Hh = y0 + 5 + Math.ceil(usadosC.length / nCol) * 8 + 4;
      }
      svg.setAttribute("viewBox", `0 0 ${g.W} ${Hh}`); svg.style.width = zoom + "%"; svg.classList.toggle("fr-sim", modo === "sim");
      svg.innerHTML = s; svg._TM = TM;
    }
    /* Tabla de elementos del tablero, uno por renglón, con polos y módulos que ocupa */
    function lista() {
      const its = f.items.filter(o => enRiel(o) && !K[o.k].sinLista).sort((a, b) => a.f - b.f || a.x - b.x), C = circuitos(f), tot = f.filas * f.mpf;
      $("fr-lista").innerHTML = `<h3 style="margin:0 0 8px">Elementos del tablero</h3>` + (its.length ? `<table><thead><tr><th>Elemento</th><th>Polos</th><th>Mód.</th><th>Lugar</th></tr></thead><tbody>${its.map(o => {
        const cn = C.info.get(o.id);
        return `<tr data-id="${o.id}"${multi.has(o.id) ? ' class="on"' : ""}><td>${cn ? `<b class="fr-cn" style="background:${cn.col}">C${cn.n}</b> ` : ""}${esc(K[o.k].d(o.p))}${o.rot ? `<br><small>${esc(o.rot)}</small>` : ""}</td><td>${o.p.polos != null ? esc(polTxt(o.p)) : (o.k === "detfase" || o.k === "testigo") ? "3F" : "—"}</td><td>${modOf(o)}</td><td>F${o.f + 1} · ${o.x + 1}</td></tr>`;
      }).join("")}</tbody><tfoot><tr><td colspan="2">Total ocupado</td><td>${usados(f)}</td><td>de ${tot}</td></tr></tfoot></table>` : `<p style="margin:0;color:#55574f">Agregá dispositivos con el botón + de cada lugar libre o desde Componentes.</p>`);
    }
    function prop() {
      const sg = [...multi].join(",") + "|" + selC;
      if (sg !== ultSel) { ultSel = sg; if (noAuto) noAuto = false; else if (modo === "armar") verTab(multi.size || selC ? "prop" : "comp"); }
      const o = f.items.find(i => i.id === sel), box = $("fr-prop");
      if (modo === "sim") { box.hidden = true; return; } box.hidden = false;
      if (multi.size > 1) {
        box.innerHTML = `<h3 style="margin:0 0 10px">${multi.size} elementos seleccionados</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn chico claro" id="fm-dup">Duplicar</button><button type="button" class="btn chico claro" id="fm-cp">Copiar</button><button type="button" class="btn chico peligro" id="fm-del">Quitar</button></div><p style="margin:10px 0 0;color:#55574f;font-size:.86rem">Ctrl+C, Ctrl+X y Ctrl+V copian, cortan y pegan. Ctrl+Z deshace. Las flechas los mueven y Suprimir los quita.</p>`;
        box.querySelector("#fm-dup").onclick = () => { copiar(); pegar(); }; box.querySelector("#fm-cp").onclick = copiar; box.querySelector("#fm-del").onclick = () => quitarVarios([...multi]); return;
      }
      if (selC) { const cb = f.cables.find(c => c.id === selC); if (!cb) { selC = null; return; } const T = tipoDe(cb.a) === "X" ? tipoDe(cb.b) : tipoDe(cb.a); box.innerHTML = `<h3 style="margin:0 0 10px">Cable</h3><div class="g"><div><label for="fp-col">Color</label><select id="fp-col">${Object.keys(COLORES).map(k => `<option value="${k}"${k === (cb.color || COLOR_AUTO[T]) ? " selected" : ""}>${COLORES[k][0]}</option>`).join("")}</select></div></div><div style="margin-top:12px"><button type="button" class="btn chico peligro" id="fp-qc">Quitar cable</button></div>`; box.querySelector("#fp-col").onchange = e => { cb.color = e.target.value; guardar(); pintar(); }; box.querySelector("#fp-qc").onclick = () => { f.cables = f.cables.filter(c => c.id !== selC); selC = null; todo(); }; return; }
      if (!o) { box.innerHTML = ""; return; }
      const k = K[o.k];
      box.innerHTML = `<h3 style="margin:0 0 10px">${esc(k.n)}</h3><div class="g">${enRiel(o) ? `<div class="fr-rot-c"><label for="fp-rot">Rótulo (circuito)</label><input id="fp-rot" value="${esc(o.rot || "")}" placeholder="Escribí o elegí: Tomas, Iluminación…" autocomplete="off"></div>` : ""}` +
        k.campos.map(c => {
          if (c === "n") return `<div><label for="fp-n">Módulos</label><input id="fp-n" type="number" min="1" max="${k.nmax || 12}" value="${o.p.n}"></div>`;
          if (c === "rango") return `<div><label for="fp-rango">Rango (A)</label><input id="fp-rango" value="${esc(o.p.rango)}"></div>`;
          if (c === "w") return `<div><label for="fp-w">Potencia (W)</label><input id="fp-w" type="number" min="10" step="10" value="${o.p.w}"></div>`;
          const [l, op] = OPC[c], lst = op(k), actual = o.p[c] != null ? o.p[c] : k.def[c];
          const etq = v => (c === "polos" ? `${POL_LARGO[v] || v + "P"} · ${polN({ polos: v })} mód.` : v === "mono" ? "Monofásica 220 V" : v === "tri" ? "Trifásica 380 V" : c === "clase" ? `Tipo ${v}` : v);
          return `<div><label for="fp-${c}">${l}</label><select id="fp-${c}">${lst.map(v => `<option value="${v}"${String(v) === String(actual) ? " selected" : ""}>${etq(v)}</option>`).join("")}</select></div>`;
        }).join("") + `</div><div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button type="button" class="btn chico claro" id="fp-dup">Duplicar</button><button type="button" class="btn chico peligro" id="fp-del">Quitar</button></div>`;
      const cambiar = (clave, valor) => {
        const prev = JSON.stringify(o.p), antes = enRiel(o) ? modOf(o) : 0;
        if (clave === "n") o.p.n = Math.max(1, Math.min(k.nmax || 12, +valor || 1)); else if (clave === "polos") o.p.polos = valor === "1N" ? "1N" : +valor; else if (clave === "w") o.p.w = Math.max(10, +valor || 10); else o.p[clave] = valor;
        /* si ahora ocupa más módulos, los de la derecha se corren; si no entra en la fila, se deja como estaba */
        if (enRiel(o) && modOf(o) > antes && !libre(f, o.f, o.x, modOf(o), o.id)) {
          const mov = o.x + modOf(o) <= f.mpf ? correr(f, o.f, o.x, modOf(o), o.id) : null;
          if (!mov) { o.p = JSON.parse(prev); aviso("No entra en esa fila con ese ancho: liberá lugar o movelo a otra fila"); prop(); return; }
          mov.forEach(([q, nx]) => { q.x = nx; });
        }
        todo();
      };
      const rot = box.querySelector("#fp-rot"); if (rot) { rot.oninput = e => { o.rot = e.target.value; guardar(); pintar(); lista(); }; buscarRotulo(rot, { extra: f.items.map(q => q.rot), alElegir: v => { o.rot = v; guardar(); pintar(); lista(); } }); }
      k.campos.forEach(c => { const i = box.querySelector("#fp-" + c); if (i) i.onchange = e => cambiar(c, e.target.value); });
      box.querySelector("#fp-del").onclick = () => quitar(o.id);
      box.querySelector("#fp-dup").onclick = () => { if (!enRiel(o)) { if (o.z === "a") return aviso("Hay una sola acometida"); const n = { id: uid(), k: o.k, p: Object.assign({}, o.p), z: o.z }; f.items.push(n); sel = n.id; multi = new Set([n.id]); return todo(); } const h = hueco(f, modOf(o), o.f); if (!h) return aviso("No hay lugar libre en el tablero"); const n = { id: uid(), k: o.k, p: Object.assign({}, o.p), rot: o.rot, f: h.f, x: h.x }; f.items.push(n); sel = n.id; multi = new Set([n.id]); todo(); };
    }
    function selTodo() { multi = new Set(f.items.map(o => o.id)); sel = f.items[0] ? f.items[0].id : null; selC = null; pintar(); prop(); }
    function borrarSel() { if (selC) { f.cables = f.cables.filter(c => c.id !== selC); selC = null; todo(); } else if (multi.size) quitarVarios([...multi]); }
    function quitarVarios(ids) {
      const S = new Set(ids); f.items = f.items.filter(i => !S.has(i.id)); f.cables = f.cables.filter(c => !S.has(c.a.split(":")[0]) && !S.has(c.b.split(":")[0])); multi = new Set(); sel = null; selC = null; todo();
    }
    /* Copiar, cortar y pegar: los dispositivos y los cables que hay entre ellos */
    function copiar() {
      const ids = [...multi], its = f.items.filter(o => ids.includes(o.id) && CLS[o.k] !== "src"); if (!its.length) return aviso("Seleccioná algo para copiar");
      const S = new Set(its.map(o => o.id)); clip = { items: JSON.parse(JSON.stringify(its)), cables: JSON.parse(JSON.stringify(f.cables.filter(c => S.has(c.a.split(":")[0]) && S.has(c.b.split(":")[0])))) };
      aviso(its.length === 1 ? "Copiado" : its.length + " copiados");
    }
    function cortar() { copiar(); if (clip) quitarVarios([...multi]); }
    function pegar() {
      if (!clip) return aviso("No hay nada copiado");
      const mapa = {}, nuevos = [], extra = [];
      for (const o of clip.items) {
        const n = JSON.parse(JSON.stringify(o)); n.id = uid(); mapa[o.id] = n.id;
        if (!enRiel(n)) { extra.push(n); continue; }
        const h = hueco(f, modOf(n), o.f); if (!h) { aviso("No hay lugar libre para pegar todo"); continue; }
        n.f = h.f; n.x = h.x; f.items.push(n); nuevos.push(n);
      }
      extra.forEach(n => { f.items.push(n); nuevos.push(n); });
      clip.cables.forEach(c => { const a = mapa[c.a.split(":")[0]], b = mapa[c.b.split(":")[0]]; if (a && b) f.cables.push({ id: uid(), a: a + ":" + c.a.split(":").slice(1).join(":"), b: b + ":" + c.b.split(":").slice(1).join(":"), color: c.color }); });
      multi = new Set(nuevos.map(n => n.id)); sel = nuevos[0] ? nuevos[0].id : null; selC = null; todo();
    }
    function quitar(id) { f.items = f.items.filter(i => i.id !== id); f.cables = f.cables.filter(c => !c.a.startsWith(id + ":") && !c.b.startsWith(id + ":")); multi.delete(id); if (sel === id) sel = null; todo(); }

    /* Panel de la simulación */
    function panelSim() {
      const box = $("fr-simp"); box.hidden = modo !== "sim"; if (modo !== "sim") return;
      const o = f.items.find(i => i.id === sel), carga = o && CLS[o.k] === "load", RR = R || evaluar(f, sim);
      const ccActivo = Object.values(sim.falla).includes("cc"), alertas = avisos(f, sim, RR), nombresCC = Object.keys(sim.falla).filter(k => sim.falla[k] === "cc").map(id => { const q = f.items.find(i => i.id === id); return q ? LOAD[q.k].n : ""; }).join(", ");
      box.innerHTML = `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px"><h3 style="margin:0;margin-right:auto">Simulación</h3><button type="button" class="btn chico ${sim.red ? "claro" : "peligro"}" id="fs-red">${sim.red ? "Cortar la red" : "Volver la red"}</button><button type="button" class="btn chico claro" id="fs-reset">Reiniciar</button></div>` +
        (ccActivo ? `<div class="fr-alerta">Cortocircuito en ${esc(nombresCC)}</div>` : "") +
        (carga ? `<div style="margin-bottom:10px"><b>${esc(LOAD[o.k].n)}</b> · ${o.p.w} W · ${sim.cerrado[o.id] === false ? "apagado" : "encendido"}${sim.falla[o.id] ? " · falla: " + ({ cc: "cortocircuito", sobre: "sobrecarga", fuga: "fuga a tierra" })[sim.falla[o.id]] : ""}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn chico peligro" data-fa="cc">Cortocircuito</button><button type="button" class="btn chico" data-fa="sobre" style="background:#f59e0b;color:#201600">Sobrecarga</button><button type="button" class="btn chico" data-fa="fuga" style="background:#2563eb">Fuga a tierra</button><button type="button" class="btn chico claro" data-fa="ok">Quitar falla</button><button type="button" class="btn chico claro" data-fa="onoff">${sim.cerrado[o.id] === false ? "Encender" : "Apagar"}</button></div>`
          : `<p style="margin:0 0 8px;color:#55574f">Tocá un interruptor para abrirlo o cerrarlo, o una carga para provocarle una falla.</p>`) +
        (alertas.length ? `<ul class="fr-log">${alertas.map(a => `<li>${esc(a)}</li>`).join("")}</ul>` : "") +
        (sim.log.length ? `<ul class="fr-log">${sim.log.slice(-8).reverse().map(l => `<li><b>${l.t.toFixed(1)} s</b>${esc(l.m)}</li>`).join("")}</ul>` : "");
      box.querySelector("#fs-red").onclick = () => { sim.red = !sim.red; sim.log.push({ t: sim.t, m: sim.red ? "Vuelve la red." : "Se cortó la red." }); ultimaSig = ""; tick(true); };
      box.querySelector("#fs-reset").onclick = () => { sim = mk(); sim.on = true; ultimaSig = ""; pintar(); panelSim(); };
      box.querySelectorAll("[data-fa]").forEach(b => b.onclick = () => {
        const a = b.dataset.fa; if (a === "ok") delete sim.falla[o.id]; else if (a === "onoff") sim.cerrado[o.id] = sim.cerrado[o.id] === false; else { sim.falla[o.id] = a; sim.log.push({ t: sim.t, m: `${LOAD[o.k].n}: ${({ cc: "cortocircuito", sobre: "sobrecarga", fuga: "fuga a tierra" })[a]}.` }); }
        ultimaSig = ""; tick(true);
      });
    }
    function todo() { guardar(); pintarCab(); info(); pintar(); lista(); prop(); panelSim(); }

    /* Motor de la simulación: cada 100 ms */
    function tick(forzar) {
      if (!document.body.contains(el)) { clearInterval(timer); return; }
      if (modo !== "sim") return;
      const dt = forzar === true ? 0 : .1; sim.t += dt;
      const r = evaluar(f, sim); const cand = [];
      f.items.filter(o => CLS[o.k] === "prot").forEach(o => {
        const d = r.dev.get(o.id); if (!d || !d.vivo || sim.disparo[o.id] || sim.cerrado[o.id] === false) return;
        const In = nominal(o), ratio = d.I / In;
        if (o.k !== "difer" && d.I >= magMult(o) * In) cand.push({ o, m: "cc", prof: d.prof });
        else if (o.k === "difer" && d.L >= (parseFloat(o.p.sens) || 30) / 1000) cand.push({ o, m: "fuga", prof: d.prof });
        else { if (ratio > 1.13) sim.heat[o.id] = (sim.heat[o.id] || 0) + dt * (ratio * ratio - 1) / 4.4; else sim.heat[o.id] = Math.max(0, (sim.heat[o.id] || 0) - dt * .2); if (sim.heat[o.id] >= 1) cand.push({ o, m: "sobre", prof: d.prof }); }
      });
      let disparo = null;
      if (cand.length) { cand.sort((a, b) => (a.m === "sobre") - (b.m === "sobre") || b.prof - a.prof); disparo = cand[0]; }
      if (disparo) {
        const o = disparo.o; sim.disparo[o.id] = disparo.m; sim.heat[o.id] = 0;
        const nom = (K[o.k].d(o.p) + (o.rot ? " (" + o.rot + ")" : "")).trim();
        if (disparo.m === "cc") sim.flash = { hasta: sim.t + 1.6, ids: f.cables.filter(c => (r.cable.get(c.id) || {}).I >= ISC * .5).map(c => c.id) };
        sim.log.push({ t: sim.t, m: `Disparó ${nom}: ${{ cc: "cortocircuito, al instante", sobre: "sobrecarga, por calentamiento", fuga: "fuga a tierra" }[disparo.m]}.` });
      }
      const fl = sim.flash && sim.t < sim.flash.hasta ? 1 : 0; if (!fl && sim.flash) { sim.flash = null; ultimaSig = ""; }
      const sig = JSON.stringify([fl, sim.red, sim.cerrado, sim.disparo, sim.falla, [...r.dev].map(([k, d]) => k + (d.vivo ? 1 : 0) + Math.round(d.I * 10)), Object.keys(sim.heat).map(k => Math.round((sim.heat[k] || 0) * 8)), sim.log.length]);
      if (sig !== ultimaSig || disparo) { ultimaSig = sig; pintar(); panelSim(); }
    }
    function cambiarModo(m) {
      modo = m; sel = null; multi = new Set(); selC = null; previa = null; clearInterval(timer);
      if (m === "sim") { sim = mk(); sim.on = true; ultimaSig = ""; timer = setInterval(tick, 100); } else sim.on = false;
      ptab = m === "sim" ? "sim" : "comp"; ultSel = ""; pintarTabs(); pintarRail(); pintarCab(); info(); pintar(); prop(); panelSim();
    }

    /* vi: índice de la variante en VARS. Con fila y x lo pone en ese lugar (corriendo los de la derecha si hace falta). */
    function agregar(vi, fila, x) {
      const v = VARS[vi]; if (!v) return; const k = v.k, kk = K[k], it = { id: uid(), k, p: pDe(v) };
      if (kk.z === "a") { if (f.items.some(o => o.z === "a")) return aviso("Ya hay una acometida"); it.z = "a"; }
      else if (kk.z === "c") { it.z = "c"; }
      else {
        const m = modOf(it); it.rot = "";
        if (fila != null) { const u = ubicar(f, fila, x, m); if (!u) return aviso(`No entra en la fila ${fila + 1}: ocupa ${m} módulos`); u.mov.forEach(([q, nx]) => { q.x = nx; }); it.f = u.f; it.x = u.x; }
        else { const h = hueco(f, m, sel ? (f.items.find(i => i.id === sel) || {}).f || 0 : 0); if (!h) return aviso("No hay lugar libre en el tablero"); it.f = h.f; it.x = h.x; }
      }
      f.items.push(it); sel = it.id; multi = new Set([it.id]); noAuto = true; todo();
    }
    /* Menú del botón +: el mismo catálogo, solo lo que va en el riel; se elige y queda en ese lugar */
    let menu = null;
    const cerrarMenu = () => { if (menu) { menu.remove(); menu = null; document.removeEventListener("pointerdown", fueraMenu, true); } };
    const fueraMenu = e => { if (menu && !menu.contains(e.target)) { cerrarMenu(); } };
    function abrirMenu(fila, x, cx, cy) {
      cerrarMenu();
      menu = document.createElement("div"); menu.className = "fr-menu"; menu.setAttribute("role", "dialog"); menu.setAttribute("aria-label", "Agregar elemento");
      menu.innerHTML = `<header><b>Agregar en fila ${fila + 1} · <span>módulo ${x + 1}</span></b><button type="button" data-cerrar aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header><input class="fr-mbus" type="search" placeholder="Buscar: térmica, diferencial…" aria-label="Buscar elemento" autocomplete="off"><div class="fr-mbody">${fichas(true)}</div>`;
      document.body.appendChild(menu);
      const marcarCaben = () => menu.querySelectorAll(".fr-tile").forEach(b => { const v = VARS[+b.dataset.v], m = modOf({ k: v.k, p: pDe(v) }); b.classList.toggle("no", !ubicar(f, fila, x, m)); });
      marcarCaben();
      if (innerWidth > 600) { const r = menu.getBoundingClientRect(); menu.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, cx - r.width / 2)) + "px"; menu.style.top = Math.max(8, Math.min(innerHeight - r.height - 8, cy + 14)) + "px"; }
      const bus = menu.querySelector(".fr-mbus");
      bus.oninput = () => { const q = bus.value; menu.querySelectorAll(".fr-tile").forEach(b => { b.hidden = !!q && !filtrarRotulos(q, [VARS[+b.dataset.v].n + " " + K[VARS[+b.dataset.v].k].n]).length; }); let h4 = null, alguno = false; const cierra = () => { if (h4) h4.hidden = !alguno; }; [...menu.querySelectorAll(".fr-mbody > *")].forEach(n => { if (n.tagName === "H4") { cierra(); h4 = n; alguno = false; } else if (n.tagName === "H5") { const t = n.nextElementSibling; n.hidden = !!t && ![...t.children].some(b => !b.hidden); } else if (n.classList.contains("fr-tiles") && [...n.children].some(b => !b.hidden)) alguno = true; }); cierra(); };
      bus.onkeydown = e => { if (e.key === "Escape") cerrarMenu(); if (e.key === "Enter") { const b = [...menu.querySelectorAll(".fr-tile")].find(b2 => !b2.hidden && !b2.classList.contains("no")); if (b) { e.preventDefault(); cerrarMenu(); agregar(+b.dataset.v, fila, x); } } };
      menu.addEventListener("click", e => {
        if (e.target.closest("[data-cerrar]")) return cerrarMenu();
        const b = e.target.closest(".fr-tile"); if (!b) return;
        cerrarMenu(); agregar(+b.dataset.v, fila, x);
      });
      if (innerWidth > 600) bus.focus();
      setTimeout(() => document.addEventListener("pointerdown", fueraMenu, true), 0);
    }

    /* Cablear solo: acometida -> general -> diferencial -> protecciones -> cargas */
    function cablear() {
      const A = f.items.find(o => o.z === "a"); if (!A) return aviso("Primero sumá la acometida");
      if (f.cables.length && !confirm("Esto reemplaza los cables actuales. ¿Seguir?")) return;
      f.cables = []; const w = (a, b, tp) => f.cables.push({ id: uid(), a, b, color: COLOR_AUTO[tp] || "gris" });
      const rail = f.items.filter(enRiel).sort((a, b) => (a.f - b.f) || (a.x - b.x)), up = {};
      polosDe(A).forEach(tp => { up[tp] = `${A.id}:b${tp}`; });
      const pasar = o => polosDe(o).forEach(tp => { if (up[tp]) { w(up[tp], `${o.id}:t${tp}`, tp); up[tp] = `${o.id}:b${tp}`; } });
      rail.filter(o => ["medidor1", "medidor3", "amperimetro"].includes(o.k)).forEach(pasar);
      const G1 = rail.find(o => o.k === "general"), D1 = rail.find(o => o.k === "difer"); if (G1) pasar(G1); if (D1) pasar(D1);
      const bn = rail.find(o => o.k === "barraN"), bt = rail.find(o => o.k === "barraT"), dsb = !bn && rail.find(o => o.k === "distrib"), btt = !bt && rail.find(o => o.k === "bornT"); let ni = 0, ti = 0;
      if (bn && up.N) w(up.N, `${bn.id}:tN0`, "N");
      if (dsb && up.N) { w(up.N, `${dsb.id}:bN0`, "N"); ni = 1; }
      if (bt && up.PE) w(up.PE, `${bt.id}:tPE0`, "PE");
      if (btt && up.PE) { w(up.PE, `${btt.id}:tPE0`, "PE"); ti = 0; }
      const neutro = () => (bn ? `${bn.id}:bN${ni++ % modOf(bn)}` : dsb ? `${dsb.id}:bN${ni++ % DIST_N}` : up.N), tierra = () => (bt ? `${bt.id}:bPE${ti++ % modOf(bt)}` : btt ? `${btt.id}:bPE${2 + ti++ % 13}` : up.PE);
      rail.filter(o => ["voltimetro", "piloto", "monitor", "detfase", "testigo", "testigom", "testigod", "dps", "fuente"].includes(o.k)).forEach(o => polosDe(o).forEach(tp => { const o2 = tp === "N" ? neutro() : up[tp]; if (o2) w(o2, `${o.id}:t${tp}`, tp); }));
      const ramas = rail.filter(o => ["termo", "fusible", "guardamotor", "contactor"].includes(o.k)), tieneN = {};
      ramas.forEach(o => polosDe(o).forEach(tp => { const o2 = tp === "N" ? neutro() : up[tp]; if (o2) w(o2, `${o.id}:t${tp}`, tp); if (tp === "N") tieneN[o.id] = 1; }));
      f.items.filter(o => o.z === "c").forEach((c, i) => {
        const r = ramas[i] || ramas[ramas.length - 1]; if (!r) return; const pr = polosDe(r);
        polosDe(c).forEach(tp => {
          if (tp === "PE") { const o2 = tierra(); if (o2) w(o2, `${c.id}:tPE`, "PE"); }
          else if (tp === "N") { const o2 = pr.includes("N") ? `${r.id}:bN` : neutro(); if (o2) w(o2, `${c.id}:tN`, "N"); }
          else if (pr.includes(tp)) w(`${r.id}:b${tp}`, `${c.id}:t${tp}`, tp);
        });
      });
      todo(); aviso("Cableado armado");
    }

        /* Eventos de la caja y la paleta */
    el.addEventListener("change", e => {
      const id = e.target.id;
      if (id === "fr-pre") { const p = PRESETS.find(q => q[0] === e.target.value); f.preset = p[0]; if (p[2]) aplicar(p[2], p[3]); else pintarCab(); }
      else if (id === "fr-fil") aplicar(+e.target.value || 1, f.mpf, true);
      else if (id === "fr-mpf") aplicar(f.filas, +e.target.value || 12, true);
      else if (id === "fr-an") { f.ancho = e.target.value.trim(); guardar(); info(); }
      else if (id === "fr-al") { f.alto = e.target.value.trim(); guardar(); info(); }
      else if (id === "fr-pr") { f.prof = e.target.value.trim(); guardar(); info(); }
    });
    el.addEventListener("input", e => { if (e.target.id === "fr-z") { zoom = +e.target.value; svg.style.width = zoom + "%"; try { localStorage.setItem("fr-zoom", zoom); } catch (x) { } } });
    el.addEventListener("click", e => {
      const ac = e.target.closest("[data-ac]");
      if (ac) { const fn = { armar: () => cambiarModo("armar"), sim: () => cambiarModo("sim"), undo: deshacer, redo: rehacer, copy: copiar, cut: cortar, paste: pegar, dup: () => { copiar(); pegar(); }, selall: selTodo, del: borrarSel, auto: cablear, quitarc: () => { f.cables = []; todo(); }, zin: () => zoomPor(12), zout: () => zoomPor(-12), fit: ajustar, mano: alternarMano }[ac.dataset.ac]; if (fn) fn(); return; }
      const pt = e.target.closest("[data-ptab]"); if (pt) return verTab(pt.dataset.ptab);
      const fila = e.target.closest(".fr-lista tbody tr[data-id]"); if (fila && modo === "armar") { sel = fila.dataset.id; multi = new Set([sel]); selC = null; pintar(); prop(); return; }
      const m = e.target.closest("[data-modo]"); if (m) return cambiarModo(m.dataset.modo);
      if (e.target.id === "fr-undo") return deshacer();
      if (e.target.id === "fr-redo") return rehacer();
      if (e.target.id === "fr-auto") return cablear();
      if (e.target.id === "fr-quitarc") { f.cables = []; todo(); }
    });
    function aplicar(filas, mpf, manual) {
      filas = Math.max(1, Math.min(6, filas)); mpf = Math.max(4, Math.min(36, mpf));
      if (f.items.some(o => enRiel(o) && (o.f >= filas || o.x + modOf(o) > mpf))) { aviso("Hay dispositivos fuera de esa medida. Movelos o quitalos primero."); pintarCab(); return; }
      f.filas = filas; f.mpf = mpf; if (manual) f.preset = (PRESETS.find(p => p[2] === filas && p[3] === mpf) || ["x"])[0]; f.ancho = ""; f.alto = ""; todo();
    }
    $("fr-pal").addEventListener("click", e => { const b = e.target.closest(".fr-tile"); if (b) agregar(+b.dataset.v); });
    $("fr-pal").addEventListener("dragstart", e => { const b = e.target.closest(".fr-tile"); if (b) e.dataTransfer.setData("text/fr", b.dataset.v); });
    const aPunto = (cx, cy) => { const pt = svg.createSVGPoint(); pt.x = cx; pt.y = cy; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
    const celda = (p, mod, offX) => { const g = G(f), fila = Math.max(0, Math.min(f.filas - 1, Math.floor((p.y - TOP - MY) / PASO))); const x = Math.round((p.x - g.OX - MX - offX) / M); return { f: fila, x: Math.max(0, Math.min(f.mpf - mod, x)) }; };
    svg.addEventListener("dragover", e => e.preventDefault());
    svg.addEventListener("drop", e => { e.preventDefault(); const vi = e.dataTransfer.getData("text/fr"), v = VARS[+vi]; if (vi === "" || !v || modo === "sim" || K[v.k].z) return; const m = modOf({ k: v.k, p: pDe(v) }), p = aPunto(e.clientX, e.clientY), c = celda(p, m, m * M / 2); agregar(+vi, c.f, c.x); });

    /* Puntero: terminales, cables, dispositivos */
    function crearCable(a, b) {
      const ia = a.split(":")[0], ib = b.split(":")[0], ka = (f.items.find(o => o.id === ia) || {}).k;
      if (a === b || (ia === ib && CLS[ka] !== "junc")) return aviso("Unilo con otro dispositivo");
      if (f.cables.some(c => (c.a === a && c.b === b) || (c.a === b && c.b === a))) return;
      const T = tipoDe(a) === "X" ? tipoDe(b) : tipoDe(a); f.cables.push({ id: uid(), a, b, color: COLOR_AUTO[T] || "gris" }); selC = null; ABIERTOS.clear(); todo();
    }
    const NS = "http://www.w3.org/2000/svg", capturar = e => { try { svg.setPointerCapture(e.pointerId); } catch (x) { } };
    function dibujarMarco() {
      let r = svg.querySelector("#fr-marco"); if (!r) { r = document.createElementNS(NS, "rect"); r.id = "fr-marco"; r.setAttribute("fill", "rgba(249,160,27,.12)"); r.setAttribute("stroke", "#f9a01b"); r.setAttribute("stroke-width", ".9"); r.setAttribute("stroke-dasharray", "3 2"); svg.appendChild(r); }
      r.setAttribute("x", Math.min(marco.x0, marco.x1)); r.setAttribute("y", Math.min(marco.y0, marco.y1)); r.setAttribute("width", Math.abs(marco.x1 - marco.x0)); r.setAttribute("height", Math.abs(marco.y1 - marco.y0));
    }
    function terminarMarco() {
      const m = marco; marco = null; const r = svg.querySelector("#fr-marco"); if (r) r.remove();
      const x0 = Math.min(m.x0, m.x1), x1 = Math.max(m.x0, m.x1), y0 = Math.min(m.y0, m.y1), y1 = Math.max(m.y0, m.y1);
      if (x1 - x0 < 2 && y1 - y0 < 2) { if (!m.suma) { sel = null; multi = new Set(); selC = null; } pintar(); prop(); panelSim(); return; }
      const g = G(f), dentro = f.items.filter(o => { const p = pos(o, g, f), w = o.z === "c" ? LW : o.z === "a" ? 70 : modOf(o) * M, h = o.z === "c" ? LH : o.z === "a" ? TOP - 18 : H; return p.x < x1 && p.x + w > x0 && p.y < y1 && p.y + h > y0; });
      multi = new Set([...m.base, ...dentro.map(o => o.id)]); sel = multi.size ? [...multi][0] : null; selC = null; pintar(); prop();
    }
    svg.addEventListener("pointerdown", e => {
      const mas = e.target.closest(".fr-mas");
      if (mas && modo === "armar") { e.preventDefault(); const [r, x] = mas.dataset.mas.split(":").map(Number); if (previa) { previa = null; pintar(); } abrirMenu(r, x, e.clientX, e.clientY); return; }
      const term = e.target.closest(".fr-term");
      if (term && modo === "armar") { const oid = term.dataset.term.split(":")[0], o = f.items.find(q => q.id === oid);
        if (o && CLS[o.k] === "tap" && polosDe(o).length >= 2 && modOf(o) * M / polosDe(o).length < 12 && !ABIERTOS.has(oid)) { e.preventDefault(); ABIERTOS.add(oid); pintar(); aviso("Bornes desplegados: elegí uno"); return; } }
      if (!term && ABIERTOS.size && !previa) { ABIERTOS.clear(); pintar(); }
      if (term && modo === "armar") { const id = term.dataset.term; if (!previa) { previa = id; pintar(); } else { const a = previa; previa = null; crearCable(a, id); } return; }
      const cab = e.target.closest("[data-cable]");
      if (cab && modo === "armar") { selC = cab.dataset.cable; sel = null; multi = new Set(); prop(); pintar(); return; }
      const g = e.target.closest(".fr-dev");
      if (!g) {
        if (previa) { previa = null; pintar(); }
        if (modo === "armar") { const p = aPunto(e.clientX, e.clientY); marco = { x0: p.x, y0: p.y, x1: p.x, y1: p.y, suma: e.shiftKey, base: e.shiftKey ? new Set(multi) : new Set() }; selC = null; capturar(e); }
        else if (sel) { sel = null; multi = new Set(); pintar(); prop(); panelSim(); }
        return;
      }
      const o = f.items.find(i => i.id === g.dataset.id); if (!o) return;
      if (modo === "sim") {
        sel = o.id; multi = new Set([o.id]); const c = CLS[o.k];
        if (c === "prot") { if (sim.disparo[o.id]) { delete sim.disparo[o.id]; sim.cerrado[o.id] = true; sim.log.push({ t: sim.t, m: `Se rearmó ${K[o.k].d(o.p)}.` }); } else sim.cerrado[o.id] = sim.cerrado[o.id] === false; }
        else if (c === "sw") sim.cerrado[o.id] = sim.cerrado[o.id] === false;
        ultimaSig = ""; tick(true); panelSim(); return;
      }
      selC = null;
      if (e.shiftKey) { if (multi.has(o.id)) multi.delete(o.id); else multi.add(o.id); sel = multi.size ? (multi.has(o.id) ? o.id : [...multi][0]) : null; prop(); pintar(); return; }
      const yaDentro = multi.has(o.id) && multi.size > 1;
      if (!yaDentro) multi = new Set([o.id]);
      sel = o.id; prop();
      if (!enRiel(o)) { pintar(); return; }
      const grupo = f.items.filter(q => multi.has(q.id) && enRiel(q)).map(q => ({ it: q, f: q.f, x: q.x })), p = aPunto(e.clientX, e.clientY), gg = G(f);
      arrastre = { it: o, grupo, off: p.x - (gg.OX + MX + o.x * M), mov: false, ok: false, d: { f: 0, x: 0 }, antes: yaDentro }; capturar(e); pintar();
    });
    svg.addEventListener("pointermove", e => {
      if (marco) { const p = aPunto(e.clientX, e.clientY); marco.x1 = p.x; marco.y1 = p.y; dibujarMarco(); return; }
      if (previa) { const prev = svg.querySelector("#fr-prev"), a = svg._TM && svg._TM.get(previa); if (prev && a) { const p = aPunto(e.clientX, e.clientY); prev.setAttribute("d", caminoLibre(a.x, a.y, a.lado === "t" ? -1 : 1, p.x, p.y)); } return; }
      if (!arrastre) return;
      const p = aPunto(e.clientX, e.clientY), m = modOf(arrastre.it), c = celda(p, m, arrastre.off), base = arrastre.grupo.find(q => q.it === arrastre.it) || { f: arrastre.it.f, x: arrastre.it.x };
      const dF = c.f - base.f, dX = c.x - base.x, ids = new Set(arrastre.grupo.map(q => q.it.id));
      arrastre.mov = true; arrastre.d = { f: dF, x: dX }; arrastre.ok = arrastre.grupo.every(q => libre(f, q.f + dF, q.x + dX, modOf(q.it), ids));
      svg.querySelectorAll(".fr-ghost").forEach(x => x.remove()); const gg = G(f);
      arrastre.grupo.forEach(q => { const r = document.createElementNS(NS, "rect"); r.setAttribute("class", "fr-ghost"); r.setAttribute("rx", "2.6"); r.setAttribute("stroke-width", "1.2"); r.setAttribute("stroke-dasharray", "3 2");
        r.setAttribute("x", gg.OX + MX + (q.x + dX) * M); r.setAttribute("y", TOP + MY + (q.f + dF) * PASO + PASO / 2 - H / 2); r.setAttribute("width", modOf(q.it) * M); r.setAttribute("height", H);
        r.setAttribute("fill", arrastre.ok ? "rgba(249,160,27,.22)" : "rgba(194,59,44,.25)"); r.setAttribute("stroke", arrastre.ok ? "#f9a01b" : "#c23b2c"); svg.appendChild(r); });
    });
    const soltar = () => {
      if (marco) return terminarMarco();
      if (!arrastre) return; const a = arrastre; arrastre = null;
      if (a.mov && a.ok && (a.d.f || a.d.x)) { a.grupo.forEach(q => { q.it.f = q.f + a.d.f; q.it.x = q.x + a.d.x; }); todo(); }
      else { if (!a.mov && a.antes) { multi = new Set([a.it.id]); sel = a.it.id; prop(); } pintar(); }
    };
    /* Etiqueta flotante junto al mouse: qué es cada conector y de qué circuito es el cable */
    const tip = document.createElement("div"); tip.className = "fr-ttip"; tip.hidden = true; document.body.appendChild(tip);
    const TIPN = { L1: "Fase 1 (L1)", L2: "Fase 2 (L2)", L3: "Fase 3 (L3)", N: "Neutro (N)", PE: "Tierra (PE)", X: "Borne" };
    let tipId = "";
    const textoTip = (id, esCable) => {
      if (esCable) { const c = f.cables.find(x => x.id === id); if (!c) return ""; const T = tipoDe(c.a) === "X" ? tipoDe(c.b) : tipoDe(c.a), cn = circuitos(f), k = cn.de.get(c.id), inf = k && cn.info.get(k), col = (COLORES[c.color || COLOR_AUTO[T] || "gris"] || ["Gris"])[0];
        return `<b>Cable ${inf ? "C" + inf.n : ""}${inf && inf.o.rot ? " · " + esc(inf.o.rot) : ""}</b><br>${TIPN[T] || "Cable"} · ${col}`; }
      const T = tipoDe(id), o = f.items.find(q => q.id === id.split(":")[0]); if (!o) return "";
      const dev = o.z ? K[o.k].n : K[o.k].d(o.p), lado = (/:([tb])/.exec(id) || [])[1], cab = f.cables.find(c => c.a === id || c.b === id);
      let cir = "Sin cable"; if (cab) { const cn = circuitos(f), k = cn.de.get(cab.id), inf = k && cn.info.get(k); cir = "Cable" + (inf ? " C" + inf.n + (inf.o.rot ? " · " + esc(inf.o.rot) : "") : " conectado"); }
      return `<b>${TIPN[T] || "Borne"}</b><br>${esc(dev)}${o.z ? "" : lado === "t" ? " · entrada" : " · salida"}<br><span style="opacity:.75">${cir}</span>`;
    };
    svg.addEventListener("pointermove", e => {
      if (!document.body.contains(el)) { tip.remove(); return; }
      if (arrastre || marco || e.buttons) { tip.hidden = true; return; }
      const t1 = e.target.closest && e.target.closest(".fr-term"), c1 = !t1 && e.target.closest && e.target.closest("[data-cable]");
      if (t1 && t1.dataset.multi) { const o = f.items.find(q => q.id === t1.dataset.term.split(":")[0]); if (tipId !== "multi:" + t1.dataset.term) { tipId = "multi:" + t1.dataset.term; tip.innerHTML = `<b>${esc(o ? K[o.k].n : "Borne")}</b><br>${esc(t1.dataset.multi)}<br><span style="opacity:.75">Tocá para desplegar los bornes</span>`; } tip.hidden = false; const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.min(innerWidth - w - 8, e.clientX + 16) + "px"; tip.style.top = Math.min(innerHeight - h - 8, e.clientY + 18) + "px"; return; }
      const id = t1 ? t1.dataset.term : c1 ? c1.dataset.cable : "";
      if (!id) { tip.hidden = true; tipId = ""; return; }
      if (id !== tipId) { tipId = id; tip.innerHTML = textoTip(id, !!c1); }
      tip.hidden = !tip.innerHTML; const w = tip.offsetWidth, h = tip.offsetHeight;
      tip.style.left = Math.min(innerWidth - w - 8, e.clientX + 16) + "px"; tip.style.top = Math.min(innerHeight - h - 8, e.clientY + 18) + "px";
    });
    svg.addEventListener("pointerleave", () => { tip.hidden = true; tipId = ""; });
    svg.addEventListener("pointerup", soltar); svg.addEventListener("pointercancel", soltar);
    document.addEventListener("keydown", function h(e) {
      if (!document.body.contains(el)) return document.removeEventListener("keydown", h);
      if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
      const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
      if (e.key === "Escape" && menu) { cerrarMenu(); return; }
      if (e.key === "Escape" && (zt || mano)) { zt = 0; mano = false; cursorHerr(); pintarRail(); return; }
      if (e.key === "Escape") { if (previa) { previa = null; pintar(); } else if (multi.size || selC) { multi = new Set(); sel = null; selC = null; pintar(); prop(); panelSim(); } return; }
      if (!ctrl && !e.altKey && k === "h") { alternarMano(); return; }
      if (!ctrl && !e.altKey && k === "z") { alternarZoom(e.shiftKey ? -1 : 1); return; }
      if (!ctrl && !e.altKey && k === "s") { cambiarModo("sim"); return; }
      if (!ctrl && !e.altKey && k === "a") { cambiarModo("armar"); return; }
      if (modo !== "armar") return;
      if (ctrl && k === "z" && !e.shiftKey) { e.preventDefault(); return deshacer(); }
      if (ctrl && (k === "y" || (k === "z" && e.shiftKey))) { e.preventDefault(); return rehacer(); }
      if (ctrl && k === "c") { e.preventDefault(); return copiar(); }
      if (ctrl && k === "x") { e.preventDefault(); return cortar(); }
      if (ctrl && k === "v") { e.preventDefault(); return pegar(); }
      if (ctrl && k === "d") { e.preventDefault(); copiar(); return pegar(); }
      if (ctrl && k === "a") { e.preventDefault(); return selTodo(); }
      if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); return borrarSel(); }
      const fl = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
      if (fl && multi.size && !ctrl) {
        e.preventDefault(); const grupo = f.items.filter(o => multi.has(o.id) && enRiel(o)); if (!grupo.length) return; const ids = new Set(grupo.map(o => o.id));
        if (grupo.every(o => libre(f, o.f + fl[0], o.x + fl[1], modOf(o), ids))) { grupo.forEach(o => { o.f += fl[0]; o.x += fl[1]; }); todo(); }
      }
    });
    el._exportar = () => {
      const cl = svg.cloneNode(true); cl.querySelectorAll(".fr-mas,.fr-ghost,#fr-prev,#fr-marco").forEach(x => x.remove());
      const s = cl.outerHTML.replace(/class="[^"]*"/g, "").replace(/style="[^"]*"/, "").replace("<svg ", '<svg width="1600" ');
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(['<?xml version="1.0" encoding="UTF-8"?>' + s], { type: "image/svg+xml" })); a.download = (tb.nombre || "tablero").replace(/[^\w-]+/g, "-") + "-frente.svg"; a.click();
    };
    hist = [snap()]; hpos = 0; hsig = hist[0];
    pintarTabs(); pintarRail();
    if (angosto.addEventListener) angosto.addEventListener("change", () => { if (document.body.contains(el)) pintarTabs(); });
    todo();
    let guardado = null; try { guardado = localStorage.getItem("fr-zoom"); } catch (e) { }
    requestAnimationFrame(() => { ajustar(); setTimeout(ajustar, 250); });
    return { exportar: el._exportar, _tick: tick, _modo: cambiarModo, _st: () => ({ f, sim, R }) };
  }
  window.Frente = { montar, contar: tb => (tb && tb.frente ? tb.frente.items.length : 0), buscarRotulo, ROTULOS,
    /* para pruebas */ _int: { K, VARS, pDe, modOf, polN, polTxt, polosDe, ubicar, correr, filtrarRotulos, envolver, circuitos, rutas, terminales, G, juncBornes, evaluar } };
})();
