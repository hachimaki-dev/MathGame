
import { EQUATION_DB } from '../data/EquationDB.js';

/**
 * EquationGenerator - Handles logic for creating math problems
 * 
 * Supports both dynamic generation and pre-defined lookups.
 * Input: Difficulty Config, Desired Result (optional)
 * Output: { operand1, operand2, operator, result }
 */
export default class EquationGenerator {
    constructor() {
        // Generators map by operator
        this.generators = {
            '+': this._generateAddition.bind(this),
            '-': this._generateSubtraction.bind(this),
            '×': this._generateMultiplication.bind(this),
            '/': this._generateDivision.bind(this),
            '^': this._generatePower.bind(this),
            'sqrt': this._generateRoot.bind(this),
            '%': this._generateModulo.bind(this),
            'MIXED': this._generateMixed.bind(this)
        };
    }

    /**
     * Main entry point to generate an equation
     * @param {Object} config - Difficulty configuration
     * @param {number|null} targetResult - Specific result to aim for (optional)
     * @returns {Object} Equation object
     */
    generate(config, targetResult = null) {
        // 1. Validate / Pick Target Result
        const finalResult = targetResult !== null
            ? targetResult
            : this._pickRandomResult(config);

        // 2. CHECK DATABASE (PRE-DEFINED)
        // If we have a target result and a valid level config, check the DB first
        if (config && config.level) {
            const level = config.level;
            const key = String(finalResult);

            if (EQUATION_DB[key] && EQUATION_DB[key][level]) {
                const candidates = EQUATION_DB[key][level];
                if (candidates && candidates.length > 0) {
                    const template = candidates[Math.floor(Math.random() * candidates.length)];
                    // Return a copy to avoid mutating the DB
                    // Also ensure it passes current operator filters if strictly required?
                    // User implied "Loading" them, so probably we trust the DB for that level.
                    // But if the current level allows ONLY '+', and DB has '-', is that okay?
                    // Usually Level implies allowed operators.
                    return { ...template, result: finalResult };
                }
            }
        }

        // 3. Fallback to Dynamic Generation
        // Pick Operator
        const validOperators = this._filterValidOperators(config.operators, finalResult, config);

        if (validOperators.length === 0) {
            console.warn("No valid operators for result", finalResult, "fallback to +");
            return this._generateAddition(finalResult, config);
        }

        const operator = validOperators[Math.floor(Math.random() * validOperators.length)];

        // Generate Operands using specific handler
        const generator = this.generators[operator] || this.generators['+'];

        return generator(finalResult, config);
    }

