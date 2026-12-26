// Original stylised prints. Route positions express a journey, not distances.
const nightNotes = [
  'Đèn ven kênh thắp lên một dải màu giữa đêm đông.',
  'Ánh trăng mắc trên những mái nhọn của phố cổ.',
  'Vòm nhà thờ lấp lánh phía sau bến cảng phủ tuyết.',
  'Từng ô cửa sáng lên như những phím đàn trong đêm.',
  'Đèn thành phố trải một vệt vàng trên mặt vịnh.',
  'Dưới hàng mái gỗ, ánh đèn chao nhẹ theo từng con sóng.',
  'Một vệt cực quang vắt qua cây cầu bên kia vịnh.',
  'Đêm xuống trên tháp chuông, phố cổ lặng dưới tuyết.',
  'Bên rìa rừng thông, một ô cửa còn thức giữa trời sao.',
  'Dưới ánh trăng, những ngọn tháp in bóng xuống biển.',
];
export const cities = [
  [
    'Copenhagen',
    'Đan Mạch',
    'Những mái nhà nhiều màu bên kênh. Một chiếc khăn đỏ giữa chiều đông.',
    6,
    132,
  ],
  ['Stockholm', 'Thụy Điển', 'Nắng thấp trên những mái nhọn. Gió lùa qua phố cổ.', 2, 74],
  ['Helsinki', 'Phần Lan', 'Mái vòm xanh phía sau bến cảng. Một khoảng trắng mênh mông.', -1, 98],
  ['Reykjavík', 'Iceland', 'Đường chân trời như một phím đàn vươn lên giữa tuyết.', -2, 165],
  ['Oslo', 'Na Uy', 'Một sớm bên vịnh. Nắng màu mật ong trên mái nhà phủ tuyết.', 8, 120],
  ['Bergen', 'Na Uy', 'Dãy nhà gỗ soi bóng xuống bến tàu. Sương trôi sát mặt nước.', 5, 185],
  ['Tromsø', 'Na Uy', 'Nắng cuối mùa lướt qua những ô cửa nhỏ bên kia cầu.', -6, 225],
  ['Tallinn', 'Estonia', 'Mái ngói đỏ ẩn sau tháp chuông. Tuyết phủ những con đường lát đá.', 1, 68],
  ['Rovaniemi', 'Phần Lan', 'Một ô cửa vàng giữa rừng thông, nơi ngày đông khép lại sớm.', -9, 210],
  ['Ålesund', 'Na Uy', 'Mặt biển tĩnh lặng. Ánh chiều đọng trên những ngọn tháp nhỏ.', 4, 105],
].map(([name, country, note, temp, h], i) => ({
  name,
  nightNote: nightNotes[i],
  country,
  note,
  temp,
  h,
}));
const rnd = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const fill = (d, c, more = '') => `<path d="${d}" fill="${c}" ${more}/>`;
const ink = (d, c, w = 1, a = 1) =>
  `<path d="${d}" stroke="${c}" stroke-width="${w}" opacity="${a}" fill="none"/>`;
