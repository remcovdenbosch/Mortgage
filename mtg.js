// Loan maths. Rates are % per month, as in the credit offer. Annual = (1 + monthly)^12 - 1.
(function (root) {
  const toA = (m) => (Math.pow(1 + m / 100, 12) - 1) * 100;
  const toM = (a) => (Math.pow(1 + a / 100, 1 / 12) - 1) * 100;
  const ann = (P, r, n) => n <= 0 ? 0 : (r === 0 ? P / n : P * r / (1 - Math.pow(1 + r, -n)));
  // Payments fall on the last day of each month.
  const eom = (s, k) => { const d = new Date(s + 'T00:00:00Z'); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + k + 1, 0)).toISOString().slice(0, 10); };
  const todayStr = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

  // New monthly variable rate for a monthly index C, from the previous monthly rate (cap, floor, 2x start, no-change band).
  const revRate = (p, idxM, prevM) => {
    let r = p.var_rate + (idxM - p.var_ref_index);
    r = Math.max(p.var_floor_rate, Math.min(p.var_cap_rate, r, 2 * p.var_rate));
    if (prevM != null && Math.abs(r - prevM) <= p.var_min_change) return prevM;
    return r;
  };
  // Index C that gives a wanted monthly rate.
  const idxForRate = (p, rateM) => rateM - p.var_rate + p.var_ref_index;

  // extras: [{date:'YYYY-MM-DD', part:'fixed'|'var', amount}] applied just before the first instalment on/after their date; term kept, payment lowered.
  function simulate(p, idxM, extras, today) {
    today = today || todayStr();
    extras = (extras || []).slice().sort((a, b) => a.date < b.date ? -1 : 1);
    let paidN = 0; while (eom(p.first_payment, paidN) <= today && paidN < 400) paidN++;
    const N = Math.max(p.fixed_term, p.var_term);
    let fb = p.fixed_amount, vb = p.var_amount;
    const fr = p.fixed_rate / 100; let vm = p.var_rate, vr = vm / 100;
    let fp = ann(fb, fr, p.fixed_term), vp = ann(vb, vr, p.var_term);
    const rows = []; let prevDate = '0000-00-00';
    for (let n = 1; n <= N; n++) {
      const date = eom(p.first_payment, n - 1);
      let xf = 0, xv = 0;
      extras.forEach((e) => { if (e.date > prevDate && e.date <= date) { if (e.part === 'var') xv += +e.amount; else xf += +e.amount; } });
      if (xf > 0 && fb > 0 && n <= p.fixed_term) { xf = Math.min(xf, fb); fb -= xf; fp = ann(fb, fr, p.fixed_term - n + 1); } else xf = 0;
      if (xv > 0 && vb > 0 && n <= p.var_term) { xv = Math.min(xv, vb); vb -= xv; vp = ann(vb, vr, p.var_term - n + 1); } else xv = 0;
      let revised = false;
      if (n > 1 && (n - 1) % p.var_period === 0 && n <= p.var_term) {
        const nm = revRate(p, idxM, vm);
        revised = true;
        if (nm !== vm) { vm = nm; vr = vm / 100; vp = ann(vb, vr, p.var_term - n + 1); }
      }
      const fi = n <= p.fixed_term ? fb * fr : 0, vi = n <= p.var_term ? vb * vr : 0;
      const fpay = n <= p.fixed_term ? Math.min(fp, fb + fi) : 0, vpay = n <= p.var_term ? Math.min(vp, vb + vi) : 0;
      fb = Math.max(0, fb + fi - fpay); vb = Math.max(0, vb + vi - vpay);
      // First instalment also carries interest for the broken period before the first full month.
      const fx = n === 1 ? (p.first_extra_fixed || 0) : 0, vx = n === 1 ? (p.first_extra_var || 0) : 0;
      rows.push({ n, date, fixed_pay: fpay + fx, var_pay: vpay + vx, fixed_int: fi + fx, var_int: vi + vx,
        fixed_bal: fb, var_bal: vb, var_rate_m: vm, extra: xf + xv, revised, paid: n <= paidN });
      prevDate = date;
    }
    return { rows, paidN };
  }
  const houseAt = (p, growth, date) => p.house_value * Math.pow(1 + growth / 100, (new Date(date) - new Date(p.purchase_date)) / 31557600000);

  const api = { toA, toM, ann, eom, todayStr, revRate, idxForRate, simulate, houseAt };
  if (typeof module !== 'undefined') module.exports = api; else root.MTG = api;
})(this);