    _pickRandomResult(config) {
        const min = config.resultMin ?? 0;
        const max = config.resultMax ?? 9;
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    /**
     * Recursive Mixed Operation Generator
     * Structure: (A op1 B) op2 C = Result
     */
    _generateMixed(result, config) {
        // We need to split the problem: 
        // 1. Find T1 and C such that T1 op2 C = result
        // 2. Find A and B such that A op1 B = T1

        // Pick op2 first (outer operator)
        // Avoid MIXED for inner operators to limit depth to 2 levels for now
        const baseOperators = config.operators.filter(op => op !== 'MIXED' && op !== 'sqrt'); // sqrt tricky as inner?
        if (baseOperators.length === 0) return this._generateAddition(result, config);

        const op2 = baseOperators[Math.floor(Math.random() * baseOperators.length)];

        // Generate outer layer
        // We pretend we are generating a simple equation for 'result' with op2
        // But we need to ensure T1 (operand1) is capable of being formed by op1
        // For simplicity, let's just generate standard operands for op2
        const outerEq = this.generators[op2](result, { ...config, operators: [op2] });

        if (!outerEq) return this._generateAddition(result, config);

        // Now we have T1 (outerEq.operand1) and C (outerEq.operand2)
        // We decide which one to expand. Usually operand1 (A op B) op C
        // Or operand2: C op (A op B). Let's pick operand1 expansion for standard left-associativity visuals

        const targetInner = outerEq.operand1;

        // Pick op1 (inner operator)
        const op1 = baseOperators[Math.floor(Math.random() * baseOperators.length)];

        // Generate inner layer for targetInner
        const innerEq = this.generators[op1](targetInner, { ...config, operators: [op1] });

        if (!innerEq) {
            // Fallback: just return outerEq (not mixed)
            return outerEq;
        }

        // Construct Composite Object
        // We need a way to represent this in the system.
        // Current system expects { operand1, operand2, operator, result }
        // We can nest them? Or stringify?
        // MathComponent.js getEquationString needs to handle it.
        // Let's return a nested structure and we'll have to update MathComponent to render it.

        return {
            operand1: {
                operand1: innerEq.operand1,
                operand2: innerEq.operand2,
                operator: innerEq.operator
            },
            operand2: outerEq.operand2,
            operator: op2,
            result: result,
            isMixed: true
        };
    }

    // ... existed implementation ...

    _filterValidOperators(operators, result, config) {
        return operators.filter(op => {
            if (op === 'sqrt' && result < 0) return false;
            if (op === '^' && result < 0) return false;
            // MIXED requires at least some depth capability?
            return true;
        });
    }

    // --- Generators ---

    _generateAddition(result, config) {
        // a + b = result
        // If result is negative, we need positive/negative operands mix depending on config
        // Simplest: a is random part of result

        // Handling negative results for simple calc
        // result = -5. a = -2, b = -3? Or a = 2, b = -7?
        // Let's stick to the previous safe logic for now: 
        // If result < 0, maybe swap to subtraction logic if allowed? No, stay strict to requested op.

        let a, b;
        const opMax = config.operandMax ?? 9;

        // Simple case: Positive result, Positive operands
        if (result >= 0) {
            a = Math.floor(Math.random() * (Math.min(result, opMax) + 1));
            b = result - a;
        } else {
            // Negative result. -5. 
            // a = random(-9 to 9) 
            // b = result - a
            // Enforce constraints?
            // Fallback for now:
            a = Math.floor(Math.random() * opMax); // 0 to 9
            b = result - a; // -5 - 2 = -7
        }

        return { operand1: a, operand2: b, operator: '+', result };
    }

    _generateSubtraction(result, config) {
        // a - b = result -> a = result + b
        const opMax = config.operandMax ?? 9;

        // b must be positive usually? Or random.
        // Let's assume positive B for mental math "Something minus B"
        const b = Math.floor(Math.random() * opMax);
        const a = result + b;

        return { operand1: a, operand2: b, operator: '-', result };
    }

    _generateMultiplication(result, config) {
        // a * b = result
        const opMax = config.operandMax ?? 12;
        const absT = Math.abs(result);

        if (absT === 0) return { operand1: Math.floor(Math.random() * opMax), operand2: 0, operator: '×', result: 0 };

        // Find factors
        const factors = [];
        for (let k = 1; k <= Math.sqrt(absT); k++) {
            if (absT % k === 0) {
                factors.push(k);
                if (k * k !== absT) factors.push(absT / k);
            }
        }

        if (factors.length === 0) return this._generateAddition(result, config); // Fallback

        let a = factors[Math.floor(Math.random() * factors.length)];
        let b = absT / a;

        // Signs
        if (result < 0) b = -b;

        return { operand1: a, operand2: b, operator: '×', result };
    }

    _generateDivision(result, config) {
        // a / b = result -> a = result * b
        // result should be integer usually? Yes input is result.
        // b random
        const opMax = config.operandMax ?? 9;
        const b = Math.floor(Math.random() * 9) + 1; // 1-9
        const a = result * b;

        return { operand1: a, operand2: b, operator: '/', result };
    }

    _generatePower(result, config) {
        // a ^ b = result
        // Hard to solve for a, b given result exactly if result is not a power
        // If we are given an arbitrary result (e.g. 7), power is impossible for integers.
        // STRATEGY: For difficult operations, we might need to IGNORE the targetResult 
        // and generate a valid equation CLOSE to it or Just valid, 
        // BUT the system expects us to use the specific number from formatting.

        // If the requested result is NOT a power, we must fallback to + or -.

        // Check Perfect Squares / Cubes
        // 4 -> 2^2. 8 -> 2^3. 9 -> 3^2. 1 -> 1^5.
        // If result is 0, 1 -> easy.

        if (result === 0) return { operand1: 0, operand2: 2, operator: '^', result: 0 };
        if (result === 1) return { operand1: 1, operand2: Math.floor(Math.random() * 4) + 2, operator: '^', result: 1 };

        // Simple check for square
        const sqrt = Math.sqrt(result);
        if (Number.isInteger(sqrt)) {
            return { operand1: sqrt, operand2: 2, operator: '^', result };
        }

        // Check cube
        const cbrt = Math.cbrt(result);
        if (Number.isInteger(cbrt)) {
            return { operand1: cbrt, operand2: 3, operator: '^', result };
        }

        // Fallback
        console.debug(`Result ${result} not a perfect power, falling back to +`);
        return this._generateAddition(result, config);
    }

    _generateRoot(result, config) {
        // sqrt(a) = result -> a = result^2
        if (result < 0) return this._generateAddition(result, config); // Can't be neg

        const a = result * result;
        return { operand1: a, operand2: 2, operator: 'sqrt', result };
    }

    _generateModulo(result, config) {
        // a % b = result
        // b > result
        // a = k*b + result
        const opMax = config.operandMax ?? 20;

        // b must be > result
        const minB = result + 1;
        if (minB > opMax) return this._generateAddition(result, config); // Too big

        const b = minB + Math.floor(Math.random() * 5); // b is slightly larger
        const k = Math.floor(Math.random() * 3) + 1; // Multiplier
        const a = (k * b) + result;

        return { operand1: a, operand2: b, operator: '%', result };
    }
}
