import type { Path, PathStep, Tint } from '../domain/index.ts';

const path = (template: string, name: string, color: Tint, note: string, list: [title: string, why: string, action: string][]) => ({
  template, name, color, note, started_on: null,
  // El `id` del paso guarda lo hecho: agregar al final, no reordenar ni renombrar.
  steps: list.map(([title, why, action], i): PathStep => ({ id: `${template}-${i + 1}`, title, why, action })),
});

/**
 * Ejemplos de siete días, escritos para cualquiera: sin nombres, lugares ni metas de nadie.
 * La persona puede cambiar todo o quitarlos. `template` se guarda: no renombrarlo.
 */
export const PATHS: readonly (Pick<Path, 'name' | 'note' | 'color' | 'steps' | 'started_on'> & { template: string })[] = [
  path('attention', 'Recuperar la atención', 'sky', 'Menos pantalla automática y más ratos tuyos.', [
    ['Mirar sin juzgar', 'Antes de cambiar algo conviene verlo. Hoy no prohíbas nada.', 'Cada vez que tomes el teléfono sin pensarlo, anota qué sentías justo antes.'],
    ['Poner distancia', 'Un poco de dificultad frena mucho uso automático.', 'Deja el teléfono en otra habitación durante una hora que tú elijas.'],
    ['Un reemplazo', 'Quitar algo deja un hueco. Si no eliges con qué llenarlo, vuelve lo de siempre.', 'Escribe tres cosas de 10 minutos que sí disfrutas y haz una.'],
    ['Aburrirse un rato', 'Los primeros minutos incomodan. Después baja.', 'Pasa 10 minutos sin pantalla ni música, junto a una ventana.'],
    ['Una sola cosa', 'Cada interrupción cobra un rato de volver a entrar en la tarea.', 'Dedica 25 minutos a una sola cosa, con los avisos apagados.'],
    ['La última hora', 'Lo que haces antes de dormir prepara tu mañana.', 'Apaga las pantallas una hora antes y deja a la mano algo tranquilo.'],
    ['Tu regla', 'Una regla clara cansa menos que decidir cada vez.', 'Escribe una sola regla para tus pantallas. Que quepa en una línea.'],
  ]),
  path('constancy', 'Constancia sin culpa', 'green', 'Saltarse un día sin dejar el camino.', [
    ['Elegir uno', 'Cuidar un hábito a la vez deja espacio para los días difíciles.', 'Elige el hábito que quieres cuidar estos días.'],
    ['Cuándo y dónde', 'Decidir antes el momento y el lugar ayuda a que salga sin pensarlo.', 'Completa: «Después de…, voy a… en…».'],
    ['La versión mínima', 'En un día malo la meta es aparecer, aunque sea un poco.', 'Escribe cómo se ve tu hábito en dos minutos.'],
    ['Volver', 'Un día sin hacerlo cambia poco. Lo importante es volver.', 'Si algo quedó a medias esta semana, hazlo hoy en su versión mínima.'],
    ['Decir que no', 'Cada plan nuevo ocupa un lugar en tu semana.', 'Prepara una frase amable para decir «hoy no puedo».'],
    ['Celebrar pequeño', 'Reconocer lo hecho da ganas de repetirlo.', 'Al terminar, di en voz alta qué hiciste bien.'],
    ['En quién te conviertes', 'Cada repetición dice algo de la persona que quieres ser.', 'Completa: «Soy alguien que…».'],
  ]),
  path('language', 'Volver a un idioma', 'peach', 'Para cuando repetir palabras da pereza.', [
    ['Bajar la barrera', 'La pereza suele aparecer antes de empezar, no durante.', 'Di en voz alta cinco frases del idioma. Solo cinco.'],
    ['Recordar, no releer', 'Intentar sacar una palabra de la memoria la fija mejor que leerla otra vez.', 'Tapa el significado de ocho palabras e intenta decirlo antes de mirar.'],
    ['Palabras con imagen', 'Una palabra unida a una escena rara es más fácil de recordar.', 'Elige cuatro palabras e inventa una escena absurda que las una.'],
    ['Hablar sin público', 'Nadie te está calificando. Equivocarte también es práctica.', 'Habla tres minutos sobre tu día. Si te falta una palabra, dila en español y sigue.'],
    ['Poco y espaciado', 'Repasar en varios días funciona mejor que una sola sesión larga.', 'Escribe diez frases que quieras recordar y míralas otra vez mañana.'],
    ['Una voz que te guste', 'Imitar el ritmo de alguien entrena el oído y la boca a la vez.', 'Elige 30 segundos de un audio y repítelo cinco veces, copiando la entonación.'],
    ['Mirar tu avance', 'De un día a otro no se nota. Al comparar, sí.', 'Grábate dos minutos y anota una cosa que ya te sale mejor.'],
  ]),
  path('new-stage', 'Preparar una etapa nueva', 'honey', 'Un trabajo, unos estudios o una mudanza.', [
    ['Tu porqué', 'Los días duros se sostienen con razones, no con ánimo.', 'Escribe en tres líneas qué quieres que cambie.'],
    ['Lo que ya sabes', 'Casi ninguna etapa empieza de cero.', 'Anota tres cosas que ya resolviste antes y te van a servir.'],
    ['Tu semana real', 'Una semana sin espacio libre se rompe el martes.', 'Dibuja tu semana y deja al menos dos espacios vacíos.'],
    ['Preguntar pronto', 'Preguntar al comienzo cuesta menos que preguntar tarde.', 'Practica en voz alta cómo pedirías ayuda.'],
    ['Los acuerdos', 'Vivir o trabajar con otros sale mejor si se habla antes.', 'Escribe un acuerdo que quieras proponer, y a quién.'],
    ['Tu gente', 'Un par de personas cercanas cambia la etapa entera.', 'Piensa en una pregunta sincera para conocer a alguien.'],
    ['La primera semana', 'Llegar con lo básico resuelto libera la cabeza.', 'Haz la lista de lo que falta y resuelve lo más corto.'],
  ]),
];
