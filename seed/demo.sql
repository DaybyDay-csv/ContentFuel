-- demo.sql — Cliente demo del Portal de contenido (Laura Martín)
-- Cliente: entrenadora personal online para madres ocupadas. Consciencia de solución,
-- sofisticación media. 3 piezas publicadas con métricas + 12 planificadas desde hoy.
PRAGMA foreign_keys = OFF;

INSERT INTO clients (id, name, slug, email, code_hash, strategy, nicho, voz, diferenciador, historia, preferencias, experiencia, contacto, notas) VALUES
(1, 'Laura Martín', 'laura-demo', 'laura@demo.daybydayconsulting.com',
 '8532affa8f5b75da8ebd02ae5c50243caf3100ab2ad97fbc5f240ace46226e42',
 'Quincena 1: captación (educar/conectar/entretener) · Quincena 2: cierre (convertir + conectar)',
 'Fitness y energía para madres ocupadas (30-45) — entrenamiento en casa, sin gimnasio',
 'De tú, frases cortas, muletillas naturales (vale, mira, oye), cero corporativismo, explica el porqué de cada cosa, humor cercano sin caer en tono de coach de reel',
 'Energía real de madre, no estética: 20 minutos en casa, sin culpa ni castigo; el plan se adapta a la semana real, no a la ideal',
 'Pagó dos años de gimnasio y fue 14 veces. El cambio llegó una tarde en el parque, sin aliento tras 30 metros corriendo detrás de su hija. Aprendió sola, falló mucho, y descubrió que 20 minutos bien puestos valen más que todo lo demás.',
 'Reels de 30-45 s hablando a cámara + alguno con su hija; series sobre errores y sobre la estructura de 20 minutos; no quiere retos extremos ni antes-después de báscula',
 'Lo que mejor le funciona: errores concretos (el del desayuno fue el mejor reel) y su historia de origen. Las piezas de conexión con escenas reales de casa generan muchos compartidos.',
 'mailto:laura@demo.daybydayconsulting.com',
 'Cliente demo para mostrar el producto.');

-- ---------- PIEZAS PUBLICADAS (con métricas) ----------

INSERT INTO pieces (id, client_id, day, title, stage, why, bullets, script, format, status) VALUES
(1, 1, '2026-09-14', '3 cosas que te roban energía (y no es el sueño)', 'educar',
 'Se lo grabas a la madre que se levanta cansada sin saber por qué. Va en tu línea de educar: nombre el problema antes de ofrecer la solución. Fría, top of funnel.',
 '["Empezar por la que se cree menos: el móvil en la mesilla","La segunda: saltarse la proteína del desayuno","La tercera: entrenar duro cuando estás ya fundida","Cerrar con: si te sientes identificada, guárdate esto"]',
 'Oye, si te levantas cansada todos los días y te dicen que es culpa del sueño, espera un segundo. Son las 7 de la mañana, llevas dos café, y a las 12 ya estás hecha polvo. Pues mira, casi nunca es el sueño. Es el móvil en la mesilla, que te roba la última hora y la primera. Es desayunar lo que sobra de los niños: un yogur y un cafelito, cero proteína. Y es ir al gimnasio a destrozarte un martes en el que ya ibas fundida, porque alguien te dijo que sin dolor no hay cambio. Te lo digo yo, que llevo años viéndolo en mis clientas. No te falta disciplina. Te falta orden. Guárdate esto y el jueves te cuento por dónde empiezo yo con todas.',
 'reel', 'published'),

(2, 1, '2026-09-17', 'Por qué dejé el gimnasio (y no volví)', 'conectar',
 'Pieza de conexión con tu historia. Le habla a la que pagó el gimnasio un año y fue 14 veces. Construye confianza: has estado donde está ella. Conexión, medio de funnel.',
 '["La escena real: el aparcamiento, los niños, la culpa","Lo que pensaba de mí misma entonces","Lo que cambié: entrenar en casa, 20 minutos","Invitar a comentar: ¿te ha pasado?"]',
 'Vale, te lo cuento porque cada vez que lo cuento alguien se siente visto. Yo pagué dos años de gimnasio. Dos. Y fui catorce veces, no te rías. Lo que pasaba siempre era igual: salgo de trabajar, recojo a los niños, aparcamiento imposible, llego a casa, y ya con la cena encima y la culpa encima, me quedaba en el sofá. Y lo peor no era el dinero. Era lo que me decía: otra vez no has podido, qué floja eres. Hasta que entendí una cosa: el problema no era yo, era el plan. Mi plan me obligaba a salir de casa justo cuando menos tiempo tenía. Ahora entreno 20 minutos en el salón, con los niños ahí. Y llevo dos años sin fallar. Cuéntame, ¿te ha pasado lo del gimnasio? Te leo en comentarios.',
 'reel', 'published'),

