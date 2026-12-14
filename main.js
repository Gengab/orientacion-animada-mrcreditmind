// Orientación MrCreditMind — animaciones e interacción

// Menú: se vuelve píldora al bajar y marca la sección en la que estás
const nav = document.getElementById('nav');
const links = [...document.querySelectorAll('.nav__links a')];
const onScrollNav = () => {
  nav.classList.toggle('is-scrolled', scrollY > 40);
  let actual = null;
  for (const a of links) {
    const s = document.querySelector(a.getAttribute('href'));
    if (s && s.getBoundingClientRect().top < innerHeight * 0.4) actual = a;
  }
  links.forEach(a => a.classList.toggle('is-active', a === actual));
};

// Mapa de 5 pasos: la línea y los círculos se llenan de naranja según bajas
const mapa = document.getElementById('mapa');
const pasosMapa = [...mapa.querySelectorAll('.map__step')];
const onScrollMapa = () => {
  const r = mapa.getBoundingClientRect();
  const inicio = innerHeight * 0.9;            // empieza cuando el mapa asoma por abajo
  const recorrido = innerHeight * 0.5 + r.height;
  const p = Math.min(1, Math.max(0, (inicio - r.top) / recorrido));
  mapa.style.setProperty('--p', p.toFixed(3));
  pasosMapa.forEach((el, i) => el.classList.toggle('is-on', p >= i / (pasosMapa.length - 1) - 0.001 && p > 0));
  avanzarZigzag(p);
};

// Celular: línea en zigzag que une los círculos (1→2 recta, 2→3 diagonal, 3→4, 4→5 diagonal) y se llena con el mismo avance
const NS = 'http://www.w3.org/2000/svg';
const zz = document.createElementNS(NS, 'svg'); zz.setAttribute('class', 'map__zigzag'); zz.setAttribute('aria-hidden', 'true');
const zzBase = document.createElementNS(NS, 'polyline'); zzBase.setAttribute('class', 'zz-base');
const zzFill = document.createElementNS(NS, 'polyline'); zzFill.setAttribute('class', 'zz-fill');
// máscara: la línea se corta donde hay texto, así pasa «por detrás» de los títulos
const zzMask = document.createElementNS(NS, 'mask'); zzMask.id = 'zzMask'; zzMask.setAttribute('maskUnits', 'userSpaceOnUse');
const zzDefs = document.createElementNS(NS, 'defs'); zzDefs.append(zzMask);
const zzG = document.createElementNS(NS, 'g'); zzG.setAttribute('mask', 'url(#zzMask)'); zzG.append(zzBase, zzFill);
zz.append(zzDefs, zzG); mapa.prepend(zz);
let zzTramos = [], zzTotal = 0;
const dibujarZigzag = () => {
  if (!matchMedia('(max-width: 760px)').matches) return;
  const base = mapa.getBoundingClientRect();
  const pts = pasosMapa.map(st => { const d = st.querySelector('.map__dot'); return [d.offsetLeft + st.offsetLeft + d.offsetWidth / 2, d.offsetTop + st.offsetTop + d.offsetHeight / 2]; });
  // el 5 va centrado: del 4 baja recto (por detrás de su texto) hasta debajo del texto y de ahí va en diagonal al 5
  const d = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  const camino = pts.slice(0, -1), ult = pts.at(-1), pen = pts.at(-2);
  const st4 = pasosMapa.at(-2);
  const codo = [pen[0], st4.offsetTop + st4.offsetHeight + 14];   // justo debajo de «Tu empresa, bien armada»
  camino.push(codo, ult);
  const txt = camino.map(q => q.join(',')).join(' ');
  zzBase.setAttribute('points', txt); zzFill.setAttribute('points', txt);
  const rect = (x, y, w, h, color) => { const r = document.createElementNS(NS, 'rect'); Object.entries({ x, y, width: w, height: h, fill: color }).forEach(([k, v]) => r.setAttribute(k, v)); return r; };
  zzMask.replaceChildren(rect(-50, -50, mapa.offsetWidth + 100, mapa.offsetHeight + 100, '#fff'));
  pasosMapa.forEach(st => st.querySelectorAll('strong, span:last-child').forEach(t => {
    const rg = document.createRange(); rg.selectNodeContents(t);
    [...rg.getClientRects()].forEach(r => zzMask.append(rect(r.left - base.left - 8, r.top - base.top - 5, r.width + 16, r.height + 10, '#000')));
  }));
  zzTramos = pts.slice(1, -1).map((q, i) => d(pts[i], q));
  zzTramos.push(d(pen, codo) + d(codo, ult));   // el último tramo = diagonal + bajada
  zzTotal = zzTramos.reduce((a, b) => a + b, 0);
  zzFill.style.strokeDasharray = zzTotal; 
  avanzarZigzag(parseFloat(getComputedStyle(mapa).getPropertyValue('--p')) || 0);
};
// el avance va por tramos para que la línea llegue a cada círculo justo cuando se enciende
function avanzarZigzag(p) {
  if (!zzTotal) return;
  const n = zzTramos.length, x = Math.min(n, p * n), i = Math.floor(x);
  const largo = zzTramos.slice(0, i).reduce((a, b) => a + b, 0) + (i < n ? (x - i) * zzTramos[i] : 0);
  zzFill.style.strokeDashoffset = zzTotal - largo;
}
dibujarZigzag();
addEventListener('resize', dibujarZigzag);
addEventListener('load', dibujarZigzag);

