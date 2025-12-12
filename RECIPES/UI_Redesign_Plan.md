# Plan de Rediseño de UI - Gameplay (Stack & Radial Dial)

Este documento detalla los pasos para implementar la nueva interfaz de "Hold & Drag" con ecuaciones apiladas y menú radial.

## 1. Concepto Core
El jugador ya no tocará un teclado numérico fijo. En su lugar:
1.  Las **Ecuaciones** están apiladas visualmente.
2.  Al hacer **Long Press** (o click sostenido) sobre una ecuación, aparece un **Dial Radial** (0-9) alrededor del dedo/cursor.
3.  Sin soltar, el jugador arrastra hacia el número respuesta.
4.  Al soltar sobre el número, se valida la respuesta.

## 2. Fase 1: Stack de Ecuaciones (Visual)
Transformar la lista actual (`.bounty-track`) en un stack compacto.
- **Contenedor**: Posicionado lateralmente (izquierda/derecha configurable).
- **Cartas**:
    - Posición absoluta o desplazamientos negativos para solapamiento.
    - Estilo "Mazo de cartas": La superior es la activa principal, las otras asoman por detrás.
    - Animación de salida: Al resolver, la carta superior vuela uy el resto sube.

## 3. Fase 2: Componente Radial Dial (HTML/CSS/Canvas)
Crear un elemento dinámico (inicialmente oculto) que actúa como el teclado.
- **Estructura**: Un anillo dividido en 10 segmentos.
- **Posición**: Se renderiza en las coordenadas `(clientX, clientY)` del evento `pointerdown`.
- **Estilos**:
    - Estética "Holográfica/Cyberpunk" (bordes neón, fondo semitransparente).
    - Números rotados para estar legibles o alineados radialmente.

## 4. Fase 3: Lógica de Interacción (Input System)
Implementar un Gestor de Gestos para las cartas de ecuación.

### Eventos:
1.  **Pointer Down (Card)**:
    - Inicia temporizador de "Hold" (breve, ej: 100ms) o inmediato.
    - Guarda la ecuación seleccionada.
    - Muestra el **Dial Radial** centrado en el puntero.
    - Inicia el trazo de la "Línea de Conexión" (visual feedback).
2.  **Pointer Move (Global)**:
    - Si el Dial está activo, calcula el ángulo y distancia del puntero respecto al centro del Dial.
    - **Hit Testing**: Determina qué número (0-9) está siendo apuntado.
    - Feedback: Ilumina el segmento del número activo. Actualiza la línea conectora.
3.  **Pointer Up (Global)**:
    - Si hay un número seleccionado válido -> **Ejecutar Match**.
    - Ocultar Dial.
    - Resetear estados.

## 5. Fase 4: Feedback Visual (Juice)
- **Línea Tensora**: Dibujar una línea (SVG o Canvas overlay) que conecta el punto de origen (carta) con el dedo actual. Cuanto más lejos, más tensa/brillante.
- **Highlights**: El número seleccionado debe crecer o brillar intensamente.
- **Transiciones**: El Dial debe abrirse con una animación de escala/rotación (pop-up) y cerrarse desvaneciéndose.

## 6. Pasos de Implementación Técnica
1.  **Limpiar**: Remover el `#results-container` (teclado fijo) actual de `createHUD`.
2.  **HTML Dial**: Crear la estructura del Dial en `createHUD` (oculta por defecto).
3.  **CSS Stack**: Modificar CSS para apilar `.equation-card`.
4.  **Input Logic**:
    - Agregar `pointerdown` a `.equation-card`.
    - Agregar `pointermove` y `pointerup` a `window` (para capturar el arrastre fuera de la carta).
5.  **Math Logic**: Conectar el resultado del gesto con `mathEntity.tryMatch(number)`.

---
**Siguiente Paso**: ¿Deseas que comience aplicando los cambios CSS para el Stack o prefieres que implemente primero la lógica del Dial Radial?
