# Casos de uso de FocusDesk

> Qué puede hacer cada actor con FocusDesk, en formato de casos de uso (actor, objetivo, flujo y
> resultado). Cada caso enlaza con los requisitos de
> [`.kiro/specs/triaje-analitica-operativa/requirements.md`](../.kiro/specs/triaje-analitica-operativa/requirements.md).

## Índice

1. [Actores](#actores)
2. [Diagrama de casos de uso](#diagrama-de-casos-de-uso)
3. [Resumen](#resumen)
4. [Fichas de casos de uso](#fichas-de-casos-de-uso)
5. [Escenario de demostración](#escenario-de-demostración)

---

## Actores

| Actor | Tipo | Objetivo |
|---|---|---|
| **Operador de soporte** | Principal | Atender varios casos a la vez, priorizar bien y cerrar más casos sin saltar de uno a otro |
| **Amazon Bedrock (Nova 2 Lite)** | Sistema externo de apoyo | Proponer prioridad, subtareas, un borrador para el cliente y recomendaciones de la jornada |
| **Reloj del sistema** | Actor temporal | Hace que un caso pase a "estancado" tras 20 minutos sin avance (se calcula al consultar, sin tareas programadas) |

---

## Diagrama de casos de uso

```mermaid
flowchart LR
  op["👤<br/><b>Operador<br/>de soporte</b>"]

  subgraph fd["FocusDesk"]
    direction TB
    uc1(["UC-01 · Registrar un caso"])
    uc2(["UC-02 · Obtener el triaje con IA"])
    uc3(["UC-03 · Avanzar las subtareas"])
    uc4(["UC-04 · Resolver un caso"])
    uc5(["UC-05 · Cambiar de caso"])
    uc6(["UC-06 · Revisar la jornada"])
    uc7(["UC-07 · Pedir sugerencias a la IA"])
    uc8(["UC-08 · Atender casos estancados"])
    uc9(["UC-09 · Aprender a usar la app"])
    uc10(["UC-10 · Consultar el rastro de un caso"])
  end

  ai["🤖<br/><b>Amazon Bedrock</b><br/>Nova 2 Lite"]
  clock["⏱️<br/><b>Reloj</b>"]

  op --- uc1 & uc2 & uc3 & uc4 & uc5 & uc6 & uc7 & uc8 & uc9 & uc10
  uc2 --- ai
  uc7 --- ai
  uc8 --- clock

  classDef actor fill:#08427b,stroke:#052e56,color:#fff
  classDef ext fill:#8a8a8a,stroke:#6b6b6b,color:#fff
  classDef uc fill:#e8f1fb,stroke:#438dd5,color:#0b2340
  classDef ucai fill:#efe9ff,stroke:#8b7cff,color:#2a1d6e
  class op actor
  class ai,clock ext
  class uc1,uc3,uc4,uc5,uc6,uc8,uc9,uc10 uc
  class uc2,uc7 ucai
  style fd fill:none,stroke:#1168bd,stroke-dasharray:6 4,color:#1168bd
```

Los casos con fondo violeta usan la IA. **Relaciones entre casos:** UC-03 y UC-05 *incluyen* el
registro de un evento (`subtask_completed` y `context_switch`) que alimenta UC-06; UC-07 *usa* los
indicadores de UC-06; UC-08 *extiende* UC-06 con el panel de estancados.

---

## Resumen

| ID | Caso de uso | Actor | Interviene la IA | Requisitos |
|---|---|---|---|---|
| UC-01 | Registrar un caso | Operador | — | Req 1, Req 4 |
| UC-02 | Obtener el triaje con IA | Operador | ✅ | Req 2 |
| UC-03 | Avanzar las subtareas | Operador | — | Req 3, Req 4 |
| UC-04 | Resolver un caso | Operador | — | Req 3, Req 7 |
| UC-05 | Cambiar de caso | Operador | — | Req 4, Req 5 |
| UC-06 | Revisar la jornada | Operador | — | Req 5 a Req 8 |
| UC-07 | Pedir sugerencias a la IA | Operador | ✅ | Req 9, Req 12 |
| UC-08 | Atender casos estancados | Operador, Reloj | — | Req 7 |
| UC-09 | Aprender a usar la app | Operador | — | Mejora de UX |
| UC-10 | Consultar el rastro de un caso | Operador | — | Mejora de UX |

---

## Fichas de casos de uso

### UC-01 · Registrar un caso

- **Actor:** operador. **Disparador:** llega un problema nuevo.
- **Flujo principal:**
  1. Pulsa **Nuevo caso** y escribe qué pasó, como se lo contaría a un compañero.
  2. FocusDesk crea el caso como **pendiente**, lo deja como caso activo y registra `case_created`, todo en una sola transacción.
  3. El caso aparece primero en la lista.
- **Alternativas y errores:**
  - Nota vacía o de más de 4000 caracteres → se rechaza con un mensaje claro (`400`).
  - Se corta la conexión y el operador reintenta la misma nota → la `Idempotency-Key` evita un caso duplicado.
- **Resultado:** el caso existe y cuenta para la analítica.

### UC-02 · Obtener el triaje con IA

- **Actores:** operador y Amazon Bedrock. **Precondición:** el caso no tiene triaje.
- **Flujo principal:**
  1. En el detalle del caso pulsa **Generar triaje IA**; el logo late mientras la IA trabaja.
  2. Bedrock propone **prioridad** (alta, media o baja), **subtareas** y un **borrador para el cliente**.
  3. FocusDesk valida la respuesta y la guarda dentro del caso.
- **Alternativas y errores:**
  - La IA devuelve algo inválido, vacío o truncado → `502 AI_ERROR`, no se guarda nada y se puede reintentar.
  - El caso ya tenía triaje, o dos pestañas lo piden a la vez → se reutiliza el primero, sin llamar de nuevo a Bedrock.
- **Resultado:** el caso tiene prioridad y pasos a seguir; el borrador se copia con un clic.

### UC-03 · Avanzar las subtareas

- **Actor:** operador. **Precondición:** el caso tiene subtareas.
- **Flujo principal:**
  1. Marca una subtarea como hecha.
  2. FocusDesk la guarda y registra `subtask_completed` en la misma transacción.
  3. El **filamento** de la tarjeta se enciende un tramo más ("2 de 3 tareas").
- **Alternativas:** marcar dos veces la misma subtarea no duplica el evento. Una subtarea hecha no se desmarca.
- **Resultado:** el avance queda registrado y alimenta el índice de enfoque.

### UC-04 · Resolver un caso

- **Actor:** operador.
- **Flujo principal:** pulsa **Marcar como resuelto**; la barra verde del logo se llena una vez y el caso pasa a la luz azul de "resueltos".
- **Resultado:** el caso suma en **Resueltos** y deja de poder quedar estancado.

### UC-05 · Cambiar de caso

- **Actor:** operador.
- **Flujo principal:**
  1. Abre otro caso de la lista.
  2. El backend compara con el caso activo y, **solo si cambió**, registra `context_switch` con la hora del servidor.
- **Alternativas:** abrir el mismo caso, recargar la página o usar dos pestañas no genera cambios falsos.
- **Resultado:** los saltos entre casos quedan medidos sin que el operador haga nada extra.

### UC-06 · Revisar la jornada

- **Actor:** operador.
- **Flujo principal:**
  1. Abre **Analítica**. La primera vez, una guía explica cada indicador.
  2. Ve **Resueltos**, **Estancados**, **Dispersión**, **Índice de enfoque**, **Actividad por hora** y **Por prioridad**, cada uno con una frase en lenguaje llano y una señal (**Bien**, **Atento** o **Revisar**).
  3. Si lo necesita, pulsa **Acercar pantalla** para ver los números más grandes.
- **Resultado:** el operador entiende cómo va su jornada sin interpretar fórmulas.

### UC-07 · Pedir sugerencias a la IA

- **Actores:** operador y Amazon Bedrock.
- **Flujo principal:**
  1. Pulsa **Generar sugerencias**.
  2. FocusDesk envía a Bedrock **solo los números** de la jornada (nunca el texto de las notas).
  3. Aparecen **3 recomendaciones** como notas adhesivas, marcadas como sugerencias de IA.
- **Alternativas:** si la IA no devuelve exactamente 3 recomendaciones válidas → error claro y reintento.
- **Resultado:** ideas accionables, separadas de los datos.

### UC-08 · Atender casos estancados

- **Actores:** operador y reloj.
- **Flujo principal:**
  1. Un caso pendiente pasa 20 minutos sin avance: se marca **estancado** (luz naranja).
  2. En Analítica, el panel **Casos estancados** los lista con **Abrir caso**.
- **Resultado:** ningún caso queda olvidado.

### UC-09 · Aprender a usar la app

- **Actor:** operador nuevo.
- **Flujo principal:** en la primera visita, la luz de la lámpara ilumina cada parte de la pantalla y una nota adhesiva con una flecha la explica (5 pasos). Analítica tiene su propia guía. El botón **Guía** las vuelve a abrir.
- **Accesibilidad:** se maneja con teclado (←, →, Esc) y respeta "reducir movimiento".

### UC-10 · Consultar el rastro de un caso

- **Actor:** operador (o soporte técnico).
- **Flujo principal:** en el detalle, el chip con huella abre **Rastro del caso**: ID completo con botón para copiar, fechas de creación y última actividad, estado del triaje y avance.
- **Resultado:** el ID sirve para auditoría y para buscar en DynamoDB o en los logs, sin ocupar espacio en la tarjeta.

---

## Escenario de demostración

"La mañana de un operador de soporte", en unos 5 minutos:

| Paso | Acción | Qué se ve |
|---|---|---|
| 1 | Crear 4 casos: pasarela de pagos caída, cobro duplicado, factura con error 403, cambio de correo | UC-01 |
| 2 | Generar el triaje de cada uno | Prioridades alta, media y baja con sus pasos (UC-02) |
| 3 | Abrir los 4 casos seguidos | Sube la **dispersión** (UC-05, UC-06) |
| 4 | Completar todas las tareas de un caso y resolverlo | Sube el **enfoque** y aparecen **resueltos** (UC-03, UC-04) |
| 5 | Dejar un caso sin tocar más de 20 minutos | Aparece como **estancado** (UC-08) |
| 6 | En Analítica, **Generar sugerencias** | 3 consejos marcados como IA (UC-07) |