// Riel de tarjetas: posiciones medidas del PSD respecto a la etiqueta o el mapa de cada sección
const riel = document.getElementById('riel');
const rielTrack = riel.querySelector('.riel__track');
const rielCards = [...riel.querySelectorAll('.riel__card')];
const anclas = {
  quienes: () => document.querySelector('#quienes-somos .label'),   // centro de la tarjeta 40 px sobre la etiqueta
  camino: () => document.querySelector('#el-camino .label'),        // 107 px sobre la etiqueta
  mapa: () => mapa,                                                // 87 px sobre el mapa
};
const desfase = { quienes: -40, camino: -107, mapa: -87 };
let rielY = [];
// posición sin contar la animación de entrada (los .reveal arrancan 24 px más abajo)
const topEnZona = el => { let y = 0; while (el && el !== riel.offsetParent) { y += el.offsetTop; el = el.offsetParent; } return y; };
const colocarRiel = () => {
  rielY = rielCards.map(c => {
    const a = anclas[c.dataset.ancla]();
    const movil = matchMedia('(max-width: 760px)').matches;   // en celular todas a la misma distancia, justo encima del título
    const y = (c.dataset.ancla === 'mapa' ? topEnZona(a) : topEnZona(a) + a.offsetHeight / 2) + (movil ? -40 : desfase[c.dataset.ancla]);
    c.style.top = `${y - c.offsetHeight / 2}px`;
    // celular: la tarjeta va centrada sobre el título (el texto de la etiqueta, o el mapa), no pegada a la izquierda
    if (matchMedia('(max-width: 760px)').matches) {
      let r;
      const t = c.dataset.ancla === 'mapa' ? (a.querySelector('.map__step strong') || a) : a;   // en el mapa, su primer título («Análisis»)
      const rg = document.createRange(); rg.selectNodeContents(t); r = rg.getBoundingClientRect();
      c.style.left = `${r.left + r.width / 2 - riel.getBoundingClientRect().left - c.offsetWidth / 2}px`;
    } else c.style.left = '';
    return y;
  });
  rielTrack.style.top = `${rielY[0]}px`;
  rielTrack.style.height = `${rielY.at(-1) - rielY[0]}px`;
};
const onScrollRiel = () => {
  if (document.documentElement.classList.contains('estatico')) return;
  const base = riel.getBoundingClientRect().top;
  const frente = innerHeight * 0.6 - base;           // la punta de la línea va al 60 % de la pantalla
  const p = Math.min(1, Math.max(0, (frente - rielY[0]) / (rielY.at(-1) - rielY[0])));
  riel.style.setProperty('--p', p.toFixed(3));
  riel.classList.toggle('is-lleno', p >= 1);
  rielCards.forEach((c, i) => c.classList.toggle('is-on', frente >= rielY[i] - 10));
};
colocarRiel();
addEventListener('resize', () => { colocarRiel(); onScrollRiel(); });
addEventListener('load', () => { colocarRiel(); onScrollRiel(); });

