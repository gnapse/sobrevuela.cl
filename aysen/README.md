# Aysén desde el cielo

[Visor local](http://localhost:5196/aysen/) · [Capilla](http://localhost:5196/aysen/?v=capilla) · [Catedral](http://localhost:5196/aysen/?v=catedral) · [teléfono](http://localhost:5196/aysen/?movil)

La [página de Aysén](https://sobrevuela.cl/aysen/) se abre desde la portada y el mapa de Chile.

## Recorrido

El vuelo de 57 s entra por el brazo occidental del lago, pasa por Puerto Río Tranquilo y baja hasta la Capilla y la Catedral. Se detiene frente a las galerías de la Catedral, a 5 m sobre el lago en horizontal y a 7 m en vertical. El menú tiene siete visitas. Incluye el puente colgante del desagüe hacia el lago Bertrand, el campamento minero de Puerto Cristal y las chacras de Chile Chico junto a la frontera.

El área detallada mide 105 × 75 km. El horizonte cubre 320 × 280 km. La cámara puede mirar hacia Argentina y hacia el Campo de Hielo Norte. La navegación se concentra en las orillas chilenas. La vista de toda la región queda en el mapa de Chile.

## Qué se midió y qué se estimó

- El lago está a 206 m en la escena. Copernicus da 205,5 m en gran parte del agua. El nivel real varía. La imagen combina Sentinel-2 del 2 y 5 de diciembre de 2026. Faltaban 87 píxeles rojos de 78,75 millones. El horizonte usa el mosaico de 2021. El color turquesa local, el oleaje y la iluminación son ilustrativos.
- El relieve de 30 m apenas ve las islas frente a la puntilla. Usé los tres huecos del polígono del lago y las posiciones de los dos puntos de OpenStreetMap. La Capilla está al oeste (46,65910° S, 72,62840° O), la Catedral al este (46,65865° S, 72,62750° O). El islote intermedio queda sin nombre. Las cavernas costeras más al norte y la isla Panichini frente a Puerto Sánchez se identifican en el paisaje. No se pueden recorrer sus interiores.
- Modelé cada bloque desde el agua hacia arriba, con pilares que se ensanchan y forman bóvedas. Usé las [vistas desde el lago](https://commons.wikimedia.org/wiki/Category:Catedral_de_M%C3%A1rmol) para estimar los perfiles, las fracturas, las vetas y la vegetación. El orden de los pilares y el trazado de las galerías son aproximados. La altura de los islotes no tiene una medición segura. El reflejo usa una segunda cámara que solo ve los islotes.
- La carretera, la orientación del puente y las plantas de los muelles vienen del mapa. Para el tablero, las dos torres rojas y las péndolas usé una [foto desde el acceso](https://rutadelospuentes.wordpress.com/imagenes/). La altura sobre el agua, el número de cables, los pilares de los muelles y el tratamiento de los accesos son estimaciones.
- Las 16.778 construcciones parten de plantas de Overture. Se simplifican a casas con techo a dos aguas. La mayoría de las alturas y todos los colores se estiman. El bosque procede del infrarrojo de Sentinel y se completa a mano en la puntilla. Los árboles individuales son ficticios.
- Los nombres usan puntos fijos. Las cotas de OpenStreetMap se contrastaron con el relieve. Omití cotas dudosas y nombres inciertos, entre ellos el del islote frente a Chile Chico. La [isla Macías](https://www.geonames.org/3881083/isla-macias.html) está al sur de la Capilla. Los ríos se muestran junto con los demás nombres. La frontera con Argentina se ve por defecto y se puede ocultar en Vista. Las letras N, E, S y O indican los puntos cardinales sobre el horizonte. La dirección a Santiago corresponde a la plaza de Armas desde la Capilla, 1.478 km por la geodésica WGS84, rumbo 9,2° en la cuadrícula.

## Fuentes de las historias

- [Geositios de Chile, Sernageomin](https://geositiosdechile.sernageomin.cl/wp-content/uploads/sites/4/2024/06/WEB_Libro_Geositios_de_Chile2023.pdf#page=114) explica la disolución de la calcita y las bandas de color. El servidor no resolvió en la prueba local. Las tarjetas enlazan a [Geology Science](https://geologyscience.com/es/gallery/geological-wonders/the-marble-caves/) y a la [descripción de los dos sectores](https://es.wikipedia.org/wiki/Capilla_de_M%C3%A1rmol). El [Ministerio del Medio Ambiente](https://educacion.mma.gob.cl/wp-content/uploads/2022/03/Libro-comunidades-y-AP-de-la-Patagonia-chilena.pdf#page=217) documenta el santuario.
- Aysén Patagonia explica [los nombres del lago](https://aysenpatagonia.cl/destinos/chelenko), [el origen de Puerto Río Tranquilo](https://www.aysenpatagonia.cl/localidades/puerto-tranquilo) y [la salida por el Bertrand y el Baker](https://files.aysenpatagonia.cl/uploads/biblioteca/6748d4696d174.pdf#page=40).
- [Puerto Cristal](https://turismopuertocristal.cl/puerto-cristal/history) identifica los minerales. El [Consejo de Monumentos Nacionales](https://www.monumentos.gob.cl/sites/default/files/isidora_y_tomas_digital.pdf#page=29) documenta el cierre en 1997 y el regreso de los antiguos vecinos.
- [Aysén Patagonia](https://www.estadisticas.aysenpatagonia.cl/localidades/chile-chico) e [INIA](https://biblioteca.inia.cl/server/api/core/bitstreams/9320a558-33c7-40df-83be-cd23fd18ee4c/content#page=1) describen el clima y los frutales de Chile Chico.

## Reconstrucción

Desde la raíz, con el entorno de Python y las dependencias del proyecto instalados, ejecutar cada script con `heavy .venv/bin/python aysen/<script>.py`. El orden es el siguiente.

1. `fetch`, `stack`, `far`. Descargan OpenStreetMap, los dos relieves y las imágenes de suelo.
2. `terrain`, `export`. Nivelan los lagos, rehacen la costa de la puntilla y preparan las mallas, las imágenes y el bosque.
3. `casas` con el argumento `get`, `orillas`, `rivers`, `border`, `marmol`. Generan casas, calles, muelles, nombres de ríos, la frontera de OpenStreetMap y volúmenes de roca. El último reutiliza `antofagasta/nets.py`.
4. Con el visor local abierto, las miniaturas se obtienen del lienzo de cada lugar como en `tools/thumbs.mjs`. La orden estándar `heavy node tools/thumbs.mjs aysen` usa un segundo visor temporal. En esta prueba se usó el ya abierto en 5196.

Las licencias figuran en [CREDITS.md](CREDITS.md). Los datos y las capturas se guardan en `data/`, fuera de Git. La escena comparte casas y lector de datos con Llanquihue, nombres sobre el agua con Villarrica, frontera con el Estrecho de Magallanes, vuelos cortos con Chiloé y largos con Elqui.

## Pruebas locales del 28 de diciembre de 2026

- Chrome con WebGL 2 en escritorio (1280 × 800) y teléfono emulado (390 × 844, densidad 3 limitada a 1,5 en el lienzo). Probé el vuelo inicial, el menú, la selección de lugares, el arrastre y el zoom. Las siete fuentes de las tarjetas respondieron. En el visor local, la escena estuvo lista en 1,46 s y 0,67 s, respectivamente. Durante los primeros 5,6 s del vuelo medí 51 y 56 llamadas por segundo a la función de animación. Después rondaron las 60 en ambos tamaños. Esta cifra corresponde al equipo de prueba.
- En cada tamaño tomé 3.501 muestras del vuelo de apertura y 1.001 de cada uno de los 42 trayectos posibles. La distancia vertical mínima al terreno, el agua o los islotes fue de 5 m en el vuelo y 4,8 m entre visitas. La cámara libre deja 4 m sobre el agua junto a los islotes, 120 m junto al puente y 400 m en el resto del lago, con transición gradual.
- Giré y cambié la distancia en 91 vistas por tamaño, con los ríos activados. No se cruzaron las cajas de los nombres en esa muestra. Corregí un cruce sobre Puerto Sánchez y una transición de color hacia Argentina. Ajusté el borde de la malla de la puntilla a los triángulos del relieve de 30 o 60 m para tapar una grieta durante el descenso. Se puede comparar `prueba-union.jpg` con `vuelo-24.jpg`.
- Los archivos de datos pesan 20,38 MB en escritorio y 9,74 MB en móvil, incluida la frontera. Las siete miniaturas suman 99 kB. Al recorrer las vistas estimé 694 y 214 MB de memoria gráfica, respectivamente, a partir de los búferes y las texturas WebGL. Es una estimación parcial. Queda comprobar el consumo y la fluidez en un iPhone real.

### Capturas para revisar

En `data/capturas/`, las imágenes `rumbo-N.jpg`, `rumbo-E.jpg`, `rumbo-S.jpg` y `rumbo-O.jpg` muestran los cuatro puntos cardinales. Para comparar la frontera encendida y apagada sobre el río Jeinemeni, ver `frontera-rio.jpg` y `rio-jeinemeni.jpg`. Las versiones de teléfono llevan el prefijo `m-`.

En `data/capturas/` están `final.jpg` y `m-final.jpg`. Para comparar nombres a distintas alturas, ver `norte.jpg`, `islas.jpg`, `puntilla.jpg` y `bovedas.jpg`, también con el prefijo `m-`. Para ver otras orillas, abrir `oriente.jpg`, `guadal.jpg`, `sanchez.jpg` y `borde.jpg`. Los archivos que empiezan por `prueba-` son anteriores a las correcciones.

Conservaría las dos visitas al mármol y el paso al Bertrand. En `perfil.jpg` y `huecos.jpg` se aprecia cómo apoya cada roca en el agua. Mejoraría el bosque de la puntilla y la cara posterior de la Capilla (`reverso.jpg`). En `cristal.jpg` cuesta distinguir el campamento. Su historia justifica la parada, pero sería la primera que quitaría del menú si se priorizan las vistas.

## Sources for the cards and map

- Area, depth and drainage of the lake. [Instituto de Ecología y Biodiversidad](https://ieb-chile.cl/wp-content/uploads/2019/02/libro-ecologia-del-agua-cc-pdf.pdf#page=44), [Interpatagonia](https://www.interpatagonia.com/puerto-tranquilo/lago-general-carrera-desde-puerto-rio-tranquilo.html), [Aysén Patagonia](https://aysenpatagonia.cl/destinos/chelenko).
- How water dissolves the marble. [CIEP, p. 94](https://ciep.cl/inicio/wp-content/uploads/2025/04/Guia-Rutas-Cientificas-Archipielagos-Version-3.pdf#page=94).

## Vegetación

El bosque usa el perfil lluvioso y conserva la distancia de dibujo local. Compara `?v=tranquilo` con `?v=tranquilo&vegetacion=0`. Primero se cargan los sectores cercanos a las paradas. Para cargar todo el bosque al inicio, agrega `&etapas=0`.