(3, 1, '2026-09-21', 'Entrené con la colada: reto de 20 minutos', 'entretener',
 'Pieza de entretenimiento que demuestra el método en acción. A quién le habla: la que cree que no puede entrenar en casa. Formato reto, dinámico, con humor. Top of funnel, viralidad.',
 '["Aviso en pantalla: reto, 20 minutos, con la colada incluida","Serie 1: sentadillas mientras tiendo","Serie 2: zancadas por el pasillo","Final: la colada hecha y el entreno hecho","Retar a la audiencia a intentarlo"]',
 'Hoy tengo un reto: voy a entrenar 20 minutos completos y a terminar la colada. Sí, las dos cosas. Si tú tampoco tienes tiempo, quédate. Empiezo: sentadillas mientras tiendo las toallas, y pongo el cronómetro. Se me van las piernas, te lo adelanto. Ahora zancadas por el pasillo, ida y vuelta con la cesta de los calcetines. Mi hija me mira como si estuviera loca, vale, normal. Cambio de bloque: plancha mientras guardo. Y remato con abdominales al lado del tendedero. Y paro. Veinte minutos. Colada hecha. Entreno hecho. Cero excusas, cero desplazamientos, cero culpa. Ahora el reto es tuyo: este fin de semana, entrena con tu colada y márcame. Quiero verlo.',
 'reel', 'published');

INSERT INTO metrics (piece_id, views, likes, comments, shares, reach, captured_at) VALUES
(1, 5900, 340, 41, 63, 6600, '2026-09-23 10:00:00'),
(2, 3100, 190, 22, 18, 3400, '2026-09-23 10:00:00'),
(3, 8400, 460, 57, 120, 9100, '2026-09-23 10:00:00');

-- ---------- PIEZA DE HOY ----------

INSERT INTO pieces (id, client_id, day, title, stage, why, bullets, script, format, status) VALUES
(4, 1, '2026-09-25', 'El error del desayuno que te deja sin pilas a las 12', 'educar',
 'Segunda parte del reel del lunes (el que mejor fue). Le habla a la que ya te vio y quiere el detalle. Educas con un error concreto y accionable. Mantienes el impulso de la semana.',
 '["Recordar el reel del lunes en 5 segundos","El error: desayunar solo carbohidrato rápido","Qué pasa en tu cuerpo a las 11-12","El cambio simple: proteína en el primer momento del día","Ejemplos reales de desayuno en 3 minutos","Cerrar con: mañana te cuento el segundo error"]',
 'El lunes te dije que tu cansancio de las 12 casi nunca es el sueño. Pues vamos con el error número uno, que es el que casi todas cometemos al despertar. Desayunas lo que pillas: una tostada, un cafelito, a veces solo el café. Y a las 12 estás temblando. Mira, es física muy simple: ese desayuno es puro azúcar rápido. Sube, pico, y caída. Y esa caída es la que te tumba. El cambio es uno solo, y no es comer menos: es meter proteína en el primer momento del día. Huevos revueltos, tres minutos. Yogur griego con frutos secos, cero cocción. Sobras de pollo de anoche, sí, también vale, y te sorprende lo rico que está. Con eso aguantas hasta la comida sin bajón. El segundo error te lo cuento mañana. Y si esto te suena, el del lunes está guardado en mi perfil.',
 'reel', 'planned');

-- ---------- PIEZAS PLANIFICADAS ----------

