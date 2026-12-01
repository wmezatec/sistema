# Registro de cambios

## 19 y 20/11/2026
- **Proyectos** (Más → Proyectos y botón Crear): estimación global con Tarea, Material, Proveedor, Cotización, Costo y Notas. Total Proyecto suma la Cotización. Documento A4 con la columna Costo siempre visible. El cliente se busca escribiendo y cada proyecto nuevo queda en la Bitácora y en el historial del cliente.
- **Clientes:** al escribir en la lista, el cursor pasa al buscador, ordena por coincidencia y Backspace borra todo.
- **Ficha del cliente:** datos fijos a la izquierda, cuatro cifras (saldo, facturado, lo próximo, presupuestos esperando), botón + Nuevo, Enviar mensaje y pestañas Resumen, Trabajos y presupuestos, Cobros, Proyectos y Técnico (solo las que tienen datos).
- **Clic secundario** en las filas de Presupuestos, Clientes y Proyectos: Ver, Editar, Borrar, con el estilo de marca.
- **Presupuesto:** campo Trabajo editable (con sugerencias de tipos).
- **Celular:** documento A4 sin cortarse; encabezado en una sola línea con menú ⋮.
- **Impresión:** franja amarilla arriba y abajo como parte del documento (nunca tapa texto), esquinas redondeadas y el contenido más pegado arriba.
- Se unió con los cambios del 17/11 de GitHub (presupuestos desde el N° 36, importes compactos).

Cambios hechos en la sesión del 28 al 29/10/2026. Todo está en `index.html`, salvo lo que se indica.

## Commits de esta sesión
- `1745aa3`: interfaz (encabezados en barra, presupuestos, agenda).
- `ff355ef`: agenda con clima, feedback del sistema y ajustes del menú.
- `9a5f082`: guardado con control de versión en Supabase.
- `7e4f591`: acceso que carga los datos aunque falte la columna `version`.

## Presupuestos
- Presupuesto en A4 que se imprime en varias hojas, con márgenes, barras repetidas arriba y abajo, y "Página X de Y".
- Ficha privada por presupuesto (valor caja, módulos, cómo se cotizó, otras referencias). No sale en el PDF.
- Apartado de Materiales, con importe opcional y tilde para sumarlo al total.
- Biblioteca de condiciones: se guardan, se editan, se eliminan, y cada presupuesto tilda las que usa.
- Descuento y descuento por efectivo con el signo %.
- Al cambiar el N° a mano, el contador toma ese número (si ponés WM-036, el siguiente es WM-037).
- Botones de la barra: Aceptado en verde, Rechazado en rojo, Imprimir en carbón a la derecha de Rechazado.

## Órdenes de trabajo
- Pasos en cuadrícula. Clic izquierdo marca hecho (tilde verde), clic derecho marca "no lleva" (X roja).
- Encabezado en la barra de arriba, con botón de volver y datos en pastillas.
- Notas autoguardadas: un solo bloc por orden, y las notas viejas quedan abajo.
- Descripciones con dos renglones máximo en las listas.

## Clientes
- Encabezado en la barra. Buscador y filtro de clientes en la barra, en lugar del buscador general y de Crear, solo en esta pantalla.
- Pestañas Trabajos / Datos / Seguimiento / Historial con aspecto de botón. Las secciones de Trabajos van en columnas.
- Tabla más angosta en la vista chica.

## Agenda y Hoy
- Encabezado "Agenda" en la barra. Lista de meses al tocar el nombre del mes, con flechas.
- Tocar un día abre el desglose a la derecha. El botón "+ Agregar" es más grande.
- Clima de Mar del Plata en cada día (íconos de línea y % de lluvia), con Open-Meteo.
- Hoy: secciones Atrasado, Hoy y Pendiente en columnas.

## Menú lateral y barra de arriba
- Orden: Hoy, Clientes, Presupuestos, Trabajos, Agenda, Más. Página web encima del cuadro de guardado.
- Campanita de Notificaciones debajo de Configuración, con todos los avisos juntos.
- Menú más compacto para que no aparezca el scroll.
- Título de cada pantalla en la barra, más grande y subrayado.

## Textos y montos
- Negrita, cursiva y subrayado en vivo en las áreas de texto (`**negrita**`, `*cursiva*`, `++subrayado++`). Las marcas se ocultan.
- Mayúscula al empezar cada oración (se apaga en Configuración → Textos).
- Montos con `$ 160.000` y porcentajes con `%`.
- Micrófono en todos los campos de búsqueda y en las áreas de texto.

## Configuración
- Sección Vista (Esencial / Completa).
- Sección Textos (mayúsculas).

