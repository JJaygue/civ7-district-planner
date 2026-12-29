# Copilot Instructions — Civilization VII District Planner

Este repositorio contiene una aplicación estática monolítica (`index.html` + iconos en `assets/`) para planificar distritos, edificios individuales y maravillas en **Civilization VII** a lo largo de las tres Eras (*Antiquity*, *Exploration*, *Modern*). No utiliza frameworks, bundler ni backend.

Respeta estrictamente las reglas de dominio, el modelo de datos y las normas de limpieza descritas a continuación en cualquier modificación futura.

---

## 1. Arquitectura y separación de responsabilidades

- **Archivo principal**: toda la UI, CSS, catálogo (`CIVILIZATIONS`, `BUILDINGS`) y motor lógico residen en `index.html`.
- **Separación estricta entre las dos vistas**:
  1. **Mapa Hexagonal e Inspector**: operan sobre **edificios individuales** (máximo 2 por casilla ordinaria para formar un *Quarter*; máximo 1 en `(0,0)`, junto al Palacio/City Hall permanente) y maravillas construibles (`BUILT WONDER`). Mantienen el sistema táctico completo: resaltado de mejores casillas, puntuaciones y distancia (`D0`–`D3`) en el SVG, métricas en el inspector y ranking `TOP OPTIMAL TILES`.
  2. **Sección inferior (`DISTRICT CLUSTERS BY ADJACENCY`)**: mantiene la agrupación estratégica por clústeres y el filtro de demanda de adyacencias intactos, **sin** badge ni botón de `TOP SCORE`.
- **Símbolos y contratos vigentes**:
  - Constantes: `HEX_RADIUS`, `BUILD_RADIUS`, `BLOCKED_DISTRICT_TYPES`, `ALL_WONDER_TILES`, `STORAGE_KEY` y `WONDER_CLUSTER_ID` (solo compatibilidad de migración).
  - Flujo de datos: `normalizeSettlementRecord()`, `setTileData()`, `saveState()` y `loadState()`.
  - Colocación y táctica: `canPlaceBuildingOnHex()`, `resolveBuildingPlacementOnTile()`, `countNeighborFeatures()`, `evaluateHexForBuilding()`, `evaluateHexForWonder()`, `buildingAdjacencyYieldMap()`, `buildingTerrainYieldMap()`, `buildingTerrainPlacementBonus()` y `buildingAdjacencyDeltaForNeighbors()`.
  - Optimización: `calculateSettlementTacticalScore()`, `autoPlacePriority()`, `orderBuildingsForAutoPlace()`, `isAutoWonderCandidate()`, `autoPlaceWonders()`, `restoreSettlementTiles()` y `autoPlaceCurrentEra()`.
- **IDs activos principales**: `#districtPicker`, `#hexSvg`, `#autoPlaceBtn`, `#clearDistrictsBtn`, `#optimalTilesList`, `#inspDist`, `#inspAdj`, `#inspProx`, `#inspScore`, `#inspNeighbors`, `#specialistBox`, `#specMinusBtn`, `#specCountText`, `#specPlusBtn`, `#pairList`, `#adjacencySummary` y `#showAllDistricts`.
- **Clases CSS activas relevantes**: `.district-pick-btn`, `.hex-border.is-optimal`, `.hex-border.is-obsolete`, `.hex-border.is-ageless`, `.hex-border.is-selected`, `.hex-score-text`, `.hex-dist-text`, `.hex-era-badge`, `.hex-spec-badge`, `.optimal-list`, `.optimal-row`, `.specialist-btn`, `.adjacency-demand-item` y `.cluster-districts-badge`. `.cluster-map-badge` está retirado.
- Toda casilla donde el edificio seleccionado sea realmente colocable según `evaluateHexForBuilding()` muestra su badge de score, incluso con uno o dos edificios `obsolete` disponibles para overbuild y en `"0,0"` vacío o con un ocupante obsoleto. El badge y la distancia usan la franja inferior reservada del hexágono y quedan por encima de iconos y etiquetas.
- `assets/palace.png` usa el mismo tamaño visual de 36 × 36 que un icono de edificio estándar, tanto solo como junto al edificio adicional en `"0,0"`; ambos se ubican por encima de la franja de score.

---

## 2. Modelo de datos y persistencia

