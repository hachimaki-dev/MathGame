/* global gsap */
export default class EquationCardsUI {
    constructor(containerId) {
        this.containerId = containerId;
        this.initialized = false;
        this.currentEqIds = []; // Cache to avoid re-rendering DOM

        // Input State
        this.isDragging = false;
        this.startX = 0;
        this.dragOffset = 0;
        this.onCardDownCallback = null;

        // Bindings
        this.handlePointerDown = this.handlePointerDown.bind(this);
        this.handlePointerMove = this.handlePointerMove.bind(this);
        this.handlePointerUp = this.handlePointerUp.bind(this);
    }

    initIfNeeded() {
        if (this.initialized) return;
        const container = document.getElementById(this.containerId);
        if (!container) return;

        this.container = container;
        // Respect CSS positioning (absolute bottom)
        // We only enforce height for the carousel container
        this.container.style.height = '140px';
        this.container.style.touchAction = 'none';
        this.container.style.overflow = 'hidden'; // Keep hidden to clip scrolling
        // display: flex is in CSS, but we are using absolute children now.
        // It doesn't hurt to leave it, but we don't need to force it here if CSS has it.
        // CSS has .bounty-track { display: flex }
        // We can leave display overrides alone or reset them if they interfere.
        // Logic relies on absolute children, so display type of container matters less for layout 
        // essentially acting as a block anchor.

        // Attach Events
        this.container.addEventListener('pointerdown', this.handlePointerDown);
        window.addEventListener('pointermove', this.handlePointerMove);
        window.addEventListener('pointerup', this.handlePointerUp);

        this.initialized = true;
    }

    cleanup() {
        if (!this.container) return;
        this.container.removeEventListener('pointerdown', this.handlePointerDown);
        window.removeEventListener('pointermove', this.handlePointerMove);
        window.removeEventListener('pointerup', this.handlePointerUp);
    }

    handlePointerDown(e) {
        if (!e.target.closest('.equation-card')) return;

        this.isDragging = true;
        this.startX = e.clientX;
        this.startY = e.clientY;
        this.dragOffset = 0;
        this.dragOffsetY = 0;
        this.container.setPointerCapture(e.pointerId);

        // Stop any ongoing tweens
        gsap.killTweensOf('.equation-card');

        // Start Hold Timer
        const card = e.target.closest('.equation-card');
        const index = parseInt(card.dataset.index);

        // Only allow holding the currently selected card
        if (this.mathRef && index === this.mathRef.selectedIndex) {
            this.holdTimer = setTimeout(() => {
                this._triggerHoldAction(e, index, card);
            }, 250); // Reduced to 250ms for snappiness

            // Visual feedback for pressing
            gsap.to(card, { scale: 1.25, duration: 0.2 });
        }
    }

    _triggerHoldAction(e, index, card) {
        // Dial Open!
        this.isDragging = false; // Stop drag behavior
        this.holdTimer = null;

        // Visual Pop
        gsap.to(card, { scale: 1.4, duration: 0.1, yoyo: true, repeat: 1 });

        if (this.onCardDownCallback) {
            this.onCardDownCallback(e, index, card);
        }
    }

    handlePointerMove(e) {
        if (!this.isDragging) return;
        const delta = e.clientX - this.startX;
        const deltaY = e.clientY - this.startY;
        this.dragOffset = delta;
        this.dragOffsetY = deltaY;

        // If moved significantly, cancel hold
        if (Math.abs(delta) > 10 || Math.abs(deltaY) > 10) {
            if (this.holdTimer) {
                clearTimeout(this.holdTimer);
                this.holdTimer = null;
                // Revert scale behavior if cancelled
                this.updateVisuals(false);
            }
        }

        // 1-to-1 Drag Logic with Resistance
        // We move the cards slightly to give feedback, but clamp it
        // so it doesn't look like free scrolling
        const resist = 0.5;
        gsap.set('.equation-card', { x: `+=${e.movementX * resist}` });
    }

    handlePointerUp(e) {
        if (!this.isDragging) return;
        this.isDragging = false;

        // Cancel Timer
        if (this.holdTimer) {
            clearTimeout(this.holdTimer);
            this.holdTimer = null;
        }

        const threshold = 30; // Min px to trigger swipe X

        // Swipe Up logic REMOVED (Replaced by Hold)

        if (this.dragOffset < -threshold) {
            // Dragged Left -> Next
            this.navigate(1);
        } else if (this.dragOffset > threshold) {
            // Dragged Right -> Prev
            this.navigate(-1);
        } else {
            // Snap back (didn't move enough)
            this.updateVisuals(true);

            // Tap check (Optional: keeping tap for selecting center card too?)
            // If user just TAPS (fast), maybe we just focus/center it?
            // User requested HOLD to open dial. Maybe TAP just does nothing or focus?
            // "abrirse solo con hacer hold". Implies tap might NOT open it?
            // Let's rely on Hold for opening action to be safe, or Tap to select if not selected.
            // Current logic: Navigate snaps to center. TAP currently does... this:
            /*
            if (Math.abs(this.dragOffset) < 5 && Math.abs(this.dragOffsetY) < 5) {
                // Tap logic
            }
            */
        }
    }