## Otros
- Pestaña Feedback debajo de Colaboradores, para anotar cambios del sistema (la fecha se pone sola).
- Deshacer (Ctrl+Z) y rehacer (Ctrl+Y / Ctrl+Shift+Z) fuera de los campos de texto.
- Lapicito en los botones de Editar y flechas en piquito en los botones de volver y de mes.

## Supabase
- La app guarda todo el sistema en la fila `datos` de la tabla `datos`, y las encuestas, mensajes, usuarios y archivos en sus tablas y bucket.
- Control de versión: la app guarda solo si la versión de la fila no cambió desde la última carga. Si cambió, avisa y no pisa nada.
- **Requiere** correr `supabase/version.sql` en el SQL Editor. Mientras no esté, la app carga y guarda como antes, sin control de versión.

## Sesión del 05/11/2026
- `90a92fc`: celular con menú ☰, encabezado en dos filas y diálogos con X.
- `5693548`: celular con agenda de celdas iguales, tarjetas de órdenes y menú sin duplicados.
- `665be77`: impresión con las barras del membrete en el margen de la hoja, sin tapar renglones.

## Sesión del 13/11/2026
- Bitácora diaria en el menú, debajo de Agenda: fecha, cliente opcional (ofrece agregarlo como cliente nuevo) y texto con formato. Historial en una sola página separado por días. Campo de texto de 304 px de alto.
- Se sacaron todas las aclaraciones de los campos de texto (placeholders) y el cartel "Ctrl + Enter también añade".
- Presupuesto: Enter en un material crea el siguiente, pegar una lista la reparte y los cuadros crecen solos.
- Manual de marca en `manual-de-marca.md` y `manual-de-marca.pdf`.
- `supabase/version.sql`: el SQL de la columna `version` y su disparador, que antes no estaba en el repositorio.

## Sesión del 27/11/2026
- Negrita sin texto seleccionado solo pone `**` y deja el cursor adentro (ya no escribe la palabra "negrita"). La selección ya no muestra el texto duplicado en celular.
- Se quitó el micrófono de todos los campos de texto. Queda el micrófono flotante de voz.
- Menú móvil: Hoy, Agenda, Bitácora y Página web alineados a la izquierda.
- Búsqueda de clientes sin tildes y por cualquier parte del nombre (`maximo`, `marcelo`) en la bitácora, presupuestos, órdenes, tableros, diagnósticos y diálogos. El select queda oculto y sincronizado.
- Bitácora: botón + redondo, historial debajo, diálogo más ancho con texto de 300 px, editar y borrar con los íconos de la marca, fotos por entrada (Supabase, bucket `archivos`, ruta `bita/`).
- Órdenes de trabajo: sección Visitas agrupada por día. Cada visita es una entrada de la bitácora (`ot` = id de la orden) y se anota sola.
- Ficha de cliente: botón Tableros (lista filtrada por cliente, "Ver todos" para quitar el filtro) y Borrar cliente en el menú de tres puntos, que ahora es redondo.
- Unifilar: se abre desde la web, sin `iniciar.bat`. Botón PDF con rótulo (obra, cliente, contacto, teléfono, dirección y fecha): se imprime con "Guardar como PDF".
- Copias de seguridad: en Configuración, cada N días (2 por defecto, 1 a 60) se guarda una copia completa en la carpeta elegida. En la PC, elegir la carpeta de Google Drive sincronizada. No funciona en el celular (el navegador no deja elegir carpetas).

### Ajustes posteriores (27/11/2026)
- Hoy en el celular: encabezado en una línea ("Hoy, viernes 27 de noviembre"), sin los botones + Trabajo y Cobro.
- El buscador de clientes también reemplaza al select de marca (ya no queda duplicado) y se actualiza cuando lo completa la voz. Finanzas busca sin tildes.
- El PDF del unifilar encuadra el dibujo sin rejilla ni zoom y avisa si el esquema está vacío.
- El selector de fotos usa el botón naranja de la marca.

### Diseñador de tableros (`tableros/frente.js`)
- Cada polo ocupa 1 módulo de 18 mm; el riel muestra una ranura y un número por módulo.
- Catálogo: térmica 1P, 1P+N, bipolar, tripolar y tetrapolar; diferencial bipolar y tetrapolar; monitor de fase trifásico; distribuidor bipolar de 4 módulos (tipo BAW R207-100); bornera de tierra de 1 módulo (tipo BAW BT115-80).
- Diferencial con tipo (AC, A, F, B), por defecto A.
- Botón + en cada módulo libre que abre el catálogo con buscador; las piezas colocadas se arrastran. La pestaña Componentes sale en pantallas angostas.
- Rótulo con sugerencias por aproximación (Tomas, Iluminación interior, Iluminación exterior, Aire acondicionado, Garage, Cocina, Living, Tomas exteriores y los ya usados en el tablero). Los nombres se parten en renglones.
- Ancho dinámico por polos (las piezas de la derecha se corren) y pestaña Lista con circuito, polos y módulos.
- Cableado por circuito: color, número (C1, C2…) y altura propia, con cuadro de Circuitos que sale al imprimir.