- **Clave de `localStorage`**: `civ7_district_planner_v2`.
- **Payload guardado**: `settlements`, `activeSettlementId`, `settlementCounter`, `era`, `mainCiv`, `synCiv` y `strategy` (contexto estratégico normalizado).
- **Registro de edificios**: cada elemento de `tile.buildings` se normaliza al formato:
  ```json
  { "name": "Library", "age": "Antiquity", "isAgeless": false, "singleSlot": false }
  ```
- `type` usa `center`, `empty`, `mountain`, `wonder`, `coast`, `lake`, `river`, `minor_river`, `rough` o `vegetation`; `center` corresponde al Palacio. `buildings` admite como máximo 2 registros en casillas ordinarias y 1 en `(0,0)`. `resourceType` distingue `null`, `generic` y `fish` manteniendo `hasResource` booleano; `isDesert` marca opcionalmente el overlay de desierto sin cambiar el terreno base.
- **Forma escrita por `setTileData()`**: `{ type, hasResource, resourceType, isDesert, buildings, placedAge, isAgeless, isWonder, specialists }`. Para casillas ordinarias, `resourceType` es `null`, `generic` o `fish`, `isDesert` es booleano, `placedAge` es `null`, e `isAgeless` e `isWonder` son `false`; para maravillas, `buildings` está vacío, `placedAge` registra la Era y `isAgeless` e `isWonder` son `true`, con `specialists: 0`.
- **Forma normalizada al cargar**: en casillas ordinarias `normalizeSettlementRecord()` elimina los metadatos de nivel superior `placedAge` e `isAgeless`; conserva `type`, `hasResource`, `resourceType`, `isDesert`, `buildings`, `isWonder: false` y `specialists`. En maravillas construidas conserva `placedAge` e `isAgeless: true`. La normalización limpia campos legacy conocidos, pero no elimina cualquier otra propiedad desconocida de un registro antiguo. Las casillas ordinarias vacías sin recurso se eliminan del mapa salvo que conserven `isDesert: true`.
  ```json
  {
    "type": "vegetation",
    "hasResource": false,
    "resourceType": null,
    "isDesert": false,
    "buildings": [{ "name": "Library", "age": "Antiquity", "isAgeless": false, "singleSlot": false }],
    "placedAge": null,
    "isAgeless": false,
    "isWonder": false,
    "specialists": 0
  }
  ```
  Tras normalizar una casilla ordinaria al cargar, se eliminan `placedAge` e `isAgeless` del nivel superior; una maravilla conserva `type`, `hasResource: false`, `resourceType: null`, `isDesert`, `buildings: []`, `placedAge`, `isAgeless: true`, `isWonder: true` y `specialists: 0`.
- **Reglas del modelo**:
  - La clave `"0,0"` nunca se elimina y siempre normaliza/escribe `{ type: "center", hasResource: false, buildings: [0..1], placedAge: null, isAgeless: false, isWonder: false, specialists }`.
  - Cada edificio individual en `tile.buildings` registra su Era de colocación en `age`. Los flujos de colocación manual y `AUTO-PLACE` usan `activeEra()`; `setTileData()` aplica esa Era a registros nuevos sin `age` y preserva la Era explícita de los existentes al moverlos o guardarlos.
  - Cada maravilla construida (`isWonder: true`) debe registrar `placedAge`; las que genera `AUTO-PLACE` además guardan `autoPlaced: true`.
  - **No utilices `clusterId` ni `slotId` en el flujo activo** de edificios individuales, maravillas automáticas, `AUTO-PLACE` o `CLEAR DISTRICTS`. La compatibilidad antigua se limita a `WONDER_CLUSTER_ID`, `legacyClusterBuildingNames()` y la migración/limpieza realizada por `normalizeSettlementRecord()`; las tarjetas de la sección inferior mantienen su propio `card.dataset.clusterId`.
  - Al limpiar una casilla que quede con `type === "empty"`, `!hasResource`, `!isWonder`, `!isDesert` y `buildings.length === 0`, elimina su clave de `settlement.tiles`.

---

## 3. Reglas del mapa hexagonal y Civilization VII

