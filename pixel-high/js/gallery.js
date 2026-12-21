'use strict';
// ===== Sistema v7: Móvil (Mensajes), Galería de 21 Fotos Pixel-Art Anime CG y Casas de NPCs =====

const GALLERY_PHOTOS = [
  // AIKO (3 fotos)
  { id:'aiko_1', npc:'aiko', req:'Alcanza 3 ♥ con Aiko', minH:3, title:'Selfie en la azotea', bg:'sakura', emo:'happy', pose:'peace',
    caption:'"¡N-no te emociones! Solo te mando esta foto para que veas qué bien salen los cerezos hoy..."',
    msg:'Oye {name}, te mando una foto desde la azotea. ¡No es que estuviera pensando en ti ni nada! 🌸' },
  { id:'aiko_2', npc:'aiko', req:'Ten una cita o alcanza 5 ♥ con Aiko', minH:5, title:'Tarde en Brisa Marina', bg:'cafe', emo:'blush', pose:'cup',
    caption:'"El melonpan y la tarta saben el doble de bien cuando vienes conmigo, tonto."',
    msg:'He guardado esta foto de nuestra tarde juntos... Me lo pasé genial, {name}. ☕💕' },
  { id:'aiko_3', npc:'aiko', req:'Alcanza 7 ♥ o hazte pareja de Aiko', minH:7, title:'Bajo los cerezos al atardecer', bg:'sunset', emo:'blush', pose:'heart',
    caption:'"Gracias por estar siempre a mi lado, {name}. Eres mi persona favorita en todo Sakuragaoka."',
    msg:'Quería mandarte mi foto favorita... Qué suerte tengo de haberte conocido, {name} ❤️' },

  // YUI-SENPAI (3 fotos)
  { id:'yui_1', npc:'yui', req:'Alcanza 3 ♥ con Yui-senpai', minH:3, title:'Descanso en el Consejo', bg:'school', emo:'happy', pose:'book',
    caption:'"Un breve respiro entre actas del Consejo Estudiantil. Gracias por animarme siempre."',
    msg:'Hola {name}, te envío una foto desde la sala del Consejo. ¡Espero que estés estudiando bien! ♪' },
  { id:'yui_2', npc:'yui', req:'Ten una cita o alcanza 5 ♥ con Yui-senpai', minH:5, title:'Atardecer en el Santuario', bg:'sunset', emo:'blush', pose:'peace',
    caption:'"Contigo cerca puedo olvidarme de las responsabilidades y simplemente sonreír."',
    msg:'La luz del santuario hoy era preciosa... Me encantaría volver contigo pronto, {name}. ⛩✨' },
  { id:'yui_3', npc:'yui', req:'Alcanza 7 ♥ o hazte pareja de Yui-senpai', minH:7, title:'Promesa bajo las estrellas', bg:'night', emo:'blush', pose:'heart',
    caption:'"Para el mundo soy la presidenta, pero para ti solo quiero ser Yui."',
    msg:'Esta noche miraba las estrellas y solo pensaba en ti. Te quiero mucho, {name} ❤️' },

  // MIKA (3 fotos)
  { id:'mika_1', npc:'mika', req:'Alcanza 3 ♥ con Mika', minH:3, title:'¡Ensayo en Karaoke Star!', bg:'neon', emo:'happy', pose:'mic',
    caption:'"¡Probando mi nueva canción en la Sala VIP! ¡Eres mi fan número uno!"',
    msg:'¡Holiii {name}! Mira qué foto más chula en el karaoke 🎤✨ ¡La próxima vez cantamos a dúo!' },
  { id:'mika_2', npc:'mika', req:'Ten una cita o alcanza 5 ♥ con Mika', minH:5, title:'Paseo por el Distrito Urbano', bg:'city', emo:'happy', pose:'peace',
    caption:'"¡Las luces del centro brillan muchísimo, pero contigo brilla todo todavía más!"',
    msg:'¡Selfie desde Plaza Central! Cuando quieras nos tomamos un crepe gigante juntos 🍓💕' },
  { id:'mika_3', npc:'mika', req:'Alcanza 7 ♥ o hazte pareja de Mika', minH:7, title:'Canción dedicada a ti', bg:'night', emo:'blush', pose:'heart',
    caption:'"Todas mis canciones de amor tienen ahora un único protagonista: tú."',
    msg:'Te he escrito una canción secreta, {name}... Algún día te la cantaré solo para ti ❤️🎵' },

  // KAEDE (3 fotos)
  { id:'kaede_1', npc:'kaede', req:'Alcanza 3 ♥ con Kaede', minH:3, title:'Rincón de lectura', bg:'cafe', emo:'happy', pose:'book',
    caption:'"Encontré una novela preciosa en Hoshi Books... Me recordó un poco a nuestras charlas."',
    msg:'H-hola {name}... Me armé de valor para mandarte una foto con mi libro favorito 📚🌸' },
  { id:'kaede_2', npc:'kaede', req:'Ten una cita o alcanza 5 ♥ con Kaede', minH:5, title:'Pétalos en el Parque Sakura', bg:'sakura', emo:'blush', pose:'peace',
    caption:'"Contigo nunca me da vergüenza sonreír para la cámara..."',
    msg:'Gracias por ser tan paciente y cariñoso conmigo, {name}. Guardo este día en mi corazón 💕' },
  { id:'kaede_3', npc:'kaede', req:'Alcanza 7 ♥ o hazte pareja de Kaede', minH:7, title:'Nuestra propia historia', bg:'sunset', emo:'blush', pose:'heart',
    caption:'"Ninguna novela romántica supera lo feliz que soy cuando me coges de la mano."',
    msg:'Eres el capítulo más bonito de mi vida, {name}... Te quiero muchísimo ❤️' },

  // YUMI (3 fotos)
  { id:'yumi_1', npc:'yumi', req:'Alcanza 3 ♥ con Yumi', minH:3, title:'Latte art especial', bg:'cafe', emo:'happy', pose:'cup',
    caption:'"¡Mira el corazón que me ha salido en la espuma del café pensando en ti!"',
    msg:'¡Hola {name}! Te guardo un trocito de tarta de fresa recién hecha en Brisa Marina ☕🍰' },
  { id:'yumi_2', npc:'yumi', req:'Ten una cita o alcanza 5 ♥ con Yumi', minH:5, title:'Brisa en el muelle', bg:'beach', emo:'blush', pose:'peace',
    caption:'"Después de cerrar el café, pasear por la orilla contigo es mi momento favorito."',
    msg:'¡Qué brisa tan agradable hacía hoy en Playa Hoshikawa! Me encanta ver el mar contigo 🌊💕' },
  { id:'yumi_3', npc:'yumi', req:'Alcanza 7 ♥ o hazte pareja de Yumi', minH:7, title:'Atardecer frente al mar', bg:'sunset', emo:'blush', pose:'heart',
    caption:'"Cada vez que suena la campanilla de la puerta deseo que seas tú, cariño."',
    msg:'Te envío este atardecer nuestro. Contigo cada día sabe a felicidad, {name} ❤️' },

  // SORA (3 fotos)
  { id:'sora_1', npc:'sora', req:'Alcanza 3 ♥ con Sora', minH:3, title:'¡Entreno en la playa!', bg:'beach', emo:'happy', pose:'peace',
    caption:'"¡Récord personal superado! ¡A ver cuándo te atreves a echar una carrera conmigo!"',
    msg:'¡Ey {name}! Selfie post-entreno en Playa Hoshikawa 🏖⚡ ¡Tienes que venir a correr conmigo!' },
  { id:'sora_2', npc:'sora', req:'Ten una cita o alcanza 5 ♥ con Sora', minH:5, title:'Viento de primavera', bg:'sakura', emo:'blush', pose:'peace',
    caption:'"Normalmente siempre voy corriendo, pero contigo me encanta caminar despacito."',
    msg:'Oye {name}, ¡me hiciste reír muchísimo hoy! Eres el mejor compañero del mundo 💕' },
  { id:'sora_3', npc:'sora', req:'Alcanza 7 ♥ o hazte pareja de Sora', minH:7, title:'Meta compartida', bg:'sunset', emo:'blush', pose:'heart',
    caption:'"¡Mi corazón corre más rápido cuando estás cerca que en los 100 metros lisos!"',
    msg:'¡Juntos somos imparables, {name}! Gracias por quererme tal como soy ❤️🏃‍♀️' },

  // REI (3 fotos)
  { id:'rei_1', npc:'rei', req:'Alcanza 3 ♥ con Rei', minH:3, title:'Noche en Recreativos Neon', bg:'neon', emo:'happy', pose:'peace',
    caption:'"Nuevo récord en Space Sakura. Aunque contigo de jugador 2 es todavía mejor."',
    msg:'Ey {name}. Foto rápida desde el arcade 🎮✨ Si vienes luego te dejo elegir el juego.' },
  { id:'rei_2', npc:'rei', req:'Ten una cita o alcanza 5 ♥ con Rei', minH:5, title:'Luces del Distrito Urbano', bg:'city', emo:'blush', pose:'cup',
    caption:'"No suelo hacerme fotos, pero... contigo me apetecía guardar este recuerdo."',
    msg:'Me quito los auriculares solo cuando camino contigo, {name}. Qué raro... pero me gusta 💕' },
  { id:'rei_3', npc:'rei', req:'Alcanza 7 ♥ o hazte pareja de Rei', minH:7, title:'Jugador 1 y Jugador 2', bg:'night', emo:'blush', pose:'heart',
    caption:'"De todas las ciudades en las que he vivido, Sakuragaoka es mi hogar porque estás tú."',
    msg:'Para mi Jugador 2 favorito... Gracias por entrar en mi mundo, {name} ❤️' }
];

