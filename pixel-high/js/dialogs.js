'use strict';
// ===== Sistema v6: Relaciones, Romance, Citas, Conversaciones Ramificadas y Recados =====

function relTier(n, pts, isPartner) {
  const f = n.look && n.look.female;
  if (isPartner) return '❤️ Pareja';
  if (pts >= 7 && n.romance) return '💕 Enamorada';
  if (pts >= 5) return f ? '💖 Muy cercana' : '✨ Muy cercano';
  if (pts >= 3) return f ? '😊 Amiga' : '😊 Amigo';
  return f ? 'Conocida' : 'Conocido';
}

// ---------- 8 Recados / Favores de NPCs ----------
const NPC_FAVORS = [
  { id: 'fav_aiko', npc: 'aiko', item: 'melonpan', ask: '¡O-oye! Me he quedado sin almuerzo... Si pasas por la konbini, ¿me traes un Melonpan? ¡No es que quiera comer contigo ni nada!', thanks: '¡G-gracias, {name}! Estaba muerto de hambre... digo, muerta. Toma esto por las molestias, tonto.', yen: 450, hearts: 2, stat: 'encanto' },
  { id: 'fav_kaede', npc: 'kaede', item: 'novela', ask: 'He oído que llegó una novela juvenil nueva a Hoshi Books, pero me da vergüenza pedir la última copia... ¿Podrías traérmela?', thanks: '¡¿De verdad la conseguiste para mí?! Qué detalle tan bonito, {name}... ¡La leeré esta noche pensando en ti!', yen: 700, hearts: 2, stat: 'estudio' },
  { id: 'fav_mika', npc: 'mika', item: 'tarta', ask: '¡Antes de ensayar en Karaoke Star necesito azúcar! ¿Me traes una Tarta de fresa de Café Brisa Marina?', thanks: '¡SÍÍÍ! ¡Eres mi fan número uno, {name}! ¡Te dedicaré mi próxima canción en el escenario!', yen: 650, hearts: 2, stat: 'encanto' },
  { id: 'fav_yui', npc: 'yui', item: 'te', ask: 'Llevo horas revisando actas del Consejo Estudiantil... Un Té verde fresquito me salvaría la vida.', thanks: 'Muchísimas gracias, {name}. Contigo cerca, incluso el papeleo se hace mucho más llevadero.', yen: 400, hearts: 2, stat: 'estudio' },
  { id: 'fav_yumi', npc: 'yumi', item: 'flores', ask: 'Quiero decorar el mostrador del café con un ramo fresco de Flores de cerezo. ¿Me haces el favor de traerme uno?', thanks: '¡Oh, qué preciosidad! El café entero se ilumina con estas flores... y con tu visita, {name}.', yen: 650, hearts: 2, stat: 'encanto' },
  { id: 'fav_sora', npc: 'sora', item: 'energetica', ask: '¡Hoy bato mi récord de los 400 metros! ¿Me traes una Bebida energética para darlo todo?', thanks: '¡BRUTAL! ¡Con esto vuelo por la pista! Luego te invito a correr conmigo por la playa, {name}!', yen: 500, hearts: 2, stat: 'deporte' },
  { id: 'fav_rei', npc: 'rei', item: 'peluche', ask: 'Esa máquina de gancho de Recreativos Neon me está vacilando... Si consigues un Peluche sakura, te debo una muy grande.', thanks: '¿En serio lo sacaste? ...Impresionante, {name}. Eres mucho más guay de lo que pareces.', yen: 800, hearts: 2, stat: 'encanto' },
  { id: 'fav_kenta', npc: 'kenta', item: 'yakisoba', ask: '¡Tío, me ruge el estómago! Si pillas un Pan de yakisoba en la cafetería, te corono rey del instituto.', thanks: '¡HERMANO! ¡Eres una leyenda viva! ¡Toma unas monedas que encontré en mi taquilla!', yen: 450, hearts: 2, stat: 'deporte' }
];