### Anillos y casillas bloqueadas
- **Palacio/City Hall**: fijo en `(0, 0)` (`type: "center"`). El Palacio ocupa permanentemente uno de los dos huecos urbanos; admite 1 edificio individual adicional, nunca una maravilla construible. Cada Quarter activo/ageless vecino en D1 aporta al Palacio `+1 Science` y `+1 Culture`; obsoletos no forman Quarter.
- **Centro `(0,0)`**: terreno urbano plano estándar (sin rasgos de agua, río, lago, `rough`, vegetación ni recurso). Prohíbe `BUILT WONDER`, `singleSlot` (`Aerodrome`, `Launch Pad`, `Rail Station`) y edificios que requieran coast, river, minor river, lake o adyacencia a coast. Si está vacío admite un edificio; si tiene un edificio `obsolete`, permite sobreconstruirlo; si tiene uno `current` o `ageless`, rechaza otro. Nunca supera un edificio en `tile.buildings`. Los pinceles de terreno/recurso no pueden modificarlo.
- **Anillos 1–3 (`BUILD_RADIUS = 3`)**: zona construible ordinaria para edificios y maravillas; `(0,0)` es la única excepción dentro del anillo con capacidad urbana especial.
- **Anillo 4 (`HEX_RADIUS = 4`)**: solo aporta adyacencias al Anillo 3; no es construible.
- **Terrenos bloqueados**: `center` salvo la capacidad especial del Palacio descrita arriba, `mountain`, `wonder` (Maravilla Natural) y cualquier casilla con `hasResource: true`.
- **Lagos** (`type: "lake"`): solo admiten edificios cuyo campo declarativo `placement.req` incluya Lake; actualmente Fishing Quay y Harbor. Los edificios de tierra, los costeros estrictos y los de río no se colocan en lagos. Los lagos nunca cuentan como adyacencia `coast`.
- **Reglas declarativas de edificio**: `placement: { req, singleSlot }`, `adjRules`, `selfTerrainRules` y `bridgeEligible` derivados del catálogo son la fuente común para UI, inspector, colocación y `AUTO-PLACE`; `bridgeEligible` es verdadero solo para `Warehouse` con `placement.req === "any"`.
- Los dos edificios `Unique` de una civilización y Era comparten `uniquePairId`/`partnerName`; si ambos se colocan mediante `AUTO-PLACE`, forman una pareja indivisible en el mismo Quarter.
- **Conectividad urbana desde `"0,0"`**: el centro, cualquier casilla con al menos un edificio (actual, `ageless` u obsoleto) y cualquier maravilla construida son conectores. La red conectada se calcula por vecinos hexagonales desde el centro; una casilla con edificio o maravilla fuera de esa red queda desconectada. La colocación manual nunca se bloquea por conectividad, pero el inspector debe advertir discretamente cuando la casilla seleccionada esté aislada.

### Resolver común de ocupación y *overbuilding*
Toda comprobación de colocación (clic manual en `applyBrushToHex`, evaluación táctica en `evaluateHexForBuilding` y optimización en `autoPlaceCurrentEra`) **debe pasar por el mismo resolver común de ocupación y overbuilding**. Nunca dupliques lógica de validación en ramas paralelas.

Reglas obligatorias del resolver:
- **Unicidad**: un mismo edificio concreto solo puede existir una vez por asentamiento.
- **Maravillas construibles (`isWonder: true`)**: ocupan la casilla completa, no se emparejan con edificios y nunca pueden sobreconstruirse.
- **Estado por edificio según Era activa**:
  - `ageless`: únicamente almacenes (`Warehouse`), `Rail Station` y edificios `Unique`. Nunca pueden sobreconstruirse.
  - `current`: colocados en la Era activa. No se sobreconstruyen.
  - `obsolete`: edificios no `ageless` de una Era anterior. Pueden sobreconstruirse individualmente.
- **Casilla con 0 edificios**: válida (`empty`) si cumple las restricciones de terreno del edificio.
- **Casilla con 1 edificio**:
  - Si es `obsolete`: válido como **overbuild** (reemplaza al obsoleto, incluso si el saliente o el entrante es `singleSlot`).
  - Si es `current` o `ageless`: válido como **pair** solo si **ni** el existente **ni** el entrante son `singleSlot` (`Aerodrome`, `Launch Pad`, `Rail Station`).
- **Casilla con 2 edificios**:
  - Solo permite **overbuild** si al menos uno está `obsolete` y **ni** el edificio que permanece **ni** el entrante son `singleSlot`.
  - Prohibido generar *Quarters* ilegales donde un `singleSlot` comparta casilla con otro edificio.
- **Centro `(0,0)`**: el resolver común aplica capacidad 1; sobreconstruye únicamente el ocupante `obsolete`, nunca forma un *pair* con el Palacio/City Hall y rechaza cualquier segundo edificio sobre uno `current`/`ageless`.