let pendiente = false;
addEventListener('scroll', () => {
  if (pendiente) return;
  pendiente = true;
  requestAnimationFrame(() => { onScrollNav(); onScrollMapa(); onScrollRiel(); pendiente = false; });
}, { passive: true });
onScrollNav(); onScrollMapa(); onScrollRiel();

// Aparición al entrar en pantalla (en cascada dentro de cada bloque)
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const hermanos = [...e.target.parentElement.children].filter(n => n.classList.contains('reveal'));
    e.target.style.transitionDelay = `${Math.max(0, hermanos.indexOf(e.target)) * 80}ms`;
    e.target.classList.add('is-in');
    e.target.querySelectorAll?.('.fit__card').forEach(c => c.classList.add('is-in'));
    io.unobserve(e.target);
    setTimeout(() => { e.target.style.transitionDelay = ''; }, 1200);
  });
}, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// Etiqueta «Reproducir» que sigue al cursor sobre los videos
const cursor = document.getElementById('cursor');
let cx = 0, cy = 0, tx = 0, ty = 0, sobreVideo = false;
document.querySelectorAll('.video').forEach(v => {
  v.addEventListener('pointerenter', () => { sobreVideo = true; cursor.classList.add('is-on'); });
  v.addEventListener('pointerleave', () => { sobreVideo = false; cursor.classList.remove('is-on'); });
});
addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; });
(function seguir() {
  cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
  cursor.style.left = `${cx}px`; cursor.style.top = `${cy}px`;
  requestAnimationFrame(seguir);
})();

// Ventana del video: si el botón trae data-src, se reproduce; si no, aviso de «todavía no está subido»
const modal = document.getElementById('modal');
const modalFrame = modal.querySelector('.modal__frame');
const avisoSinVideo = modalFrame.innerHTML;
document.querySelectorAll('[data-video]').forEach(b => b.addEventListener('click', () => {
  document.getElementById('modalTitle').textContent = b.dataset.video;
  if (b.dataset.src) {
    modalFrame.innerHTML = '';
    const v = document.createElement('video');
    v.src = b.dataset.src; v.controls = true; v.autoplay = true; v.playsInline = true; v.preload = 'auto';
    modalFrame.appendChild(v);
  } else {
    modalFrame.innerHTML = avisoSinVideo;
  }
  modal.showModal();
}));
modal.addEventListener('close', () => { const v = modalFrame.querySelector('video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); } });
modal.querySelector('.modal__close').addEventListener('click', () => modal.close());
modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });

// Aviso para enlaces que todavía no existen
const toast = document.getElementById('toast');
let toastT;
const avisar = msg => {
  toast.textContent = msg;
  toast.classList.add('is-on');
  clearTimeout(toastT);
  toastT = setTimeout(() => toast.classList.remove('is-on'), 2400);
};
document.querySelectorAll('[data-pendiente]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  avisar(`${a.dataset.pendiente}: pendiente`);
}));

// Preguntas: solo una abierta a la vez
const items = [...document.querySelectorAll('.faq__item')];
items.forEach(d => d.addEventListener('toggle', () => {
  if (d.open) items.forEach(o => { if (o !== d) o.open = false; });
}));

