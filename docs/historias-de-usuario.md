# 0desparche: historias de usuario del MVP

Sebastián Fernando Gutiérrez Rojas, 2 de diciembre de 2026

## Qué promete el MVP

El MVP es un motor de decisión: respondes 3 preguntas (cuándo, con quién, cuánto) y en menos de 60 segundos ves de 3 a 5 planes reservables en Bogotá, con precio final y reseñas verificadas.

Esto sale directo de lo que ya se entregó y el jurado puede comprobar:

- Flujo de 10 pasos del Canva: abrir sin registrarse, 3 preguntas, 3 a 5 planes, detalle, reserva, registro rápido con consentimiento, confirmación con QR, asistencia escaneada por el aliado, puntos y reseña.
- Monetización: comisión por reserva con asistencia verificada por QR, sin manejar el pago del consumo.
- Insights: 62 % quiere planes distintos y no conoce opciones, 91 % revisa reseñas, 61 % descarta un lugar si no dice el precio, 64 % se mueve por descuentos.
- Metas de usabilidad: éxito por tarea de al menos 80 %, primera recomendación en menos de 60 s, SUS de al menos 68.
- Ley 1581 de 2012: consentimiento explícito y derecho a ver y borrar tus datos.
- Campaña "Menos chat, más plan" con "Invita a tu parche" y la Ruleta del Desparche.

Fuera del MVP: pagos reales, envío real de WhatsApp y correo, y analítica en Power BI.

## Historias del usuario (B2C)

Camila (22 años, Teusaquillo, sale con su parche) y Daniel (29 años, sale con su pareja) son las personas detrás de estas historias.

| Id | Como usuario quiero | Para | Criterios de aceptación | Prioridad |
| --- | --- | --- | --- | --- |
| H1 | Entrar y usar la app sin registrarme | Probar rápido sin fricción | Abre directo en "¿Qué hacemos hoy?"; solo pide cuenta al reservar | Debe |
| H2 | Responder cuándo, con quién y cuánto | No perder tiempo en el chat decidiendo | 3 preguntas de un toque; resultado en menos de 60 s; puedo saltar a explorar | Debe |
| H3 | Ver de 3 a 5 planes que encajen | Decidir sin abrumarme | Cada tarjeta muestra su objeto 3D, precio final, zona y calificación; si no hay match, sugiere ajustar | Debe |
| H4 | Explorar todo con filtros y mapa | Descubrir por mi cuenta | Filtros por categoría, zona, precio y ambiente; búsqueda por texto; mapa con pines | Debe |
| H5 | Ver el detalle de un plan | Confiar antes de ir | Precio final sin sorpresas, horarios, cupos, reseñas verificadas, política de cancelación | Debe |
| H6 | Reservar fecha, hora y personas | Asegurar el plan | Solo horas con cupo; total calculado; máximo 3 pasos; puedo volver sin perder datos | Debe |
| H7 | Crear cuenta rápido con consentimiento | Que mis datos estén cuidados | Nombre, correo, celular y aceptación de la Ley 1581; errores claros en el campo | Debe |
| H8 | Recibir confirmación con QR | Mostrarlo al llegar | QR único, código corto, agregar al calendario (.ics) | Debe |
| H9 | Ver y cancelar mis reservas | Tener el control | Próximas, historial y estados; cancelar gratis hasta 24 h antes con confirmación | Debe |
| H10 | Guardar favoritos | Volver después | Corazón en tarjetas y detalle; lista en mi perfil | Debería |
| H11 | Ganar puntos al asistir y ver mis cupones | Sentir que vale la pena volver | Puntos al escanear el QR; barra de progreso al siguiente beneficio | Debería |
| H12 | Dejar una reseña después de ir | Ayudar a otros | Solo si la asistencia está verificada; de 1 a 5 y comentario | Debería |
| H13 | Invitar a mi parche | Compartir el plan | Botón compartir con enlace del plan y código de referido | Debería |
| H14 | Usarla en PC y celular e instalarla | Tenerla a mano | PWA instalable, funciona sin conexión para lo ya visto, diseño adaptable | Debe |
| H15 | Ver y borrar mis datos | Ejercer mis derechos | Pantalla de privacidad con descarga y eliminación de la cuenta | Debería |
| H16 | Girar la Ruleta del Desparche | Que la app decida por mí | Elige un plan al azar dentro de mis filtros | Podría |

## Historias del aliado (B2B)

Laura (34 años, taller de cerámica en Teusaquillo) quiere "pagar solo cuando llegue un cliente".