### Maravillas construibles (`BUILT WONDER`)
- **Sin límite de cantidad**: existe un único botón `BUILT WONDER` en `#districtPicker` para colocar tantas maravillas como se desee en los anillos 1–3 (clicar sobre una maravilla existente la retira).
- **Bloqueo estricto en ríos navegables**: las maravillas construibles **no pueden colocarse sobre `river`** (río navegable), ni manualmente ni en `normalizeSettlementRecord()`. Si una migración detecta una maravilla sobre `river`, debe limpiarse conservando el terreno `river`.
- Las maravillas construibles tampoco pueden colocarse sobre `lake`; la normalización conserva el lago al limpiar una maravilla legacy inválida.
- Las maravillas automáticas de `AUTO-PLACE` son reales: se escriben en `settlement.tiles` con `isWonder: true`, `placedAge: activeEra()`, `autoPlaced: true` y `buildings: []`. Nunca se colocan en `"0,0"`, `mountain`, `wonder` (maravilla natural), recursos, `coast`, `lake`, `river`, ni sobre edificios o maravillas existentes.

### Especialistas y conteo de vecinos
- **Especialistas (`0`–`4`)**: en `setTileData()`, consérvalos siempre que `!isWonder` y quede al menos un edificio `current` o `ageless` en `tile.buildings` (incluyendo cuando se hace *overbuild* de un edificio `obsolete` por uno de la Era actual). Si no queda ninguno activo/ageless, resetea `specialists` a `0`.
- **`countNeighborFeatures()`**: filtra primero los edificios vecinos quedándote solo con `current` y `ageless`. Incrementa `district` solo si hay al menos 1 edificio activo/ageless y `quarter` si hay **2 edificios activos/ageless o 1 edificio `singleSlot` activo/ageless**. Los edificios `obsolete` nunca cuentan como distrito, Quarter ni rol vecino.
- Un edificio `current` o `ageless` en `(0,0)` aporta `district`, sus roles y un `quarter` activo a las casillas vecinas D1; un centro vacío u ocupado solo por un edificio `obsolete` no aporta esos conteos. El edificio central conserva especialistas bajo las mismas reglas de actividad. El bono del Palacio por completar un Quarter solo se aplica a distancia `dist === 1`, nunca al propio centro (`dist === 0`).
- Para adyacencias de `Coast`, cuenta únicamente `coast` oceánico; `lake` puede satisfacer requisitos de colocación que lo declaren, pero nunca cuenta como Coast, `river` o `minor_river`. Los recursos `fish` se cuentan por separado de recursos genéricos, y `desert` es un overlay independiente del terreno base.
- **Excepciones intencionales del catálogo**:
  - Los bonos `on`/`en` de edificios `Warehouse`, `City Park` y `Altar` son pasivos globales o dependientes de Panteón; no deben convertirse en adyacencias de casilla.
  - `Altar` es un edificio de Antiquity no ageless: pasa a `obsolete` en Exploration y Modern, aunque sus beneficios de Panteón siguen siendo globales/dependientes del Panteón.
  - Solo las 26 civilizaciones con *Unique Quarter* urbano tienen dos edificios `Unique` en `BUILDINGS`; las demás usan Mejoras Únicas rurales.
  - `River` cuenta `minor_river` y `river`; `Navigable River` cuenta solo `river`.
  - `on Quarters` de Arena, Blacksmith, Bank, Pavilion, University, Laboratory, Stock Exchange y Tenement es un bono global del asentamiento, visible como pasivo pero excluido de `buildingAdjacencyYieldMap()`.

---

## 4. Comportamiento de `CLEAR DISTRICTS`

Al pulsar `#clearDistrictsBtn`:
- Elimina **únicamente** los edificios cuyo `age === activeEra()` y las maravillas automáticas (`isWonder && autoPlaced && placedAge === activeEra()`).
- Conserva intactos los edificios (sean `ageless` u `obsolete`), todas las maravillas manuales y las maravillas automáticas de otras Eras, así como el terreno base, recursos y overlay `isDesert` de cada casilla.
- Si una casilla comparte un edificio de una Era anterior y uno de la Era actual, elimina solo el de la Era actual.
- Inspecciona también `(0,0)`: elimina allí el edificio solo si `record.age === activeEra()`, conserva edificios de otras Eras y mantiene siempre su clave, `type: "center"` y metadatos de centro.
- Limpia `specialists` si la casilla se queda sin edificios activos/ageless, guarda el estado y refresca mapa, selector e inspector.

