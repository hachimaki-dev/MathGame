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

            // Special Types Classes
            if (eq.type === 'URGENT') classes += ' eq-urgent';
            if (eq.type === 'BONUS') classes += ' eq-bonus';
            if (eq.type === 'CURSED') classes += ' eq-cursed';

            card.className = classes;
            card.dataset.index = index;

            // Mixed Operation Formatting Helper
            const formatOp = (op) => {
                if (op === 'sqrt') return '√';
                if (op === '×') return '×';
                if (op === '/') return '÷';
                return op;
            };

            const formatEq = (equation) => {
                // 1. Custom Display Override (Total Freedom)
                if (equation.display) {
                    if (typeof equation.display === 'object') {
                        const lang = window.gameLanguage || 'es';
                        return equation.display[lang] || equation.display['es'] || Object.values(equation.display)[0];
                    }
                    return equation.display;
                }

                if (equation.isMixed) {
                    // Assume structure (A op B) op2 C or similar
                    // Recursively format operands? 
                    // Current EquationGenerator structure: { operand1: {op1...}, operand2: ..., operator: ... }
                    // We need a robust recursor
                    const renderPart = (part) => {
                        if (typeof part === 'object' && part.operator) {
                            return `(${renderPart(part.operand1)} ${formatOp(part.operator)} ${renderPart(part.operand2)})`;
                        }
                        return part;
                    };
                    return `${renderPart(equation.operand1)} ${formatOp(equation.operator)} ${renderPart(equation.operand2)}`;
                }

                // Native simple formatting
                if (equation.operator === 'sqrt') return `√${equation.operand1}`;
                return `${equation.operand1} ${formatOp(equation.operator)} ${equation.operand2}`;
            };

            const textContent = `${formatEq(eq)} = ?`;
            card.textContent = textContent;

            // Special Visuals Injections
            if (eq.type === 'URGENT') {
                const timerBar = document.createElement('div');
                timerBar.className = 'eq-timer-bar';
                const pct = Math.max(0, (eq.timer / 10.0) * 100);
                timerBar.style.width = `${pct}%`;
                card.appendChild(timerBar);
            }
            if (eq.type === 'BONUS') {
                const badge = document.createElement('div');
                badge.className = 'eq-badge';
                badge.textContent = 'BONUS';
                card.appendChild(badge);
            }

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