const group = (x, y, g, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${g}</g>`;
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const box = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const disc = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const mixed = (a, k) => a[k % a.length];
export function scene(page, mode) {
  const night = mode === 'night',
    c = cities[page - 1],
    rand = rnd(page * 112),
    id = 'ice' + page + (night ? 'b' : 'a');
  const n = '#132e49',
    dark = night ? '#071934' : '#1a3449',
    snow = night ? '#93bdcb' : '#fffaf0',
    shade = night ? '#244663' : '#88a7b8',
    light = night ? '#fbd798' : '#273c4b';
  const grad = (key, colors, x2 = '0%', y2 = '100%') =>
    `<linearGradient id="${id + key}" x2="${x2}" y2="${y2}">${colors.map((v, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${v}"/>`).join('')}</linearGradient>`;
  const url = (key) => 'url(#' + id + key + ')';
  const sx = [590, 176, 610, 214, 218, 575, 607, 612, 202, 524][page - 1];
  const palette = night
    ? ['#214269', '#193352', '#254267', '#366176', '#244463']
    : ['#b45c3a', '#e1b166', '#8a4633', '#ddd8c9', '#73939e'];
  const pine = (x, y, h, col) =>
    group(
      x,
      y,
      fill(
        'M0 -100L-9 -72 -4 -74 -15 -53 -7 -58 -20 -31 -10 -34 -26 -9 -5 -13 -4 0 4 0 4 -13 26 -9 10 -35 20 -31 7 -58 15 -53 4 -74 9 -72Z',
        col,
      ),
      h / 100,
    );
  const windows = (x, y, cols, rows, stepX, stepY) =>
    times(cols * rows, (i) =>
      box(
        x + (i % cols) * stepX,
        y + Math.floor(i / cols) * stepY,
        stepX * 0.4,
        stepY * 0.5,
        night && rand() < 0.35 ? '#102644' : light,
      ),
    );
  function house(x, w, h, roof, b) {
    return group(
      x,
      0,
      box(0, -h, w, h, b) +
        fill(`M-1 ${-h}l${w / 2 + 1} ${-roof} ${w / 2 + 1} ${roof}Z`, dark) +
        ink(`M-2 ${-h}l${w / 2 + 2} ${-roof} ${w / 2 + 2} ${roof}`, snow, 3) +
        windows(4, -h + 5, 3, Math.floor((h - 2) / 13), (w - 4) / 3, 12),
    );
  }
  function hills(k, base, height, color) {
    let d = 'M-10 355';
    const phase = rand() * 7;
    for (let x = -10; x <= 815; x += 5) {
      const y =
        base -
        height *
          (0.56 +
            0.36 * Math.sin(x / (67 + page * 3) + phase) +
            0.13 * Math.cos(x / 38 + page) +
            0.08 * Math.cos(x / 12 + phase) +
            rand() * 0.05);
      d += 'L' + x + ' ' + Math.round(y);
    }
    return fill(d + 'V355Z', color) + ink(d, snow, k === 0 ? 4 : 1, 0.7);
  }
  function tower(x, h, s = 1) {
    return group(
      x,
      0,
      box(-12, -h, 24, h, night ? '#3b586d' : '#d8b991') +
        fill(`M-16 ${-h}h32l-10 -14 -6 -50 -6 50Z`, dark) +
        disc(0, -h + 13, 6, snow) +
        ink(`M0 ${-h + 9}v4l3 2M0 ${-h - 64}v-11`, n, 1.7) +
        windows(-8, -h + 28, 2, 4, 10, 16),
      s,
    );
  }
  const texture = `<filter id="${id}gr"><feTurbulence type="fractalNoise" baseFrequency=".58" numOctaves="3" stitchTiles="stitch"/></filter>`;
  let town = '';
  for (let x = 20; x < 796;) {
    const w = 17 + Math.floor(rand() * 25);
    town += house(
      x,
      w,
      14 + Math.floor(rand() * 34),
      9 + rand() * 12,
      mixed(palette, Math.floor(rand() * 9)),
    );
    x += w + 1;
  }
  if (page === 1 || page === 6 || page === 10) {
    town += times(page === 6 ? 9 : 7, (i) =>
      house(
        160 + i * 54,
        52,
        60 + Math.floor(rand() * 38),
        page === 6 ? 40 : 22,
        mixed(palette, i + page),
      ),
    );
    if (page === 10) town += tower(216, 108) + tower(473, 93, 0.96);
  } else if (page === 2 || page === 8) {
    town += tower(352, 128) + tower(444, 115, 0.88) + tower(278, 102, 0.72);
    if (page === 8)
      town += times(3, (i) =>
        group(
          520 + i * 66,
          0,
          box(-21, -70, 42, 70, shade) +
            fill('M-25 -70h50L0 -113Z', palette[2]) +
            windows(-14, -57, 3, 3, 12, 17),
        ),
      );
  } else if (page === 3) {
    town += group(
      379,
      0,
      box(-106, -78, 212, 78, snow) +
        box(-34, -115, 68, 43, snow) +
        fill('M-39 -115Q-36 -151 0 -155Q36 -151 39 -115Z', dark) +
        ink('M0 -155v-20m-6 6h12', dark, 3) +
        times(2, (i) =>
          group(
            i ? 82 : -82,
            0,
            box(-15, -100, 30, 35, snow) + fill('M-18 -100Q-16 -125 0 -125Q16 -125 18 -100Z', dark),
          ),
        ) +
        fill('M-80 -65L0 -105 80 -65Z', shade) +
        times(9, (i) => box(-70 + i * 17, -64, 7, 59, shade)) +
        box(-109, -6, 218, 6, snow),
    );
  } else if (page === 4 || page === 7) {
    town += group(
      405,
      0,
      page === 4
        ? times(19, (i) =>
            box(
              (i - 9) * 9,
              -46 - 149 * Math.exp(-Math.abs(9 - i) * 0.32),
              7,
              46 + 149 * Math.exp(-Math.abs(9 - i) * 0.32),
              snow,
            ),
          ) +
            box(-10, -191, 29, 190, snow) +
            disc(4, -164, 9, dark) +
            box(-2, -62, 12, 62, dark) +
            ink('M4 -191v-25m-6 6h12', snow, 3)
        : times(8, (i) => fill(`M${-108 + i * 15} 0l64 -135 87 135Z`, i % 2 ? snow : shade)) +
            fill('M22 0l39 -113 75 113Z', dark) +
            ink('M66 -82v82M42 -50h53', light, 3),
    );
  } else if (page === 5) {
    const brick = night ? '#253f60' : '#a3543a';
    town += group(
      380,
      0,
      box(-89, -87, 178, 87, brick) +
        times(2, (i) =>
          group(
            i ? 53 : -108,
            0,
            box(0, -135, 52, 135, brick) +
              box(40, -135, 12, 135, night ? n : '#79392f') +
              box(-2, -138, 56, 4, snow) +
              windows(6, -86, 4, 6, 8, 13) +
              disc(20, -111, 12, snow) +
              ink('M20 -119v8l6 3', dark, 2),
          ),
        ) +
        windows(-48, -76, 10, 6, 10, 12),
    );
    town += group(
      491,
      0,
      fill('M0 0L96 -52H189L244 0Z', snow) +
        fill('M30 -6L115 -36H196L219 -6Z', dark) +
        times(19, (i) => ink(`M${91 + i * 6} -5v-28`, shade)) +
        fill('M-28 0L214 -28 247 0Z', snow),
    );
  } else {
    town =
      times(56, (i) => pine(i * 15, 1, 38 + rand() * 90, dark)) +
      house(265, 142, 66, 49, palette[0]) +
      house(398, 84, 42, 32, palette[2]) +
      box(300, -117, 14, 40, dark) +
      ink('M305 -118q0 -18 -24 -24t-33 -32', snow, 7, 0.54);
  }
  const x = page === 5 ? 235 : 545,
    y = 384;
  const sky = night ? ['#091e3b', '#17516a', '#9acbc3'] : ['#91b1c6', '#d4e0df', '#ffe4bd'];
  const shore = night ? ['#407189', '#16425e', '#102b4a'] : ['#bdd1d7', '#7996a7', '#45657f'];
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
 <defs>${grad('sky', sky)}${grad('water', shore)}${texture}
 ${grad('aur', ['#4ca5a700', '#87f8d7', '#3c88bc00'], '90%', '55%')}
 <g id="${id}town">${town}</g>
 </defs>
 ${box(0, 0, 800, 340, url('sky'))}
 ${night ? times(4, (i) => fill('M-80 ' + (55 + i * 4) + ' Q200 220 370 89T860 12 V-25 Q580 -20 340 73T-80 20Z', url('aur'), 'opacity=".24" transform="translate(0 ' + i * 9 + ')"')) + times(106, () => disc(rand() * 800, rand() * 207, rand() * 1.12 + 0.25, '#fff')) : ''}
 ${disc(sx, 128, night ? 30 : 59, night ? '#fff6d8' : '#f3ae6d')}
 ${night ? '' : times(5, (i) => fill(`M${i * 180 - 90} ${100 + rand() * 87}q20 -7 46 -5q19 -16 59 0q35 0 59 5Z`, snow, 'opacity=".44"'))}
 ${hills(0, 248, c.h, night ? '#47798e' : '#c3d1d7')}${hills(1, 280, c.h * 0.79, night ? '#254d6b' : '#809eaf')}${hills(2, 310, c.h * 0.52, night ? '#14334e' : '#4e728a')}
 ${times(80, (i) => pine(i * 10, 311, 12 + rand() * 48, night ? '#153552' : '#395e74'))}
 ${box(0, 314, 800, 146, url('water'))}
 <use href="#${id}town" transform="translate(0 315)"/>
 <use href="#${id}town" opacity=".23" transform="translate(0 322) scale(1 -.67)"/>
 ${ink('M0 315H800', snow, 5)}
 ${times(122, () => ink(`M${rand() * 807 - 16} ${322 + rand() * 134}h${4 + rand() * 56}`, rand() > 0.4 ? snow : dark, rand() * 2 + 0.3, 0.6))}
 ${times(26, () => ink(`M${sx - 50 + rand() * 74} ${323 + rand() * 135}h${4 + rand() * 39}`, night ? '#99dfd2' : '#ffd49a', 1.7, 0.9))}
 ${page !== 9 ? group(x, y, fill('M-42 -4h88l-17 12h-56Z', dark) + fill('M-31 -10L-4 -78v68ZM3 -10v-58l28 58Z', snow) + ink('M0 -83V0', dark, 2) + ink('M-28 12h59m-55 6h33', snow, 2)) : ''}
 ${times(5, (i) => group(558 + i * 31, 83 + Math.round(rand() * 43), ink('M-11 -3Q-2 -3 0 3Q4 -5 11 -6', night ? snow : dark, 1.8), 0.6 + rand() * 0.5))}
 ${fill('M0 364Q118 385 184 460H0ZM800 371Q709 391 640 460H800Z', snow)}
 ${times(22, (i) => {
   let pos = (i % 11) * 13;
   return pine(
     i < 11 ? pos : 800 - pos,
     412 + pos * 0.35,
     Math.round((88 + rand() * 171) * (1 - pos / 180)),
     i % 3 ? dark : n,
   );
 })}
 <rect width="800" height="460" opacity=".14" filter="url(#${id}gr)" style="mix-blend-mode:multiply"/>
 </svg>`;
}
const stops = [
  [321, 366],
  [467, 282],
  [601, 221],
  [102, 177],
  [321, 233],
  [192, 287],
  [388, 56],
  [675, 340],
  [557, 89],
  [233, 135],
];
export function route(page, limit = 10) {
  const offset = Math.floor((page - 1) / stops.length) * stops.length;
  const visible = stops.slice(0, limit - offset);
  const lines = visible.map((p) => p.join(',')).join(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 440" width="100%" height="100%" role="group" aria-label="Chọn một điểm trên hành trình">
 <defs><pattern id="raster" patternUnits="userSpaceOnUse" width="32" height="32"><path d="M0 32V0H32" fill="none" stroke="#38567a" opacity=".17"/></pattern></defs>
 <rect width="800" height="440" fill="url(#raster)"/>
 ${times(10, (i) => ink('M-20 ' + (330 + i * 10) + 'C122 ' + (340 + i * 10) + ' 115 290 198 ' + (225 + i * 13) + 'S333 ' + (110 + i * 8) + ' 322 ' + (79 + i * 8) + 'S344 -12 381 -45', '#769397', 1, 0.42))}
 ${times(8, (i) => ink('M680 470Q600 ' + (360 + i * 8) + ' 737 ' + (260 + i * 9) + 'T770 ' + (60 + i * 8) + 'Q580 ' + (50 + i * 9) + ' 666 -26', '#769397', 1, 0.42))}
 <polyline points="${lines}" fill="none" stroke="#486580" stroke-width="2" stroke-dasharray="5 7"/>
 ${group(100, 55, disc(0, 0, 24, 'none') + ink('M0 -27V27M-24 0H24', '#193550') + fill('M0 -21L6 9 0 4 -6 9Z', '#193550') + '<text text-anchor="middle" y="-31" font-size="16" fill="#193550">N</text>')}
 ${visible
   .map(([x, y], i) => {
     const active = offset + i + 1 === page,
       side = [5, 7].includes(i) ? -1 : 1;
     const dy = [26, 38, -14, 32, -13, 31, 31, 24, 32, -16][i];
     return `<g data-stop="${offset + i + 1}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="Trang ${offset + i + 1} · ${cities[i].name}" style="cursor:pointer" aria-current="${active ? 'step' : 'false'}">
 ${disc(0, 0, 30, 'transparent')}${active ? disc(0, 0, 24, '#cc65422a') : ''}
 <circle r="${active ? 14 : 8}" stroke="#fff" stroke-width="3" fill="${active ? '#ae472f' : '#183956'}"/>
 <rect x="${side > 0 ? 0 : -122}" y="${dy < 0 ? -38 : -5}" width="122" height="44" fill="transparent"/>
 <text x="${side * 20}" y="${dy}" font-family="Georgia,serif" font-size="${active ? 30 : 26}" fill="${active ? '#983c27' : '#142e52'}" text-anchor="${side === 1 ? 'start' : 'end'}" style="paint-order:stroke;stroke:#f8f6ed;stroke-width:5">${cities[i].name}</text></g>`;
   })
   .join('')}</svg>`;
}
export function daylight(hour) {
  return hour >= 6 && hour < 18 ? 'day' : 'night';
}
export const postmark = (
  page,
) => `<svg class="seal" viewBox="0 0 164 106" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">
 <g transform="translate(111 53) rotate(12)"><circle r="49"/><circle r="45"/><circle r="31"/>
 <path id="ring" d="M-37 0a37 37 0 0 1 74 0"/><text stroke="none" font-size="10" letter-spacing="2.5" fill="currentColor"><textPath href="#ring" startOffset="50%" text-anchor="middle">WINTER ATLAS</textPath></text>
 <path d="M-24 10l12-18 5 8 8-17L16 7l4-7 5 10zM-7 0l7-4 5 3 7 1M-14 15H14M-6 19H6"/>
 <text stroke="none" fill="currentColor" text-anchor="middle" y="42" font-size="9" letter-spacing="2">NO. ${String(page).padStart(2, '0')}</text></g>
 <path d="M1 52q16-8 32 0t32 0t32 0M1 59q16-8 32 0t32 0t32 0M1 66q16-8 32 0t32 0t32 0"/></svg>`;
export function atlasFits(count, columns) {
  const used = count % columns;
  return used > 0 && columns - used >= 2;
}
