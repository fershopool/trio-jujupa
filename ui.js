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

// Fechas: cuenta regresiva, "en vivo" mientras dura y despedida al terminar
const fin = boleto => +new Date(boleto.dataset.fecha) + boleto.dataset.horas * 36e5;
document.querySelectorAll('.boleto[data-fecha]').forEach(boleto => {
  const cuenta = boleto.querySelector('.cuenta'), ya = boleto.querySelector('.ya'), fecha = new Date(boleto.dataset.fecha);
  const pintar = () => {
    const seg = Math.max(0, Math.ceil((fecha - Date.now()) / 1000));
    if (cuenta) cuenta.hidden = !seg;
    ya.hidden = !!seg;
    ya.classList.toggle('envivo', !seg && Date.now() < fin(boleto));
    if (!seg) ya.textContent = Date.now() < fin(boleto) ? boleto.dataset.vivo : boleto.dataset.fin;
    if (!cuenta || !seg) return;
    const valor = { d: seg / 86400, h: seg / 3600 % 24, m: seg / 60 % 60, s: seg % 60 };
    cuenta.querySelectorAll('b').forEach(b => {
      const u = b.dataset.u, texto = String(Math.floor(valor[u])).padStart(u === 'd' ? 1 : 2, '0');
      if (b.textContent === texto) return;
      b.textContent = texto;
      if (!quieto) b.animate([{ opacity: 0, translate: '0 -35%' }, { opacity: 1, translate: '0 0' }], { duration: 300, easing: 'ease-out' });
    });
  };
  setInterval(pintar, 1000);
  pintar();
});

// Globo: anuncia la siguiente fecha sobre la portada y se puede cerrar
const globo = document.querySelector('.globo');
const proxima = [...document.querySelectorAll('.boleto[data-fecha]')].find(b => Date.now() < fin(b));
if (globo && proxima) {
  const dia = proxima.querySelector('.talon b').textContent, mes = proxima.querySelector('.talon span').textContent;
  globo.querySelector('textPath').textContent = proxima.dataset.sello + ' ✦ Toca aquí ✦';
  globo.querySelector('a b').firstChild.textContent = dia;
  globo.querySelector('a small').textContent = mes.slice(0, 3);
  globo.querySelector('a').setAttribute('aria-label', `${proxima.querySelector('h3').textContent}, ${dia} de ${mes}. Ver fecha`);
  globo.hidden = false;
  globo.querySelector('button').addEventListener('click', () => globo.remove());
  const portada = document.querySelector('.portada');
  if (portada && 'IntersectionObserver' in window)
    new IntersectionObserver(([e]) => globo.classList.toggle('fuera', e.intersectionRatio < .35), { threshold: [0, .35] }).observe(portada);
}