// ---------- Conversaciones ramificadas con 2-3 elecciones y emociones ----------
const BRANCHING_TALKS = {
  aiko: [
    {
      q: 'Oye, {name}... ¿tú por qué siempre apareces justo cuando estoy mirando el cielo? ¿Me estás siguiendo o qué?',
      opts: [
        { t: 'Es que el paisaje es mucho mejor contigo delante.', r: '¡¿P-pero qué dices tan de repente?! ¡Qué vergüenza! ...Aunque no me importa que te quedes un rato.', emo: 'blush', h: 2, st: 'encanto' },
        { t: 'Solo pasaba por aquí, no te creas tan importante.', r: '¡Hmph! Típico de ti. Bueno, ya que estás aquí, al menos cuéntame algo interesante.', emo: 'angry', h: 1 },
        { t: 'El cielo de Sakuragaoka hoy brilla muchísimo.', r: 'Sí... con los cerezos y la luz de hoy parece sacado de una película. Me alegra verlo contigo.', emo: 'happy', h: 2 }
      ]
    },
    {
      q: 'En clase de Tanaka casi me quedo dormida... ¿Tú cómo aguantas sin cabecear, {name}?',
      opts: [
        { t: 'Mirándote de reojo para ver si tú también te duermes.', r: '¡¿E-estabas mirándome en clase?! ¡Estudia, bobo! ...Pero gracias por avisarme si viene Tanaka.', emo: 'blush', h: 2, st: 'encanto' },
        { t: 'Hago garabatos épicos en los márgenes del cuaderno.', r: '¡Ja, ja! ¡Enséñamelos luego en el recreo! Seguro que dibujas a Tanaka como un jefe final.', emo: 'happy', h: 1 }
      ]
    }
  ],
  yui: [
    {
      q: 'Buenas, {name}. El Consejo Estudiantil está preparando el festival de primavera del Distrito Urbano. ¿Qué actividad crees que triunfaría más?',
      opts: [
        { t: 'Un concierto en directo y puestos de comida tradicional.', r: '¡Excelente idea! Combinar música y gastronomía siempre une a todo el instituto. Tienes muy buen criterio.', emo: 'happy', h: 2, st: 'estudio' },
        { t: 'Cualquier cosa mientras la organicemos tú y yo juntos.', r: '¿J-juntos? Qué directo eres, {name}... Pero admito que trabajar contigo me da mucha tranquilidad.', emo: 'blush', h: 2, st: 'encanto' },
        { t: 'Un torneo de videojuegos en el salón de actos.', r: 'Mmm... ¡Rei y Kenta estarían encantados! Lo anotaré en la propuesta oficial.', emo: 'happy', h: 1 }
      ]
    },
    {
      q: 'A veces siento que tengo demasiadas responsabilidades encima... ¿Tú qué haces para desconectar, {name}?',
      opts: [
        { t: 'Pasear por Playa Hoshikawa al atardecer. Ven conmigo algún día.', r: 'Me encantaría... A tu lado siento que puedo quitarme el papel de "presidenta perfecta" por fin.', emo: 'blush', h: 2, st: 'encanto' },
        { t: 'Tomar un té tranquilo en el parque bajo los cerezos.', r: 'Suena maravilloso. A veces solo hace falta respirar hondo y mirar los pétalos caer.', emo: 'happy', h: 1 }
      ]
    }
  ],
  mika: [
    {
      q: '¡Holi, {name}! Estoy componiendo una canción nueva sobre una ciudad brillante junto al mar... ¿Qué título te gusta más?',
      opts: [
        { t: '"Luces de Sakura y Tú".', r: '¡Kyaa~! ¡Es súper romántico! ¡Si le pongo ese título voy a pensar en ti cada vez que la cante!', emo: 'blush', h: 2, st: 'encanto' },
        { t: '"Latido de Neón en Sakuragaoka".', r: '¡Woooow! ¡Tiene un ritmo increíble para Karaoke Star! ¡Eres un genio letrista!', emo: 'happy', h: 2 },
        { t: '"Balada del Examen de Tanaka".', r: '¡Ja, ja, ja! ¡Eso sería una canción de terror, no de pop!', emo: 'happy', h: 1 }
      ]
    },
    {
      q: '¡Oye! ¿Alguna vez has cantado un dueto en Karaoke Star? ¡Dicen que la Sala VIP nueva es una pasada!',
      opts: [
        { t: 'Solo si mi pareja de dueto eres tú, Mika.', r: '¡Trato hecho! ¡Prepara la voz porque vamos a romper el marcador de puntuación!', emo: 'blush', h: 2, st: 'encanto' },
        { t: 'Canto fatal, pero puedo hacer los coros y palmas.', r: '¡Lo importante es pasarlo genial! Conmigo pierdes la vergüenza en dos minutos.', emo: 'happy', h: 1 }
      ]
    }
  ],
  kaede: [
    {
      q: 'Ah, h-hola {name}... Estaba leyendo una novela de misterio y romance en Hoshi Books. ¿A ti qué tipo de historias te gustan?',
      opts: [
        { t: 'Historias románticas donde dos personas tímidas se acercan poco a poco.', r: '¡O-oh! A mí también... Esas escenas en las que se rozan las manos al buscar el mismo libro... *se sonroja*', emo: 'blush', h: 2, st: 'encanto' },
        { t: 'Aventuras y fantasía en mundos enormes.', r: '¡Sí! Leer te permite viajar a mil lugares sin moverte del sitio. Te prestaré mi favorito.', emo: 'happy', h: 2, st: 'estudio' },
        { t: 'Manga de acción con peleas épicas.', r: '¡Qué guay! El Sr. Taku siempre recomienda los mejores tomos nuevos.', emo: 'happy', h: 1 }
      ]
    }
  ],
  yumi: [
    {
      q: '¡Bienvenido, {name}! Hoy he preparado una receta especial de tarta de fresa y latte de vainilla. ¿Cómo va tu día?',
      opts: [
        { t: 'Mucho mejor ahora que veo tu sonrisa, Yumi.', r: '¡Ay, qué cosas tienes, {name}! Me vas a poner más roja que las fresas de la tarta.', emo: 'blush', h: 2, st: 'encanto' },
        { t: 'Un poco cansado, pero el olor a café aquí lo cura todo.', r: 'Para eso está Brisa Marina. Siéntate cuando quieras, aquí siempre tienes tu mesa reservada.', emo: 'happy', h: 2 }
      ]
    }
  ],
  sora: [
    {
      q: '¡Hey, {name}! ¡Te veo en buena forma hoy! ¿Te atreves a echar una carrera hasta el muelle de Playa Hoshikawa?',
      opts: [
        { t: '¡Acepto! Y el que pierda invita a un ramen.', r: '¡ESA ES LA ACTITUD! ¡Pero aviso que no pienso tener piedad contigo! ¡Ja, ja, ja!', emo: 'happy', h: 2, st: 'deporte' },
        { t: 'Prefiero caminar despacio contigo viendo las olas.', r: '¿Eh? Bueno... ¡no está mal bajar el ritmo de vez en cuando si es contigo, {name}!', emo: 'blush', h: 2, st: 'encanto' }
      ]
    }
  ],
  rei: [
    {
      q: 'Ey, {name}. Desde que me transferí a esta ciudad, tú eres la única persona que no me mira raro por llevar auriculares todo el día.',
      opts: [
        { t: 'Me encanta tu estilo. ¿Qué estás escuchando ahora?', r: 'Synthwave japonés... Toma un auricular, escucha conmigo. *sonríe levemente*', emo: 'blush', h: 2, st: 'encanto' },
        { t: '¿Te apetece echar unas partidas cooperativas en Recreativos Neon?', r: 'Por fin alguien que habla mi idioma. Vamos a destrozar el récord de Sho.', emo: 'happy', h: 2 }
      ]
    }
  ],
  kenta: [
    {
      q: '¡Ey, {name}! ¿Has visto lo enorme que es el Distrito Urbano nuevo? ¡Hay hasta karaoke, cine y boutique de lujo!',
      opts: [
        { t: '¡Sí! Podemos ir a cantar a Karaoke Star luego.', r: '¡Buaah, planazo! ¡Yo me pido los openings de anime clásico!', emo: 'happy', h: 2 },
        { t: 'Estoy ahorrando yenes para comprar un regalo especial.', r: '¡Uuuuh! ¿Para quién, eh? ¡No digas nada, ya me lo imagino, campeón!', emo: 'happy', h: 1, st: 'encanto' }
      ]
    }
  ]
};

