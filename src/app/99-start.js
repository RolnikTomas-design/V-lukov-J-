function renderAll() { closeZnPicker(); fillLogos(); renderMeta(); renderFormat(); renderCarriers(); renderTabs(); renderEditor(); renderPreview(); }
window.__vjr = { get P() { return P; }, buildPages, pripominkaUrl, svgToJpeg, rowsToDirection, mergeDirection, parseCSV, directionToRows, rowsToCSV, demoProject, reset: () => { P = demoProject(); cur = 0; renderAll(); }, emptyProject: emptyProject2, syncMirrors, pdfPages, loadJr, jrFind, jrDirection, jrData: () => JR, renderEditor, jrCisloMatch, shiftTime, nextCislo };
window.__jrRes = () => JR_RES;
// Čitelnost: u zkráceného pole (hodnota, nápověda nebo vybraná položka se nevejde) ukázat celý text v bublině
function fullTextTip(el) {
  if (!el || !/^(INPUT|SELECT)$/.test(el.tagName) || (el.tagName === 'INPUT' && !/^(text|search|)$/.test(el.type))) return;
  if (el.dataset.help === undefined) el.dataset.help = el.title || '';
  const txt = el.tagName === 'SELECT' ? (el.selectedOptions[0]?.textContent || '') : (el.value || el.placeholder || '');
  let over = false;
  if (el.tagName === 'SELECT') { const c = fullTextTip.c || (fullTextTip.c = document.createElement('canvas').getContext('2d')), cs = getComputedStyle(el); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; over = c.measureText(txt).width > el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 20; }
  else if (el.value) over = el.scrollWidth > el.clientWidth + 1;
  else { const c = fullTextTip.c || (fullTextTip.c = document.createElement('canvas').getContext('2d')), cs = getComputedStyle(el); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; over = c.measureText(txt).width > el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); }
  const help = el.dataset.help;
  el.title = over && txt ? (help && help !== txt ? txt + '\n\n' + help : txt) : help;
}
['mouseover', 'focusin'].forEach(ev => document.addEventListener(ev, e => fullTextTip(e.target), true));
renderAll();
}