| Id | Como aliado quiero | Para | Criterios de aceptación | Prioridad |
| --- | --- | --- | --- | --- |
| A1 | Entrar a mi panel | Gestionar mi negocio | Acceso con cuenta de aliado de demo; vista separada de la del usuario | Debe |
| A2 | Escanear o digitar el QR del cliente | Confirmar que llegó | Cámara o código corto; marca la reserva como asistida, suma puntos al usuario y registra la comisión | Debe |
| A3 | Ver mis reservas del día y de la semana | Prepararme | Lista por fecha con estado y número de personas | Debe |
| A4 | Ver cuántos clientes trajo la plataforma y cuánto debo | Medir si me sirve | Asistencias, comisión acumulada y pendiente de pago | Debe |
| A5 | Editar cupos, horarios y precio | Llenar mis días vacíos | Cambios se ven al instante en la app del usuario | Debería |
| A6 | Publicar una promo para días flojos | Atraer gente entre semana | Descuento con fechas; se muestra en la tarjeta del plan | Podría |

## Orden de construcción

Primero va el camino que el jurado va a recorrer de punta a punta; lo demás se suma encima. Cada bloque es una rama y un PR.

1. Base: repo, licencia, sistema de diseño con la paleta, PWA, API con base de datos y datos semilla de 12 a 15 planes reales de Bogotá.
2. Descubrir: H1, H2, H3, H4, H5 y H14.
3. Reservar: H6, H7, H8 y H9.
4. Aliado: A1, A2, A3 y A4, que cierran el ciclo de comisión con QR.
5. Volver: H10, H11, H12, H13 y H15.
6. Extras si hay tiempo: H16, A5 y A6.
7. Pulido: revisión con las 10 heurísticas de Nielsen, contraste WCAG AA, pruebas de punta a punta y demo publicada con usuarios de prueba para el jurado.

## Arquitectura y stack

Se respeta el stack que prometió la entrega (React, FastAPI, REST y PostgreSQL) y se le suma PWA para PC y celular.

| Capa | Tecnología | Cómo se organiza |
| --- | --- | --- |
| App web (PWA) | React, TypeScript, Vite, vite-plugin-pwa | Por funcionalidades: descubrir, reservar, cuenta, aliado; diseño propio con tokens de la paleta, sin kits de plantillas |
| API | Python, FastAPI, REST | Por capas: rutas, servicios, repositorios y modelos; validación con Pydantic; autenticación con JWT |
| Datos | PostgreSQL, SQLAlchemy, Alembic | Las 8 tablas del entregable: usuarios, establecimientos, experiencias, reservas, asistencias, reseñas, comisiones e interacciones |
| Calidad | Vitest, Pytest, Playwright, Ruff, GitHub Actions | Pruebas en cada PR; el código no lleva comentarios |
| Despliegue | GitHub Pages, Docker y Render | La demo corre gratis en GitHub Pages con modo local en el navegador; la API con PostgreSQL se despliega gratis en Render con `render.yaml` |

Paleta: rojo #E61919 para acciones principales, amarillo #FFD166 para acentos y estados, grafito #1E242B para texto, fondo #F8F9FA y blanco. El texto blanco sobre rojo y el grafito sobre amarillo pasan contraste AA.

Licencias: código bajo MIT; objetos 3D y mascota propios, hechos con Three.js, también bajo MIT; tipografías Bricolage Grotesque y Figtree con licencia OFL; íconos de Lucide con licencia ISC; mapas de OpenStreetMap con estilo de CARTO.

## Estado del MVP

Demo: https://sebasgdevelop.github.io/0desparche/

Quedaron construidas todas las historias del usuario (H1 a H16) y todas las del aliado (A1 a A6). En vez de fotos, cada plan tiene su propio objeto 3D.

También quedaron estas, que salen de la descripción del negocio y del Data Strategy Canvas:

- Elegir la zona de Bogotá (¿Por dónde?) al pedir planes.
- Ver y filtrar por esfuerzo físico (suave, moderado o exigente).
- El aliado marca "No llegó": el cliente pierde 20 puntos y con 3 inasistencias ya no cancela gratis.
- La recomendación aprende de lo que reservas y de los planes que abres.
- Comparar dos planes lado a lado desde el detalle del plan.
- Dividir la cuenta del grupo desde Mis planes y mandarla por WhatsApp.
- Ordenar por "Cerca de mí" (la ubicación no se guarda) y filtrar por clima: bajo techo o al aire libre.
- A5 y A6: el aliado crea y edita sus planes (cupos, horarios, precio y promos) desde su panel.
- El equipo de 0desparche revisa el catálogo en `#/admin`: publica los planes nuevos y oculta los que no cumplen.
