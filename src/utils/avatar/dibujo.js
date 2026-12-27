/**
 * Avatares planos de LaU por rasgos, en un lienzo de 1000 × 1000. La construcción es siempre la misma: cara ancha y baja,
 * casi media luna; ojos enormes en forma de huevo que miran de lado; boca chiquita; mejillas redondas cortadas por el
 * contorno, y el pelo en una sola masa que desborda el cuadro. Dibujo propio.
 * dibujar(rasgos) devuelve el cuerpo y, aparte, los ojos: la ficha los pone encima para que miren y parpadeen.
 */
import { corazon, esCalido, estrella, forma, luz, mezclar, rizo } from './forma'

const TINTA = '#0d0b12'
const AMARILLO = '#ffe62e'
const relleno = (d, c, mas = '') => `<path d="${d}" fill="${c}"${mas}/>`
const trazo = (d, c, g, mas = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round"${mas}/>`
const bola = (x, y, r, c, mas = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${mas}/>`
const bolas = (L, c) => L.map(([x, y, r]) => bola(x, y, r, c)).join('')
const arco = (cx, cy, rx, ry, desde, hasta, n, r) => Array.from({ length: n }, (_, i) => { const a = ((desde + ((hasta - desde) * i) / (n - 1)) * Math.PI) / 180; return [Math.round(cx + rx * Math.cos(a)), Math.round(cy + ry * Math.sin(a)), r] })
const lados = (L) => [...L, ...L.map((P) => P.map(([x, y]) => [990 - x, y]))]

const CARA = forma([[495, 430], [342, 470], [256, 590], [234, 730], [274, 828], [380, 906], [495, 930], [612, 906], [712, 822], [756, 730], [734, 590], [648, 470]])
const OJO = { x: [385, 596], y: 737, a: 71, b: 47 }

/* ---- Peinados ---- atras: la masa que cae por detrás · frente: lo que enmarca la cara · textura: mechones */
const GANCHO = [[468, 400, 1], [460, 330], [508, 280], [560, 306], [576, 354, 1], [540, 330], [506, 344], [504, 400, 1]]
const recogido = forma([[240, 734, 1], [222, 590], [296, 446], [495, 392], [694, 446], [768, 590], [752, 734, 1], [722, 618], [632, 540], [495, 516], [358, 540], [268, 618]])
const casquete = forma([[232, 740, 1], [214, 600], [268, 440], [495, 356], [722, 440], [776, 600], [760, 740, 1]])
const PELO = {
  ondas: (c, m) => ({
    atras: relleno(forma([[495, 384], [330, 392], [190, 520], [166, 660], [184, 688, 1], [84, 756], [46, 850], [78, 938, 1], [28, 978], [10, 1020, 1], [990, 1020, 1], [962, 958], [908, 922, 1], [920, 826], [880, 720], [816, 676, 1], [792, 540], [690, 420]]), c),
    frente: relleno(forma([[495, 386], [392, 376], [318, 400], [298, 446, 1], [214, 500], [172, 610], [186, 722], [228, 730], [238, 762], [266, 764], [330, 696], [412, 586], [495, 478, 1], [556, 576], [646, 686], [716, 758], [744, 764], [756, 734], [806, 720], [812, 600], [768, 480], [694, 440, 1], [664, 402], [588, 378]]), c) + relleno(forma(GANCHO), c),
    textura: '',
  }),
  largo: (c, m) => ({
    atras: relleno(forma([[495, 362], [330, 384], [208, 490], [160, 660], [132, 850], [84, 1020, 1], [906, 1020, 1], [860, 850], [832, 660], [782, 490], [660, 384]]), c),
    frente: relleno(forma([[495, 360], [330, 382], [212, 484], [172, 620], [184, 728], [228, 740], [244, 768], [272, 752], [322, 676], [372, 570], [416, 448, 1], [476, 540], [580, 620], [690, 700], [738, 766], [760, 744], [812, 720], [820, 600], [776, 480], [660, 382]]), c),
    textura: [[[404, 420], [320, 500], [262, 640]], [[330, 430], [240, 540], [200, 690]], [[470, 440], [600, 540], [716, 670]], [[540, 400], [680, 490], [780, 640]], [[186, 800], [170, 900], [150, 1000]], [[818, 800], [834, 900], [856, 1000]]].map((P) => trazo(forma(P, { cerrada: false }), m, 9)).join(''),
  }),
  rizado: (c, m, o) => ({
    atras: relleno(forma([[495, 372], [366, 374], [292, 414], [226, 486], [190, 570], [120, 670], [76, 770], [52, 870], [20, 940], [10, 1020, 1], [990, 1020, 1], [976, 930], [940, 850], [916, 760], [866, 660], [808, 570], [778, 480], [706, 414], [620, 374]]), c)
      + relleno(forma([[290, 850], [250, 1020, 1], [740, 1020, 1], [704, 850], [600, 900], [495, 920], [390, 900]]), o)
      + [[[326, 384], [226, 484], [176, 590], [104, 690], [64, 810], [26, 950]], [[664, 384], [766, 484], [816, 590], [888, 690], [928, 810], [964, 950]]].map((P) => trazo(rizo(P, 19, 74), m, 13)).join(''),
    frente: relleno(forma([[495, 374], [366, 378], [246, 480], [190, 610], [176, 740], [226, 746], [250, 772], [290, 742], [296, 706], [338, 690], [352, 640], [398, 620], [416, 566], [462, 546], [488, 478, 1], [524, 552], [572, 566], [592, 622], [640, 642], [654, 690], [698, 708], [704, 744], [744, 770], [766, 742], [814, 740], [800, 610], [744, 480], [624, 378]]), c)
      + trazo('M470 398C426 300 564 296 536 398', c, 40),
    textura: [[[474, 440], [440, 540], [372, 616], [316, 690], [286, 750]], [[512, 440], [552, 540], [618, 620], [676, 694], [712, 752]], [[452, 410], [364, 490], [300, 600], [226, 700]], [[540, 410], [628, 490], [692, 600], [768, 700]], [[410, 398], [294, 480], [234, 600], [178, 720], [146, 850], [126, 990]], [[582, 398], [700, 480], [758, 600], [816, 720], [846, 850], [866, 990]], [[214, 780], [206, 880], [220, 990]], [[776, 790], [788, 890], [772, 996]], [[100, 830], [76, 920], [70, 1000]], [[892, 830], [916, 920], [924, 1000]]].map((P) => trazo(rizo(P, 18, 72), m, 14)).join('')
      + [[[322, 896], [306, 996]], [[402, 940], [414, 1010]], [[594, 938], [578, 1010]], [[676, 892], [694, 990]]].map((P) => trazo(rizo(P, 13, 58), mezclar(o, m, 0.5), 11)).join(''),
  }),
  afro: (c, m) => ({
    atras: bola(495, 600, 344, c) + bolas(arco(495, 604, 330, 324, 140, 400, 20, 62), c),
    frente: relleno(forma([[236, 720], [230, 560], [360, 440], [495, 410], [630, 440], [760, 560], [756, 720], [700, 590], [495, 510], [290, 590]]), c) + bolas(arco(495, 716, 262, 220, 184, 356, 11, 46), c),
    textura: [[260, 420], [360, 344], [470, 316], [590, 326], [700, 390], [782, 490], [204, 530], [320, 470], [430, 410], [560, 410], [668, 480], [184, 660], [806, 640]].map(([x, y], i) => trazo(`M${x - 16} ${y + 8}a18 18 0 1 ${i % 2} 26 6`, m, 9)).join(''),
  }),
  fleco: (c, m) => ({
    atras: relleno(forma([[495, 352], [326, 372], [206, 478], [150, 650], [128, 840], [156, 942], [250, 966], [340, 930], [650, 930], [740, 966], [834, 942], [862, 840], [840, 650], [784, 478], [664, 372]]), c),
    frente: relleno(forma([[495, 350], [328, 370], [210, 476], [166, 640], [160, 810], [206, 856], [250, 820], [262, 720], [262, 636, 1], [322, 612], [388, 634, 1], [446, 608], [506, 632, 1], [572, 608], [634, 634, 1], [686, 612], [728, 636, 1], [730, 720], [742, 820], [786, 856], [830, 810], [824, 640], [780, 476], [662, 370]]), c),
    textura: [[[380, 410], [330, 490], [318, 590]], [[470, 392], [444, 480], [442, 590]], [[560, 396], [572, 480], [572, 590]], [[650, 420], [684, 500], [690, 592]]].map((P) => trazo(forma(P, { cerrada: false }), m, 9)).join(''),
  }),
  colochos: (c, m) => ({
    atras: bolas(arco(495, 590, 296, 220, 168, 372, 13, 76), c),
    frente: relleno(forma([[250, 640], [270, 480], [495, 380], [720, 480], [740, 640], [620, 540], [495, 516], [370, 540]]), c) + bolas([...arco(495, 560, 238, 168, 180, 360, 10, 72), ...arco(495, 640, 246, 128, 190, 350, 8, 50)], c),
    textura: [[262, 520], [338, 426], [440, 372], [552, 370], [656, 420], [734, 516], [396, 494], [500, 468], [606, 494], [214, 620], [780, 616]].map(([x, y], i) => trazo(`M${x - 24} ${y + 10}a26 26 0 1 ${i % 2} 40 14q-14 10-22-4`, m, 9)).join(''),
  }),
  corto: (c, m) => ({
    atras: relleno(casquete, c),
    frente: relleno(forma([[234, 744, 1], [212, 600], [258, 446], [384, 356], [548, 336], [700, 394], [776, 520], [778, 640], [758, 744, 1], [732, 640], [694, 556, 1], [604, 596], [470, 590], [352, 536, 1], [372, 596], [300, 612], [262, 664]]), c) + relleno(forma([[520, 352, 1], [540, 292], [604, 276], [640, 310, 1], [600, 312], [576, 356, 1]]), c),
    textura: [[[620, 384], [480, 430], [350, 500]], [[700, 440], [580, 500], [440, 546]]].map((P) => trazo(forma(P, { cerrada: false }), m, 9)).join(''),
  }),
  copete: (c, m) => ({
    atras: relleno(casquete, c),
    frente: relleno(forma([[236, 740, 1], [216, 610], [252, 492], [204, 410, 1], [306, 412], [316, 300], [418, 328], [500, 196, 1], [548, 306], [676, 262, 1], [652, 362], [762, 396], [774, 520], [776, 630], [756, 740, 1], [726, 624], [640, 562], [495, 548], [350, 562], [264, 626]]), c),
    textura: [[[372, 350], [396, 440], [366, 516]], [[500, 280], [502, 400], [472, 500]], [[624, 330], [608, 430], [578, 506]]].map((P) => trazo(forma(P, { cerrada: false }), m, 9)).join(''),
  }),
  rapado: (c) => ({ atras: '', frente: relleno(forma([[240, 706, 1], [240, 580], [330, 466], [495, 422], [660, 466], [750, 580], [752, 706, 1], [716, 604], [622, 544], [495, 532], [368, 544], [274, 604]]), c), textura: `<g fill="#fff" opacity=".24">${[[330, 520], [396, 482], [466, 462], [540, 462], [610, 486], [672, 526], [430, 512], [500, 498], [572, 514], [290, 580], [704, 582]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7"/>`).join('')}</g>` }),
  trenzas: (c, m) => {
    const trenza = (s) => [806, 866, 926, 986].map((y, i) => { const x = s < 0 ? 176 - i * 18 : 814 + i * 18; return `<ellipse cx="${x}" cy="${y}" rx="62" ry="46" fill="${c}" transform="rotate(${s * (i % 2 ? 22 : -22)} ${x} ${y})"/>${trazo(`M${x - 40} ${y + 30}q40 -34 80 -20`, m, 8)}` }).join('') + `<rect x="${s < 0 ? 146 : 764}" y="756" width="80" height="32" rx="14" fill="#ff3d6e"/>`
    return { atras: relleno(forma([[495, 384], [330, 396], [210, 500], [176, 640], [190, 770, 1], [800, 770, 1], [814, 640], [780, 500], [660, 396]]), c), frente: relleno(forma([[495, 382], [330, 394], [212, 498], [170, 620], [162, 744], [222, 762], [264, 760], [330, 690], [414, 582], [495, 478, 1], [576, 582], [660, 690], [726, 760], [768, 762], [828, 744], [820, 620], [778, 498], [660, 394]]), c) + trenza(-1) + trenza(1), textura: trazo('M495 392V472', m, 7) + [[[440, 420], [340, 520], [250, 680]], [[550, 420], [650, 520], [740, 680]]].map((P) => trazo(forma(P, { cerrada: false }), m, 9)).join('') }
  },
  mono: (c, m) => ({
    atras: relleno(casquete, c),
    frente: bola(495, 304, 100, c) + relleno(recogido, c) + relleno(forma([[236, 640, 1], [196, 730], [214, 838], [246, 880, 1], [238, 800], [256, 720]]), c) + relleno(forma([[754, 640, 1], [794, 730], [776, 838], [744, 880, 1], [752, 800], [734, 720]]), c),
    textura: trazo('M436 292a62 62 0 0 1 104 -36', m, 10) + [[[495, 412], [376, 460], [280, 590]], [[495, 412], [614, 460], [710, 590]], [[440, 420], [330, 500], [256, 640]]].map((P) => trazo(forma(P, { cerrada: false }), m, 9)).join(''),
  }),
  cola: (c, m) => ({
    atras: relleno(forma([[650, 430], [760, 290], [908, 322], [962, 470], [912, 620], [968, 770], [930, 900], [976, 1020, 1], [820, 940], [788, 780], [828, 640], [790, 520]]), c) + trazo(forma([[770, 360], [882, 440], [866, 640], [892, 820]], { cerrada: false }), m, 9) + relleno(casquete, c),
    frente: relleno(recogido, c) + relleno(forma([[662, 396], [724, 366], [778, 426], [758, 486], [700, 470]]), '#ff3d6e'),
    textura: [[[664, 440], [480, 430], [300, 560]], [[690, 486], [560, 480], [420, 516]]].map((P) => trazo(forma(P, { cerrada: false }), m, 9)).join(''),
  }),
  medio: (c, m) => ({
    atras: relleno(forma([[495, 362], [318, 386], [202, 494], [158, 650], [160, 780], [62, 880, 1], [230, 930], [380, 920], [612, 920], [760, 930], [930, 880, 1], [830, 780], [832, 650], [788, 494], [672, 386]]), c),
    frente: relleno(forma([[495, 360], [320, 384], [206, 490], [166, 630], [172, 760], [226, 772], [252, 740], [300, 650], [350, 540], [388, 442, 1], [470, 540], [600, 606], [700, 690], [742, 772], [790, 780], [826, 700], [824, 600], [784, 490], [670, 384]]), c),
    textura: [[[440, 420], [580, 500], [720, 620]], [[530, 396], [680, 470], [790, 610]], [[330, 440], [246, 540], [206, 690]]].map((P) => trazo(forma(P, { cerrada: false }), m, 9)).join(''),
  }),
  velo: (c, m, o) => ({
    sinOrejas: true,
    atras: relleno(forma([[495, 330], [310, 356], [180, 480], [130, 660], [146, 820], [40, 1020, 1], [950, 1020, 1], [846, 820], [862, 660], [810, 480], [680, 356]]), c),
    frente: relleno(`${forma([[495, 330], [310, 356], [180, 480], [130, 660], [150, 830], [260, 960], [495, 1000], [732, 960], [842, 830], [862, 660], [810, 480], [680, 356]])}${forma([[495, 494], [346, 540], [262, 664], [262, 786], [330, 876], [495, 922], [662, 876], [730, 786], [730, 664], [646, 540]])}`, c, ' fill-rule="evenodd"') + relleno(forma([[240, 900], [340, 960], [495, 980], [700, 936], [846, 838], [800, 960], [640, 1030], [400, 1030]]), o),
    textura: [[[240, 500], [330, 420], [470, 390]], [[196, 800], [270, 900], [400, 962]], [[760, 520], [806, 640], [798, 780]]].map((P) => trazo(forma(P, { cerrada: false }), m, 10)).join(''),
  }),
  sin: () => ({ atras: '', frente: '', textura: '' }),
}

const oreja = (s, piel, sombra) => { const x = s < 0 ? 238 : 752; return bola(x, 786, 49, piel) + trazo(s < 0 ? 'M212 778q14 10 28 2q-10 18-6 38' : 'M778 776q-14 9-28 1q12 18 7 38', TINTA, 6) }
const HOMBROS = [[30, 1020, 1], [84, 926], [236, 872], [495, 856], [756, 872], [908, 926], [960, 1020, 1]]
const ropa = {
  camiseta: (c) => relleno(forma(HOMBROS), c),
  sudadera: (c, o) => relleno(forma([[110, 1020, 1], [96, 900], [180, 806], [300, 850], [690, 850], [812, 806], [896, 900], [880, 1020, 1]]), o) + relleno(forma([[10, 1020, 1], [70, 950], [240, 920], [360, 960], [495, 985], [632, 960], [750, 920], [922, 950], [980, 1020, 1]]), c),
  alto: (c, o) => relleno(forma(HOMBROS), c) + relleno(forma([[316, 860, 1], [318, 1010], [495, 1030], [676, 1010], [678, 860, 1]]), o),
  camisa: (c) => relleno(forma(HOMBROS), c) + relleno('M296 846L232 930L372 1010L470 940ZM698 846L760 930L620 1010L522 940Z', '#fff'),
  rayas: (c) => `<clipPath id="ID-r"><path d="${forma(HOMBROS)}"/></clipPath>${relleno(forma(HOMBROS), '#fff')}<g clip-path="url(#ID-r)">${trazo('M0 908H1000M0 962H1000M0 1014H1000', c, 26)}</g>`,
}

/* ---- Cara ---- */
/* La pupila es grande de lado y se achica al centrarse: de frente siempre queda blanco alrededor. Misma cuenta en mirada.js */
const MIRAR = { izquierda: [-44, -3], derecha: [44, -3], arriba: [8, -20], frente: [0, 0] }
export const radioPupila = (dx) => 40 + 30 * Math.min(1, Math.abs(dx) / 44) ** 1.5
function ojos(r, clip) {
  const [dx, dy] = MIRAR[r.mirada], radio = radioPupila(dx).toFixed(1), parpado = mezclar(r.piel, '#7a2c44', 0.22)
  return OJO.x.map((x, i) => {
    if (r.ojos === 'felices' || (r.ojos === 'guino' && i === 1)) return trazo(`M${x - 56} 752q56 -66 112 0`, TINTA, 15)
    const huevo = `<ellipse cx="${x}" cy="${OJO.y}" rx="${OJO.a}" ry="${OJO.b}" transform="rotate(5 ${x} ${OJO.y})"`
    const pestana = r.ojos === 'pestanas' ? trazo(i ? `M${x + 50} 700l26 -24M${x + 66} 720l32 -13` : `M${x - 50} 700l-26 -24M${x - 66} 720l-32 -13`, TINTA, 10) : ''
    const tapa = r.ojos === 'dormidos' ? `<rect x="${x - 90}" y="660" width="180" height="74" fill="${parpado}"/>` : ''
    return `<clipPath id="${clip}${i}">${huevo}/></clipPath>${huevo} fill="#fff"/><g clip-path="url(#${clip}${i})"><circle class="pupila" data-ojo="${x},${OJO.y}" data-mira="${dx},${dy}" cx="${x + dx}" cy="${OJO.y + dy}" r="${radio}" fill="${TINTA}"/>${tapa}<rect class="parpado" x="${x - 90}" y="680" width="180" height="114" fill="${parpado}"/></g>${r.ojos === 'dormidos' ? trazo(`M${x - 72} 734h144`, TINTA, 13) : ''}${pestana}`
  }).join('')
}
const parejas = (P) => forma(P) + forma(P.map(([x, y, p]) => [981 - x, y, p]).reverse())
const CEJAS = {
  fruncidas: (c) => [[430, 630, 26], [548, 630, -26]].map(([x, y, g]) => `<ellipse cx="${x}" cy="${y}" rx="31" ry="18.500" fill="${c}" transform="rotate(${g} ${x} ${y})"/>`).join(''),
  rectas: (c) => relleno(parejas([[352, 662], [364, 644], [404, 634], [440, 648], [446, 670], [428, 670], [396, 662], [366, 668]]), c),
  arqueadas: (c) => trazo('M348 664Q392 612 446 640M535 640Q590 612 634 664', c, 15),
  altas: (c) => trazo('M352 628Q398 584 444 610M537 610Q584 584 630 628', c, 15),
  una: (c) => relleno(forma([[352, 660], [396, 646], [444, 664], [442, 684], [396, 672], [360, 680]]), c) + trazo('M534 628Q590 574 640 616', c, 20),
}
const BOCA = {
  puchero: () => trazo('M458 866Q492 764 522 880', TINTA, 12),
  sonrisa: () => trazo('M448 852q42 58 86 0', TINTA, 12),
  risa: () => `<path d="M436 836h110c0 74-110 74-110 0z" fill="#5e1024"/><path d="M436 836h110q-1 11-4 17h-102q-3-6-4-17z" fill="#fff"/><path d="M462 880c14-15 44-15 58 0c-14 14-44 14-58 0z" fill="#ff6f86"/>`,
  lado: () => trazo('M450 868q46 16 80 -24', TINTA, 12),
  sorpresa: () => '<ellipse cx="490" cy="866" rx="19" ry="24" fill="#5e1024"/>',
  lengua: () => `<path d="M470 868v20a21 21 0 0 0 42 0v-20z" fill="#ff6f86"/>${trazo('M446 852q44 34 88 0', TINTA, 12)}${trazo('M491 876v14', '#d1405c', 5)}`,
  recta: () => trazo('M456 864h70', TINTA, 12),
}
const NARIZ = {
  linea: (c) => trazo('M502 748L484 798', c, 9),
  curva: (c) => trazo('M506 788q-22-10-28 8q-2 12 8 18', c, 9),
  boton: (c) => `<ellipse cx="491" cy="792" rx="17" ry="12" fill="${c}"/>`,
}
const lente = (d, fondo = 'none') => `<g fill="${fondo}" stroke="${TINTA}" stroke-width="17" stroke-linejoin="round">${d}</g>`
const LENTES = {
  gato: () => lente(`<path d="${forma([[272, 734], [306, 696], [378, 678], [446, 700], [470, 744], [448, 802], [376, 828], [310, 808], [280, 770]])}"/><path d="${forma([[709, 734], [675, 696], [603, 678], [535, 700], [511, 744], [533, 802], [605, 828], [671, 808], [701, 770]])}"/>`) + trazo('M468 738q22 -14 45 0', TINTA, 22) + [234, 700].map((x) => `<rect x="${x}" y="694" width="47" height="34" rx="9" fill="${TINTA}"/><circle cx="${x + 15}" cy="711" r="4.500" fill="#d59a4a"/><circle cx="${x + 32}" cy="711" r="4.500" fill="#d59a4a"/>`).join(''),
  redondos: () => lente('<circle cx="385" cy="740" r="88"/><circle cx="596" cy="740" r="88"/>') + trazo('M474 730q17-10 34 0M298 724L246 712M683 724L738 712', TINTA, 15),
  cuadrados: () => lente('<rect x="294" y="676" width="180" height="134" rx="34"/><rect x="507" y="676" width="180" height="134" rx="34"/>') + trazo('M474 726q16-10 33 0M294 716L244 706M687 716L740 706', TINTA, 16),
  sol: () => `<path d="M276 686h196q16 0 16 18c0 70-38 112-102 112c-72 0-110-50-110-130zM705 686H509q-16 0-16 18c0 70 38 112 102 112c72 0 110-50 110-130z" fill="${TINTA}"/><path d="M320 714l54 60M536 714l54 60" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".3"/>`,
}
const ARETES = {
  // Como un par de mercado: cerezas de un lado, perla del otro
  cerezas: () => trazo('M244 828Q222 838 216 868M244 828Q250 846 254 866', '#5b4bb5', 6) + bola(214, 878, 17, '#ff2f63') + bola(255, 876, 17, '#ff2f63') + bola(757, 838, 11, '#fff'),
  aros: () => [234, 758].map((x) => `<circle cx="${x}" cy="862" r="33" fill="none" stroke="#ffc93d" stroke-width="13"/>`).join(''),
  perla: () => bola(236, 844, 14, '#fff') + bola(756, 844, 14, '#fff'),
  rayos: () => [234, 758].map((x) => `<path d="M${x + 9} 826l-30 48h20l-12 40l37-54h-21z" fill="#ffc93d"/>`).join(''),
}
const BARBA = {
  bigote: (c) => relleno('M490 816c-20-20-84-10-100 22c34 8 76 6 100-8c24 14 66 16 100 8c-16-32-80-42-100-22z', c),
  candado: (c) => relleno('M414 824q76-26 152 0l8 48q-8 62-84 64q-76-2-84-64zM438 842v24q6 32 52 32t52-32v-24q-52-14-104 0z', c, ' fill-rule="evenodd"'),
  completa: (c) => relleno(`${forma([[234, 726, 1], [262, 836], [372, 924], [495, 956], [620, 924], [728, 836], [756, 726, 1], [706, 794], [600, 814], [492, 804], [384, 814], [286, 794]])}M432 836v28q8 36 58 36t58-36v-28q-58-14-116 0z`, c, ' fill-rule="evenodd"'),
}
const ADORNO = {
  ganchos: () => trazo('M640 664l38 -40M668 696l38 -40', '#ffc93d', 14),
  lazo: () => `<g transform="rotate(16 706 470)"><path d="M706 470l-96-62q-24 62 0 124zM706 470l96-62q24 62 0 124z" fill="#ff3d6e"/><circle cx="706" cy="470" r="28" fill="#c9244f"/></g>`,
  flor: () => arco(716, 512, 42, 42, 0, 300, 6, 31).map(([x, y, q]) => bola(x, y, q, '#fff')).join('') + bola(716, 512, 27, '#ffc93d'),
  gorro: (r) => { const c = r.colorRopa === '#fff4e2' ? '#ff6b35' : r.colorRopa; return relleno(forma([[196, 580, 1], [214, 430], [330, 300], [495, 262], [660, 300], [776, 430], [794, 580, 1]]), c) + `<rect x="164" y="500" width="662" height="104" rx="46" fill="${mezclar(c, '#000000', 0.18)}"/>` + trazo('M260 524v56M352 524v56M448 524v56M544 524v56M640 524v56M732 524v56', c, 13) + bola(495, 258, 50, mezclar(c, '#ffffff', 0.45)) },
  audifonos: () => trazo('M212 740C120 196 872 196 780 740', '#ff6b35', 44) + [138, 758].map((x) => `<rect x="${x}" y="668" width="96" height="184" rx="46" fill="#ff6b35"/>`).join('') + '<rect x="212" y="694" width="30" height="132" rx="15" fill="#c94512"/><rect x="750" y="694" width="30" height="132" rx="15" fill="#c94512"/>',
  vincha: () => trazo('M226 640C300 400 692 400 766 640', '#ff3d6e', 50),
  lapiz: () => '<g transform="rotate(-34 640 330)"><rect x="500" y="312" width="234" height="38" fill="#ffc93d"/><path d="M734 312l54 19l-54 19z" fill="#f4dcb8"/><path d="M766 323l22 8l-22 8z" fill="#0d0b12"/><rect x="470" y="312" width="38" height="38" rx="11" fill="#ff8fa3"/></g>',
}
/* Tres repartos del cielo: grandes detrás, chicas por delante del pelo. true = blanca */
const CIELOS = [
  { atras: [[236, 262, 128], [553, 236, 72], [806, 430, 158], [430, 150, 38, true], [140, 424, 33, true], [706, 200, 34, true]], frente: [[150, 612, 94], [918, 742, 96], [352, 350, 45, true], [668, 446, 38, true], [292, 616, 30, true], [846, 618, 44, true]] },
  { atras: [[196, 356, 150], [470, 170, 78], [780, 236, 126], [326, 190, 36, true], [620, 140, 32, true], [900, 420, 40, true]], frente: [[106, 700, 84], [866, 566, 104], [330, 420, 36, true], [612, 372, 44, true], [738, 560, 30, true], [936, 800, 38, true]] },
  { atras: [[320, 220, 104], [690, 196, 150], [130, 380, 88], [500, 110, 34, true], [214, 170, 32, true], [904, 330, 42, true]], frente: [[888, 660, 88], [90, 640, 98], [398, 372, 40, true], [560, 420, 32, true], [740, 470, 44, true], [232, 560, 34, true]] },
]
const EXTRA = {
  estrellas: (x, y, r, i) => estrella(x, y, r, 7, i * 11 - 8, 0.38),
  corazones: (x, y, r) => corazon(x, y, r * 0.78),
  rayos: (x, y, r) => `M${x + r * 0.2} ${y - r}L${x - r * 0.62} ${y + r * 0.18}H${x - r * 0.04}L${x - r * 0.3} ${y + r}L${x + r * 0.66} ${y - r * 0.24}H${x + r * 0.06}Z`,
  burbujas: (x, y, r) => `M${x - r * 0.66} ${y}a${r * 0.66} ${r * 0.66} 0 1 0 ${r * 1.32} 0a${r * 0.66} ${r * 0.66} 0 1 0 ${-r * 1.32} 0Z`,
}

let turno = 0
/** Mechones: violeta apagado sobre negro, dorado sobre castaños y rojos, más claro en el resto */
const mechon = (c) => (luz(c) < 0.13 ? '#3b3350' : esCalido(c) ? mezclar(c, '#ffab57', 0.42) : mezclar(c, '#ffffff', 0.34))
/** cuerpo: figura sin fondo · ojos: capa animable · alrededor y delante: estrellas y demás · fondo: color del cuadro */
export function dibujar(r) {
  const id = `av${turno++}`, rubor = mezclar(r.piel, '#ff2f5e', luz(r.piel) > 0.6 ? 0.46 : 0.55), nariz = mezclar(r.piel, '#c22c52', 0.42)
  const pelo = PELO[r.pelo](r.colorPelo, mechon(r.colorPelo), mezclar(r.colorPelo, '#000000', luz(r.colorPelo) < 0.13 ? 0 : 0.2))
  const cejas = r.pelo === 'velo' || r.colorPelo === '#d8d3e0' || r.pelo === 'sin' ? '#33202b' : luz(r.colorPelo) > 0.6 ? mezclar(r.colorPelo, '#6b3600', 0.4) : mezclar(r.colorPelo, '#000000', 0.22)
  const capaOjos = ojos(r, id) + (LENTES[r.lentes]?.() ?? '')
  const cielo = CIELOS[Math.max(0, Object.keys(PELO).indexOf(r.pelo)) % 3], ladoTomado = ['flor', 'ganchos', 'lazo', 'audifonos'].includes(r.adorno)
  const vivo = r.extra === 'corazones' ? '#ff3d6e' : r.fondo === '#ffd23f' ? '#ff7a2b' : AMARILLO
  const alrededor = (L) => (EXTRA[r.extra] ? L.map(([x, y, q, blanca], i) => relleno(EXTRA[r.extra](x, y, q, i), blanca ? '#fff' : vivo)).join('') : '')
  const cuerpo = [
    ropa[r.ropa](r.colorRopa, mezclar(r.colorRopa, '#000000', 0.16)).replaceAll('ID-', id), pelo.atras,
    pelo.sinOrejas ? '' : oreja(-1, r.piel) + oreja(1, r.piel),
    `<clipPath id="${id}c"><path d="${CARA}"/></clipPath>`, relleno(CARA, r.piel),
    r.mejillas === 'sin' ? '' : `<g clip-path="url(#${id}c)"${r.mejillas === 'suaves' ? ' opacity=".45"' : ''}>${bola(326, 868, 68, rubor)}${bola(664, 868, 68, rubor)}</g>`,
    BARBA[r.barba]?.(mezclar(r.colorPelo, '#000000', 0.1)) ?? '',
    r.pecas === 'si' ? `<g fill="${mezclar(r.piel, '#8a3b1c', 0.55)}">${[[360, 818], [390, 834], [420, 818], [560, 818], [590, 834], [620, 818]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7"/>`).join('')}</g>` : '',
    NARIZ[r.nariz](nariz), BOCA[r.boca](), capaOjos, pelo.frente, pelo.textura, CEJAS[r.cejas](cejas), // las cejas van sobre el pelo: el gesto nunca se pierde
    LENTES[r.lentes] && r.lentes !== 'sin' ? LENTES[r.lentes]() : '',
    pelo.sinOrejas ? '' : ARETES[r.aretes]?.() ?? '', ADORNO[r.adorno]?.(r) ?? '',
  ].join('')
  return { cuerpo, ojos: capaOjos.replaceAll(id, `${id}o`), alrededor: alrededor(cielo.atras), delante: alrededor(cielo.frente.filter(([x, y]) => !(ladoTomado && x > 560 && x < 800 && y < 640))), fondo: r.fondo }
}
/** SVG suelto. Con cuadro: lleva fondo y lo que flota alrededor, como en las miniaturas. */
export function svgDe(r, { cuadro = false } = {}) {
  const d = dibujar(r)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="400" height="400"><style>.parpado{display:none}</style>${cuadro ? `<rect width="1000" height="1000" fill="${d.fondo}"/>${d.alrededor}` : ''}${d.cuerpo}${cuadro ? d.delante : ''}</svg>`
}
