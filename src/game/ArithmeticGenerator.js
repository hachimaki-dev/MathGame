/**
 * ArithmeticGenerator.js
 * 
 * Optimized equation generator for integer arithmetic.
 * Supports progressive difficulty through 18 levels.
 * Result range: -9 to 9 (matching tile values)
 */

export default class ArithmeticGenerator {
    constructor() {
        // Operation handlers
        this.generators = {
            '+': this._generateSum.bind(this),
            '-': this._generateSubtraction.bind(this),
            '×': this._generateMultiplication.bind(this),
            '÷': this._generateDivision.bind(this),
            '^': this._generatePower.bind(this),
            '√': this._generateRoot.bind(this),
            '%': this._generateModulo.bind(this),
            'PAMUDAS': this._generatePAMUDAS.bind(this)
        };
    }

    /**
     * Main generation method
     * @param {Object} levelConfig - Level configuration from ArithmeticWorld
     * @param {number} targetResult - Specific result to generate for (tile value)
     * @returns {Object} Equation object
     */
    generate(levelConfig, targetResult) {
        // Validate target result is in valid range
        const result = this._clampResult(targetResult, levelConfig);

        // Pick a random operator from allowed operators for this level
        const operators = levelConfig.operators || ['+'];
        const operator = operators[Math.floor(Math.random() * operators.length)];

        // Generate using appropriate handler
        const generator = this.generators[operator] || this.generators['+'];
        const equation = generator(result, levelConfig);

        return {
            ...equation,
            result: result,
            levelId: levelConfig.id
        };
    }

    /**
     * Clamp result to valid range based on level config
     */
    _clampResult(result, config) {
        const min = config.resultMin ?? -9;
        const max = config.resultMax ?? 9;
        return Math.max(min, Math.min(max, result));
    }