INSERT INTO pieces (id, client_id, day, title, stage, why, bullets, script, format, status) VALUES
(5, 1, '2026-09-28', 'Lo que nadie te dice de entrenar en casa con niños', 'conectar',
 'Conexión pura: valida su vida real. Le habla a la que no entrena por vergüenza o por interrupciones constantes. Humor y verdad, sin método todavía.',
 '["La escena: empiezas a entrenar y aparece el primero","Las interrupciones: agua, peleas por el mando, preguntas existenciales","El giro: no necesitas silencio, necesitas tolerancia al caos","Tu regla: 20 minutos imperfectos valen más que 0 perfectos"]',
 'Nadie te cuenta esto del entreno en casa, así que lo digo yo. Tú te pones el histórico outfit, sacas la esterilla, y a los 90 segundos aparece el primero. Mamá, tengo sed. Mamá, mi hermano me ha mirado. Mamá, ¿los dinosaurios tenían pelo? Y tú ahí, en plancha, contestando paleontología. Pues mira, esa es la foto real. Y quiero que sepas una cosa: entrenar así vale. No necesitas silencio ni una hora ni el salón vacío. Necesitas una sola cosa: perdonarte los 20 minutos imperfectos. Porque veinte interrumpidos suman más que cero perfectos. Siempre. La próxima vez que te interrumpan, sigue. El entreno no sabe que te han interrumpido. Te leo: ¿cuál es tu interrupción más absurda?',
 'reel', 'planned'),

(6, 1, '2026-09-30', '20 minutos que sí cuentan: mi estructura exacta', 'educar',
 'Educa con tu método concreto: la estructura de 20 minutos. Le habla a la que ya cree que puede (por las piezas anteriores) y quiere el cómo. Aquí marcas tu diferenciador frente al entrena-en-casa genérico.',
 '["Bloque 1: activación, 4 minutos","Bloque 2: fuerza, 10 minutos, 2 ejercicios solo","Bloque 3: core y respiración, 6 minutos","Por qué no hay cardio loco: la energía es el objetivo","Decir el nombre del marco si quieres sembrar el programa"]',
 'Me pides la estructura exacta de los 20 minutos, pues vamos allá, y apunta porque es simple a propósito. Minutos 1 a 4: activación. Movilidad de cadera y hombros, nada raro, despertar el cuerpo. Minutos 4 a 14: fuerza, y aquí está el secreto: solo dos ejercicios. Sentadilla y empuje, o bisagra y tracción. Dos, a fondo, sin prisa. Eso es lo que cambia tu cuerpo, no 15 ejercicios a medias. Minutos 14 a 20: core y respiración, para bajar del entrenamiento a tu día con la cabeza tranquila. Y fíjate lo que no hay: no hay cardio loco, no hay saltos innecesarios, no hay destrozo. Porque tu objetivo no es acabarse. Es tener energía a las 6 de la tarde para tus hijos. Esa es la diferencia entre esto y lo que has probado antes. Guárdalo, pruébalo esta semana y me cuentas.',
 'reel', 'planned'),

(7, 1, '2026-10-02', 'Mi hijo resume mi método (versión sincera)', 'entretener',
 'Entretenimiento con la familia como protagonistas. Rompe, genera compartidos y humaniza el método de 20 minutos. A quién le habla: todo el que llega por recomendación y quiere verte real.',
 '["Ponerle la cámara al pequeño y que explique el entreno de mamá","Sus respuestas literalmente (más fuertes que el gimnasio de mamá)","Tú rematando: el traductor de lo que hace mamá","CTA: compártelo con quien necesita reírse hoy"]',
 'Hoy no habla mamá, hoy habla el jefe de casa. A ver, cariño, ¿qué hace mamá todos los días 20 minutos? Entrena, pero no en el gimnasio, en el salón, con la tele apagada. Y ¿cómo es? Pues fuerte, porque hizo esto ayer y luego dijo una palabra mala. Ay. Y ¿tú qué crees que consigue con eso? Que no esté cansada cuando jugamos. Vale, deja de escuchar, que me pones sentimental. Pero fíjate qué bien lo ha resumido el crío: entreno en casa, es fuerte, y llego con energía a la tarde. Ocho años y mejor community manager que yo. Si te ha sacado una sonrisa, compártelo con esa amiga que lleva meses diciendo que el lunes que viene empieza. Hoy es el lunes que viene.',
 'reel', 'planned'),