// ---------- Direcciones y hogares visitables de los 26 NPCs ----------
const NPC_HOMES = {
  // Casas individuales en Barrio Residencial
  mama:   { bld:'home',    addr:'Tu casa (Barrio Residencial)', theme:'family',   hobby:'Libro de recetas de Mamá. ¡Huele a sopa de miso casera!' },
  hina:   { bld:'home',    addr:'Tu casa (Barrio Residencial)', theme:'cute',     hobby:'Diario con pegatinas de gatos de Hina. (Mejor no leerlo...)' },
  mochi:  { bld:'home',    addr:'Tu casa · Jardín',             theme:'family',   hobby:'Una camita de gato llena de pelito naranja y un ovillo.' },
  aiko:   { bld:'n1',      addr:'Casa de Aiko (Residencial)',   theme:'cute',     hobby:'Una colección secreta de peluches sakura y recetas de melonpan.' },
  kenta:  { bld:'n2',      addr:'Casa de Kenta (Residencial)',  theme:'gamer',    hobby:'Montones de mangas shonen y una consola retro encendida.' },
  fumi:   { bld:'n3',      addr:'Casa de la abuela Fumi',       theme:'tatami',   hobby:'Un juego de té tradicional y álbumes antiguos de Sakuragaoka.' },
  yui:    { bld:'n6',      addr:'Casa de Yui-senpai',           theme:'study',    hobby:'Carpetas impecables del Consejo Estudiantil y té de jazmín.' },
  mika:   { bld:'n7',      addr:'Casa de Mika (Residencial)',   theme:'idol',     hobby:'Un micrófono brillante, teclado musical y cuadernos de letras.' },
  sora:   { bld:'n8',      addr:'Casa de Sora (Residencial)',   theme:'sporty',   hobby:'Medallas de atletismo, zapatillas de clavos y trofeos.' },

  // Apartamentos Sakura (Residencial)
  kaede:  { bld:'n4',      addr:'Apartamentos Sakura · 2ºA',    theme:'study',    hobby:'Estanterías repletas de novelas románticas y marcapáginas hechos a mano.' },
  rei:    { bld:'n4',      addr:'Apartamentos Sakura · 2ºB',    theme:'gamer',    hobby:'Setup gamer con luces LED violetas, vinilos synthwave y auriculares.' },
  ren:    { bld:'n4',      addr:'Apartamentos Sakura · 3ºA',    theme:'sporty',   hobby:'Balones de baloncesto firmados y pósteres de la liga.' },
  risa:   { bld:'n4',      addr:'Apartamentos Sakura · 3ºB',    theme:'cute',     hobby:'Lienzos con pinturas de cerezos y acuarelas de colores vivos.' },
  daiki:  { bld:'n4',      addr:'Apartamentos Sakura · 4ºA',    theme:'study',    hobby:'Cámaras vintage y fotos preciosas de toda Sakuragaoka.' },

  // Residencial Hoshi (Norte Urbano)
  tanaka: { bld:'t_north2',addr:'Residencial Hoshi · 2ºA',      theme:'tatami',   hobby:'Pila de exámenes corregidos con boli rojo y café negro.' },
  sho:    { bld:'t_north2',addr:'Residencial Hoshi · 2ºB',      theme:'gamer',    hobby:'Stick arcade profesional y trofeos de Recreativos Neon.' },
  haru:   { bld:'t_north2',addr:'Residencial Hoshi · 3ºA',      theme:'idol',     hobby:'Una guitarra acústica preciosa llena de pegatinas de conciertos.' },
  hana:   { bld:'t_north2',addr:'Residencial Hoshi · 3ºB',      theme:'cute',     hobby:'Bocetos de moda, telas de seda y frascos de perfume sakura.' },
  ryo:    { bld:'t_north2',addr:'Residencial Hoshi · 4ºA',      theme:'idol',     hobby:'Mezclador de audio y luces disco en miniatura.' },
  kenji:  { bld:'t_north2',addr:'Residencial Hoshi · 4ºB',      theme:'tatami',   hobby:'Maquetas detalladas de trenes japoneses y horarios históricos.' },

  // Edificio Miramar & Apartamentos Bahía (Paseo Marítimo / Sur Urbano)
  yumi:   { bld:'n5',      addr:'Edificio Miramar · 2ºA',       theme:'cute',     hobby:'Cafetera italiana, molinillo de grano y recetas de tartas de fresa.' },
  clerk:  { bld:'n5',      addr:'Edificio Miramar · 2ºB',       theme:'family',   hobby:'Plantas cuidadas con mimo y listas de ofertas de 7-Sakura.' },
  goro:   { bld:'n5',      addr:'Edificio Miramar · 3ºA',       theme:'tatami',   hobby:'Cuaderno secreto de caldos tonkotsu con 30 años de historia.' },
  taku:   { bld:'n5',      addr:'Edificio Miramar · 3ºB',       theme:'study',    hobby:'Primeras ediciones rarísimas de novelas clásicas japonesas.' },
  miyu:   { bld:'tower_s1',addr:'Apartamentos Bahía · 2ºA',     theme:'tatami',   hobby:'Amuletos omamori artesanales y pinceles de caligrafía.' },
  taro:   { bld:'tower_s1',addr:'Apartamentos Bahía · 2ºB',     theme:'family',   hobby:'Cañas de pescar relucientes y fotos de capturas gigantes.' }
};