// ---------- Escenas de Cita interactivas (3+ ♥) ----------
const DATE_SPOTS = [
  { name: '☕ Café Brisa Marina', desc: 'Compartís una tarta de fresa junto a la ventana viendo brillar el mar.', line: 'Me encanta venir aquí contigo, {name}... El café sabe el doble de dulce cuando estamos solos.' },
  { name: '🌅 Playa Hoshikawa al atardecer', desc: 'Camináis por la orilla dorada mientras la brisa marina mueve los pétalos.', line: 'Mira el reflejo del sol en el agua... Ojalá esta tarde no se acabara nunca, {name}.' },
  { name: '🎤 Karaoke Star · Sala VIP', desc: 'Cantáis un dueto inolvidable bajo las luces de neón rosas y azules.', line: '¡Qué bien lo hemos pasado! Me encanta cómo me haces reír siempre, {name}.' },
  { name: '🌸 Gran Parque Sakura', desc: 'Os sentáis en el puente del estanque mientras llueven pétalos de cerezo.', line: 'Es tan tranquilo aquí... Gracias por pensar en mí y traerme a este sitio.' },
  { name: '⛩ Santuario Inari', desc: 'Subís los escalones bajo los torii rojos y pedís un deseo juntos.', line: '¿Sabes qué deseo he pedido? ...Es secreto, pero tiene mucho que ver contigo, {name}.' }
];