    /**
     * Get random number in range
     */
    _rand(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    // ═══════════════════════════════════════════════════════════════
    // GENERADORES POR OPERACIÓN
    // ═══════════════════════════════════════════════════════════════

    /**
     * SUMA: a + b = result
     * Inverso: elegir a aleatorio, calcular b = result - a
     */
    _generateSum(result, config) {
        const maxOp = config.maxOperand ?? 99;
        const minOp = config.minOperand ?? 0;

        // Para resultados positivos: a es parte del resultado
        // Para negativos: permitir operandos negativos si config lo permite
        let a, b;

        if (result >= 0) {
            a = this._rand(minOp, Math.min(result, maxOp));
            b = result - a;
        } else {
            // Resultado negativo: a puede ser pequeño, b será negativo
            a = this._rand(0, maxOp);
            b = result - a; // Será negativo
        }

        return { operand1: a, operand2: b, operator: '+', display: `${a} + ${b}` };
    }

    /**
     * RESTA: a - b = result
     * Inverso: b aleatorio, a = result + b
     */
    _generateSubtraction(result, config) {
        const maxOp = config.maxOperand ?? 99;

        // b es el sustraendo (positivo para mantener mental math simple)
        const b = this._rand(1, Math.min(maxOp, 20));
        const a = result + b;

        return { operand1: a, operand2: b, operator: '-', display: `${a} - ${b}` };
    }

    /**
     * MULTIPLICACIÓN: a × b = result
     * Inverso: factorizar result, elegir par de factores
     */
    _generateMultiplication(result, config) {
        const absResult = Math.abs(result);
        const maxOp = config.maxOperand ?? 12;

        // Caso especial: resultado 0
        if (absResult === 0) {
            const a = this._rand(1, maxOp);
            return { operand1: a, operand2: 0, operator: '×', display: `${a} × 0` };
        }

        // Encontrar factores dentro del rango permitido
        const factors = [];
        for (let k = 1; k <= Math.min(absResult, maxOp); k++) {
            if (absResult % k === 0) {
                const pair = absResult / k;
                if (pair <= maxOp) {
                    factors.push([k, pair]);
                }
            }
        }

        // Fallback si no hay factores válidos
        if (factors.length === 0) {
            return this._generateSum(result, config);
        }

        // Elegir par aleatorio
        const [a, b] = factors[Math.floor(Math.random() * factors.length)];

        // Manejar signo
        let finalA = a, finalB = b;
        if (result < 0) {
            // Uno de los dos debe ser negativo
            if (Math.random() < 0.5) finalA = -a;
            else finalB = -b;
        }

        const displayA = finalA < 0 ? `(${finalA})` : `${finalA}`;
        const displayB = finalB < 0 ? `(${finalB})` : `${finalB}`;

        return { operand1: finalA, operand2: finalB, operator: '×', display: `${displayA} × ${displayB}` };
    }

    /**
     * DIVISIÓN EXACTA: a ÷ b = result (sin resto)
     * Inverso: b aleatorio, a = result × b
     */
    _generateDivision(result, config) {
        const minDivisor = config.minDivisor ?? 2;
        const maxDivisor = config.maxDivisor ?? 9;

        // Elegir divisor aleatorio
        const b = this._rand(minDivisor, maxDivisor);
        const a = result * b;

        // Display con signo correcto
        const displayA = a < 0 ? `(${a})` : `${a}`;

        return { operand1: a, operand2: b, operator: '÷', display: `${displayA} ÷ ${b}` };
    }

    /**
     * POTENCIA: a^b = result
     * Solo genera para cuadrados/cubos perfectos
     * Permite bases negativas para potencias pares
     */
    _generatePower(result, config) {
        const absResult = Math.abs(result);

        // Casos especiales
        if (result === 0) {
            return { operand1: 0, operand2: 2, operator: '^', display: '0²' };
        }
        if (result === 1) {
            const exp = this._rand(2, 4);
            return { operand1: 1, operand2: exp, operator: '^', display: `1${this._superscript(exp)}` };
        }
        if (result === -1) {
            // (-1)^3 = -1, (-1)^5 = -1
            const exp = this._rand(1, 3) * 2 + 1; // Impar: 3, 5, 7
            return { operand1: -1, operand2: exp, operator: '^', display: `(-1)${this._superscript(exp)}` };
        }

        // Buscar raíz cuadrada perfecta
        const sqrt = Math.sqrt(absResult);
        if (Number.isInteger(sqrt) && sqrt <= 9) {
            const base = result < 0 ? -sqrt : sqrt;
            // Si result < 0, necesitamos exponente impar con base negativa
            if (result < 0) {
                // Verificar si hay cubo perfecto
                const cbrt = Math.cbrt(absResult);
                if (Number.isInteger(cbrt) && cbrt <= 9) {
                    return { operand1: -cbrt, operand2: 3, operator: '^', display: `(-${cbrt})³` };
                }
            }
            return { operand1: sqrt, operand2: 2, operator: '^', display: `${sqrt}²` };
        }

        // Buscar raíz cúbica perfecta
        const cbrt = Math.cbrt(absResult);
        if (Number.isInteger(Math.round(cbrt)) && Math.round(cbrt) <= 9) {
            const base = result < 0 ? -Math.round(cbrt) : Math.round(cbrt);
            const displayBase = base < 0 ? `(${base})` : `${base}`;
            return { operand1: base, operand2: 3, operator: '^', display: `${displayBase}³` };
        }

        // Fallback a suma si el resultado no es potencia perfecta
        console.debug(`[ArithmeticGen] ${result} no es potencia perfecta, fallback a suma`);
        return this._generateSum(result, config);
    }

    /**
     * RAÍZ CUADRADA: √a = result
     * Solo para resultados positivos
     */
    _generateRoot(result, config) {
        // Las raíces solo dan resultados positivos
        if (result < 0) {
            return this._generateSum(result, config);
        }

        const a = result * result;
        return { operand1: a, operand2: 2, operator: '√', display: `√${a}` };
    }

    /**
     * MÓDULO: a % b = result
     * Encuentra el resto de una división
     */
    _generateModulo(result, config) {
        // result debe ser el resto, así que result < b
        // Elegir b > result
        const minB = Math.abs(result) + 1;
        const maxB = Math.max(minB + 5, 10);
        const b = this._rand(minB, maxB);

        // a = k*b + result donde k >= 1
        const k = this._rand(1, 4);
        const a = k * b + result;

        return { operand1: a, operand2: b, operator: '%', display: `${a} mod ${b}` };
    }

    /**
     * PAMUDAS: Orden de operaciones con paréntesis
     * Genera: (a op1 b) op2 c = result
     */
    _generatePAMUDAS(result, config) {
        // Tipos de PAMUDAS:
        // 1. (a + b) × c = result
        // 2. (a - b) × c = result
        // 3. a × b + c = result (sin paréntesis, orden natural)
        // 4. a + b × c = result (trampa: multiplicación primero)

        const type = this._rand(1, 4);

        switch (type) {
            case 1: return this._pamudas_addMul(result, config);
            case 2: return this._pamudas_subMul(result, config);
            case 3: return this._pamudas_mulAdd(result, config);
            case 4: return this._pamudas_trap(result, config);
            default: return this._pamudas_addMul(result, config);
        }
    }

    // (a + b) × c = result
    _pamudas_addMul(result, config) {
        // result debe ser divisible por c
        const divisors = this._getDivisors(Math.abs(result), 9);
        if (divisors.length === 0) {
            return this._generateSum(result, config);
        }

        const c = divisors[Math.floor(Math.random() * divisors.length)];
        const sum = result / c; // (a + b) = sum

        // Generar a + b = sum
        const a = this._rand(0, Math.abs(sum));
        const b = sum - a;

        const signC = result < 0 ? -c : c;

        return {
            operand1: { operand1: a, operand2: b, operator: '+' },
            operand2: Math.abs(c),
            operator: '×',
            display: `(${a} + ${b}) × ${Math.abs(c)}`,
            isPAMUDAS: true
        };
    }

    // (a - b) × c = result
    _pamudas_subMul(result, config) {
        const divisors = this._getDivisors(Math.abs(result), 9);
        if (divisors.length === 0) {
            return this._generateSum(result, config);
        }

        const c = divisors[Math.floor(Math.random() * divisors.length)];
        const diff = result / c; // (a - b) = diff

        // Generar a - b = diff → a = diff + b
        const b = this._rand(1, 10);
        const a = diff + b;

        return {
            operand1: { operand1: a, operand2: b, operator: '-' },
            operand2: c,
            operator: '×',
            display: `(${a} - ${b}) × ${c}`,
            isPAMUDAS: true
        };
    }

    // a × b + c = result (orden natural)
    _pamudas_mulAdd(result, config) {
        // Elegir producto a×b, luego c = result - producto
        const products = [];
        for (let a = 1; a <= 9; a++) {
            for (let b = 1; b <= 9; b++) {
                const prod = a * b;
                const c = result - prod;
                if (Math.abs(c) <= 20) {
                    products.push({ a, b, c });
                }
            }
        }

        if (products.length === 0) {
            return this._generateSum(result, config);
        }

        const { a, b, c } = products[Math.floor(Math.random() * products.length)];
        const displayC = c < 0 ? `- ${Math.abs(c)}` : `+ ${c}`;

        return {
            operand1: a,
            operand2: b,
            operand3: c,
            operator: '×+',
            display: `${a} × ${b} ${displayC}`,
            isPAMUDAS: true
        };
    }

    // a + b × c = result (trampa: multiplicación primero)
    _pamudas_trap(result, config) {
        // b × c primero, luego sumar a
        // result = a + (b × c)
        const products = [];
        for (let b = 1; b <= 9; b++) {
            for (let c = 1; c <= 9; c++) {
                const prod = b * c;
                const a = result - prod;
                if (Math.abs(a) <= 9) {
                    products.push({ a, b, c });
                }
            }
        }

        if (products.length === 0) {
            return this._generateSum(result, config);
        }

        const { a, b, c } = products[Math.floor(Math.random() * products.length)];

        return {
            operand1: a,
            operand2: b,
            operand3: c,
            operator: '+×',
            display: `${a} + ${b} × ${c}`,
            isPAMUDAS: true,
            isTrap: true // El jugador debe recordar que × va primero
        };
    }

    // ═══════════════════════════════════════════════════════════════
    // UTILIDADES
    // ═══════════════════════════════════════════════════════════════

    /**
     * Obtener divisores de un número hasta maxVal
     */
    _getDivisors(n, maxVal) {
        if (n === 0) return [1];
        const divisors = [];
        for (let i = 1; i <= Math.min(n, maxVal); i++) {
            if (n % i === 0) divisors.push(i);
        }
        return divisors;
    }

    /**
     * Convertir número a superíndice unicode
     */
    _superscript(n) {
        const supers = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
        return String(n).split('').map(d => supers[parseInt(d)]).join('');
    }
}