---

## 5. Reglas de `AUTO-PLACE` y puntuación unificada

- **Alineación Inspector ↔ `AUTO-PLACE`**: ambos deben compartir la misma valoración base (adyacencia propia + bonos condicionales de terreno propio, incluyendo ponderación moderada de `rough` para `Goben` y `Lecture Hall`, impacto delta sobre vecinos activos que escalan por Quarters/roles, bono por completar un *Quarter* en `D1` junto al Palacio —no por el primer edificio— y bono de *Unique Quarter* al juntar la pareja `Unique` de la misma civilización).
- **Prioridad por escasez de terreno**: colocar antes edificios con terreno escaso (`coast`, adyacencia a costa, `minor_river`/`river`, `coast`/`lake`/`river`, `flat`), colocando primero los costeros estrictos y después Fishing Quay/Harbor para que puedan aprovechar lagos; luego parejas `Unique` consecutivas y por último edificios genéricos de tierra.
- **Ordenación MRV y afinidad**: agrupa las parejas `Unique` como unidades atómicas y evalúalas juntas en casillas válidas para ambos edificios. Ordena las restricciones duras por número de destinos legales y conserva hexágonos de alto potencial natural para unidades que rindan allí.
- **Conectividad urbana estricta**: `AUTO-PLACE` mantiene todos los conectores urbanos y maravillas conectados por BFS a `(0,0)` durante cada colocación, maravilla, reubicación e intercambio; nunca usa un fallback desconectado. Si el mapa ya tiene conectores aislados, no modifica el estado.
- **Coste de oportunidad**: la pasada inicial no debe decidir solo por la puntuación individual ni priorizar ciegamente edificios restringidos a río/costa. Compara los edificios pendientes: penaliza ocupar con una opción de menor techo una casilla de gran valor para otros edificios si el colocador actual dispone de una alternativa legal, teniendo en cuenta los huecos que aún admite la casilla.
- **Refinamiento local**: prueba relocations (1-opt) e intercambios (2-opt) deterministas, acotados, y solo acepta mejoras estrictas del objetivo global. Mantiene conectividad BFS y parejas `Unique`; no mueve edificios `ageless` ni edificios de otras Eras.
- **Almacenes como puentes**: deriva la elegibilidad desde `bridgeEligible` (`Warehouse` y `placement.req === "any"`), sin listas por nombre; almacenes marinos como Harbor y Fishing Quay no son puentes terrestres. Antes de edificios de alta adyacencia en D2/D3, los elegibles pueden priorizarse en D1 si abren una ruta válida. No se debe ocupar `"0,0"` con un almacén mientras haya puentes D1 pendientes.
- **Maravillas reales**:
  - Antes de ubicar edificios, `AUTO-PLACE` coloca en el mapa hasta el objetivo razonable de la Era (máximo 3) cuando hay edificios disponibles que reciben adyacencia `per Wonder`. Prioriza casillas con más vecinos urbanizables libres y edificios activos que se beneficien; las maravillas ya existentes cuentan para el objetivo y para `countNeighborFeatures()` desde el primer paso.
  - La prioridad principal de una maravilla automática es maximizar el +1 total que aporta a edificios vecinos de la Era activa, ponderando más las cláusulas `per Wonder` y casillas donde puedan convivir dos edificios, especialmente parejas `Unique` y pares de alta adyacencia. Evalúa la ganancia neta real menos el potencial natural desperdiciado, y descarta ubicaciones que rompan la conectividad o una ruta pendiente.
  - Las maravillas automáticas permanecen en el mapa durante la colocación de edificios y todos los pases de refinamiento, de modo que el evaluador, el score global, el mapa y el inspector reflejan la adyacencia real. No se crean maravillas virtuales.
  - **Idempotencia estricta**: ejecutar `AUTO-PLACE` dos veces seguidas en la misma Era no añade maravillas duplicadas ni cambia la disposición. Las maravillas automáticas existentes de la Era activa se reutilizan y las maravillas manuales o de Eras anteriores se conservan.
