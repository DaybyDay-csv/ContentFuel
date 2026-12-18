// Adaptaciones del árbol de Ana por etapa de consciencia. Se copian al crear el flujo y son editables.
export const SETTING_PRESETS = {
  UA: {
    guia: 'Aquí tienes el test: [ENLACE]. ¿Ya publicas contenido para tu negocio?',
    ramas: [{cuando:'sí publica',siguiente:'resultados'},{cuando:'a veces',siguiente:'freno'},{cuando:'no publica',siguiente:'como_clientes'}]
  },
  PA: {
    guia: 'Aquí tienes la guía: [ENLACE]. ¿Qué es lo que más te cuesta ahora?',
    ramas: [{cuando:'visitas sin ventas',siguiente:'visitas_sin_ventas'},{cuando:'falta tiempo',siguiente:'dificultad_tiempo'},{cuando:'sin estrategia',siguiente:'dificultad_estrategia'},{cuando:'poca constancia',siguiente:'dificultad_constancia'},{cuando:'sin negocio',siguiente:'nutrir'}]
  },
  SA: {
    guia: 'Aquí tienes el roadmap: [ENLACE]. ¿Qué te gustaría conseguir con tu contenido?',
    ramas: [{cuando:'más clientes',siguiente:'ahora_o_luego'},{cuando:'más llamadas',siguiente:'ahora_o_luego'},{cuando:'ahorrar tiempo',siguiente:'ahora_o_luego'},{cuando:'otro',siguiente:'objetivo'}]
  },
  PrA: {
    guia: 'Aquí tienes la demo: [ENLACE]. ¿Qué te gustaría aclarar sobre el servicio?',
    ramas: [{cuando:'cómo funciona',siguiente:'servicio'},{cuando:'precio',siguiente:'inversion'},{cuando:'no encaja',siguiente:'recursos'},{cuando:'quiere llamada',siguiente:'calendario'}]
  },
  MA: {
    guia: 'Gracias por tu interés. ¿En qué punto está tu negocio ahora mismo?',
    ramas: [{cuando:'tiene negocio',siguiente:'servicio'},{cuando:'sin negocio',siguiente:'nutrir'},{cuando:'pide persona',siguiente:'derivar'}]
  }
};

export function settingArbolPorEtapa(base, etapa) {
  const preset = Object.hasOwn(SETTING_PRESETS, etapa) ? SETTING_PRESETS[etapa] : null;
  if (!preset) return base;
  return { nodos: base.nodos.map(n => n.id === 'saludo'
    ? {...n, intencion:'abrir conversación', objetivo:'Abrir según la etapa de consciencia', guia:preset.guia, ramas:preset.ramas}
    : n) };
}