// ---------- Escenas de Declaración para convertirse en Pareja ❤️ (7+ ♥) ----------
const CONFESSIONS = {
  aiko: [
    { emo: 'blush', text: '¿E-espera... lo dices en serio, {name}? ¿Que te gusto... de verdad?' },
    { emo: 'blush', text: '¡Tonto! Llevaba semanas esperando a que lo dijeras... ¡Yo también estoy loca por ti desde el primer día!' },
    { emo: 'happy', text: 'A partir de hoy somos pareja, {name}. ¡Y ni se te ocurra olvidarte de invitarme a melonpan!' }
  ],
  yui: [
    { emo: 'blush', text: '{name}... Siempre intento mantener la compostura, pero ahora mismo mi corazón va a mil.' },
    { emo: 'blush', text: 'Sí. Quiero estar contigo. Contigo puedo ser simplemente Yui, sin presiones ni máscaras.' },
    { emo: 'happy', text: 'Gracias por elegirme, {name}. Prometo atesorar cada momento que pasemos juntos.' }
  ],
  mika: [
    { emo: 'blush', text: '¡¿QUÉÉÉ?! ¡Me voy a desmayar de la emoción! ¡{name}, eres lo mejor que me ha pasado!' },
    { emo: 'happy', text: '¡Sí, mil veces sí! ¡A partir de hoy todas mis canciones de amor van a tener tu nombre!' }
  ],
  kaede: [
    { emo: 'blush', text: 'Esto... parece la escena más bonita de todas mis novelas... pero es real, contigo delante.' },
    { emo: 'blush', text: 'Yo también te quiero muchísimo, {name}. ¿Me dejas cogerte de la mano mientras paseamos?' }
  ],
  yumi: [
    { emo: 'blush', text: 'Ay, {name}... Cada vez que sonaba la campanilla de la puerta deseaba que fueras tú.' },
    { emo: 'happy', text: 'Claro que quiero ser tu pareja. Hagamos nuestra propia historia frente al mar.' }
  ],
  sora: [
    { emo: 'blush', text: '¡Guau! ¡Me has dejado sin aliento más rápido que un sprint de cien metros!' },
    { emo: 'happy', text: '¡Pues claro que sí, {name}! ¡Vamos a ser la mejor pareja de todo Sakuragaoka!' }
  ],
  rei: [
    { emo: 'blush', text: '...Me quito los auriculares solo para escuchar esto bien claro. ¿De verdad quieres estar conmigo?' },
    { emo: 'happy', text: 'Je... Eres el mejor jugador 2 que podría pedir, {name}. Trato hecho: ahora somos pareja.' }
  ]
};