- `AUTO-PLACE` considera `(0,0)` para edificios elegibles, pero nunca coloca allí edificios `Unique` (ni en la pasada inicial ni durante refinamiento); las parejas *Unique Quarter* se colocan juntas fuera del centro. El centro cuenta como Quarter activo en el score de adyacencias. El rendimiento real del Palacio por Quarters vecinos activos en D1 forma parte de `calculateSettlementTacticalScore()` y no debe duplicarse con un bono heurístico.
- El diálogo `STRATEGY` conserva un estado neutro compatible con el comportamiento base y alimenta una única `buildStrategyContext()` usada por cálculo de rendimientos, puntuación, inspector y `AUTO-PLACE`. Sus ponderaciones y reglas activas de líder, civilización, enfoque, especialistas, políticas/tradiciones y maravillas deben combinarse en el evaluador compartido, no replicarse como ajustes aislados en el motor.
- Si quedan edificios pendientes y la pasada inicial no logra colocar ninguno, `autoPlaceCurrentEra()` muestra los edificios con el terreno requerido y retorna antes del refinamiento y del guardado; las casillas de `settlement.tiles` permanecen intactas y repetir con el mismo estado vuelve a ser un no-op.
- **Puntuación del refinamiento**: `calculateSettlementTacticalScore()` suma por *Quarter* activo el bono `+4.5` y `+8` por el *Unique Quarter* completo de la misma civilización. El rendimiento real del Palacio se puntúa desde sus rendimientos de Science/Culture; no añadir otro bono D1 duplicado. El *overbuild* es solo una preferencia del evaluador individual y no se conserva como bono en el score global.

---

## 6. Elementos retirados (NO reintroducir)

Salvo petición explícita del usuario, **no reintroduzcas** ninguno de los siguientes elementos ya eliminados:
- Botón `RESET MAP` (`#resetSettlementBtn`).
- Botón y cajón de importación/exportación `JSON` (`#toggleJsonBtn`, `#jsonDrawer`).
- Tarjeta `SETTLEMENT YIELD SUMMARY` (`#yieldSummaryGrid`, `#yieldBreakdownNote`).
- Badge/botón `TOP SCORE` (`.cluster-map-badge`) en la sección inferior de clústeres.
- Contadores o límites numéricos de maravillas (`WONDERS -/+`).

---

## 7. Normas de limpieza y prevención de código muerto

- **Cero código muerto**: al refactorizar o retirar una función, elimina completamente las funciones antiguas, helpers sin llamadores, variables globales/locales sin uso y selectores CSS huérfanos. No añadas funciones legacy ni bloques comentados "por si acaso" (Git ya guarda el historial). `legacyClusterBuildingNames()` es una excepción existente y necesaria para migrar asentamientos antiguos; no eliminarla mientras se mantenga esa compatibilidad.
- **Seguridad con el DOM**: al eliminar cualquier elemento HTML, verifica y limpia todas sus referencias en `getElementById`, `querySelector`, listeners y hojas de estilo.
- **No tocar lo que no se ha pedido**: evita reescribir CSS global o el catálogo `BUILDINGS` si la tarea no lo requiere.

---

## 8. Verificación obligatoria antes de entregar cambios

Antes de dar por terminada cualquier edición en `index.html`, ejecuta y verifica:

1. **Sintaxis del script inline**: extrae el contenido de `<script>...</script>` y valídalo con `node --check`.
2. **Formato y diff limpio**: ejecuta `git diff --check` y revisa que no quedan referencias rotas a IDs o funciones eliminadas.
3. **Simulación en seco con Node** (si modificas colocación, adyacencias, *overbuilding*, `CLEAR DISTRICTS` o `AUTO-PLACE`), comprobando como mínimo:
   - Emparejamiento y *Unique Quarter* en *Antiquity*.
   - Transición *Antiquity → Exploration*: *overbuild* de obsoleto conservando especialistas, respeto a `ageless` y maravillas reales, bloqueo de parejas `singleSlot` y exclusión de obsoletos en `countNeighborFeatures`.
   - Bloqueo de `BUILT WONDER` en `river`, colocación real válida de maravillas automáticas, adyacencia `per Wonder`, idempotencia y limpieza selectiva de `autoPlaced` en `CLEAR DISTRICTS`.
   - `CLEAR DISTRICTS` selectivo solo para la Era activa.
   - Idempotencia de `AUTO-PLACE`.
   - Centro `(0,0)`: colocación de un edificio de tierra y rechazo del segundo, maravillas/`singleSlot`/edificios de agua rechazados, sobreconstrucción de un obsoleto conservando especialistas, conteo de Quarter vecino activo, limpieza selectiva sin eliminar la clave y exclusión de edificios `Unique` en AUTO-PLACE.