### Ajustes del 29/11/2026
- Tableros: se quitó el texto de ayuda del panel Propiedades cuando no hay nada elegido, y el frente se ajusta solo a la pantalla cada vez que se abre (antes recordaba el zoom anterior y en el celular salía chico).
- Tableros: la etiqueta C1, C2… sobre cada cable lleva el color del conductor (fase marrón/negro/rojo, neutro celeste, tierra verde-amarillo) y su borde el color del circuito, igual que el borde del cable y el número bajo el aparato.
- Tableros: zoom con Ctrl + rueda (centrado en el puntero, hasta 400 %), desplazamiento arrastrando con la rueda apretada (cursor de mano) y herramienta Mano en la barra (tecla H) para moverse por el tablero con zoom, también con el dedo.
- Tableros: el número de circuito (C1, C2…) y el nombre del rótulo ahora van DENTRO del aparato, entre la palanca y los bornes de abajo, en lugar de colgar debajo. Para que entren, los aparatos son más altos (116 en vez de 88) y las filas están más separadas.
- Tableros: el catálogo de componentes (panel y ventana del +) se divide en categorías y subcategorías: Protecciones (Térmicas/disyuntores, Diferenciales, Interruptores generales, Fusibles, Protecciones especiales), Medición (Instrumentos, Medidores de energía), Control (Maniobra, Temporización, Alimentación, Señalización), Conexión (Distribución, Tierra y neutro) y Acometida y cargas. La búsqueda oculta los títulos vacíos.
- Unifilar automático: al abrir la pestaña Unifilar se genera solo desde el frente (red, interruptor general, diferenciales con su barra, térmicas con su circuito y carga con el rótulo). Se genera si está vacío (aunque ya se haya abierto antes) y se rehace solo cuando cambia el frente, mientras nadie lo haya editado a mano. Si lo editás en el editor, deja de reescribirse; el botón del rayo lo rehace desde el frente (pide confirmación). Cada térmica cuelga del diferencial que tiene a su izquierda.
- Impresión y PDF: salen solo el documento. Se ocultan todas las barras, menús (incluido el de tres puntos del celular), botones flotantes (voz, +, crear), listas de sugerencias, avisos y diálogos, para que no vuelva a colarse ningún elemento de la pantalla.
- Presupuestos y proyectos (documento A4): marca de agua con el logo de WM TEC grande y muy suave en el fondo; al imprimir se repite en cada hoja, detrás del texto.
- Papelera de presupuestos (Presupuestos → botón Papelera): al borrar un presupuesto queda 10 días con sus cobros; se puede restaurar o eliminar ya, y a los 10 días se elimina solo. Vaciar papelera borra todo.
- Ficha del cliente: pestaña Multimedia con todo junto (fotos, videos y archivos de sus órdenes de trabajo, fotos de la bitácora y lo que se suba ahí), con su origen y fecha. El + sube fotos, videos, PDF y documentos (hasta 50 MB; sin nube solo fotos) y quedan guardados en el cliente; los subidos ahí se pueden quitar con la ×.
- Ficha del cliente → Anotar algo: ahora es el mismo cuadro de texto que las notas (negrita, cursiva, listas, tareas) y tiene el botón Adjuntar para sumar fotos, videos o archivos a la nota. Los adjuntos se ven en la historia del cliente y también aparecen en la pestaña Multimedia como "Nota".
- Ficha del cliente → Anotar: el cuadro de texto es un tercio más alto, Adjuntar y Anotar quedan alineados con el mismo alto y Anotar es amarillo (color de marca).
- Multimedia: los archivos que no son fotos ni videos (PDF, Word, Excel y otros) se ven como una hoja con su etiqueta de tipo (PDF rojo, DOCX azul, XLSX verde) y el nombre debajo, en vez del nombre subrayado suelto.
- Multimedia: para borrar un archivo subido ahora hay un tacho de basura (botón redondo blanco con ícono rojo) en lugar de la ×.
- Celular, menú ☰: ordenado en categorías desplegables (Clientes y ventas, Trabajo, Dinero, Equipo) debajo de Hoy y Agenda; se abre sola la categoría de la pantalla actual y recuerda cuáles dejaste abiertas. Íconos y textos alineados todos igual.
- Celular, ficha del cliente: Enviar mensaje pasó a ser un botón de WhatsApp que abre directo el chat del cliente, sin mensaje ni panel; queda en el mismo renglón que + Nuevo y la etapa. El botón de tres puntos mide lo mismo que la lupa y el +.
- Buscador: la etiqueta del tipo (PRESUPUESTO, TRABAJO…) ya no se pisa con el título del resultado.
- Tableros: nuevo componente **Testigo de fase trifásico** (ojo de buey, 1 módulo, tres pilotos L1-L2-L3 rojo, verde y azul; se apagan si falta la fase). Está en Medición → Instrumentos y se puede cablear con ⚡.
- Tablero "Obra Gaboto · Juli" armado desde la foto, solo con los componentes y sin cables: bornera de tierra, térmica tetrapolar C40, testigo de fase, dos diferenciales bipolares 40 A / 30 mA, térmica bipolar C32 y una segunda fila con cinco bipolares (C16, C16, C25, C16, C16). Se crea una sola vez al abrir el sistema (si se borra no vuelve).
- Menú lateral en la PC: el mismo orden por categorías desplegables que en el celular (Hoy y Agenda arriba; Clientes y ventas, Trabajo, Dinero y Equipo desplegables; recuerda cuáles quedaron abiertas). El botón Más ya no hace falta. Con el menú contraído también se ordena por categorías: cada una es una barrita con flechita (el nombre aparece al pasar el mouse) que despliega sus íconos.
- Papelera: ahora también recibe los archivos multimedia que se borran (desde la pestaña Multimedia del cliente y desde las órdenes de trabajo). Quedan 10 días, se pueden restaurar donde estaban o eliminar ya; el archivo recién se borra de la nube cuando se elimina de la papelera.
- Configuración: se sacó el botón Borrar datos de ejemplo.
- Menú por categorías: cada categoría (Clientes y ventas, Trabajo, Dinero, Equipo) tiene su ícono propio, también con el menú retraído.
- Tableros: la barra de herramientas del costado es apenas más compacta (botones de 36 px y 3 px de espacio entre ellos, y algo más bajos en pantallas bajas) para que entren todas sin scroll.
- Tableros: al pasar el mouse por un conector aparece una etiqueta flotante junto al puntero con qué es (fase 1/2/3, neutro, tierra), de qué aparato y si es entrada o salida, y a qué circuito va su cable. Sobre un cable muestra su número de circuito, el rótulo y el color.
- Tableros: herramienta lupa con el teclado. Z la activa: clic acerca y Shift + clic aleja. Shift + Z la activa al revés: clic aleja y Shift + clic acerca. Esc o la misma tecla la desactiva; el cursor cambia a lupa (más o menos) y los botones de acercar y alejar quedan marcados mientras está activa.
- Tableros: los testigos de fase se despliegan. Al tocar un borne de un aparato angosto (testigo trifásico, monofásico, digital) los bornes se abren en abanico por encima del aparato para poder elegir uno y unir el cable; se cierran al unir el cable o al tocar afuera.
- Tableros, componentes nuevos (Medición → Instrumentos): **Testigo de fase monofásico** (1 módulo, un piloto L-N) y **Testigo digital monofásico (tester)** (1 módulo, display con la tensión; en la simulación muestra 220 o 0).
- Foto de usuario: en Configuración → Mi usuario se elige una foto del dispositivo (PNG, JPG, WebP, GIF, AVIF, BMP; con archivos RAW se usa la vista previa JPEG que traen adentro). Se recorta cuadrada y queda en la configuración, y se ve en el menú lateral junto al nombre. Botón Quitar.
- Configuración: se sacó el cartel sobre el modo de prueba de Google Cloud. La Papelera pasó de la lista de Presupuestos a Configuración (botón Abrir papelera con la cantidad).
- Lista de tableros: al tocar cualquier parte de la fila se abre el tablero y se sacó el botón Abrir.
- Tableros: nueva pestaña **Notas** junto a Frente y Unifilar, con el mismo cuadro de texto con formato (negrita, cursiva, listas, tareas) que se guarda solo.
- Tableros: el borne de los testigos de fase se ve como una bornera convencional (un solo tornillo plateado) con el aro dividido en arcos de los colores de las fases (L1 marrón, L2 negro, L3 rojo; fase y neutro en el monofásico). Al tocarla se despliega en los bornes separados.
- Foto de usuario: al elegirla se abre un recorte (se mueve la foto dentro de un círculo y se acerca con el control o la rueda) y se guarda solo esa parte. Los botones Elegir foto (amarillo) y Quitar quedan del mismo alto y con los colores de la marca.

## Pendientes
Ver `pendientes.md`.