// ---------- Líneas contextuales ampliadas para los 26 NPCs ----------
const NPC_RICH_LINES = {
  mama: ['¡Buenos días, {name}! Desayuna bien que hoy te espera un gran día en la ciudad.', '¿Has hecho nuevas amigas en el instituto? ¡Invítalas a cenar algún día!', 'Cuando estés cansado, sube a tu habitación a descansar.'],
  hina: ['¡Onii-chan! ¡Dicen que en Boutique Moda Hana venden cosas súper bonitas!', '¡Quiero ir al karaoke contigo algún día, {name}!', 'Mochi se ha quedado dormido al sol otra vez.'],
  kenta: ['¡Tío, el Distrito Urbano nuevo es gigantesco! ¡Parece Tokio en miniatura!', '¡Si quieres ligar, pasa por Boutique Hana a pillar un regalo épico!', '¡Luego nos vemos en Recreativos Neon para echar unas partidas!'],
  aiko: ['¡N-no me mires así! Solo estaba mirando las tiendas...', 'Me encanta caminar por el paseo marítimo cuando hace sol.', 'Oye, {name}... ¿tienes planes para después de clase?'],
  yui: ['El instituto luce mucho más ordenado ahora que todas las puertas tienen sus carteles.', 'Si necesitas ayuda con los estudios, podemos repasar juntos en Hoshi Books.', 'Me alegra verte tan integrado en Sakuragaoka, {name}.'],
  mika: ['¡La la la~♪! ¡Hoy tengo la voz al 100% para Karaoke Star!', '¡Me encanta la luz tan brillante que tiene hoy la ciudad!', '¡{name}, si vienes a verme cantar me pongo súper feliz!'],
  kaede: ['El silencio entre las estanterías de Hoshi Books es mi refugio favorito...', 'Últimamente me cuesta concentrarme leyendo porque pienso en nuestras charlas.', '¿Has visto el atardecer desde la azotea? Es mágico.'],
  yumi: ['¡El café recién molido y la brisa del mar son la combinación perfecta!', 'Cuando necesites un descanso de la ciudad, ven a verme a Brisa Marina.', 'Hoy las tartas de fresa han salido especialmente ricas, {name}.'],
  sora: ['¡Uno, dos, uno, dos! ¡El deporte da energía para todo el día!', '¡En Playa Hoshikawa hay dos muelles enormes ahora! ¡Perfecto para entrenar!', '¡Oye {name}, avísame si quieres entrenar o pasear conmigo!'],
  rei: ['El nuevo Distrito Urbano tiene una vibra neón brutal por la noche.', 'He descubierto un truco infalible para la máquina de gancho de Recreativos Neon.', 'Hablar contigo es sorprendentemente relajante, {name}.'],
  tanaka: ['¡Nada de correr por los pasillos! Las puertas nuevas del instituto no se abren a patadas.', 'Recuerda estudiar antes de los exámenes sorpresa. Aunque bueno... ya no son sorpresa.', 'Un buen ramen en Goro arregla cualquier semana dura.'],
  ren: ['¡El gimnasio está impecable! Si quieres echar unos tiros libres, ya sabes dónde estoy.', 'Entrenar duro en la cancha te da una resistencia increíble.'],
  haru: ['Estoy tocando una melodía nueva junto a la fuente del Distrito Urbano. La acústica aquí es genial.', 'Cada esquina de esta ciudad tiene su propia banda sonora.'],
  daiki: ['¡Con esta luz tan viva y despejada las fotos salen espectaculares!', 'Voy a fotografiar los rascacielos del centro y el faro de la playa.'],
  risa: ['Estoy pintando los cerezos del parque y las vidrieras de Moda Hana.', '¡Los colores de la ciudad hoy son pura inspiración artística!'],
  sho: ['¡Bienvenido al templo del pixel! Nadie supera mi puntuación en Space Sakura.', 'Rei es la única rival digna que ha pisado este arcade en años.'],
  clerk: ['¡Bienvenido a 7-Sakura! Tenemos onigiris recién hechos y bebidas frías.', 'Recuerda que los días de oferta todo está a mitad de precio.'],
  goro: ['¡Irasshaimase! ¡El caldo de hoy lleva doce horas a fuego lento!', 'Un buen bol de ramen levanta el ánimo hasta al más cansado.'],
  taku: ['Bienvenido a Hoshi Books. Un buen libro abre puertas a mundos infinitos.', 'Si buscas un regalo para Kaede o Yui, aquí tienes nuestras mejores novelas.'],
  hana: ['¡Bienvenid@ a Boutique Moda Hana! Aquí tenemos los regalos más elegantes de toda la ciudad.', 'Un collar estrella o un perfume sakura siempre conquistan el corazón.'],
  ryo: ['¡Bienvenido a Karaoke Star! ¡La Sala VIP está lista para cantar a pleno pulmón!', 'Trae a alguien especial aquí y la noche será inolvidable.'],
  fumi: ['Qué alegría ver a los jóvenes disfrutar tanto de Sakuragaoka.', 'Cuando era joven yo también paseaba por la playa viendo las olas.'],
  kenji: ['¡Próximo tren en camino! La estación conecta Sakuragaoka con toda la prefectura.', 'Recuerda usar las paradas de autobús para moverte rápido por la ciudad.'],
  miyu: ['Que la bendición de Inari te acompañe en tus estudios y en el amor.', 'Los cerezos del santuario florecen con más fuerza cuando hay corazones sinceros.'],
  taro: ['¡Hoy pican bien los peces desde el muelle! La brisa del mar es medicina pura.', 'Si sigues la playa hacia el este llegarás al segundo muelle y al faro.'],
  mochi: ['Miau~ ♪ (Mochi se frota contra tu pierna ronroneando feliz).', 'Miau... (Mochi mira fijamente tu mochila por si llevas un onigiri).']
};
