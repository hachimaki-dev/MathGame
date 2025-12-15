# Sistema de Ecuaciones Aritméticas - README

Este documento describe el nuevo sistema de generación de ecuaciones enfocado en aritmética de enteros con dificultad progresiva.

## Arquitectura

### Archivos Principales

| Archivo | Propósito |
|---------|-----------|
| `src/game/ArithmeticGenerator.js` | Generador de ecuaciones para 8 tipos de operaciones |
| `src/data/ArithmeticWorld.js` | Configuración de los 18 niveles progresivos |
| `src/ui/LevelSelectorUI.js` | UI para selección de niveles |
| `src/systems/LevelSystem.js` | Orquestación de carga de niveles |

### Sistema Anterior (Archivado)
- `src/data/EquationDB.legacy.js` - Base de datos de ecuaciones con trivia/cultura

---

## Operaciones Soportadas

| Operador | Símbolo | Descripción | Niveles |
|----------|---------|-------------|---------|
| Suma | `+` | a + b = result | 1-3 |
| Resta | `-` | a - b = result (soporta negativos) | 4-6 |
| Multiplicación | `×` | Factorización inversa | 7-9 |
| División | `÷` | División exacta sin resto | 10-12 |
| Potencia | `^` | Cuadrados y cubos perfectos | 13-14 |
| Raíz | `√` | Raíz cuadrada (solo positivos) | 15 |
| Módulo | `%` | Encontrar resto | 16 |
| PAMUDAS | - | Orden de operaciones | 17-18 |

---

## Niveles del Mundo Aritmético

### Zona 1: Sumas (➕)
- **Nivel 1**: Primeros Pasos - Sumas de 1 dígito
- **Nivel 2**: Sumando Más - Sumas con dos dígitos
- **Nivel 3**: Maestro de Sumas - Sumas con tres dígitos

### Zona 2: Restas (➖)
- **Nivel 4**: Restando - Restas simples
- **Nivel 5**: Bajo Cero - Resultados negativos (-9 a 9)
- **Nivel 6**: Mezcla Suma-Resta - Combina + y -

### Zona 3: Multiplicación (✖️)
- **Nivel 7**: Tablas Básicas - Tablas del 2 al 5
- **Nivel 8**: Tablas Avanzadas - Tablas del 6 al 9
- **Nivel 9**: Productos Negativos - Factores negativos

### Zona 4: División (➗)
- **Nivel 10**: Dividiendo - Divisores 2-5
- **Nivel 11**: División Avanzada - Divisores 2-9
- **Nivel 12**: Mezcla Mult-Div - Combina × y ÷

### Zona 5: Potencias (⚡)
- **Nivel 13**: Cuadrados Perfectos - Potencias al cuadrado
- **Nivel 14**: Cubos y Más - Cubos, bases negativas
- **Nivel 15**: Raíces Cuadradas - √a = result

### Zona 6: Avanzado (🧠)
- **Nivel 16**: El Resto - Módulo/residuo
- **Nivel 17**: Paréntesis - Operaciones con ()
- **Nivel 18**: Maestro PAMUDAS - Orden de operaciones

---

## Uso

```javascript
// En GameController o donde se necesite:
import LevelSystem from './systems/LevelSystem.js';

// Inicializar
this.levelSystem = new LevelSystem(this);

// Cargar un nivel
this.levelSystem.loadLevel(1);  // Nivel 1: Sumas básicas
this.levelSystem.loadLevel(18); // Nivel 18: PAMUDAS avanzado

// Mostrar selector de niveles
this.levelSelectorUI.show();
```

---

## Configuración de Nivel

Cada nivel en `ArithmeticWorld.js` define:

```javascript
{
    id: 5,
    zone: 'restas',
    name: 'Bajo Cero',
    description: 'Introducción a resultados negativos',
    operators: ['-'],          // Operadores permitidos
    maxOperand: 20,            // Operando máximo
    resultMin: -9,             // Resultado mínimo (soporta negativos)
    resultMax: 9,              // Resultado máximo
    allowNegativeTiles: true,  // Genera tiles negativos en mapa
    negativeRatio: 0.3,        // 30% de tiles negativos
    enemyCount: 4,             // Cantidad de enemigos
    roomSize: 'medium'         // Tamaño de mazmorra
}
```

---

## Mecánica de Tiles

- **Rango de resultados**: -9 a 9 (coincide con tiles del mapa)
- **Tiles negativos**: Se generan a partir del nivel 5
- **Garantía de solución**: `ensureValidTilesNearPlayer()` asegura que siempre exista un tile cercano con el resultado correcto
