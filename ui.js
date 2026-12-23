// Pestañas y carrusel. Sin JS, las secciones se ven completas una bajo otra.
document.querySelectorAll('.pestanas').forEach((grupo, g) => {
  const paneles = [...grupo.querySelectorAll(':scope > [data-tab]')];
  const barra = document.createElement('div');
  barra.className = 'barra-tabs';
  barra.setAttribute('role', 'tablist');
  barra.setAttribute('aria-label', grupo.dataset.nombre);
  const botones = paneles.map((panel, i) => {
    const b = barra.appendChild(document.createElement('button'));
    b.type = 'button';
    b.textContent = panel.dataset.tab;
    b.id = `tab-${g}-${i}`;
    panel.id = `panel-${g}-${i}`;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', b.id);
    panel.tabIndex = 0;
    b.addEventListener('click', () => abrir(i));
    return b;
  });
  const abrir = n => botones.forEach((b, i) => {
    b.setAttribute('aria-selected', i === n);
    b.tabIndex = i === n ? 0 : -1;
    paneles[i].hidden = i !== n;
  });
  barra.addEventListener('keydown', e => {
    const paso = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!paso) return;
    const n = (botones.indexOf(e.target) + paso + botones.length) % botones.length;
    abrir(n);
    botones[n].focus();
  });
  grupo.prepend(barra);
  grupo.classList.add('con-tabs');
  abrir(0);
});

// Sala de video: el reproductor se carga solo al hacer clic; sin JS los enlaces abren YouTube.
const cine = document.querySelector('.cine');
if (cine) {
  const escenario = cine.querySelector('.escenario');
  const cartel = cine.querySelector('.cartel');
  const enlaces = [...cine.querySelectorAll('.lista a')];
  const reproducir = a => {
    const { id, titulo, nota } = a.dataset;
    enlaces.forEach(e => e.toggleAttribute('aria-current', e === a));
    cartel.querySelector('small').textContent = nota;
    cartel.querySelector('strong').textContent = titulo;
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    f.title = titulo;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    escenario.replaceChildren(f);
    cine.classList.add('sonando');
    // en pantallas angostas la lista queda debajo: vuelve a mostrar el escenario
    if (escenario.getBoundingClientRect().top < 0) escenario.scrollIntoView({ block: 'start' });
  };
  cine.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    reproducir(enlaces.find(x => x.dataset.id === a.dataset.id));
  });
}

// Menú móvil: se cierra al elegir una sección
const menu = document.getElementById('menu');
menu?.addEventListener('click', e => { if (e.target.closest('a') && menu.matches(':popover-open')) menu.hidePopover(); });

const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Fichas: un toque alterna foto e instrumento
const fichas = [...document.querySelectorAll('.ficha')];
const mostrar = (ficha, ver) => {
  ficha.classList.toggle('ver', ver);
  ficha.querySelector('.girar').setAttribute('aria-pressed', ver);
};
let demo = [];
const cancelarDemo = () => demo.splice(0).forEach(clearTimeout);
fichas.forEach(ficha => {
  const boton = ficha.querySelector('.girar');
  boton.hidden = false;
  boton.addEventListener('click', () => {
    cancelarDemo();
    const ver = !ficha.classList.contains('ver');
    fichas.forEach(f => mostrar(f, f === ficha && ver));
  });
  ficha.addEventListener('pointerenter', () => { cancelarDemo(); fichas.forEach(f => f !== ficha && mostrar(f, false)); });
});

if ('IntersectionObserver' in window) {
  // Muestra una sola vez, en ola, que las fichas esconden un instrumento
  const lista = document.querySelector('.integrantes');
  if (lista && !quieto) new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    fichas.forEach((f, i) => demo.push(
      setTimeout(mostrar, 500 + i * 400, f, true),
      setTimeout(mostrar, 2100 + i * 400, f, false)));
  }, { threshold: .7 }).observe(lista);

  // Pausa lo que se mueve en bucle cuando no se ve
  const vigia = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('quieto', !e.isIntersecting)));
  document.querySelectorAll('.portada, .cinta, .tira').forEach(el => vigia.observe(el));
}

// Avisos con fecha: cuánto falta, y aviso cuando ya pasó
document.querySelectorAll('.boleto[data-fecha]').forEach(boleto => {
  const cuenta = boleto.querySelector('.cuenta'), fecha = new Date(boleto.dataset.fecha);
  const pintar = () => {
    const min = Math.ceil((fecha - Date.now()) / 60000), d = Math.floor(min / 1440), h = Math.floor(min / 60) % 24;
    cuenta.textContent = min <= 0 ? 'Esta rifa ya se realizó'
      : d ? `Faltan ${d} d ${h} h` : h ? `¡Es hoy! Faltan ${h} h ${min % 60} min` : `¡Faltan ${min} min!`;
    cuenta.hidden = false;
  };
  pintar();
  setInterval(pintar, 60000);
});

// Globo de la rifa: solo sobre la portada, se puede cerrar y desaparece cuando pasa la fecha
const globo = document.querySelector('.globo');
const rifa = document.querySelector('.boleto[data-fecha]');
if (globo && rifa && Date.now() < new Date(rifa.dataset.fecha)) {
  globo.hidden = false;
  globo.querySelector('button').addEventListener('click', () => globo.remove());
  const portada = document.querySelector('.portada');
  if (portada && 'IntersectionObserver' in window)
    new IntersectionObserver(([e]) => globo.classList.toggle('fuera', e.intersectionRatio < .35), { threshold: [0, .35] }).observe(portada);
}
