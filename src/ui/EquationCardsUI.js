/* global gsap */
export default class EquationCardsUI {
    constructor(containerId) {
        this.containerId = containerId;
    }

    render(mathComponent, onCardDown) {
        const container = document.getElementById(this.containerId);
        if (!mathComponent || !container) return;

        const math = mathComponent;
        const hud = document.getElementById('math-hud');
        const isLeft = hud && hud.classList.contains('hud-left');

        const currentCards = Array.from(container.children).map(c => c.textContent);
        container.innerHTML = '';

        const totalEqs = math.equations.length;
        const focusIndex = math.selectedIndex >= 0 ? math.selectedIndex : Math.floor(totalEqs / 2);

        math.equations.forEach((eq, index) => {
            const card = document.createElement('div');
            const isSelected = index === math.selectedIndex;
            const isFocus = index === focusIndex && !isSelected;

            let classes = 'equation-card';
            if (isSelected) classes += ' selected';
            else if (isFocus) classes += ' eq-focus';

            card.className = classes;
            card.dataset.index = index;

            const textContent = `${eq.operand1} ${eq.operator} ${eq.operand2} = ?`;
            card.textContent = textContent;

            // Input Logic
            card.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                if (onCardDown) onCardDown(e, index, card);
            });

            container.appendChild(card);

            // Animation
            if (!currentCards.includes(textContent)) {
                gsap.fromTo(card,
                    { x: isLeft ? -100 : 100, opacity: 0, scale: 0.5, rotation: isLeft ? 10 : -10 },
                    { x: 0, opacity: 1, scale: 1, rotation: 0, duration: 0.35, ease: "back.out(1.7)", delay: index * 0.08 }
                );
            }
        });
    }
}
