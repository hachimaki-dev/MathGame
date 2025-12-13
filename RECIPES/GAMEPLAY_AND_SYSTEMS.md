# Documentación de Gameplay y Sistemas

Este documento detalla el funcionamiento actual de los sistemas de juego, niveles y ecuaciones implementados en el proyecto.

## 1. Sistema de Mazmorras (Dungeon System)

El juego utiliza un generador procedural para crear el entorno de juego tipo "Dungeon Crawler".

### Generación (`DungeonGenerator.js`)
- **Algoritmo**: Generación basada en habitaciones rectangulares conectadas por pasillos.
- **Estructura**:
  - `0`: Pared.
  - `1`: Suelo (Tiles transitables).
- **Habitaciones**:
  - Se intenta colocar habitaciones de tamaño aleatorio (`minRoomSize` a `maxRoomSize`) sin solapamiento.
  - Se conectan secuencialmente con pasillos en forma de L.
- **Obstáculos**: Opcionalmente se pueden añadir obstáculos (paredes internas) con una densidad configurable.
- **Punto de Inicio**: El jugador comienza en el centro de la primera habitación generada.

### Gestión (`DungeonManager.js`)
- **Bloques Numéricos**: Cada tile de suelo (`1`) contiene un componente `NumberBlock` con un valor numérico.
- **Rango de Números**:
  - Inicialmente 0-9.
  - Se regeneran dinámicamente según la dificultad (`regenerateTileNumbers`).
- **Navegación**:
  - El sistema permite buscar el bloque más cercano con un número específico (`findClosestBlockWithNumber`), fundamental para validar que los resultados de las ecuaciones sean alcanzables.
  - Utiliza coordenadas isométricas (`IsoPositionComponent`).

## 2. Sistema de Ecuaciones (MathComponent)

El núcleo del gameplay combina la resolución de ecuaciones con el movimiento.

### Mecánica Básica
- **Slots**: Hay 3 slots de ecuaciones activas simultáneamente.
- **Flujo**:
  1. El jugador selecciona una ecuación haciendo clic en ella.
  2. El jugador selecciona un número en el dial circular o se mueve a un tile.
  3. Si el número coincide con el resultado, el jugador se teletransporta (o valida la acción).

### Generación de Ecuaciones
- **Lógica**: `a [op] b = result`
- **Restricciones**:
  - Se intenta generar ecuaciones cuyo resultado exista en un tile cercano accesible (si `availableNumbersProvider` está configurado).
  - Si el resultado objetivo es negativo, se ajustan los operandos y operadores para permitirlo (si la dificultad lo permite).
- **Operadores**: Suma (`+`), Resta (`-`), Multiplicación (`×`).

### Validación (`MathComponent.js`)
- **Correcto**:
  - Aumenta el contador de aciertos.
  - Incrementa el Combo.
  - Regenera inmediatamente la ecuación resuelta.
  - Otorga puntuación basada en tiempo restante y multiplicador.
- **Incorrecto**:
  - Rompe el Combo (vuelve a 0).
  - Aumenta el contador de fallos.

## 3. Sistema de Dificultad (DifficultyManager)

La dificultad es progresiva y dinámica, basada en el desempeño del jugador (combos).

### Niveles y Configuración
Existen 5 niveles de dificultad predefinidos:

| Nivel | Nombre | Operandos | Resultado | Operadores | Notas |
|-------|--------|-----------|-----------|------------|-------|
| 1 | **Básico** | 0-9 | 0-9 | `+`, `-` | Simple, sin resultados negativos. |
| 2 | **Intermedio** | 0-15 | 0-9 | `+`, `-` | Operandos un poco más grandes. |
| 3 | **Negativos** | 0-15 | -9 a 9 | `+`, `-` | **Introduce resultados negativos.** |
| 4 | **Avanzado** | 10-99 | -9 a 9 | `+`, `-` | Operandos de dos dígitos. |
| 5 | **Maestro** | 1-12 | -9 a 9 | `+`, `-`, `×` | **Introduce multiplicación.** |

### Progresión
- **Subida de Nivel**: Cada **5 combos** acumulados, el nivel de dificultad aumenta en 1.
- **Tope**: El nivel máximo es 5.
- **Eventos**: El cambio de nivel emite el evento `difficulty:changed`, que puede desencadenar la regeneración de los números en el mapa para adaptarse a las nuevas necesidades (ej. rangos negativos).

## 4. Sistema de Puntuación y Combos

- **Combo**: Se acumula al resolver ecuaciones correctamente de forma consecutiva.
- **Multiplicador**:
  - Combo 0-4: **x1**
  - Combo 5-9: **x2**
  - Combo 10+: **x3**
- **Timer de Combo**: El jugador tiene ~5 segundos para mantener el combo vivo entre ecuaciones.
- **Puntos**: `(Tiempo Restante * 10) * Multiplicador`.

## Resumen Técnico
- **Entidades**: El mapa se gestiona mediante un sistema ECS, donde cada tile es una entidad con posición y valor.
- **Eventos**: `EventBus` coordina la comunicación entre componentes (ej. `math:correct` notifica al `DifficultyManager`).
- **Persistencia**: La configuración de dificultad definen los límites de la generación procedural, asegurando que el juego escale en complejidad matemática sin romper la jugabilidad (siempre intentando que los resultados sean validos en el mapa).