(8, 1, '2026-10-05', 'Fuerza o cardio: qué va primero cuando tienes 20 minutos', 'educar',
 'Educa contra una creencia de mercado: que quemar es hacer cardio. Le habla a la que se pasa 40 minutos en la cinta sin resultados. Refuerza tu ángulo: fuerza y energía.',
 '["La pregunta que me llega cada semana","La respuesta corta: fuerza primero, siempre","Por qué: músculo = energía = gasto en reposo","El cardio que sí vale: el que te gusta, después","Ejemplo de sesión de 20 minutos bien repartida"]',
 'Pregunta de la semana, y me la llegan por mensaje: Laura, con 20 minutos, ¿cardio o fuerza? Pues respuesta corta: fuerza, siempre, y no es opinión mía, es de cómo funciona el cuerpo. El cardio te quema mientras lo haces, una hora y ya. La fuerza te deja músculo, y el músculo trabaja por ti 24 horas, incluso durmiendo. Es la diferencia entre encender la chimenea un rato o instalar calefacción en casa. Ahora, el cardio que te gusta, caminar rápido, bailar con los peques, eso sí, después y sin obsesión. Mi sesión de 20: dos minutos de activación, catorce de fuerza en dos ejercicios, cuatro de core. Y si ese día quieres, un paseo después de cenar con la familia. Así de poco mágico y así de efectivo. Lo del cinturón de sudar, ni lo menciones, por favor.',
 'reel', 'planned'),

(9, 1, '2026-10-07', 'El mensaje que recibí esta semana (y por qué lo comparto)', 'conectar',
 'Conexión con prueba social real: un mensaje de una seguidora. Le habla a la que te sigue en silencio y se reconoce en otras. Emoción y comunidad, sin vender.',
 '["Leer el mensaje literal, con su permiso","La frase clave de ella: no sabía que era tan normal","Tu respuesta: lo normal es estar agotada, no es tu culpa","Lo que le contestaste y por qué","Invitar: si te sientes igual, escríbeme"]',
 'Me llegó este mensaje esta semana y le pedí permiso para contarlo, sin nombre claro. Decía así: Laura, llevo tres meses viéndote y hoy he llorado con el reel del desayuno. Pensaba que pasaba algo conmigo, que era vaga, y no sabía que era tan normal. Pues eso, querida, es exactamente lo que quiero que escuches hoy: no es que seas vaga. Estás levantando una casa, una familia y un trabajo con un depósito vacío y sin manual. Estar agotada no es tu fallo, es tu punto de partida. Y de ahí se sale, pero con orden y sin juzgarte, no con otra dieta de castigo. Le contesté eso mismo, y ella hoy ya está en su primera semana. Si te has sentido igual, escríbeme. Tardo un poco, pero contesto yo, no mi asistente.',
 'reel', 'planned'),

(10, 1, '2026-10-09', 'Estiramientos no: movilidad. La diferencia que nota tu espalda', 'educar',
 'Educa con un matiz técnico convertido en beneficio real: movilidad frente a estirar. Le habla a la de la espalda cansada de coger niños y portátiles. Autoridad sin tecnicismos.',
 '["La escena: te levantas y suena tú al doblarte","Estirar no es lo mismo que movilidad","El ejercicio de 2 minutos: gato-camello + rotaciones de cadera","Cuándo hacerlo: al despertar, antes del entreno","Resultado esperado en una semana"]',
 '¿Te suena levantarte y sonar tú al doblarte, como una puerta vieja? Pues vamos con algo que casi nadie te explica bien: estirar no es lo mismo que tener movilidad. Estirar es alargar el músculo un momento, como tirar de una goma. Movilidad es que la articulación se mueva bien, con control, todo su recorrido. Y es la diferencia entre aliviar cinco minutos y dejar de romperte cada mañana. Dos minutos al día, así: gato-camello, diez repeticiones lentas, la espalda se va despertando. Y rotaciones de cadera sentada o de pie, cinco a cada lado, sin forzar. Eso es todo. Hazlo al despertar, antes del entreno, o mientras se hace el café, no hace falta ceremonia. En una semana lo notas al agacharte por la mochila. Cero fuerza de voluntad, dos minutos. Ese es mi tipo de truco.',
 'reel', 'planned'),