// ---------- Renderizador Pixel-Art Anime CG (192x120) ----------
function renderCGPhoto(cv, photo) {
  const W = 192, H = 120;
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  x.imageSmoothingEnabled = false;
  const n = (typeof NPC_BY_ID !== 'undefined' && NPC_BY_ID[photo.npc]) || { look: { hairColor: '#e86a92', eyes: '#6a3a98', skin: '#ffe3cf', outfitColor: '#253458' } };
  const L = n.look || {};

  // 1. Fondo escénico detallado según photo.bg
  const bgPal = {
    sakura: ['#88ccf8', '#cdeaff', '#ffdbe8'],
    sunset: ['#5a4888', '#d87a82', '#ffc478'],
    beach:  ['#4aa8f0', '#96dcff', '#ffe8a8'],
    cafe:   ['#4a3428', '#78523c', '#c89a6c'],
    neon:   ['#1a1038', '#3c1e6e', '#a83490'],
    city:   ['#24325c', '#485a94', '#ff98b8'],
    night:  ['#101638', '#222c62', '#4a4c8c'],
    school: ['#96d0f8', '#dceeff', '#f4ebd8']
  }[photo.bg] || ['#88ccf8', '#cdeaff', '#ffdbe8'];

  // Cielo en bandas pixel-art
  for (let y = 0; y < H; y += 2) {
    const u = y / H;
    x.fillStyle = u < 0.45 ? bgPal[0] : u < 0.78 ? bgPal[1] : bgPal[2];
    x.fillRect(0, y, W, 2);
  }

  // Detalles de escenario
  if (photo.bg === 'sunset' || photo.bg === 'beach') {
    // Sol y reflejo en el mar
    x.fillStyle = photo.bg === 'sunset' ? '#fff0a8' : '#fff8d0';
    x.fillRect(136, 20, 26, 26);
    x.fillStyle = photo.bg === 'sunset' ? '#3a4a78' : '#2a7ec4';
    x.fillRect(0, 74, W, 46);
    x.fillStyle = photo.bg === 'sunset' ? '#ffc478' : '#96e4ff';
    for (let r = 0; r < 6; r++) x.fillRect(128 + r * 3, 78 + r * 6, 40 - r * 5, 2);
  } else if (photo.bg === 'night' || photo.bg === 'city' || photo.bg === 'neon') {
    // Estrellas / skyline nocturno con luces
    x.fillStyle = '#fff8c8';
    for (let i = 0; i < 24; i++) x.fillRect((i * 37 + 11) % W, (i * 19 + 5) % 52, 2, 2);
    x.fillStyle = photo.bg === 'neon' ? '#241444' : '#1c2444';
    for (let bx = 0; bx < W; bx += 22) {
      const bh = 28 + ((bx * 7) % 34);
      x.fillRect(bx, H - bh, 19, bh);
      x.fillStyle = photo.bg === 'neon' ? (bx % 44 ? '#ff64c4' : '#58e4ff') : '#ffe088';
      for (let wy = H - bh + 5; wy < H - 6; wy += 7) {
        x.fillRect(bx + 3, wy, 4, 4); x.fillRect(bx + 11, wy, 4, 4);
      }
      x.fillStyle = photo.bg === 'neon' ? '#241444' : '#1c2444';
    }
  } else if (photo.bg === 'cafe') {
    // Ventanas cálidas y guirnaldas de luces
    x.fillStyle = '#ffe8b0';
    x.fillRect(14, 16, 44, 52); x.fillRect(134, 16, 44, 52);
    x.fillStyle = '#5a3a24';
    x.fillRect(35, 16, 3, 52); x.fillRect(14, 40, 44, 3);
    x.fillRect(155, 16, 3, 52); x.fillRect(134, 40, 44, 3);
    for (let lx = 10; lx < W; lx += 18) { x.fillStyle = '#ffd878'; x.fillRect(lx, 8 + (lx % 6), 5, 5); }
  } else {
    // Ramas de cerezo sakura
    x.fillStyle = '#5c3c28';
    x.fillRect(0, 12, 54, 5); x.fillRect(142, 8, 50, 5);
    x.fillStyle = '#ff9ec0';
    [[16, 14, 18], [38, 18, 16], [154, 14, 18], [176, 20, 16]].forEach(([cx, cy, r]) => {
      x.fillRect(cx - r, cy - r / 2, r * 2, r);
      x.fillStyle = '#ffc6dc'; x.fillRect(cx - r + 4, cy - r / 2 + 2, r * 2 - 8, r - 4);
      x.fillStyle = '#ff9ec0';
    });
  }

  // 2. Retrato anime grande y expresivo de la chica en el centro (escala CG!)
  const cx = 96, cy = 62;
  const hc = L.hairColor || '#e86a92';
  const sk = L.skin || '#ffe3cf';
  const oc = L.outfitColor || '#243050';
  const ec = L.eyes || '#4a3a88';

  // Pelo trasero largo / coletas
  x.fillStyle = '#1b1422';
  x.fillRect(cx - 28, cy - 30, 56, 62);
  x.fillStyle = hc;
  x.fillRect(cx - 26, cy - 28, 52, 58);
  if (L.hair === 'twin') {
    x.fillRect(cx - 38, cy - 16, 14, 44);
    x.fillRect(cx + 24, cy - 16, 14, 44);
  }

  // Hombros y uniforme/ropa
  x.fillStyle = '#1b1422';
  x.fillRect(cx - 34, cy + 24, 68, 36);
  x.fillStyle = oc;
  x.fillRect(cx - 32, cy + 26, 64, 34);
  // Cuello blanco + lazo
  x.fillStyle = '#ffffff';
  x.fillRect(cx - 14, cy + 26, 28, 12);
  x.fillStyle = '#e85278';
  x.fillRect(cx - 6, cy + 34, 12, 8);

  // Cuello y cara
  x.fillStyle = sk;
  x.fillRect(cx - 6, cy + 18, 12, 10);
  x.fillStyle = '#1b1422';
  x.fillRect(cx - 20, cy - 18, 40, 38);
  x.fillStyle = sk;
  x.fillRect(cx - 18, cy - 16, 36, 34);

  // Flequillo anime con brillo
  x.fillStyle = hc;
  x.fillRect(cx - 22, cy - 24, 44, 14);
  x.fillRect(cx - 20, cy - 12, 8, 14);
  x.fillRect(cx + 12, cy - 12, 8, 14);
  x.fillRect(cx - 4, cy - 14, 8, 8);
  x.fillStyle = 'rgba(255,255,255,0.28)';
  x.fillRect(cx - 16, cy - 20, 32, 3);

  // Ojos anime expresivos con brillo
  x.fillStyle = '#ffffff';
  x.fillRect(cx - 13, cy - 2, 10, 10); x.fillRect(cx + 3, cy - 2, 10, 10);
  x.fillStyle = ec;
  x.fillRect(cx - 11, cy, 7, 8); x.fillRect(cx + 4, cy, 7, 8);
  x.fillStyle = '#181020';
  x.fillRect(cx - 10, cy + 2, 5, 4); x.fillRect(cx + 5, cy + 2, 5, 4);
  x.fillStyle = '#ffffff';
  x.fillRect(cx - 11, cy, 3, 3); x.fillRect(cx + 4, cy, 3, 3);
  x.fillRect(cx - 6, cy + 5, 2, 2); x.fillRect(cx + 9, cy + 5, 2, 2);

  // Gafas si lleva
  if (L.acc === 'gafas') {
    x.fillStyle = '#2a2438';
    x.fillRect(cx - 15, cy - 3, 13, 2); x.fillRect(cx + 2, cy - 3, 13, 2);
    x.fillRect(cx - 2, cy, 4, 2);
  }
  // Lazo en el pelo si lleva
  if (L.acc === 'lazo') {
    x.fillStyle = '#ff6494';
    x.fillRect(cx + 14, cy - 26, 12, 8);
    x.fillStyle = '#ffd0e0'; x.fillRect(cx + 18, cy - 24, 4, 4);
  }

  // Sonrojo romántico
  if (photo.emo === 'blush') {
    x.fillStyle = '#ff88a8';
    x.fillRect(cx - 16, cy + 8, 7, 4);
    x.fillRect(cx + 9, cy + 8, 7, 4);
  }
  // Sonrisa dulce
  x.fillStyle = '#c85068';
  x.fillRect(cx - 4, cy + 12, 8, 2);
  x.fillRect(cx - 5, cy + 11, 2, 2); x.fillRect(cx + 3, cy + 11, 2, 2);

  // Detalle de pose (corazón, micro, taza, libro, signo V)
  if (photo.pose === 'heart') {
    x.fillStyle = '#ff5488';
    x.fillRect(cx + 28, cy - 12, 6, 6); x.fillRect(cx + 34, cy - 12, 6, 6);
    x.fillRect(cx + 26, cy - 8, 16, 6); x.fillRect(cx + 30, cy - 2, 8, 4);
    x.fillRect(cx + 32, cy + 2, 4, 3);
  } else if (photo.pose === 'mic') {
    x.fillStyle = '#c8d0dc'; x.fillRect(cx + 24, cy + 6, 8, 8);
    x.fillStyle = '#2a2438'; x.fillRect(cx + 26, cy + 14, 4, 16);
  } else if (photo.pose === 'cup') {
    x.fillStyle = '#fff4e8'; x.fillRect(cx + 22, cy + 18, 14, 12);
    x.fillStyle = '#a8643c'; x.fillRect(cx + 24, cy + 20, 10, 4);
  } else if (photo.pose === 'book') {
    x.fillStyle = '#e87890'; x.fillRect(cx - 38, cy + 22, 18, 22);
    x.fillStyle = '#fff8ee'; x.fillRect(cx - 35, cy + 25, 12, 16);
  }

  // 3. Pétalos y brillos anime flotantes + marco de cámara
  x.fillStyle = photo.bg === 'neon' ? '#88f0ff' : '#ffd0e4';
  for (let i = 0; i < 10; i++) {
    x.fillRect((i * 23 + 9) % (W - 6), (i * 17 + 14) % (H - 12), 3, 2);
  }
  x.strokeStyle = 'rgba(255,255,255,0.55)';
  x.lineWidth = 2;
  x.strokeRect(4, 4, W - 8, H - 8);
}