// Zona para subir el reporte (sin servidor todavía: solo muestra el archivo elegido)
const drop = document.getElementById('drop');
const input = drop.querySelector('input');
const texto = drop.querySelector('.drop__text');
const elegido = f => {
  if (!f) return;
  texto.textContent = `${f.name} · listo para enviar`;
  drop.classList.add('is-done');
};
['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('is-over'); }));
['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('is-over'); }));
drop.addEventListener('drop', e => elegido(e.dataTransfer.files[0]));
input.addEventListener('change', () => elegido(input.files[0]));

// Pregunta en cualquier momento: botón flotante + tarjeta (sin servidor todavía)
const fab = document.getElementById('askFab');
const ask = document.getElementById('ask');
const askForm = document.getElementById('askForm');
const askOk = ask.querySelector('.ask__ok');
const abrirPregunta = () => {
  ask.hidden = false; fab.classList.add('is-open'); fab.setAttribute('aria-expanded', 'true');
  askForm.hidden = false; askOk.hidden = true;
  setTimeout(() => askForm.querySelector('input').focus(), 300);
};
const cerrarPregunta = () => { ask.hidden = true; fab.classList.remove('is-open'); fab.setAttribute('aria-expanded', 'false'); };
document.querySelectorAll('[data-pregunta]').forEach(b => b.addEventListener('click', abrirPregunta));
ask.querySelector('.ask__close').addEventListener('click', cerrarPregunta);
addEventListener('keydown', e => { if (e.key === 'Escape' && !ask.hidden) cerrarPregunta(); });
askForm.addEventListener('submit', e => {
  e.preventDefault();
  // TODO: enviar a donde decida el equipo (correo, WhatsApp, CRM)
  askForm.reset(); askForm.hidden = true; askOk.hidden = false;
  setTimeout(cerrarPregunta, 3200);
});
const onScrollFab = () => fab.classList.toggle('is-on', scrollY > innerHeight * 0.6);
addEventListener('scroll', onScrollFab, { passive: true }); onScrollFab();

// Notificaciones: se arrastran a la izquierda (como en el iPhone) y vuelven solas;
// cada tanto una se desliza sola para que se note que se puede
const notis = [...document.querySelectorAll('.noti')];
const ABRE = 130;
notis.forEach(n => {
  let x0 = null, dx = 0;
  n.addEventListener('pointerdown', e => { x0 = e.clientX; dx = 0; n.classList.add('is-arrastrando'); n.setPointerCapture(e.pointerId); });
  n.addEventListener('pointermove', e => {
    if (x0 === null) return;
    dx = Math.min(0, e.clientX - x0);
    const x = dx < -ABRE ? -ABRE + (dx + ABRE) * 0.25 : dx;   // resistencia pasado el botón
    n.style.setProperty('--x', `${x}px`);
  });
  const soltar = () => {
    if (x0 === null) return;
    x0 = null; n.classList.remove('is-arrastrando');
    if (Math.abs(dx) < 6) { n.style.setProperty('--x', '0px'); irASubirReporte(); return; }   // toque = ir a subir el reporte
    n.style.setProperty('--x', dx < -ABRE / 2 ? `${-ABRE}px` : '0px');
    clearTimeout(n._t); n._t = setTimeout(() => n.style.setProperty('--x', '0px'), 1800);
  };
  n.addEventListener('pointerup', soltar);
  n.addEventListener('pointercancel', soltar);
});
let turno = 0;
const pista = () => {
  const n = notis[turno++ % notis.length];
  if (!n || n.classList.contains('is-arrastrando')) return;
  const r = n.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;   // solo la que se ve
  n.style.setProperty('--x', `${-ABRE}px`);
  clearTimeout(n._t); n._t = setTimeout(() => n.style.setProperty('--x', '0px'), 1400);
};
if (notis.length && !location.search.includes('estatico')) { setTimeout(pista, 2200); setInterval(pista, 4000); }

// Modo revisión: ?estatico muestra todo sin animar (?estatico&p=0.5 fija el avance del mapa)
if (location.search.includes('estatico')) {
  document.documentElement.classList.add('estatico');
  const p = new URLSearchParams(location.search).get('p');
  if (p !== null) {
    mapa.style.setProperty('--p', p);
    pasosMapa.forEach((el, i) => el.classList.toggle('is-on', +p >= i / (pasosMapa.length - 1) - 0.001 && +p > 0));
  }
  document.querySelectorAll('.reveal, .fit__card, .step').forEach(el => el.classList.add('is-in'));
  riel.style.setProperty('--p', 1); riel.classList.add('is-lleno'); rielCards.forEach(c => c.classList.add('is-on'));
}
if (location.search.includes('pregunta')) { fab.classList.add('is-on'); abrirPregunta(); }

// «Cotizar mi servicio» → baja al paso 2 (subir el reporte) y lo resalta
document.querySelectorAll('[data-cotizar]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); irASubirReporte(); }));

// también la usan las notificaciones de Servicios (un toque sin arrastrar)
function irASubirReporte() {
  document.getElementById('siguiente-paso').scrollIntoView({ behavior: 'smooth', block: 'start' });   // la sección entera cabe en pantalla
  const drop = document.getElementById('drop');
  drop.classList.remove('is-llamando');
  setTimeout(() => { void drop.offsetWidth; drop.classList.add('is-llamando'); }, 600);   // cuando ya terminó de bajar
}
