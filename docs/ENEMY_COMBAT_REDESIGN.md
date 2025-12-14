# 🎮 Rediseño de Enemigos y Combate - Math RPG Dungeon
## Análisis y Plan de Iteración v1.0

---

## 📊 DIAGNÓSTICO ACTUAL

### Imagen de Referencia Analizada
Los enemigos (Slimes verdes) se ven **completamente desproporcionados**:
- El sprite de 16x16 escalado a `pixelSize: 4` genera sprites de **64x64 píxeles**
- Los tiles isométricos son de **32x16 píxeles** (TILE_WIDTH/HEIGHT)
- **Resultado**: Los enemigos ocupan visualmente 4 tiles de ancho y 4 de alto
- Los enemigos aparecen "flotando" más que "parados" sobre el grid

### Problemas Identificados

#### 🔴 CRÍTICO: Escala Visual Rota
```javascript
// EnemyRenderer.js línea 22
this.pixelSize = 4; // 16 * 4 = 64px sprite

// IsoRenderer.js línea 17-18
TILE_WIDTH: 32,
TILE_HEIGHT: 16,
```
**Proporción actual**: Enemigo = 2x el ancho del tile, 4x el alto
**Proporción esperada**: Enemigo ≈ 1x ancho del tile, 2x alto (para presencia vertical)

#### 🔴 CRÍTICO: Anclaje Vertical Incorrecto
```javascript
// EnemyRenderer.js línea 103-106
const drawX = screenX - scaledWidth / 2;
const baseScreenY = screenY + (ISO_CONFIG.TILE_HEIGHT / 2);
const drawY = baseScreenY - scaledHeight;
```
El sprite se ancla desde arriba, causando que flote visualmente.

#### 🟡 ALTO: Movimiento Sin Feedback Visual
```javascript
// EnemySystem.js línea 61-62
enemyPos.gridX = nextX;
enemyPos.gridY = nextY;
```
El movimiento es **instantáneo**, sin interpolación ni animación. No hay "peso" ni anticipación.

#### 🟡 ALTO: Estados Sin Impacto Visual
Los estados `IDLE`, `CHASING`, `COMBAT`, `ATTACKING` existen en `EnemyComponent` pero:
- No hay transiciones de animación entre estados
- El sprite no cambia significativamente
- No hay indicadores visuales claros fuera del "!" de persecución

#### 🟡 MEDIO: Persecución Sin Tensión
- El enemigo solo se mueve **cuando el jugador se equivoca**
- No hay indicador de "cuántos errores faltan" para que se mueva
- No hay feedback visual de "el enemigo va a moverse AHORA"

---

## 🎯 FILOSOFÍA DE DISEÑO

### Inspiraciones Clave

#### **Into the Breach** - Telegrafía Total
- Cada enemigo muestra EXACTAMENTE qué hará el siguiente turno
- El jugador nunca pierde por sorpresa, solo por error propio
- **Aplicar**: Mostrar intención de movimiento del enemigo ANTES de que ejecute

#### **Crypt of the NecroDancer** - Ritmo y Consecuencia
- Cada acción tiene peso y timing
- Los enemigos se mueven en patrones predecibles pero peligrosos
- **Aplicar**: Hacer que cada error del jugador tenga consecuencia inmediata y visible

#### **Slay the Spire** - Información Clara
- Los números de daño/intención son siempre visibles
- El jugador puede planificar con información perfecta
- **Aplicar**: La pila de números debe ser clara, ordenada, siempre visible

#### **Dungeon Encounters** - Minimalismo Significativo
- Cada elemento visual comunica algo mecánico
- Sin ruido ni decoración vacía
- **Aplicar**: Los estados del enemigo deben ser legibles instantáneamente

### Qué EVITAR

| Anti-patrón | Por qué es malo | Nuestra solución |
|-------------|-----------------|------------------|
| Enemigos impredecibles | Frustración sin aprendizaje | Telegrafiar todo |
| Castigo sin warning | El jugador no aprende | Indicador de "próximo turno" |
| Escala inconsistente | Rompe lectura espacial | Sprites proporcionales al grid |
| Exceso de partículas | Ruido visual | FX mínimos pero impactantes |
| Reflejos requeridos | Excluye jugadores | Turnos claros, no tiempo real |

