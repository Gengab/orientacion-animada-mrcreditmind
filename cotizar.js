// Cotizar mis servicios — misma interacción que la orientación (menú, apariciones, video, subir reporte, pregunta)

// Aviso para enlaces que todavía no existen (agendar llamada)
const toast = document.createElement('div'); toast.className = 'toast'; toast.setAttribute('role', 'status'); document.body.appendChild(toast);
let toastT;
const avisar = msg => { toast.textContent = msg; toast.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('is-on'), 2400); };
document.querySelectorAll('[data-pendiente]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); avisar(`${a.dataset.pendiente}: pendiente`); }));

const nav = document.getElementById('nav');
const onScrollNav = () => nav.classList.toggle('is-scrolled', scrollY > 40);
addEventListener('scroll', onScrollNav, { passive: true }); onScrollNav();

// Aparición al entrar en pantalla
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const hermanos = [...e.target.parentElement.children].filter(n => n.classList.contains('reveal'));
    e.target.style.transitionDelay = `${Math.max(0, hermanos.indexOf(e.target)) * 80}ms`;
    e.target.classList.add('is-in');
    io.unobserve(e.target);
    setTimeout(() => { e.target.style.transitionDelay = ''; }, 1200);
  });
}, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// Etiqueta «Reproducir» que sigue al cursor sobre el video
const cursor = document.getElementById('cursor');
let cx = 0, cy = 0, tx = 0, ty = 0;
document.querySelectorAll('.video').forEach(v => {
  v.addEventListener('pointerenter', () => cursor.classList.add('is-on'));
  v.addEventListener('pointerleave', () => cursor.classList.remove('is-on'));
});
addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; });
(function seguir() {
  cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
  cursor.style.left = `${cx}px`; cursor.style.top = `${cy}px`;
  requestAnimationFrame(seguir);
})();

// Video: se reproduce ahí mismo, dentro de su recuadro (sin ventana aparte)
document.querySelectorAll('[data-video]').forEach(b => b.addEventListener('click', () => {
  if (!b.dataset.src) { avisar('Video de Smart Credit: pendiente'); return; }
  const v = document.createElement('video');
  v.src = b.dataset.src; v.controls = true; v.autoplay = true; v.playsInline = true; v.preload = 'auto';
  v.className = 'video__en-linea';
  b.replaceWith(Object.assign(document.createElement('div'), { className: 'video video--en-linea' }));
  document.querySelector('.video--en-linea').appendChild(v);
  cursor.classList.remove('is-on');
  v.play().catch(() => {});
}));

// Subir el reporte (sin servidor todavía: solo muestra el archivo elegido)
const drop = document.getElementById('drop');
const input = drop.querySelector('input');
const texto = drop.querySelector('.drop__text');
const elegido = f => { if (!f) return; texto.textContent = `${f.name} · listo para enviar`; drop.classList.add('is-done'); };
['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('is-over'); }));
['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('is-over'); }));
drop.addEventListener('drop', e => elegido(e.dataTransfer.files[0]));
input.addEventListener('change', () => elegido(input.files[0]));

// «Tengo una pregunta»: botón fijo + tarjeta (sin servidor todavía)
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

// Modo revisión: ?estatico muestra todo sin animar
if (location.search.includes('estatico')) {
  document.documentElement.classList.add('estatico');
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-in'));
}


// «Ver el paso a paso»: el video de Smart Credit se abre dentro de la tarjeta del paso 1 y se reproduce ahí
const verPaso = document.getElementById('verPasoAPaso');
const pasoAPaso = document.getElementById('pasoAPaso');
verPaso.addEventListener('click', () => {
  const abrir = pasoAPaso.hidden;
  pasoAPaso.hidden = !abrir;
  verPaso.setAttribute('aria-expanded', String(abrir));
  const v = pasoAPaso.querySelector('video');
  if (abrir) { v.play().catch(() => {}); pasoAPaso.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  else v.pause();
});