(11, 1, '2026-10-12', 'Así trabajamos dentro de mi programa (sin humo)', 'convertir',
 'Pieza de cierre: enseña el producto por dentro sin vender con gritos. Le habla a la que ya te sigue, confía y se pregunta cómo sería trabajar contigo. bottom of funnel claro.',
 '["Qué es exactamente: acompañamiento online, rutinas de 20 minutos","Cómo empieza: llamada inicial y evaluación de tu semana real","Qué recibes cada semana: tu plan, revisado, no una plantilla","El precio se cuenta en privado, la estructura no","CTA: enlace de la llamada en mi bio"]',
 'Me preguntáis mucho cómo es trabajar conmigo, así que hoy te lo enseño sin humo, porque esto no es una app ni una plantilla de internet. Es acompañamiento online, y funciona así. Primero, una llamada de 20 minutos donde veo tu semana real: tus horas, tus niños, tu energía, tu cocina, todo, antes de escribir una sola rutina. Después te llega tu plan: 20 minutos al día, adaptado a lo que tienes, no a lo que idealmente tendrías. Y cada semana lo revisamos juntos, porque tu semana cambia y tu plan tiene que cambiar con ella. Eso es lo que no te da un PDF comprado. Los detalles de precio los hablamos en la llamada, porque depende de tu punto de partida, pero la estructura es esta y no hay letra pequeña. Si quieres que lo veamos, tienes el enlace en mi bio y te leo esta semana.',
 'reel', 'planned'),

(12, 1, '2026-10-14', 'La pregunta que me hacen todas antes de empezar', 'conectar',
 'Objeción principal convertida en contenido: ¿y si no aguanto el compromiso? Le habla a la que quiere entrar pero le da miedo fallar otra vez. Conexión que desarma el miedo, apoyo al cierre.',
 '["La pregunta literal: ¿y si lo dejo al mes como todo lo demás?","Tu respuesta honesta: es probable, y está previsto","Cómo lo gestionamos: planes de la semana real, no de la ideal","El permiso: fallar un día no rompe nada","CTA suave: la llamada es gratis, el miedo no tiene por qué decidir"]',
 'Te cuento la pregunta que me hacen todas antes de empezar, siempre la misma: Laura, ¿y si lo dejo al mes, como todo lo demás? Y te respondo con la verdad entera: es posible, y de hecho está previsto en el plan. Por eso no te doy un plan perfecto de persona perfecta. Te doy el plan de tu semana real, la de los cumpleaños, la de los niños malos, la del día que llegas muerta. Y cuando esa semana se tuerce, lo ajustamos, no lo celebramos con culpa. Aquí fallar un día no rompe nada, es un dato. Lo que rompe es el todo o nada, que es lo que te han vendido siempre. Así que si llevas años sin empezar por miedo a fallar, empecemos al revés: cuenta con fallar, y construyo tu plan con eso dentro. La llamada es gratis. El miedo no debería decidir por ti.',
 'reel', 'planned'),

(13, 1, '2026-10-16', 'Qué pasa en tus primeras 2 semanas conmigo', 'convertir',
 'Cierre concreto: describe las 2 primeras semanas paso a paso para quitar el miedo a lo desconocido. Le habla a la calificada que está a un paso de pedir la llamada.',
 '["Día 1: tu llamada y tu evaluación de semana real","Días 2-7: tu primer plan, 20 minutos, ejercicios con vídeo","Revisión de fin de semana: qué rindió y qué no","Semana 2: ya con tu ritmo, primeros ajustes","Lo que se siente: energía a las 6, no agujetas eternas","CTA: enlace en bio, plazas limitadas de verdad"]',
 'Si estás pensando en dar el paso pero no sabes qué pasa después de la llamada, te cuento tus dos primeras semanas exactas, para que no entres a ciegas. Día uno: hablamos 20 minutos, me cuentas tu semana real, y esa misma tarde te llega tu evaluación. Días dos a siete: tu primer plan, 20 minutos al día, con cada ejercicio en vídeo para que no dudes ni una. Nada de cosas raras, no necesitas material ni espacio grande. El fin de semana revisamos juntos qué rindió y qué no, y ajustamos. Segunda semana: ya con tu ritmo, y aquí vienen los primeros cambios de verdad, no de báscula: energía a las seis de la tarde, dormir mejor, espalda que no protesta al coger al pequeño. Eso es lo que se siente. Las plazas que abro cada mes son pocas porque reviso yo cada plan, no un equipo. El enlace en mi bio y esta semana te atiendo yo.',
 'reel', 'planned'),