---

## 🔧 PLAN DE ITERACIÓN

### FASE 1: Corrección Visual Inmediata (Sprint 1 - Prioridad Máxima)

#### 1.1 Corregir Escala de Sprites
```javascript
// EnemyRenderer.js - CAMBIAR
this.pixelSize = 2; // 16 * 2 = 32px sprite (= TILE_WIDTH)
```

**Justificación**: Un sprite de 32x32 se alinea perfectamente con el ancho del tile isométrico (32px). Visualmente, el enemigo ocupará 1 tile de ancho y "sobresalirá" hacia arriba, dando presencia sin abrumar.

#### 1.2 Corregir Anclaje (Feet-Grounded)
```javascript
// EnemyRenderer.js - drawEnemy()
// Nuevo enfoque: anclar desde el centro-base del tile
const spriteWidth = 16 * this.pixelSize;
const spriteHeight = 16 * this.pixelSize;

// Centro del tile isométrico
const drawX = screenX - (spriteWidth / 2);
// Anclar "pies" al centro del rombo, sprite sube desde ahí
const drawY = screenY - spriteHeight + (ISO_CONFIG.TILE_HEIGHT / 2);
```

#### 1.3 Ajustar Sombra Proporcional
```javascript
// Sombra elíptica proporcional al tile
this.ctx.ellipse(
    screenX,
    screenY + ISO_CONFIG.TILE_HEIGHT / 4, // Centro del tile
    spriteWidth / 3,  // Radio X más pequeño
    ISO_CONFIG.TILE_HEIGHT / 3, // Radio Y = proporción del tile
    0, 0, Math.PI * 2
);
```

---

### FASE 2: Sistema de Movimiento con Peso (Sprint 1-2)

#### 2.1 Movimiento Interpolado
```javascript
// EnemyComponent.js - AGREGAR
this.targetGridX = null;
this.targetGridY = null;
this.moveProgress = 0;
this.moveDuration = 0.3; // segundos
this.isMoving = false;
```

```javascript
// EnemySystem.js - MODIFICAR handleWrongAnswer()
// En lugar de teleportar:
enemyComp.targetGridX = nextX;
enemyComp.targetGridY = nextY;
enemyComp.moveProgress = 0;
enemyComp.isMoving = true;
enemyComp.setAnimation('walk');
```

```javascript
// EnemySystem.js - NUEVO método update()
update(dt) {
    const enemies = this.entityManager.query(...this.requiredComponents);
    
    enemies.forEach(id => {
        const enemy = this.entityManager.getComponent(id, 'EnemyComponent');
        const pos = this.entityManager.getComponent(id, 'IsoPosition');
        
        if (enemy.isMoving) {
            enemy.moveProgress += dt / enemy.moveDuration;
            
            if (enemy.moveProgress >= 1) {
                // Llegó al destino
                pos.gridX = enemy.targetGridX;
                pos.gridY = enemy.targetGridY;
                pos.offsetX = 0;
                pos.offsetY = 0;
                enemy.isMoving = false;
                enemy.moveProgress = 0;
                enemy.setAnimation('idle');
            } else {
                // Interpolación con easing
                const t = this.easeOutQuad(enemy.moveProgress);
                const dx = enemy.targetGridX - pos.gridX;
                const dy = enemy.targetGridY - pos.gridY;
                
                // Convertir delta de grid a offsets de pantalla
                pos.offsetX = dx * (ISO_CONFIG.TILE_WIDTH / 2) * t;
                pos.offsetY = dy * (ISO_CONFIG.TILE_HEIGHT / 2) * t;
            }
        }
    });
    
    this.checkCombatState(this.entityManager.query(...this.requiredComponents));
}

easeOutQuad(t) {
    return t * (2 - t);
}
```

