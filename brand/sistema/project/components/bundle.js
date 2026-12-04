/* @ds-bundle: {"format":4,"namespace":"Ductila","components":[{"name":"Logotipo"},{"name":"Boton"},{"name":"Segmento"},{"name":"Tarjeta"},{"name":"Veredicto"},{"name":"Insignia"},{"name":"Componente"},{"name":"Campo"},{"name":"Hallazgo"},{"name":"Comparacion"},{"name":"Grafica"}]} */
/* Ductila: componentes del sistema. React sin JSX: el marco carga React 18 global y nada se compila. */
(function (global) {
  var h = React.createElement;
  function clases() { return Array.prototype.slice.call(arguments).filter(Boolean).join(' '); }

  /* El logotipo. Junto a la palabra, el símbolo ES la primera letra: ocupa el lugar de la d y sigue «uctila».
     El dibujo sale de brand/logo-parts.json, que genera brand/build-brand.mjs. */
  var LOGO = {"width":139,"height":64,"transform":"translate(-2.50 15.18) scale(0.6427)","stroke":9.38,"bowl":{"cx":25,"cy":40,"r":13.31},"stem":"M38.31 58V19.19","bend":"M38.31 19.19Q38.31 11.19 54.81 11.19","word":"M39.03 52.46L39.03 52.46Q36.09 52.46 33.81 51.22Q31.53 49.98 30.24 47.77Q28.96 45.56 28.96 42.66L28.96 42.66L28.96 29.78L35.03 29.78L35.03 42.52Q35.03 43.90 35.49 44.89Q35.95 45.88 36.87 46.39Q37.79 46.89 39.03 46.89L39.03 46.89Q40.92 46.89 41.97 45.74Q43.03 44.59 43.03 42.52L43.03 42.52L43.03 29.78L49.06 29.78L49.06 42.66Q49.06 45.61 47.79 47.81Q46.53 50.02 44.25 51.24Q41.97 52.46 39.03 52.46ZM63.41 52.46L63.41 52.46Q60.01 52.46 57.29 50.94Q54.58 49.42 53.01 46.80Q51.45 44.18 51.45 40.91L51.45 40.91Q51.45 37.60 53.01 34.98Q54.58 32.36 57.31 30.82Q60.05 29.28 63.41 29.28L63.41 29.28Q66.03 29.28 68.24 30.24Q70.45 31.21 72.06 33.00L72.06 33.00L68.19 36.91Q67.32 35.95 66.10 35.44Q64.88 34.93 63.41 34.93L63.41 34.93Q61.75 34.93 60.44 35.69Q59.13 36.45 58.37 37.76Q57.61 39.07 57.61 40.87L57.61 40.87Q57.61 42.62 58.37 43.97Q59.13 45.33 60.44 46.09Q61.75 46.85 63.41 46.85L63.41 46.85Q64.93 46.85 66.15 46.32Q67.37 45.79 68.24 44.78L68.24 44.78L72.15 48.69Q70.45 50.53 68.24 51.49Q66.03 52.46 63.41 52.46ZM83.93 52L77.90 52L77.90 35.07L72.70 35.07L72.70 29.78L77.90 29.78L77.90 20.54L83.93 20.54L83.93 29.78L89.12 29.78L89.12 35.07L83.93 35.07L83.93 52ZM97.68 52L91.61 52L91.61 29.78L97.68 29.78L97.68 52ZM94.64 26.19L94.64 26.19Q93.17 26.19 92.21 25.21Q91.24 24.22 91.24 22.74L91.24 22.74Q91.24 21.32 92.21 20.31Q93.17 19.29 94.64 19.29L94.64 19.29Q96.16 19.29 97.10 20.31Q98.05 21.32 98.05 22.74L98.05 22.74Q98.05 24.22 97.10 25.21Q96.16 26.19 94.64 26.19ZM108.12 52L102.10 52L102.10 18.74L108.12 18.74L108.12 52ZM121.83 52.46L121.83 52.46Q118.79 52.46 116.36 50.94Q113.92 49.42 112.54 46.80Q111.16 44.18 111.16 40.91L111.16 40.91Q111.16 37.60 112.54 34.98Q113.92 32.36 116.36 30.84Q118.79 29.32 121.83 29.32L121.83 29.32Q124.22 29.32 126.11 30.29L126.11 30.29Q127.35 30.93 128.27 31.90L128.27 31.90L128.27 29.78L134.25 29.78L134.25 52L128.27 52L128.27 49.84Q127.35 50.80 126.11 51.45L126.11 51.45Q124.22 52.46 121.83 52.46ZM122.93 46.89L122.93 46.89Q125.46 46.89 127.03 45.22Q128.59 43.54 128.59 40.87L128.59 40.87Q128.59 39.12 127.88 37.76Q127.17 36.41 125.90 35.65Q124.64 34.89 122.93 34.89L122.93 34.89Q121.28 34.89 120.01 35.65Q118.75 36.41 118.03 37.76Q117.32 39.12 117.32 40.87L117.32 40.87Q117.32 42.66 118.03 44.02Q118.75 45.38 120.01 46.13Q121.28 46.89 122.93 46.89Z"};
  function Logotipo(p) {
    p = p || {};
    var alto = p.alto || 28;
    if (p.soloSimbolo) {
      return h('svg', { className: 'du-logo', viewBox: '0 0 64 64', width: alto, height: alto, role: 'img', 'aria-label': 'Ductila' },
        h('circle', { className: 'tallo', cx: 25, cy: 40, r: 14.5, fill: 'none', strokeWidth: 7 }),
        h('path', { className: 'tallo', d: 'M39.5 54.5V27', fill: 'none', strokeWidth: 7, strokeLinecap: 'round' }),
        h('path', { className: 'doblez', d: 'M39.5 27Q39.5 10 56 10', fill: 'none', strokeWidth: 7, strokeLinecap: 'round' }));
    }
    return h('svg', { className: 'du-logo', viewBox: '0 0 ' + LOGO.width + ' ' + LOGO.height, width: alto * LOGO.width / LOGO.height, height: alto, role: 'img', 'aria-label': 'Ductila' },
      h('g', { transform: LOGO.transform, fill: 'none', strokeWidth: LOGO.stroke },
        h('circle', { className: 'tallo', cx: LOGO.bowl.cx, cy: LOGO.bowl.cy, r: LOGO.bowl.r }),
        h('path', { className: 'tallo', d: LOGO.stem }),
        h('path', { className: 'doblez', d: LOGO.bend, strokeLinecap: 'round' })),
      h('path', { className: 'palabra', d: LOGO.word }));
  }

  /* `principal` una vez por pantalla: la acción que hace avanzar (Correr, Comparar, Crear link). */
  function Boton(p) {
    p = p || {};
    return h('button', { type: 'button', disabled: p.deshabilitado, onClick: p.alTocar,
      className: clases('du-boton', p.variante && 'du-boton--' + p.variante, p.chico && 'du-boton--chico') }, p.children);
  }

  /* Elegir una vista entre dos o tres. El elegido lo dice aria-pressed, no solo el color. */
  function Segmento(p) {
    p = p || {};
    var estado = React.useState(p.elegido || (p.opciones || [])[0]), elegido = estado[0], elegir = estado[1];
    return h('div', { className: 'du-segmento', role: 'group', 'aria-label': p.rotulo },
      (p.opciones || []).map(function (o) {
        return h('button', { key: o, type: 'button', 'aria-pressed': o === elegido ? 'true' : 'false', onClick: function () { elegir(o); } }, o);
      }));
  }

  function Tarjeta(p) {
    p = p || {};
    return h('div', { className: clases('du-tarjeta', p.className) }, p.titulo ? h('h3', null, p.titulo) : null, p.children);
  }

  /* El resultado de una corrida. `estado`: aguanto, fragil o nada (sin correr). Los supuestos van siempre. */
  var PALABRA = { aguanto: 'Aguantó', fragil: 'No aguantó' };
  function Veredicto(p) {
    p = p || {};
    return h('div', { className: clases('du-veredicto', p.estado && 'du-veredicto--' + p.estado), role: 'status' },
      h('strong', null, p.palabra || PALABRA[p.estado] || 'Sin correr'),
      p.requisitos ? h('ul', null, p.requisitos.map(function (r, i) {
        return h('li', { key: i, className: r.cumple ? 'si' : 'no' }, r.texto);
      })) : null,
      p.supuestos ? h('p', { className: 'du-supuestos' }, p.supuestos) : null);
  }

  function Insignia(p) {
    p = p || {};
    return h('span', { className: clases('du-insignia', p.tono && 'du-insignia--' + p.tono) }, p.children);
  }

  /* Un componente del lienzo. `estado`: holgado, cede o sobrecargado; el borde lo dice y las cifras lo confirman. */
  function Componente(p) {
    p = p || {};
    return h('div', { className: clases('du-comp', p.cliente && 'du-comp--cliente', p.estado && 'du-comp--' + p.estado, p.elegido && 'du-comp--elegido') },
      h('div', { className: 'du-comp__cabeza' },
        h('span', { className: 'du-comp__tipo' }, p.tipo),
        p.zona ? h('span', { className: 'du-comp__zona', title: 'Zona ' + p.zona }, p.zona) : null),
      h('span', { className: 'du-comp__nombre' }, p.nombre),
      p.uso != null || p.cola != null ? h('div', { className: 'du-comp__cifras' },
        p.uso != null ? h('div', { className: 'du-barra' }, h('i', { style: { width: Math.min(100, p.uso) + '%' } }), h('span', null, 'uso ' + p.uso + ' %')) : null,
        p.cola != null ? h('div', { className: 'du-barra du-barra--cola' }, h('i', { style: { width: Math.min(100, 100 * p.cola / (p.limite || 1)) + '%' } }), h('span', null, 'cola ' + p.cola + ' / ' + p.limite)) : null) : null);
  }

  /* Un ajuste del inspector: rótulo a la izquierda, valor a la derecha, y la unidad en el rótulo. */
  function Campo(p) {
    p = p || {};
    var id = 'campo-' + String(p.rotulo).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return h('label', { className: 'du-campo', htmlFor: id },
      h('span', null, p.rotulo),
      p.opciones
        ? h('select', { id: id, defaultValue: p.valor }, p.opciones.map(function (o) { return h('option', { key: o }, o); }))
        : h('input', { id: id, type: p.tipo || 'number', defaultValue: p.valor, min: p.minimo }),
      p.ayuda ? h('small', null, p.ayuda) : null);
  }

  /* Lo que la revisión del diseño encontró. `tipo`: riesgo, nota o estructura. */
  var TIPO = { riesgo: 'Riesgo', nota: 'Nota', estructura: 'Estructura' };
  function Hallazgo(p) {
    p = p || {};
    return h('li', { className: clases('du-hallazgo', 'du-hallazgo--' + (p.tipo || 'nota')) },
      h('em', null, TIPO[p.tipo || 'nota'] + ' · ' + p.donde), h('span', null, p.children));
  }

  /* Dos diseños lado a lado, las mismas filas. A en cobre, B en petróleo. */
  function Comparacion(p) {
    p = p || {};
    return h('table', { className: 'du-comparacion' },
      h('thead', null, h('tr', null, h('th', null), h('th', { className: 'a' }, 'A · ' + p.a), h('th', { className: 'b' }, 'B · ' + p.b))),
      h('tbody', null, (p.filas || []).map(function (f, i) {
        return h('tr', { key: i }, h('th', { scope: 'row' }, f[0]), h('td', null, f[1]), h('td', null, f[2]));
      })));
  }

  /* Solicitudes por segundo en el tiempo: lo que llega (punteado) y lo atendido (lleno). */
  function Grafica(p) {
    p = p || {};
    var W = 560, H = 170, m = { l: 34, r: 8, t: 8, b: 20 }, max = p.maximo || 1, n = (p.llegadas || []).length;
    function x(i) { return m.l + (W - m.l - m.r) * i / Math.max(1, n - 1); }
    function y(v) { return H - m.b - (H - m.t - m.b) * v / max; }
    function linea(serie) { return (serie || []).map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join(''); }
    var marcas = [0, max / 2, max];
    return h('figure', { className: 'du-grafica' },
      h('figcaption', null, p.titulo || 'Solicitudes por segundo'),
      h('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': p.dicho },
        p.ventana ? h('rect', { className: 'ventana', x: x(p.ventana[0]), y: m.t, width: x(p.ventana[1]) - x(p.ventana[0]), height: H - m.t - m.b }) : null,
        marcas.map(function (v) { return h('g', { key: v }, h('line', { className: 'rejilla', x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }), h('text', { className: 'eje', x: m.l - 6, y: y(v) + 4, textAnchor: 'end' }, v)); }),
        h('path', { className: 'llegadas', d: linea(p.llegadas) }),
        p.atendidasA ? h('path', { className: 'atendidas-a', d: linea(p.atendidasA) }) : null,
        h('path', { className: 'atendidas', d: linea(p.atendidas) }),
        p.fallo != null ? h('rect', { className: 'fallo', x: x(p.fallo) - 2, y: H - m.b, width: 4, height: 6 }) : null,
        p.cursor != null ? h('line', { className: 'cursor', x1: x(p.cursor), x2: x(p.cursor), y1: m.t, y2: H - m.b }) : null),
      h('div', { className: 'du-leyenda' },
        h('span', null, h('i', { className: 'l' }), 'Llegan'),
        p.atendidasA ? h('span', null, h('i', { className: 'a' }), 'Atendidas, A') : null,
        h('span', null, h('i', null), p.atendidasA ? 'Atendidas, B' : 'Atendidas')));
  }

  global.Ductila = { Logotipo: Logotipo, Boton: Boton, Segmento: Segmento, Tarjeta: Tarjeta, Veredicto: Veredicto, Insignia: Insignia,
    Componente: Componente, Campo: Campo, Hallazgo: Hallazgo, Comparacion: Comparacion, Grafica: Grafica };
})(window);