(14, 1, '2026-10-19', 'Si llevas meses diciendo el lunes que viene', 'convertir',
 'Cierre directo al autoengaño del lunes. Le habla a la seguidora antigua que sabe TODO de ti y no arranca. Empuje final con respeto, sin vergüenza.',
 '["El espejo: llevas meses guardando mis reels","Tú ya no necesitas más información, necesitas empezar","El lunes que viene es una profesión, y es muy bien pagada... por el miedo","Propuesta: una llamada de 20 minutos, sin compromiso","Última línea fuerte: el plan te lo hago yo, el cuerpo lo pones tú"]',
 'Vale, vamos a hablar claro, que estamos a lunes. Llevas meses guardando mis reels. Tienes el del desayuno, el de la estructura de 20 minutos, el de la movilidad. Sabes más de esto que mi vecina gimnasio, y sigues en el mismo sitio. Y no es por falta de información, cariño, eso ya está resuelto. El lunes que viene se te ha convertido en una profesión, y la ejercéis muy bien. Lo que pasa es que cada lunes aplazado pesa un poco más, y no lo notas hasta que notas todo. Pues mira, te propongo lo mínimo: una llamada de 20 minutos. Gratis, sin compromiso, sin quédate-para-siempre. En ella miramos tu semana real y te digo, con franqueza, si puedo ayudarte o no, que a veces no puedo y lo digo. El plan te lo hago yo. El cuerpo lo pones tú, pero el primero lo pongo yo. Link en bio. Y si no es tu momento, guárdalo, pero que no sea el quinto lunes que lo guardas.',
 'reel', 'planned'),

(15, 1, '2026-10-21', 'Mi historia: de no mirarme al espejo a entrenar con mi hija delante', 'conectar',
 'Cierre de mes con tu historia de origen completa. Le habla a toda tu audiencia: recordarle por qué existes y a quién sirves. Conexión profunda, sello emocional del mes.',
 '["La escena de origen: el espejo, hace unos años","El momento del cambio: no fue una foto, fue una tarde en el parque","Aprender sola: lo que falló y lo que funcionó","Por qué entrenas delante de tus hijos ahora","A quién sirves hoy: a la que está en esa misma tarde de parque","CTA: cuéntame tu escena del parque"]',
 'Hoy quiero contarte cómo empezó todo, porque a veces el origen se pierde entre reels. Hace unos años yo pasaba del espejo. Delante, de lado, siempre. No es un detalle gracioso, es lo que había. Y el cambio no llegó con una báscula ni con una foto antes-después, que ya he hecho esas dietas. Llegó una tarde en el parque, cuando mi hija mayor me pidió que corriéramos a por el balón, y yo me quedé a medias. Sin aliento a los treinta metros. Esa noche decidí que no quería ese futuro, pero sin irme a matar al gimnasio, porque ya sabía cómo acababa eso. Aprendí sola, fallé mucho, y descubrí que 20 minutos bien puestos valen más que todo lo demás. Ahora entrenamos mi hija y yo en el salón, ella con su colchoneta, y ese rato es mi favorito del día. Hoy trabajo para la que está en su tarde de parque. Si es tu caso, cuéntamela, tu escena del parque. Yo te aseguro que hay salida, porque la encontré.',
 'reel', 'planned');

-- Feedback demo (alimenta el futuro Optimization engine)
INSERT INTO feedback (piece_id, client_id, vote) VALUES (3, 1, 'mas');
INSERT INTO feedback (piece_id, client_id, vote) VALUES (1, 1, 'mas');
INSERT INTO feedback (piece_id, client_id, vote) VALUES (2, 1, 'menos');

-- Petición ad-hoc demo
INSERT INTO requests (client_id, tipo, nota, para) VALUES (1, 'pieza', 'Necesito una pieza anunciando el reto de enero para las que se acaban de apuntar', '2026-10-02');