    navigate(direction) {
        if (!this.mathRef) return;

        const newIndex = this.mathRef.selectedIndex + direction;

        // Bounds Check
        // Allow infinite scroll forward (buffer will fill)
        // But stop at 0 for Prev
        if (newIndex >= 0 && newIndex < this.mathRef.equations.length) {
            this.mathRef.selectedIndex = newIndex;

            // Check for buffer refill (Infinite)
            if (direction > 0 && this.mathRef.ensureBuffer) {
                this.mathRef.ensureBuffer(3);
            }

            // Haptic/Sound feedback could go here
        } else {
            // Bump effect for edge?
        }

        // Snap animations
        this.updateVisuals(true);
    }

    render(mathComponent, onCardDown) {
        this.initIfNeeded();
        if (!this.container) return;

        this.mathRef = mathComponent;
        this.onCardDownCallback = onCardDown;

        // Sync DOM (Windowed)
        // Show 3 cards: Center, Left, Right. 
        // Maybe 5 for smooth transitions? Let's do 5 [-2, -1, 0, 1, 2]
        const windowSize = 2;
        const center = mathComponent.selectedIndex;
        const start = Math.max(0, center - windowSize);
        const end = Math.min(mathComponent.equations.length, center + windowSize + 1);

        const visibleEqs = mathComponent.equations.slice(start, end).map((eq, relativeIdx) => ({
            ...eq,
            realIndex: start + relativeIdx
        }));

        const visibleIds = visibleEqs.map(eq => eq.id);

        // Cleanup DOM
        Array.from(this.container.children).forEach(child => {
            if (!visibleIds.includes(child.dataset.id)) {
                child.remove();
            }
        });

        // Add/Update DOM
        visibleEqs.forEach(eq => {
            let card = this.container.querySelector(`[data-id="${eq.id}"]`);
            if (!card) {
                card = this.createCard(eq, eq.realIndex);
                this.container.appendChild(card);
            } else {
                card.dataset.index = eq.realIndex;
                this.updateCardContent(card, eq);
            }
        });

        if (!this.isDragging) {
            this.updateVisuals(false);
        }
    }

    updateVisuals(animate = true) {
        if (!this.mathRef) return;

        const center = this.mathRef.selectedIndex;
        const cards = Array.from(this.container.children);

        cards.forEach(card => {
            const idx = parseInt(card.dataset.index);
            const offset = idx - center;

            // Coverflow Logic
            // Center (0): scale 1.2, x=0, z=10, opacity 1
            // Side (+/-1): scale 0.9, x=+/-100, z=5, opacity 0.5
            // Far (+/-2): scale 0.7, x=+/-160, z=1, opacity 0

            let xPos = offset * 120; // Default spacing
            let scale = 0.8;
            let opacity = 0.5;
            let zIndex = 10 - Math.abs(offset);
            let filter = 'blur(2px) grayscale(50%)';
            let rotation = offset * -5; // Subtle tilt

            if (offset === 0) {
                xPos = 0;
                scale = 1.3; // Big center
                opacity = 1;
                filter = 'none';
                rotation = 0;
            } else if (Math.abs(offset) === 1) {
                // Adjust spacing for immediate neighbors to tuck behind
                xPos = offset * 90;
                scale = 0.9;
                opacity = 0.6;
            } else {
                // Far away
                xPos = offset * 60; // Squash them
                scale = 0.7;
                opacity = 0; // Hide
            }

            // Classes for styling triggers
            card.classList.toggle('selected', offset === 0);

            gsap.to(card, {
                x: xPos,
                xPercent: -50,
                yPercent: -50,
                scale: scale,
                opacity: opacity,
                zIndex: zIndex,
                rotation: rotation,
                filter: filter,
                duration: animate ? 0.3 : 0,
                ease: 'power2.out',
                overwrite: 'auto'
            });
        });
    }

    createCard(eq, index) {
        const card = document.createElement('div');
        card.className = 'equation-card';
        card.dataset.id = eq.id;
        card.dataset.index = index;

        this.updateCardContent(card, eq);

        // Prevent default drag
        card.style.position = 'absolute'; // For carousel layout
        card.style.left = '50%'; // Start at center
        card.style.top = '50%';
        // Transform handles placement

        return card;
    }

    updateCardContent(card, eq) {
        // Special Classes
        card.className = 'equation-card'; // Reset
        if (eq.type === 'URGENT') card.classList.add('eq-urgent');
        if (eq.type === 'BONUS') card.classList.add('eq-bonus');
        if (eq.type === 'CURSED') card.classList.add('eq-cursed');

        // Format Text
        const text = this.getEquationString(eq);
        card.textContent = `${text} = ?`;

        // Extras
        if (eq.type === 'URGENT') {
            const bar = document.createElement('div');
            bar.className = 'eq-timer-bar';
            card.appendChild(bar);
        }
        if (eq.type === 'BONUS') {
            const badge = document.createElement('div');
            badge.className = 'eq-badge';
            badge.textContent = 'BONUS';
            card.appendChild(badge);
        }
    }

    getEquationString(eq) {
        // Simple formatter logic duplicated to avoid dependency issues or use helper
        if (eq.display) {
            if (typeof eq.display === 'object') {
                return Object.values(eq.display)[0];
            }
            return eq.display;
        }
        if (eq.operator === 'sqrt') return `√${eq.operand1}`;
        // Mixed not fully implemented in UI but logic is there
        const formatOp = (op) => {
            if (op === 'sqrt') return '√';
            if (op === '×') return '×';
            if (op === '/') return '÷';
            return op;
        };
        return `${eq.operand1} ${formatOp(eq.operator)} ${eq.operand2}`;
    }
}
