// CARTAS NUEVAS
// Añade aquí tus cartas, una por bloque { ... }, separadas por comas, dentro de los corchetes [ ].
// Guarda el archivo y recarga el juego (F5). La guía completa, con ejemplos y la lista de habilidades,
// está en manuales/COMO-CAMBIAR-NOMBRES-Y-CREAR-CARTAS.docx (carpeta principal del juego).
//
// Las líneas que empiezan por // no cuentan: son ejemplos. Para usar uno, copia el bloque sin las //.
window.SNAPO_CARTAS_NUEVAS = [

  // --- Ejemplo 1: carta con una habilidad que ya existe en el juego ---
  // { id: 'mi01', nombre: 'Aurora', titulo: 'La primera luz', coste: 2, poder: 3, faccion: 'sol',
  //   habilidad: 'r_draw', valor: 1 },

  // --- Ejemplo 2: carta sin habilidad ---
  // { id: 'mi02', nombre: 'Muro', titulo: 'No pasa nadie', coste: 3, poder: 6, faccion: 'escarcha' },

  // --- Ejemplo 3: carta con una habilidad nueva, escrita por ti ---
  // { id: 'mi03', nombre: 'Eco', titulo: 'Repite lo que oye', coste: 4, poder: 2, faccion: 'nebula',
  //   texto: 'Al revelar: +2 por cada carta rival aquí e invoca un Destello de 1.',
  //   alRevelar(j) { j.sumarme(2 * j.rivales().length); j.invocar(1); } },

];
