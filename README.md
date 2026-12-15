<div align="center">

<img src="frontend/src/assets/brand/logo-192.png" alt="Logo de FocusDesk" width="96" height="96" />

# FocusDesk

**Triaje operativo con IA para equipos de soporte: prioriza, avanza sin saltar de caso en caso y entiende tu jornada.**

Hackathon Código Facilito × AWS · diciembre 2026

[Demo](https://d1o7f61w64o1ma.cloudfront.net) ·
[Arquitectura (C4)](docs/arquitectura.md) ·
[Casos de uso](docs/casos-de-uso.md) ·
[Contrato de la API](docs/api-contract.md)

![AWS Lambda](https://img.shields.io/badge/AWS%20Lambda-Node.js%2022-FF9900?logo=awslambda&logoColor=white)
![Amazon Bedrock](https://img.shields.io/badge/Amazon%20Bedrock-Nova%202%20Lite-232F3E?logo=amazonwebservices&logoColor=white)
![DynamoDB](https://img.shields.io/badge/DynamoDB-On--Demand-4053D6?logo=amazondynamodb&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Pruebas](https://img.shields.io/badge/pruebas-253%20backend%20%C2%B7%2089%20frontend-2FCB8C)

<img src="docs/img/04-analitica-cerca.webp" alt="Pantalla de Analítica de FocusDesk con los indicadores de la jornada explicados en lenguaje llano" width="900" />

</div>

---

## Índice

- [El problema](#el-problema)
- [Qué hace FocusDesk](#qué-hace-focusdesk)
- [Capturas](#capturas)
- [Cómo funciona](#cómo-funciona)
- [Arquitectura](#arquitectura)
- [Casos de uso](#casos-de-uso)
- [Por qué es eficiente](#por-qué-es-eficiente)
- [Estado del proyecto](#estado-del-proyecto)
- [Desarrollo local (sin AWS)](#desarrollo-local-sin-aws)
- [Estructura del código](#estructura-del-código)
- [API](#api)
- [Despliegue](#despliegue)
- [Variables de entorno](#variables-de-entorno)
- [Propiedades de corrección implementadas](#propiedades-de-corrección-implementadas)
- [Limitaciones conocidas](#limitaciones-conocidas)
- [Notas técnicas](#notas-técnicas)
- [Documentación](#documentación)

---

## El problema

Un operador de soporte atiende varios casos a la vez. Llegan por distintos canales, con distinta
urgencia, y cada interrupción lo obliga a saltar de un caso a otro. Al final del día es difícil
responder dos preguntas simples: **¿qué debía atender primero?** y **¿por qué rindió menos de lo
esperado?** Los gestores de tickets registran qué pasó, pero no ayudan a priorizar ni muestran el
costo de cambiar de contexto.

## Qué hace FocusDesk

| | Funcionalidad | Valor para el operador |
|---|---|---|
| 🧭 | **Triaje con IA** (Amazon Bedrock · Nova 2 Lite) | Escribe la nota como se la contaría a un compañero y recibe prioridad, pasos a seguir y un borrador para el cliente |
| ✅ | **Subtareas con progreso visible** | Cada tarea terminada enciende un tramo del "filamento" de la tarjeta |
| 🔁 | **Registro automático de la jornada** | El backend registra los cambios de caso y las tareas completadas sin que el operador haga nada |
| 📊 | **Indicadores explicados** | Dispersión, enfoque, resueltos, estancados y actividad por hora, cada uno con una frase y una señal: Bien, Atento o Revisar |
| 💡 | **3 sugerencias de IA** | Recomendaciones para la jornada a partir de los números, siempre marcadas como sugerencias |
| 🪔 | **Guías de primera visita** | La luz de la lámpara ilumina cada parte y una nota con una flecha la explica |

**Principio de diseño:** FocusDesk separa siempre (a) **hechos registrados**, (b) **indicadores
calculados** con fórmulas verificables y (c) **sugerencias de IA**, que nunca se presentan como hechos.

## Capturas

<table>
  <tr>
    <td width="50%"><img src="docs/img/01-casos.webp" alt="Vista Casos: lista con estado, prioridad y progreso, y el detalle de un caso con su triaje y el borrador para el cliente" /></td>
    <td width="50%"><img src="docs/img/03-analitica.webp" alt="Vista Analítica en la escena del escritorio, con presión operativa, recomendaciones de IA y casos estancados" /></td>
  </tr>
  <tr>
    <td><b>Casos.</b> Estado, prioridad y avance de cada caso; triaje de IA con pasos y borrador para el cliente.</td>
    <td><b>Analítica.</b> La jornada en la laptop del escritorio, con sugerencias de IA y casos estancados a los lados.</td>
  </tr>
  <tr>
    <td><img src="docs/img/02-guia.webp" alt="Guía de primera visita: la luz ilumina la lista de casos y una nota adhesiva con una flecha la explica" /></td>
    <td><img src="docs/img/05-guia-analitica.webp" alt="Guía de Analítica explicando el indicador de dispersión" /></td>
  </tr>
  <tr>
    <td><b>Guía de primera visita.</b> La lámpara ilumina cada parte de la pantalla.</td>
    <td><b>Guía de Analítica.</b> Explica cada indicador la primera vez que se abre.</td>
  </tr>
</table>

<p align="center">
  <img src="docs/img/06-movil-casos.webp" alt="FocusDesk en un teléfono: filtros y lista de casos" width="260" />
  <br/><sub>También funciona en el teléfono.</sub>
</p>

> Las capturas se tomaron con el build de demostración (datos simulados en el navegador), a 1440 × 900 y 390 × 844.

## Cómo funciona

1. **Registrar.** El operador crea un caso con una nota libre.
2. **Ordenar.** Pide el triaje: Bedrock devuelve prioridad, subtareas y un borrador; FocusDesk lo valida y lo guarda para no volver a pagarlo.
3. **Avanzar.** Completa subtareas y resuelve casos. Cada acción y su evento se guardan en una sola transacción.
4. **Medir.** Al abrir otro caso, el backend registra el cambio de contexto solo si realmente cambió.
5. **Entender.** Analítica calcula los indicadores con fórmulas puras y los explica en lenguaje llano.
6. **Mejorar.** La IA recibe solo los números de la jornada y propone 3 sugerencias.

## Arquitectura

Documentada con el **modelo C4** (contexto, contenedores y componentes), más vistas dinámica, de
despliegue y de datos: **[docs/arquitectura.md](docs/arquitectura.md)**.

```mermaid
flowchart LR
  op["👤 <b>Operador</b>"] -- "HTTPS" --> cf["<b>CloudFront + S3</b><br/>app React estática"]
  op -- "HTTPS · JSON" --> api["<b>API Gateway + Lambda</b><br/>Node.js 22 · router + 5 módulos"]
  api -- "transacciones" --> db[("<b>DynamoDB</b><br/>tabla única On-Demand")]
  api -- "Converse · bajo demanda" --> ai["<b>Amazon Bedrock</b><br/>Nova 2 Lite"]

  classDef person fill:#08427b,stroke:#052e56,color:#fff
  classDef container fill:#438dd5,stroke:#2e6295,color:#fff
  classDef external fill:#8a8a8a,stroke:#6b6b6b,color:#fff
  class op person
  class cf,api,db container
  class ai external
```

| Capa | Tecnología |
|---|---|
| Interfaz | React 19, Vite 8, TypeScript, Tailwind 4, motion, lucide-react |
| Entrega | Amazon S3 (sitio estático) + Amazon CloudFront |
| API | Amazon API Gateway (HTTP API) + AWS Lambda (Node.js 22) |
| Datos | Amazon DynamoDB On-Demand, diseño de tabla única |
| IA | Amazon Bedrock, API Converse, Amazon Nova 2 Lite |
| Infraestructura | AWS CloudFormation + scripts de PowerShell y bash (CloudShell) |

## Casos de uso

10 casos de uso con su diagrama y sus flujos alternativos: **[docs/casos-de-uso.md](docs/casos-de-uso.md)**.

| ID | Caso de uso | IA |
|---|---|---|
| UC-01 | Registrar un caso | |
| UC-02 | Obtener el triaje con IA | ✅ |
| UC-03 | Avanzar las subtareas | |
| UC-04 | Resolver un caso | |
| UC-05 | Cambiar de caso (registro automático) | |
| UC-06 | Revisar la jornada | |
| UC-07 | Pedir sugerencias a la IA | ✅ |
| UC-08 | Atender casos estancados | |
| UC-09 | Aprender a usar la app (guías) | |
| UC-10 | Consultar el rastro de un caso | |

## Por qué es eficiente

| Criterio | Cómo lo resuelve FocusDesk |
|---|---|
| **Rendimiento** | API de 35 a 55 ms y triaje real de 1,6 s (medidos en el despliegue del 14 dic 2026). La lista trae los conteos de subtareas en una sola llamada, en vez de una llamada por caso |
| **Menor consumo de recursos** | Todo serverless y On-Demand: sin servidores encendidos. La IA se llama solo al pulsar un botón y un triaje nunca se paga dos veces. El JS pasa de 483 KB a 148 KB con gzip |
| **Escalabilidad** | Lambda y DynamoDB escalan solos; una sola `Query` por usuario alimenta toda la analítica |
| **Facilidad de mantenimiento** | Una Lambda con módulos de responsabilidad única, fórmulas puras, la misma suite de contrato para el almacén en memoria y el de DynamoDB, y 342 pruebas automatizadas |
| **Confiabilidad** | Transacciones todo-o-nada, idempotencia al crear y control de concurrencia en el triaje y en el foco |

## Estado del proyecto

| Área | Estado |
|---|---|
| Backend: casos, triaje, foco y eventos, analítica, recomendaciones | ✅ `npm test`: 254 pruebas, 253 pasan y 1 se omite (suite de contrato contra DynamoDB Local, que requiere `DYNAMODB_LOCAL_ENDPOINT`) |
| Frontend | ✅ `npm test`: 89 pruebas; `tsc --noEmit` limpio; `npm run test:build`: matriz de builds válidos e inválidos |
| Recorrido E2E en la UI contra el backend local | ✅ `node e2e/run.mjs`: 54/54 del flujo principal y 30/30 estados de error, carga y vacío |
| Despliegue en AWS (Lambda, API Gateway, DynamoDB, Bedrock, S3, CloudFront) | ✅ Desplegado en `us-east-2` con los scripts del repositorio; triaje con Bedrock real verificado |
| Garantías de DynamoDB bajo concurrencia real | ⚠️ Verificadas con almacén en memoria y cliente simulado; falta la suite contra DynamoDB Local ([`docs/store-guarantees.md`](docs/store-guarantees.md)) |

El detalle de lo pendiente para producción está en [`docs/aws-audit.md`](docs/aws-audit.md) (sección "Preparación para despliegue").

> **Sin autenticación: la API no está preparada para publicación pública.** Todas las solicitudes, casos y cambios de contexto pertenecen a una identidad demo compartida ([`docs/identity.md`](docs/identity.md)). Qué garantías de persistencia están verificadas y cuáles siguen pendientes de DynamoDB Local o real: [`docs/store-guarantees.md`](docs/store-guarantees.md).

## Desarrollo local (sin AWS)

Requisitos: Node.js **22.12 o superior** (archivo `.nvmrc`; `engines` del `package.json` raíz: `>=22.12.0`; el de `frontend/` declara el rango de Vite, `^20.19.0 || >=22.12.0`). Motivos: la Lambda usa `nodejs22.x`, Vite 8 exige `^20.19 || >=22.12` y `npm test` del backend pasa un patrón a `node --test`, que solo lo expande Node 21+ (en Windows el shell no lo expande). Probado con Node 26.

Las variables de entorno se leen de `process.env`: **ningún componente carga `.env` automáticamente** en el backend. Para `dev-server.js` o las pruebas, exportarlas en la terminal. Los `.env.example` documentan los nombres. En el frontend, Vite sí lee `frontend/.env*` (salvo `.env.example`).

```powershell
# Backend: dependencias y pruebas
npm ci
npm test                      # DYNAMODB_LOCAL_ENDPOINT=http://127.0.0.1:8000 activa la suite contra DynamoDB Local

# Todo en local con un comando (Linux/macOS): backend con IA simulada + frontend en http://127.0.0.1:3000
#   bash scripts/dev-local.sh

# Backend local: router real + memoryStore + Bedrock SIMULADO, solo en 127.0.0.1
node dev-server.js            # http://127.0.0.1:4000 (puerto con DEV_PORT)

# Frontend contra el backend local
cd frontend
npm ci
$env:VITE_API_MODE = "real"; $env:VITE_API_BASE_URL = "http://127.0.0.1:4000"
npx vite --port 3000 --host 127.0.0.1
```

`dev-server.js` guarda los datos en memoria (se pierden al reiniciar) y nunca llama a AWS: el triaje y las recomendaciones que devuelve llevan el prefijo `[SIMULADO-DEV]`. Se niega a arrancar con `NODE_ENV=production`.

Pruebas y build del frontend:

```powershell
cd frontend
npm test             # pruebas unitarias y de render (src/**/*.test.ts[x])
npm run lint         # tsc --noEmit
npm run test:build   # matriz de builds reales: combinaciones validas e invalidas de configuracion

# Produccion: exige API real con URL https; si falta o es invalida, el build se detiene.
$env:VITE_API_MODE = "real"; $env:VITE_API_BASE_URL = "https://<api-id>.execute-api.us-east-2.amazonaws.com"
npm run build        # genera frontend/dist

# Demo explicita con datos simulados en el navegador (sin VITE_API_MODE ni VITE_API_BASE_URL)
npm run build:demo
```

> Vite incrusta `VITE_API_MODE` y `VITE_API_BASE_URL` en el bundle **en tiempo de build**. La configuración se valida al arrancar `vite` y al construir (`src/config/apiConfig.ts`): `npm run build` nunca produce un bundle con datos simulados, y en ningún modo una configuración incompleta cae al mock en silencio. La barra superior muestra "API real" o "Demo".

Recorrido E2E en navegador (opcional; necesita `playwright-core` y Edge o Chrome, que no son dependencias del proyecto): ver [`e2e/README.md`](e2e/README.md).

```powershell
$env:PLAYWRIGHT_CORE_PATH = "<carpeta-herramientas>/node_modules/playwright-core"
node e2e/run.mjs     # levanta su propio backend (4100) y frontend (3100), los cierra al terminar
```

## Estructura del código

```
src/
├── handler.js              # Handler principal Lambda
├── config.js               # Contexto a partir de variables de entorno
├── bedrock.js              # Cliente Bedrock (Converse), prompts y validación de salida
├── router.js               # Router interno por método + ruta
├── http.js                 # Envoltura {data}/{error}, parseo de body
├── validation.js           # Límites y formatos de entrada
├── errors.js               # ConflictError (=> 409)
├── clock.js                # Reloj único por solicitud
├── user/resolveUserTimeZone.js
├── store/
│   ├── dynamoStore.js      # DynamoDB (transacciones atómicas: caso, subtarea, triaje, foco)
│   ├── memoryStore.js      # Store en memoria (pruebas y dev-server), misma suite de contrato
│   └── focusState.js       # Regla común del caso activo
└── modules/
    ├── casesModule.js      # Casos; emite case_created y subtask_completed (P1)
    ├── triageModule.js     # Triaje con Bedrock y reutilización (P2)
    ├── focusModule.js      # Caso activo; genera context_switch solo ante un cambio real
    ├── analyticsModule.js  # Indicadores y presión operativa (P3)
    └── recommendationModule.js # 3 recomendaciones con IA (P2)
dev-server.js               # Servidor HTTP local de desarrollo (sin AWS)
e2e/                        # Recorrido en navegador contra el backend local (opcional)
frontend/                   # SPA React + Vite (P4)
docs/                       # Arquitectura C4, casos de uso, contratos, auditoría AWS, garantías, ADR e imágenes
scripts/                    # Despliegue y limpieza (PowerShell y bash + AWS CLI); dev-local.sh levanta todo en local
tests/                      # Pruebas node:test del backend
```

## API

Contrato completo en [`docs/api-contract.md`](docs/api-contract.md).

- `POST /cases` · `GET /cases` · `GET /cases/{caseId}` · `PATCH /cases/{caseId}`
- `POST /cases/{caseId}/triage` - triaje con IA (se reutiliza si ya existe)
- `POST /cases/{caseId}/focus` - el usuario abrió un caso; el backend registra `context_switch` si cambió el caso activo (los clientes no escriben eventos; `POST /events` se retiró)
- `GET /analytics` - indicadores de la jornada y presión operativa (`bottlenecks`)
- `POST /recommendations` - exactamente 3 recomendaciones de IA
- `GET /health`

## Despliegue

> Los scripts crean y modifican recursos AWS con costo. **Su ejecución requiere la autorización del propietario de la cuenta.** Antes de ejecutarlos, revisar [`docs/aws-audit.md`](docs/aws-audit.md).

Requisitos de quien despliega: AWS CLI v2 y Node.js 22.12+ (con npm) **en el `PATH`**, Windows PowerShell 5.1 o PowerShell 7+, y `npm ci` ejecutado en la raíz. Los scripts (`scripts/common.ps1`) empaquetan la Lambda desde `package-lock.json` con `npm ci --omit=dev`, escriben el zip con separadores `/` y se detienen ante cualquier fallo de la AWS CLI. Si PowerShell bloquea los scripts, ejecutar con `powershell -ExecutionPolicy Bypass -File .\scripts\<script>.ps1 ...`.

### 1. Configurar AWS CLI
```powershell
aws configure
```

### 2. Habilitar modelo Bedrock
En AWS Console > Bedrock > Model access, habilitar:
- `us.amazon.nova-2-lite-v1:0` (Amazon Nova 2 Lite, perfil de inferencia `us.`)

**Qué está declarado y qué falta confirmar:**
- **Declarado en el código:** el modelo por defecto es `us.amazon.nova-2-lite-v1:0` (`scripts/deploy-infra.ps1`, `.env.example`, `src/bedrock.js` vía API Converse).
- **Por confirmar por el propietario de la cuenta AWS:** que ese modelo esté disponible y habilitado en la cuenta y en la región `us-east-2` (y en las regiones destino del perfil `us.`). Esto **no se ha verificado desde el repositorio**; si no está habilitado, triaje y recomendaciones responden `502 AI_ERROR`.
- **Solo se soporta Nova 2 Lite.** `deploy-infra.ps1` acepta únicamente `us.amazon.nova-2-lite-v1:0` o `amazon.nova-2-lite-v1:0` (lista cerrada en el script y en el template), porque el IAM solo permite `bedrock:InvokeModel` sobre ese modelo. Usar otro modelo implica ampliar el IAM del template y revisar `src/bedrock.js`.

### 3. Desplegar infraestructura completa (backend)
```powershell
.\scripts\deploy-infra.ps1 -Region us-east-2
```
Equivalente en bash (Linux o AWS CloudShell), que extrae la misma plantilla de `deploy-infra.ps1`
para no tener dos fuentes de verdad: `bash scripts/deploy-backend.sh`.
Crea la tabla DynamoDB, el rol IAM, la Lambda, la HTTP API y un bucket S3 para el código. **No publica el frontend.** Si el stack ya existía, actualizarlo **no** redespliega el código de la Lambda: ejecutar después el paso 4. Un stack en `ROLLBACK_COMPLETE` no se puede actualizar: eliminarlo con el paso 6 (borra también la tabla) y volver a crearlo.

### 4. Actualizar solo código Lambda (si la infra ya existe)
```powershell
.\scripts\deploy-lambda.ps1 -Region us-east-2
```

### 5. Frontend (S3 + CloudFront)
Desde Linux o **AWS CloudShell** (pegar una línea a la vez):
```bash
bash scripts/deploy-frontend.sh     # build en modo real contra la API del stack y publicación en S3
bash scripts/deploy-cloudfront.sh   # HTTPS, compresión y caché en el borde (o invalida la caché si ya existe)
```
`deploy-frontend.sh` lee `ApiEndpoint` del stack, compila con `VITE_API_MODE=real`, crea el bucket
`triaje-frontend-<cuenta>-<región>` como sitio estático con lectura pública **solo** de ese bucket y
sube los assets con caché larga (nombres con hash) e `index.html` sin caché.

### 6. Limpiar recursos
```powershell
.\scripts\cleanup-infra.ps1 -Region us-east-2
```

## Variables de entorno

Backend (nombres en `.env.example` de la raíz; la Lambda las recibe del template; en local se leen solo del entorno de la terminal):

| Variable | Uso | Default |
|---|---|---|
| `AWS_REGION` / `AWS_DEFAULT_REGION` | Región de DynamoDB y Bedrock | `us-east-2` |
| `TABLE_NAME` | Tabla DynamoDB | `triage_app` |
| `BEDROCK_MODEL_ID` | Modelo o perfil de inferencia; vacío => 502 `AI_ERROR` sin llamar a Bedrock | vacío |
| `STALLED_THRESHOLD_MINUTES` | Umbral de caso estancado | `20` |
| `DEFAULT_TIME_ZONE` / `DISPLAY_TIMEZONE` | Zona por defecto del usuario | `America/Bogota` |
| `DEMO_USER_ID` | Usuario fijo (sin autenticación) | `demo-user-001` |
| `DEV_PORT` | Solo `dev-server.js` | `4000` |

Frontend (`frontend/.env.example`; Vite las lee del entorno o de `frontend/.env*` al arrancar y al construir):

| Variable | Uso | Default |
|---|---|---|
| `VITE_API_MODE` | `mock` o `real`. `npm run build` exige `real`; `npm run build:demo` rechaza `real` (admite `mock` o sin definir) | `mock` solo en `npm run dev` |
| `VITE_API_BASE_URL` | URL absoluta de la API; https obligatorio en producción (http solo localhost en desarrollo); requerida con `real` | vacío |
| `VITE_STALLED_THRESHOLD_MINUTES` | Umbral mostrado en modo mock | `20` |

## Propiedades de corrección implementadas

1. **Reutilización de triaje**: no se invoca Bedrock para casos ya triados; dos triajes concurrentes conservan el primero.
2. **Eventos generados solo por el backend** ([ADR-001](docs/decisions/ADR-001-eventos-generados-por-backend.md)): `context_switch` solo cuando cambia el caso activo; sin duplicados por reintentos o pestañas; `occurredAt` del servidor.
3. **Atomicidad**: `case_created`, `subtask_completed` y `context_switch` se escriben en la misma transacción que el cambio que los origina. **Idempotencia**: `Idempotency-Key` en la creación, PATCH repetible, foco repetible.
4. **Validación de salida IA**: prioridad en enum, subtareas no vacías, exactamente 3 recomendaciones; respuestas vacías, truncadas (`stopReason`) o no parseables => 502 `AI_ERROR`.
5. **Analítica**: fórmulas puras y deterministas (dispersión E7, enfoque, resueltos/estancados, gráfico horario por zona del usuario, presión operativa).

## Limitaciones conocidas

- Sin autenticación: usuario fijo `demo-user-001` compartido por todos; la API es pública (CORS `*`), protegida solo por throttling. No apta para publicación pública ([`docs/identity.md`](docs/identity.md)).
- Garantías de DynamoDB (condiciones, transacciones, concurrencia real) sin verificar contra DynamoDB Local ni AWS ([`docs/store-guarantees.md`](docs/store-guarantees.md)).
- Casos estancados calculados bajo demanda (sin EventBridge/SES).
- `strict` de TypeScript no está activado en el frontend.

## Notas técnicas

- **Throttling**: la stage de la HTTP API declara rate 5 / burst 10.
- **Timezones**: UTC en almacenamiento; zona del usuario (default `America/Bogota`) en analítica.
- **Costo**: DynamoDB On-Demand, Lambda por invocación, Bedrock por tokens (el único costo variable relevante).


## Documentación

| Documento | Contenido |
|---|---|
| [Arquitectura (C4)](docs/arquitectura.md) | Contexto, contenedores, componentes, vistas dinámica y de despliegue, modelo de datos, decisiones y atributos de calidad |
| [Casos de uso](docs/casos-de-uso.md) | Actores, diagrama, 10 fichas y escenario de demostración |
| [Contrato de la API](docs/api-contract.md) | Rutas, cuerpos, respuestas y errores |
| [Contratos de datos](docs/data-contracts.md) · [Eventos](docs/event-contract.md) | Entidades, indicadores y eventos |
| [ADR-001](docs/decisions/ADR-001-eventos-generados-por-backend.md) | Por qué los eventos los genera el backend |
| [Auditoría de AWS](docs/aws-audit.md) · [Recursos](docs/aws-resources.md) | Seguridad, costos y preparación para producción |
| [Garantías del almacén](docs/store-guarantees.md) · [Identidad](docs/identity.md) | Qué está verificado y límites conocidos |
| [Especificación original](.kiro/specs/triaje-analitica-operativa/) | Requisitos, diseño y tareas |