#### 2.2 Anticipación Visual (Squash & Stretch)
```javascript
// EnemyComponent.js - AGREGAR
this.visualSquash = 1.0; // 1.0 = normal, <1 = aplastado, >1 = estirado

// Antes de moverse: squash (anticipación)
// Durante movimiento: stretch
// Al aterrizar: squash + bounce back
```

```javascript
// EnemyRenderer.js - Aplicar squash/stretch
const squashedHeight = spriteHeight * enemy.visualSquash;
const squashedWidth = spriteWidth * (2 - enemy.visualSquash); // Inverso
```

---

### FASE 3: Estados con Presencia (Sprint 2)

#### 3.1 Indicador de Intención de Movimiento
```javascript
// EnemyComponent.js - AGREGAR
this.movesUntilAction = 2; // Contador visible
```

Mostrar SOBRE el enemigo un indicador:
```
[🦶🦶] = 2 errores para moverse
[🦶] = 1 error para moverse  
[⚡] = SE MOVERÁ CON EL PRÓXIMO ERROR
```

```javascript
// EnemyRenderer.js - NUEVO método
drawMoveIndicator(screenX, screenY, movesLeft) {
    const icons = movesLeft === 1 ? '⚡' : '🦶'.repeat(movesLeft);
    
    this.ctx.font = '10px monospace';
    this.ctx.textAlign = 'center';
    
    // Fondo
    this.ctx.fillStyle = movesLeft === 1 ? 'rgba(255,50,50,0.8)' : 'rgba(0,0,0,0.6)';
    const width = movesLeft * 12 + 8;
    this.ctx.fillRect(screenX - width/2, screenY - 80, width, 16);
    
    // Texto
    this.ctx.fillStyle = movesLeft === 1 ? '#ffff00' : '#ffffff';
    this.ctx.fillText(icons, screenX, screenY - 68);
}
```

#### 3.2 Colores de Estado
```javascript
// Aplicar tint al sprite según estado
const stateTints = {
    IDLE: null, // Sin tint
    CHASING: { r: 1.2, g: 1.0, b: 0.8 }, // Más cálido
    COMBAT: { r: 1.3, g: 0.8, b: 0.8 },  // Rojizo
    ATTACKING: { r: 1.5, g: 0.5, b: 0.5 } // Rojo intenso
};
```

#### 3.3 Animación de "Wake Up"
Cuando el enemigo detecta al jugador:
1. Pequeño salto (Z offset temporal)
2. Símbolo "!" con bounce
3. Cambio de animación a 'walk'
4. Sonido de alerta

```javascript
// EnemyComponent.js - wake()
wake() {
    if (this.isAwake) return;
    this.isAwake = true;
    this.state = 'CHASING';
    this.visualSquash = 0.7; // Crouch antes de...
    
    // Después de 100ms: salto
    setTimeout(() => {
        this.visualSquash = 1.3; // Stretch
        this.alertBounce = 1.0;
    }, 100);
    
    // Después de 250ms: normalizar
    setTimeout(() => {
        this.visualSquash = 1.0;
        this.setAnimation('walk');
    }, 250);
    
    EventBus.emit('enemy:wake', { entityId: this.id });
}
```

---

### FASE 4: Combate con Tensión (Sprint 2-3)

#### 4.1 Ventana de Ataque Visible
Cuando el enemigo esté adyacente:
```javascript
// CombatComponent.js - AGREGAR
this.attackCharging = false;
this.attackTimer = 0;
this.attackDelay = 2.0; // 2 segundos para atacar

// Si el jugador no resuelve a tiempo, el enemigo ataca
```

#### 4.2 Indicador de Ataque Inminente
```javascript
// Mostrar un arco de "carga" sobre el enemigo
drawAttackCharge(screenX, screenY, progress) {
    const radius = 20;
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (Math.PI * 2 * progress);
    
    // Fondo
    this.ctx.strokeStyle = 'rgba(255,0,0,0.3)';
    this.ctx.lineWidth = 4;
    this.ctx.beginPath();
    this.ctx.arc(screenX, screenY - 50, radius, 0, Math.PI * 2);
    this.ctx.stroke();
    
    // Progreso
    this.ctx.strokeStyle = progress > 0.7 ? '#ff0000' : '#ff8800';
    this.ctx.beginPath();
    this.ctx.arc(screenX, screenY - 50, radius, startAngle, endAngle);
    this.ctx.stroke();
}
```