// ---------- Desbloqueo automático de fotos y mensajes al móvil ----------
function checkPhoneUnlocks(S, npcId, forcePhotoId) {
  if (!S) return;
  S.photos = S.photos || {};
  S.phoneMsgs = S.phoneMsgs || [];
  const h = (typeof hearts === 'function') ? hearts(npcId) : 0;
  const isP = S.partners && S.partners[npcId];
  let newly = 0;
  GALLERY_PHOTOS.forEach(ph => {
    if (ph.npc !== npcId) return;
    if (S.photos[ph.id]) return;
    if (forcePhotoId === ph.id || h >= ph.minH || (isP && ph.minH <= 7)) {
      S.photos[ph.id] = { day: S.day || 1 };
      S.phoneMsgs.unshift({
        id: 'm_' + ph.id,
        npc: npcId,
        photoId: ph.id,
        day: S.day || 1,
        text: ph.msg.replace(/{name}/g, S.name || 'Haruto'),
        replied: false
      });
      S.unreadPhone = (S.unreadPhone || 0) + 1;
      newly++;
    }
  });
  if (newly > 0 && typeof UI !== 'undefined' && UI.toast) {
    const nm = (typeof NPC_BY_ID !== 'undefined' && NPC_BY_ID[npcId]) ? NPC_BY_ID[npcId].name : npcId;
    UI.toast('📱 ¡Nuevo mensaje y foto de ' + nm + '! (Abre Menú → Móvil)');
  }
}

function openPhotoViewer(photo) {
  const n = NPC_BY_ID[photo.npc] || { name: photo.npc };
  const s = UI.openScreen(
    '<div class="panel pview"><h2>📸 ' + photo.title + '</h2>' +
    '<canvas id="cgBig" width="192" height="120" style="width:min(92vw,440px);height:auto;image-rendering:pixelated;border:3px solid #fff;box-shadow:0 4px 18px rgba(0,0,0,0.6);display:block;margin:8px auto"></canvas>' +
    '<p style="font-size:14px;color:#ffd8e8;margin:8px 0 4px"><b>' + n.name + ':</b> ' + photo.caption + '</p>' +
    '<button class="btn" id="pvX">Cerrar</button></div>',
    'dim'
  );
  renderCGPhoto($('cgBig'), photo);
  $('pvX').onclick = () => UI.closeScreen();
}
