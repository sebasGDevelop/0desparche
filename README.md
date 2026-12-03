# 0desparche

Menos chat, más plan. 0desparche es un motor de decisión de planes en Bogotá: respondes cuándo, con quién y cuánto quieres gastar, y en menos de un minuto tienes de 3 a 5 planes listos para reservar, con precio final y reseñas verificadas. Los aliados pagan comisión solo cuando el cliente llega y escanean su QR.

Proyecto de Marketing y Gestión de Negocios Digitales, Universidad Nacional de Colombia, 2026.

## Pruébala

| Quién | Correo | Clave |
| --- | --- | --- |
| Usuario | camila@0desparche.co | desparche123 |
| Aliado (taller Barro Vivo) | laura@barrovivo.co | aliado123 |
| Equipo 0desparche (en `#/admin`) | admin@0desparche.co | admin123 |

En la pantalla de entrar hay un botón que llena estos datos por ti.

Recorrido sugerido para el jurado:

1. En **Hoy** responde las 3 preguntas y toca **Ver mis planes**.
2. Abre un plan, toca **Reservar**, elige día, hora y personas, y crea una cuenta o usa la de demo.
3. Mira tu QR en la confirmación y en **Mis planes**.
4. Entra al **panel del aliado** desde Perfil o en `#/aliado`, y toca **Marcar llegada** en una reserva de hoy. El usuario gana 40 puntos y se registra la comisión.
5. Vuelve a la cuenta de usuario: en **Perfil** canjea puntos por un cupón y en **Mis planes** deja una reseña de un plan al que asististe.

## Qué incluye el MVP

Las historias de usuario con sus criterios de aceptación están en [docs/historias-de-usuario.md](docs/historias-de-usuario.md).

- Las 3 preguntas, recomendación de 3 a 5 planes y la Ruleta del Desparche.
- Explorar con búsqueda, filtros por categoría, precio, ambiente y zona, y mapa.
- Detalle con precio final, qué incluye, días, política de cancelación y reseñas verificadas.
- Reserva en 3 pasos con cupos en tiempo real, registro rápido con autorización de datos (Ley 1581 de 2012), QR y archivo de calendario.
- Mis planes con cancelación gratis hasta 24 horas antes y reseñas solo para quien asistió.
- Puntos, cupones, favoritos e invitaciones con código de referido.
- Panel del aliado: registrar llegada con QR o código, reservas del día, ventas generadas y comisiones.
- Descargar y borrar tus datos desde el perfil.
- PWA instalable que funciona en celular y PC, incluso sin conexión para lo que ya cargaste.

## Arquitectura

```
web/   React + TypeScript + Vite (PWA)
  src/domain      tipos, fechas y formatos
  src/data        contrato de la API con dos adaptadores: nube (REST) y demo local
  src/ui          componentes propios del sistema de diseño
  src/features    una carpeta por funcionalidad: hoy, explorar, plan, reserva, mis planes, perfil, aliado, ayuda
api/   Python + FastAPI + SQLAlchemy + PostgreSQL
  app/routers       endpoints REST
  app/services      reglas de negocio
  app/repositories  acceso a datos
  app/models        tablas: usuarios, establecimientos, experiencias, reservas, asistencias, reseñas, comisiones, interacciones, favoritos y cupones
  app/seed          16 planes de demo en Teusaquillo, Chapinero, La Candelaria, Zona G y Usaquén
```

La app web habla con la API por REST. Si no se configura `VITE_API_URL`, corre en **modo demo**: la misma lógica vive en el navegador y guarda los datos en el dispositivo. Así la demo funciona siempre, gratis y sin servidor.

## Correrla en tu compu

Necesitas Node 22 y Python 3.12.

```bash
cd web
npm install
npm run dev
```

Con la API y PostgreSQL:

```bash
docker compose up --build
```

Abre http://localhost:8000. La API documenta sus endpoints en http://localhost:8000/docs.

Sin Docker:

```bash
cd api
python -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
cp .env.example .env
.venv/bin/uvicorn app.main:app --reload
```

## Pruebas

```bash
cd api && .venv/bin/pytest
cd web && npm test && npm run build && npx playwright test
```

GitHub Actions corre todo en cada push.

## Despliegue gratis

**Demo en GitHub Pages (recomendado para la sustentación).** En el repo ve a Settings, Pages, y en Source elige GitHub Actions. Cada push a `main` publica la app en `https://sebasgdevelop.github.io/0desparche/`.

**API con base de datos en Render (opcional).** En Render elige New, Blueprint, y conecta este repo. El archivo `render.yaml` crea el servicio web y la base PostgreSQL en el plan gratis. Ten en cuenta que el plan gratis se duerme tras 15 minutos sin uso y tarda unos 50 segundos en despertar.

## Licencias y créditos

- Código bajo licencia MIT, ver `LICENSE`.
- Tipografías Bricolage Grotesque y Figtree con licencia SIL Open Font License, vía Fontsource.
- Íconos de Lucide con licencia ISC.
- Mapas de OpenStreetMap (ODbL) con estilo de CARTO.
- Los objetos 3D y la mascota son originales del proyecto, modelados con Three.js (MIT) y publicados bajo la misma licencia MIT.
- Los negocios, personas y reseñas de la demo son ficticios.