#### 4.3 Consecuencia de Ataque Enemigo
```javascript
// Si el timer llega a 100%:
// 1. Flash de pantalla rojo
// 2. Sonido de impacto
// 3. Perder 1 vida
// 4. Knockback visual del jugador
// 5. El enemigo retrocede 1 casilla (reset de ataque)
```

---

### FASE 5: Feedback de Acierto/Error (Sprint 3)

#### 5.1 Al Acertar un Número de la Pila
```javascript
// 1. El número impactado "explota" con partículas
// 2. El enemigo hace "hurt" (flash + retroceso visual)
// 3. Screen shake sutil
// 4. Sonido satisfactorio
// 5. Los números restantes "caen" para llenar el hueco
```

#### 5.2 Al Fallar (Error Matemático)
```javascript
// 1. El enemigo se "burla" (bounce amenazante)
// 2. Indicador de movimiento parpadea
// 3. Si era el último error antes de moverse: TRANSICIÓN DRAMÁTICA
//    - Cámara shake
//    - Enemigo avanza con anticipación exagerada
//    - Sonido de paso pesado
```

---

## 📐 VALORES INICIALES (Balance v1)

### Tipos de Enemigo Refinados

| Tipo | HP (Números) | Moves/Error | Rango Números | Velocidad Mov. | Especial |
|------|--------------|-------------|---------------|----------------|----------|
| SLIME | 2-3 | 1/2 | 1-9 | 0.4s | - |
| IMP | 2 | 1/1 | 1-6 | 0.25s | Salta 2 si huyes |
| GOLEM | 5-7 | 1/3 | 10-20 | 0.6s | No knockback |
| PHANTOM | 3 | 1/2 | -9 a 9 | 0.3s | Blink cada 3 turnos |
| MIMIC | 4 (mismo #) | 0 (estático) | 5-15 | - | Se duplica si fallas |

### Tiempos de Ataque (cuando adyacente)
| Dificultad | Tiempo de Carga |
|------------|-----------------|
| Fácil | 3.0s |
| Normal | 2.0s |
| Difícil | 1.5s |
| Pesadilla | 1.0s |

---

## 🎬 SECUENCIA DE IMPLEMENTACIÓN

### Sprint 1 (Completado ✅)
1. [x] Fix escala enemigos (pixelSize: 4 → 2)
2. [x] Fix anclaje vertical (feet-grounded)
3. [x] Sombra proporcional
4. [x] Movimiento interpolado básico

### Sprint 2 (Completado ✅)
5. [x] Indicador de movimientos restantes
6. [x] Detección de wake-up por rango de aggro
7. [x] Squash/stretch en movimiento
8. [x] Sistema de carga de ataque (attack charging)
9. [x] Indicador visual de carga (arco circular)
10. [x] Flash rojo de ataque enemigo
11. [x] Eventos de daño al jugador

### Sprint 3 (Pendiente - Pulido)
12. [ ] Animación bounce de wake-up mejorada
13. [ ] Sonidos de enemigo (wake, move, attack)
14. [ ] Partículas mínimas en ataques
15. [ ] Tint de color según estado
16. [ ] Sistema de HP del jugador

---

## ✅ VALIDACIÓN DE ÉXITO

El rediseño será exitoso cuando:

1. **Lectura Espacial**: El jugador puede contar cuántos tiles hay entre él y el enemigo a simple vista
2. **Predicción**: El jugador sabe EXACTAMENTE cuándo se moverá el enemigo
3. **Justicia**: Toda muerte se siente "culpa mía, sabía que iba a pasar"
4. **Peso**: Los enemigos se sienten como entidades físicas, no sprites flotantes
5. **Tensión**: El combate cuerpo a cuerpo genera urgencia sin pánico

---

*Documento creado: 2025-12-14*
*Versión: 1.2 - Sprint 1 y 2 completados*
*Autor: Game Design & Engineering Analysis*
