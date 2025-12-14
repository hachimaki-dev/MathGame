# 🎮 Mecánicas de Enemigos - Math RPG Dungeon

## 📐 Especificaciones Técnicas

### Sprites
- **Tamaño**: 16x16 píxeles
- **Frames de Movimiento**: 5 frames (idle/walk cycle)
- **Frames de Ataque**: 2 frames (windup + strike)
- **Total**: 7 frames por enemigo

### Estados del Enemigo
```
IDLE → CHASING → COMBAT → ATTACKING → (repeat or DEAD)
```

---

## 🚶 Sistema de Movimiento

### Opción A: **Movimiento por Turnos** (Recomendado - Estilo Roguelike)
- Los enemigos se mueven **1 casilla por cada respuesta incorrecta** del jugador
- Crean presión psicológica sin ser injustos
- Permite planificación estratégica

### Opción B: **Movimiento en Tiempo Real** (Más acción)
- Los enemigos se mueven cada X segundos
- Más estresante, menos estratégico
- Timer visible sobre el enemigo

### Opción C: **Movimiento Híbrido** (Balanced)
- Enemigos "duermen" hasta que el jugador se acerca
- Una vez despiertos, se mueven por turnos
- Permite evitar encuentros si el jugador es cuidadoso

### Implementación Recomendada: **Opción A + C**
1. Enemigos comienzan dormidos (IDLE)
2. Se activan si el jugador entra en radio de 5 tiles
3. Avanzan 1 tile por cada error del jugador
4. Estado visual cambia (color, animación)

---

## ⚔️ Sistema de Combate

### Mecánica Central: **Ecuaciones en la Cabeza**
Cada enemigo tiene una "pila" de números que flotan sobre él.
Para derrotarlo, el jugador debe resolver ecuaciones cuyo resultado sea uno de esos números.

### Flujo de Combate:
1. **Proximidad**: Jugador adyacente a enemigo = Combat Mode
2. **Selección**: Jugador elige ecuación de su HUD
3. **Resolución**: Si el resultado == número en la pila del enemigo → DAÑO
4. **Eliminación**: Cuando la pila está vacía → Enemigo derrotado

### Variantes de Dificultad:
| Nivel | Números en Pila | Rango de Números | Operaciones |
|-------|-----------------|------------------|-------------|
| 1     | 2-3             | 1-9              | +, -        |
| 2     | 3-4             | 1-15             | +, -, ×     |
| 3     | 4-5             | -9 a 15          | +, -, ×, ÷  |
| 4+    | 5-7             | -15 a 20         | Todas       |

---

## 💀 Tipos de Enemigos (Variantes)

### 1. **SLIME (Básico)** 🟢
- **Color**: Verde/Azul translúcido
- **Números**: 2-3 en pila
- **Movimiento**: Lento (cada 2 errores)
- **Especial**: Ninguno
- **Drops**: Puntos básicos

### 2. **IMP (Rápido)** 🔴
- **Color**: Rojo brillante
- **Números**: 2 en pila (bajos)
- **Movimiento**: Rápido (cada error)
- **Especial**: Salta 2 casillas si el jugador huye
- **Drops**: Multiplicador de combo

### 3. **GOLEM (Tanque)** ⚫
- **Color**: Gris/Marrón rocoso
- **Números**: 5-7 en pila
- **Movimiento**: Muy lento (cada 3 errores)
- **Especial**: Números más altos (10-20)
- **Drops**: Puntos x3

### 4. **PHANTOM (Elusivo)** 👻
- **Color**: Blanco transparente
- **Números**: 3 en pila (negativos incluidos)
- **Movimiento**: Aleatorio (se teletransporta)
- **Especial**: Desaparece 2 turnos, reaparece en otro lugar
- **Drops**: Habilidad especial

### 5. **MIMIC (Trampa)** 📦
- **Color**: Marrón/Dorado (parece cofre)
- **Números**: 4 en pila, todos iguales
- **Movimiento**: Estático hasta ser atacado
- **Especial**: Si lo atacas mal, se duplica
- **Drops**: Loot premium

### 6. **BOSS: CALCULATOR** 🖩
- **Color**: Metálico/Neón
- **Números**: Regenera 1 número por turno
- **Movimiento**: Sigue al jugador constantemente
- **Especial**: Cambia operadores de las ecuaciones del jugador
- **Drops**: Desbloqueo de nuevo nivel

---

## 🎯 Sistema de Daño y Victoria

### El Jugador Gana Si:
- Vacía la pila de números del enemigo
- Bonus por velocidad (combo alto = más puntos)

### El Jugador Pierde Si:
- Enemigo alcanza al jugador Y tiene ataque disponible
- Cada "hit" reduce la vida del jugador
- 3 hits = Game Over (o pérdida de nivel/progreso)

### Mecánica Anti-Frustración:
- Si el jugador está rodeado, puede usar "Teleport de emergencia"
- Cuesta combo acumulado
- Límite: 1 por encuentro

---

## 🎨 Animaciones por Estado

| Estado    | Frames | Descripción |
|-----------|--------|-------------|
| IDLE      | 1-2    | Respiración sutil, pequeño bounce |
| WALK      | 3-5    | Movimiento de pies/cuerpo |
| CHASE     | 3-5    | Mismo que walk, pero más rápido |
| ATTACK    | 6-7    | Windup (anticipación) + Strike |
| HURT      | -      | Flash blanco + knockback visual |
| DEATH     | -      | Shrink + partículas |

---

## 📊 Spawn y Distribución

### Por Zona:
- **Zona 1 (Tutorial)**: Solo Slimes
- **Zona 2 (Caverna)**: Slimes + Imps
- **Zona 3 (Ruinas)**: Imps + Golems
- **Zona 4 (Castillo)**: Todos los tipos
- **Zona 5 (Boss)**: Calculator + minions

### Reglas de Spawn:
1. Nunca spawnear adyacente al jugador
2. Máximo 5 enemigos activos
3. Aumentar densidad con el progreso
4. Siempre dejar 1 ruta de escape

---

## 🔧 Próximos Pasos de Implementación

1. [x] Actualizar EnemyComponent con nueva estructura de frames
2. [x] Crear EnemyVariants.js con definiciones de tipos
3. [x] Implementar AI mejorada en EnemySystem (movimiento interpolado)
4. [x] Agregar estados visuales en EnemyRenderer (squash/stretch, indicadores)
5. [ ] Sistema de spawn por zonas en DungeonManager
6. [ ] Balancear números y dificultad
7. [x] Fix de escala visual (pixelSize: 4 → 2)
8. [x] Fix de anclaje (feet-grounded)
9. [x] Indicador de movimientos restantes

---

*Documento creado: 2025-12-14*
*Versión: 1.1 - Actualizado con fixes de Sprint 1*
