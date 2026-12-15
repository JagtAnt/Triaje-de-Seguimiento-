# Arquitectura de FocusDesk

> Documentación de arquitectura con el **modelo C4** (Simon Brown): cuatro niveles de zoom, del
> contexto general al código. Se complementa con las vistas dinámica, de despliegue y de datos, las
> decisiones de arquitectura y los atributos de calidad.
>
> Los diagramas usan la notación y los colores de C4 dibujados con `mermaid` (GitHub los renderiza
> sin herramientas extra). Se eligió `flowchart` en lugar de la sintaxis `C4Context` de mermaid
> porque esta última sigue siendo experimental y su diagramación es poco legible.

## Índice

1. [Cómo leer los diagramas](#cómo-leer-los-diagramas)
2. [Nivel 1 · Contexto del sistema](#nivel-1--contexto-del-sistema)
3. [Nivel 2 · Contenedores](#nivel-2--contenedores)
4. [Nivel 3 · Componentes de la API](#nivel-3--componentes-de-la-api)
5. [Nivel 3 · Componentes de la aplicación web](#nivel-3--componentes-de-la-aplicación-web)
6. [Vista dinámica · Un caso de principio a fin](#vista-dinámica--un-caso-de-principio-a-fin)
7. [Vista dinámica · Cálculo de la analítica](#vista-dinámica--cálculo-de-la-analítica)
8. [Vista de despliegue en AWS](#vista-de-despliegue-en-aws)
9. [Modelo de datos (tabla única en DynamoDB)](#modelo-de-datos-tabla-única-en-dynamodb)
10. [Decisiones de arquitectura](#decisiones-de-arquitectura)
11. [Atributos de calidad](#atributos-de-calidad)
12. [Seguridad, datos y límites conocidos](#seguridad-datos-y-límites-conocidos)

---

## Cómo leer los diagramas

| Elemento | Color | Significado |
|---|---|---|
| Persona | azul oscuro | Quien usa el sistema |
| Sistema propio | azul | FocusDesk visto como una caja |
| Contenedor | azul medio | Algo que se despliega o ejecuta por separado (app web, API, base de datos) |
| Componente | celeste | Módulo dentro de un contenedor |
| Sistema externo | gris | Servicio que FocusDesk usa pero no controla |

Las flechas indican **quién inicia** la comunicación y llevan el **qué** y el **cómo** (protocolo).

---

## Nivel 1 · Contexto del sistema

**Pregunta que responde:** ¿qué es FocusDesk, quién lo usa y con qué se relaciona?

```mermaid
flowchart TB
  operador["👤 <b>Operador de soporte</b><br/><i>[Persona]</i><br/>Atiende varios casos a la vez<br/>y necesita priorizar sin perder el foco"]
  cliente["👤 <b>Cliente final</b><br/><i>[Persona]</i><br/>Reporta el problema y espera<br/>noticias de su caso"]

  focusdesk["<b>FocusDesk</b><br/><i>[Sistema de software]</i><br/>Registra casos, los ordena con IA,<br/>mide la jornada y sugiere mejoras"]

  bedrock["<b>Amazon Bedrock</b><br/><i>[Sistema externo · Nova 2 Lite]</i><br/>Modelo de lenguaje para el triaje<br/>y las recomendaciones"]

  cliente -. "Cuenta qué pasó<br/>(canal de soporte habitual)" .-> operador
  operador -- "Registra casos, avanza tareas<br/>y revisa su jornada<br/>[HTTPS, navegador]" --> focusdesk
  focusdesk -- "Pide prioridad, subtareas, borrador<br/>y 3 recomendaciones<br/>[API Converse, IAM]" --> bedrock
  operador -. "Envía el borrador revisado<br/>(fuera de FocusDesk)" .-> cliente

  classDef person fill:#08427b,stroke:#052e56,color:#fff
  classDef system fill:#1168bd,stroke:#0b4884,color:#fff
  classDef external fill:#8a8a8a,stroke:#6b6b6b,color:#fff
  class operador,cliente person
  class focusdesk system
  class bedrock external
```

**Puntos clave**

- FocusDesk **no habla con el cliente final**: propone un borrador y el operador decide qué enviar. La
  IA asiste, no actúa sola.
- La única dependencia externa es **Amazon Bedrock**, y solo se llama **bajo demanda** (al pedir un
  triaje o sugerencias), nunca en segundo plano ni en bucles.

---

## Nivel 2 · Contenedores

**Pregunta que responde:** ¿de qué piezas desplegables está hecho FocusDesk y cómo se comunican?

```mermaid
flowchart TB
  operador["👤 <b>Operador de soporte</b><br/><i>[Persona]</i>"]

  subgraph boundary["FocusDesk · cuenta AWS, región us-east-2"]
    direction TB
    cdn["<b>Distribución web</b><br/><i>[Contenedor: CloudFront + S3]</i><br/>Sirve la app estática con HTTPS,<br/>compresión y caché en el borde"]
    spa["<b>Aplicación web</b><br/><i>[Contenedor: React 19 + Vite 8 + Tailwind 4]</i><br/>Interfaz del escritorio: casos, triaje,<br/>analítica, guías. Corre en el navegador"]
    api["<b>API de FocusDesk</b><br/><i>[Contenedor: API Gateway HTTP API + Lambda Node.js 22]</i><br/>Monolito ligero con router interno.<br/>Reglas de negocio, eventos e indicadores"]
    db[("<b>Base de datos</b><br/><i>[Contenedor: DynamoDB On-Demand]</i><br/>Tabla única triage_app (PK/SK):<br/>casos, eventos y estado de foco")]
    logs["<b>Registros</b><br/><i>[Contenedor: CloudWatch Logs]</i><br/>Errores y trazas de la Lambda"]
  end

  bedrock["<b>Amazon Bedrock</b><br/><i>[Sistema externo · Nova 2 Lite]</i>"]

  operador -- "Abre la app<br/>[HTTPS]" --> cdn
  cdn -- "Entrega HTML, JS y CSS" --> spa
  spa -- "Llama a la API<br/>[HTTPS · JSON · {data}/{error}]" --> api
  api -- "Lee y escribe con transacciones<br/>[AWS SDK v3]" --> db
  api -- "Triaje y recomendaciones<br/>[Converse API]" --> bedrock
  api -- "Escribe registros" --> logs

  classDef person fill:#08427b,stroke:#052e56,color:#fff
  classDef container fill:#438dd5,stroke:#2e6295,color:#fff
  classDef external fill:#8a8a8a,stroke:#6b6b6b,color:#fff
  class operador person
  class cdn,spa,api,db,logs container
  class bedrock external
  style boundary fill:none,stroke:#1168bd,stroke-dasharray:6 4,color:#1168bd
```

| Contenedor | Tecnología | Responsabilidad | Por qué así |
|---|---|---|---|
| Distribución web | CloudFront + S3 (sitio estático) | HTTPS, compresión, caché en el borde | Sin servidores; los assets llevan hash y se guardan un año en caché |
| Aplicación web | React 19, Vite 8, Tailwind 4, motion, lucide-react | Toda la interfaz; modo `real` (API) o `mock` (demo en el navegador) | La configuración se valida al construir: nunca cae al modo demo por error |
| API | API Gateway HTTP API + **una** Lambda (Node.js 22, 512 MB, 30 s) | Router interno → 5 módulos de negocio | Un solo despliegue y un solo arranque en frío; costo por invocación |
| Base de datos | DynamoDB On-Demand, tabla única `triage_app` | Casos con subtareas embebidas, eventos, estado de foco | Una sola consulta por usuario (PK) resuelve la analítica; sin capacidad que administrar |
| Registros | CloudWatch Logs | Errores sin secretos | Integrado con Lambda |

---

## Nivel 3 · Componentes de la API

**Pregunta que responde:** ¿cómo está organizada por dentro la Lambda?

```mermaid
flowchart TB
  spa["<b>Aplicación web</b><br/><i>[Contenedor]</i>"]

  subgraph lambda["API de FocusDesk · Lambda Node.js 22"]
    direction TB
    handler["<b>handler</b><br/><i>[src/handler.js]</i><br/>Punto de entrada de Lambda"]
    router["<b>router</b><br/><i>[src/router.js]</i><br/>método + ruta → módulo"]
    http["<b>http · validation · clock</b><br/><i>[src/http.js, validation.js, clock.js]</i><br/>Envoltura {data}/{error}, límites<br/>de entrada y un reloj por solicitud"]

    cases["<b>casesModule</b><br/>Crear, listar, actualizar casos.<br/>Emite case_created y subtask_completed"]
    triage["<b>triageModule</b><br/>Triaje con IA; reutiliza el<br/>resultado si ya existe"]
    focus["<b>focusModule</b><br/>Caso activo; emite context_switch<br/>solo ante un cambio real"]
    analytics["<b>analyticsModule</b><br/>Fórmulas puras: dispersión, enfoque,<br/>resueltos/estancados, gráfico horario"]
    reco["<b>recommendationModule</b><br/>3 recomendaciones a partir<br/>de números (sin texto libre)"]

    bedrockc["<b>bedrock</b><br/><i>[src/bedrock.js]</i><br/>Prompts, Converse y validación<br/>estricta de la salida JSON"]
    store["<b>store</b><br/><i>[dynamoStore · memoryStore]</i><br/>Misma interfaz y misma suite de<br/>contrato; transacciones atómicas"]
  end

  db[("<b>DynamoDB</b><br/><i>[Contenedor]</i>")]
  bedrock["<b>Amazon Bedrock</b><br/><i>[Sistema externo]</i>"]

  spa -- "HTTPS / JSON" --> handler
  handler --> router
  router --> http
  router --> cases & triage & focus & analytics & reco
  reco -- "Resumen numérico" --> analytics
  triage --> bedrockc
  reco --> bedrockc
  cases & triage & focus & analytics --> store
  store -- "TransactWriteItems · Query" --> db
  bedrockc -- "Converse" --> bedrock

  classDef container fill:#438dd5,stroke:#2e6295,color:#fff
  classDef component fill:#85bbf0,stroke:#5d82a8,color:#0b2340
  classDef external fill:#8a8a8a,stroke:#6b6b6b,color:#fff
  class spa,db container
  class handler,router,http,cases,triage,focus,analytics,reco,bedrockc,store component
  class bedrock external
  style lambda fill:none,stroke:#438dd5,stroke-dasharray:6 4,color:#438dd5
```

**Rutas** (9, declaradas en la plantilla de infraestructura):

| Ruta | Módulo | Qué hace |
|---|---|---|
| `POST /cases` | casesModule | Crea un caso (admite `Idempotency-Key`) y lo deja como activo |
| `GET /cases` | casesModule | Lista resúmenes **con conteos de subtareas** (evita N+1 y errores 429) |
| `GET /cases/{caseId}` | casesModule | Caso completo con subtareas y triaje |
| `PATCH /cases/{caseId}` | casesModule | Completa subtareas y/o resuelve el caso, de forma atómica con su evento |
| `POST /cases/{caseId}/triage` | triageModule | Triaje con IA, se guarda y se reutiliza |
| `POST /cases/{caseId}/focus` | focusModule | Registra el caso abierto; `context_switch` solo si cambió |
| `GET /analytics` | analyticsModule | Indicadores de la jornada en la zona horaria del usuario |
| `POST /recommendations` | recommendationModule | Exactamente 3 sugerencias de IA |
| `GET /health` | — | Comprobación de vida |

Contrato completo: [`api-contract.md`](api-contract.md).

---

## Nivel 3 · Componentes de la aplicación web

```mermaid
flowchart TB
  operador["👤 <b>Operador</b>"]

  subgraph web["Aplicación web · React 19"]
    direction TB
    app["<b>App</b><br/><i>[App.tsx]</i><br/>Estado global, navegación<br/>y cola de foco"]
    cases["<b>Vista Casos</b><br/>Lista con filamento de progreso,<br/>detalle, triaje, rastro del caso"]
    analytics["<b>Vista Analítica</b><br/>Escena de laptop, indicadores con<br/>lectura en lenguaje llano, acercar pantalla"]
    guide["<b>Guías</b><br/><i>[GuidedTour]</i><br/>Lámpara + nota + flecha;<br/>primera visita y Analítica"]
    reading["<b>indicatorReading</b><br/>Funciones puras: frase y señal<br/>(Bien / Atento / Revisar)"]
    client["<b>apiClient</b><br/><i>[services/api.ts]</i><br/>Cliente real o demo según<br/>configuración validada al construir"]
    mock["<b>mockApi</b><br/>Backend simulado en el navegador<br/>(solo build de demo)"]
  end

  api["<b>API de FocusDesk</b><br/><i>[Contenedor]</i>"]

  operador --> app
  app --> cases & analytics & guide
  analytics --> reading
  app --> client
  client -- "modo real · HTTPS" --> api
  client -. "modo demo" .-> mock

  classDef person fill:#08427b,stroke:#052e56,color:#fff
  classDef container fill:#438dd5,stroke:#2e6295,color:#fff
  classDef component fill:#85bbf0,stroke:#5d82a8,color:#0b2340
  class operador person
  class api container
  class app,cases,analytics,guide,reading,client,mock component
  style web fill:none,stroke:#438dd5,stroke-dasharray:6 4,color:#438dd5
```

**Regla de diseño compartida:** la interfaz separa siempre (a) **hechos registrados**, (b)
**indicadores calculados** con fórmulas y (c) **sugerencias de IA**, que van marcadas como tales.

---

## Vista dinámica · Un caso de principio a fin

```mermaid
sequenceDiagram
  autonumber
  actor O as Operador
  participant W as App web
  participant A as API (Lambda)
  participant D as DynamoDB
  participant B as Bedrock

  O->>W: Escribe la nota del caso
  W->>A: POST /cases {note} + Idempotency-Key
  A->>D: TransactWriteItems: caso + case_created + caso activo
  A-->>W: 201 caso

  O->>W: Generar triaje IA
  W->>A: POST /cases/{id}/triage
  A->>B: Converse (prompt de triaje, JSON estricto)
  B-->>A: prioridad, subtareas, borrador
  A->>A: Valida la salida (enum, no vacía, no truncada)
  A->>D: Guarda el triaje embebido en el caso
  A-->>W: 200 triaje (se reutiliza en adelante)

  O->>W: Completa una subtarea
  W->>A: PATCH /cases/{id} {subtaskId, done:true}
  A->>D: TransactWriteItems: subtarea + subtask_completed

  O->>W: Abre otro caso
  W->>A: POST /cases/{otro}/focus
  A->>D: TransactWriteItems: foco + context_switch (solo si cambió)

  O->>W: Revisa su jornada
  W->>A: GET /analytics
  A->>D: Query por PK (casos y eventos)
  A-->>W: 200 indicadores
  O->>W: Generar sugerencias
  W->>A: POST /recommendations
  A->>B: Converse (solo números, sin notas)
  B-->>A: 3 recomendaciones
  A-->>W: 200 sugerencias marcadas como IA
```

**Garantías que muestra el flujo**

- **Atomicidad:** cada cambio y su evento se escriben juntos o no se escribe ninguno.
- **Idempotencia:** reintentar la creación con la misma `Idempotency-Key` devuelve el mismo caso; repetir un foco o un PATCH no duplica eventos.
- **IA con costo acotado:** un caso se tría una sola vez; si la salida no es válida se responde `502 AI_ERROR` y no se guarda nada.
- **Privacidad en las recomendaciones:** Bedrock recibe solo números de la jornada, nunca el texto de las notas.

---

## Vista dinámica · Cálculo de la analítica

```mermaid
flowchart LR
  q["GET /analytics"] --> load["Query DynamoDB<br/>PK = USER#id<br/>(casos + eventos)"]
  load --> sort["Ordena eventos por occurredAt<br/>y filtra la jornada local"]
  sort --> disp["<b>Dispersión</b><br/>ventanas de 20 min con<br/>más de 3 casos distintos"]
  sort --> foc["<b>Enfoque</b><br/>rachas de 2 o más subtareas<br/>seguidas del mismo caso"]
  sort --> hour["<b>Actividad por hora</b><br/>agrupada en la zona<br/>horaria del usuario"]
  load --> rs["<b>Resueltos / estancados</b><br/>umbral de 20 min sin avance"]
  disp & foc & hour & rs --> ind["Indicadores"]
  ind --> sum["Resumen numérico<br/>(entrada de la IA)"]

  classDef step fill:#85bbf0,stroke:#5d82a8,color:#0b2340
  classDef out fill:#438dd5,stroke:#2e6295,color:#fff
  class load,sort,disp,foc,hour,rs step
  class q,ind,sum out
```

Las fórmulas son **puras y deterministas** (mismo conjunto de eventos → mismos números) y no llaman
a la IA. Definiciones exactas: [`data-contracts.md`](data-contracts.md).

---

## Vista de despliegue en AWS

```mermaid
flowchart LR
  user["💻 <b>Navegador del operador</b>"]

  subgraph edge["Borde global de AWS"]
    cf["<b>CloudFront</b><br/>HTTPS · HTTP/2 y 3 · compresión<br/>política Managed-CachingOptimized"]
  end

  subgraph region["AWS · us-east-2 (Ohio)"]
    direction LR
    subgraph web["Frontend estático"]
      s3["<b>S3 · sitio estático</b><br/>assets con hash: caché de 1 año<br/>index.html: sin caché"]
    end
    subgraph backend["Backend serverless · stack triaje-api-stack"]
      direction TB
      apigw["<b>API Gateway HTTP API</b><br/>9 rutas · CORS<br/>throttling 5 req/s, ráfaga 10"]
      fn["<b>Lambda triage-api</b><br/>nodejs22.x · 512 MB · 30 s"]
      ddb[("<b>DynamoDB triage_app</b><br/>On-Demand · PK/SK")]
      cw["<b>CloudWatch Logs</b>"]
      iam["<b>Rol IAM</b> de mínimo privilegio<br/>DynamoDB: solo esta tabla<br/>Bedrock: solo Nova 2 Lite"]
      apigw --> fn
      fn --> ddb
      fn --> cw
      iam -. "asume" .- fn
    end
  end

  nova["<b>Amazon Bedrock</b><br/>Nova 2 Lite<br/>perfil de inferencia us.*"]

  user -- "HTTPS" --> cf
  cf -- "origen" --> s3
  user -- "HTTPS · JSON" --> apigw
  fn -- "Converse" --> nova

  classDef aws fill:#438dd5,stroke:#2e6295,color:#fff
  classDef sec fill:#ffffff,stroke:#2e6295,color:#0b2340
  classDef ext fill:#8a8a8a,stroke:#6b6b6b,color:#fff
  classDef person fill:#08427b,stroke:#052e56,color:#fff
  class cf,s3,apigw,fn,ddb,cw aws
  class iam sec
  class nova ext
  class user person
  style edge fill:none,stroke:#8a8a8a,stroke-dasharray:4 4,color:#555
  style region fill:none,stroke:#1168bd,stroke-dasharray:6 4,color:#1168bd
  style web fill:none,stroke:#85bbf0,color:#2e6295
  style backend fill:none,stroke:#85bbf0,color:#2e6295
```

| Recurso | Cómo se crea | Script |
|---|---|---|
| Tabla, rol IAM, Lambda, HTTP API, bucket del código | CloudFormation (`triaje-api-stack`) | `scripts/deploy-infra.ps1` · `scripts/deploy-backend.sh` |
| Bucket S3 del sitio y publicación del build | AWS CLI | `scripts/deploy-frontend.sh` |
| Distribución CloudFront (o invalidación si ya existe) | AWS CLI | `scripts/deploy-cloudfront.sh` |
| Limpieza | CloudFormation + AWS CLI | `scripts/cleanup-infra.ps1` |

Los scripts de bash funcionan en Linux y en **AWS CloudShell**; los de PowerShell, en Windows. La
plantilla de CloudFormation vive en un solo lugar (`deploy-infra.ps1`) y el script de bash la extrae
de ahí, de modo que no hay dos fuentes de verdad.

---

## Modelo de datos (tabla única en DynamoDB)

```mermaid
erDiagram
  USER ||--o{ CASE : "tiene"
  USER ||--o{ EVENT : "genera"
  USER ||--|| FOCUS_STATE : "tiene uno"
  CASE ||--o{ SUBTASK : "embebe"
  CASE ||--o| TRIAGE_RESULT : "embebe"
  CASE ||--o{ EVENT : "origina"

  CASE {
    string partitionKey PK "USER#userId"
    string sortKey "CASE#caseId"
    string note "máx. 4000"
    string status "open | resolved"
    string priority "High | Medium | Low | null"
    string createdAt "UTC ISO 8601"
    string updatedAt "UTC ISO 8601"
  }
  SUBTASK {
    string id "st-1"
    string text
    boolean done "no se desmarca"
  }
  TRIAGE_RESULT {
    string priority
    string customerUpdateDraft
  }
  EVENT {
    string partitionKey PK "USER#userId"
    string sortKey "EVENT#eventId"
    string eventType "case_created | subtask_completed | context_switch"
    string caseId
    string occurredAt "hora del servidor"
  }
  FOCUS_STATE {
    string partitionKey PK "USER#userId"
    string sortKey "STATE#focus"
    string activeCaseId
    string activeSince
    number version "control de concurrencia"
  }
```

**Patrón de acceso principal:** `Query(PK = USER#id)` trae en una sola llamada todo lo que necesita la
analítica. Las subtareas y el triaje van **embebidos** en el caso: no hay joins ni lecturas extra.

---

## Decisiones de arquitectura

| # | Decisión | Alternativa descartada | Motivo |
|---|---|---|---|
| D1 | **Una Lambda con router interno** (monolito ligero) | Una Lambda por ruta | Un solo despliegue, menos arranques en frío y menos IAM para un equipo con 1,5 días |
| D2 | **Tabla única** DynamoDB con PK/SK | Varias tablas | La analítica sale de una sola `Query`; On-Demand sin capacidad que estimar |
| D3 | **Los eventos los genera el backend** ([ADR-001](decisions/ADR-001-eventos-generados-por-backend.md)) | El frontend enviaba `POST /events` | Sin eventos falsos ni duplicados; hora del servidor; atomicidad con el cambio |
| D4 | **IA solo bajo demanda** y con salida validada | Triaje automático al crear | Costo predecible y ninguna respuesta inválida guardada |
| D5 | **La IA de recomendaciones recibe solo números** | Enviar las notas | Menos datos personales hacia el modelo y prompts más cortos |
| D6 | **`GET /cases` incluye conteos de subtareas** | Pedir el detalle de cada caso | Eliminó el patrón N+1 que chocaba con la ráfaga de 10 y producía `429` |
| D7 | **Sitio estático en S3 + CloudFront** | Servidor web | Sin servidores; HTTPS y compresión gratis en el borde |
| D8 | **Sin autenticación** (usuario demo) | Cognito | Fuera del alcance del hackathon; documentado como límite ([`identity.md`](identity.md)) |

---

## Atributos de calidad

| Atributo | Cómo se logra | Evidencia |
|---|---|---|
| **Rendimiento** | Lambda caliente + una `Query` por pantalla; CloudFront comprime y cachea | API de 35 a 55 ms y triaje real de 1,6 s medidos en el despliegue del 14 dic 2026; JS de 483 KB a 148 KB con gzip |
| **Bajo consumo de recursos** | Todo serverless y On-Demand; IA solo al pulsar un botón | Sin servidores encendidos; el costo variable relevante son los tokens de Bedrock (≈500 tokens de entrada por triaje, medido) |
| **Escalabilidad** | Lambda y DynamoDB escalan solos; el throttling protege la cuenta | Límites declarados en la plantilla (5 req/s, ráfaga 10), ajustables sin cambiar código |
| **Mantenibilidad** | Módulos con una responsabilidad; fórmulas puras; el store en memoria y el de DynamoDB comparten una suite de contrato | Backend: 254 pruebas (253 pasan, 1 requiere DynamoDB Local). Frontend: 89 pruebas y `tsc` limpio |
| **Fiabilidad** | Transacciones, idempotencia, control de concurrencia en el triaje y en el foco | Pruebas de concurrencia (`triageConcurrency`, `dynamoStoreAtomic`) |
| **Accesibilidad** | Foco visible, diálogos con trampa de foco, señales con texto (no solo color), "reducir movimiento" | Guías navegables con teclado; pruebas de render |

---

## Seguridad, datos y límites conocidos

- **Mínimo privilegio:** el rol de la Lambda solo puede usar la tabla `triage_app` y solo el modelo Nova 2 Lite.
- **Sin autenticación:** todos comparten la identidad `demo-user-001`; la API está protegida solo por throttling. No apta para datos reales ([`identity.md`](identity.md)).
- **Datos personales:** las notas pueden contener datos personales y hoy se guardan y se envían al triaje tal cual. Mejora propuesta: enmascarar tarjetas, correos y teléfonos antes de guardar.
- **Retención:** el TTL de la tabla está declarado pero desactivado y los logs no tienen retención configurada. Recomendado: 30 días para casos y eventos y 7 días para logs.
- **Garantías de DynamoDB:** verificadas con un store en memoria y un cliente simulado; la suite de contrato contra DynamoDB Local está lista pero requiere `DYNAMODB_LOCAL_ENDPOINT` ([`store-guarantees.md`](store-guarantees.md)).

Auditoría completa de AWS: [`aws-audit.md`](aws-audit.md).
