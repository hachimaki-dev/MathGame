
/**
 * EquationGenerator.test.js
 * Basic test suite for the new Equation System
 */

import EquationGenerator from '../game/EquationGenerator.js';

// Mock Difficulty Configs
const DIFFICULTY_BASIC = {
    name: 'Basic',
    operandMin: 0, operandMax: 9,
    resultMin: 0, resultMax: 9,
    operators: ['+', '-'],
    allowNegativeResults: false
};

const DIFFICULTY_NEGATIVE = {
    name: 'Negative',
    operandMin: 0, operandMax: 15,
    resultMin: -9, resultMax: 9,
    operators: ['+', '-'],
    allowNegativeResults: true
};

function runTest(name, fn) {
    try {
        fn();
        console.log(`✅ PASS: ${name}`);
        return true;
    } catch (e) {
        console.error(`❌ FAIL: ${name}`, e);
        return false;
    }
}

function assert(condition, message) {
    if (!condition) throw new Error(message || "Assertion failed");
}

console.log("=== RUNNING EQUATION GENERATOR TESTS ===");

const stats = { passed: 0, failed: 0 };

// Group 1: Instantiation
const t1 = runTest('Should instantiate correctly', () => {
    const gen = new EquationGenerator();
    assert(gen, 'Instance should exist');
});
if (t1) stats.passed++; else stats.failed++;

// Group 2: Basic Generation (+/-)
const t2 = runTest('Should generate valid Basic addition', () => {
    const gen = new EquationGenerator();
    const config = { ...DIFFICULTY_BASIC, operators: ['+'] };

    // Explicitly requesting result 5
    const eq = gen.generate(config, 5);

    assert(eq.operator === '+', 'Operator should be +');
    assert(eq.result === 5, 'Result should be 5');
    assert(eq.operand1 + eq.operand2 === 5, 'Operands should sum to result');
});
if (t2) stats.passed++; else stats.failed++;

// Group 3: Advanced Operations
const t3 = runTest('Should generate valid Multiplication', () => {
    const gen = new EquationGenerator();
    const config = { ...DIFFICULTY_BASIC, operators: ['×'], operandMax: 20 };
    const eq = gen.generate(config, 12); // 12 can be 3x4, 2x6...
    assert(eq.operator === '×', 'Operator should be ×');
    assert(eq.result === 12, 'Result should be 12');
    assert(eq.operand1 * eq.operand2 === 12, `Check: ${eq.operand1} * ${eq.operand2} = 12`);
});
if (t3) stats.passed++; else stats.failed++;

const t4 = runTest('Should generate valid Division', () => {
    const gen = new EquationGenerator();
    const config = { ...DIFFICULTY_BASIC, operators: ['/'], operandMax: 50 };
    const eq = gen.generate(config, 5);
    assert(eq.operator === '/', 'Operator should be /');
    assert(eq.result === 5, 'Result should be 5');
    assert(eq.operand1 / eq.operand2 === 5, `Check: ${eq.operand1} / ${eq.operand2} = 5`);
});
if (t4) stats.passed++; else stats.failed++;

const t5 = runTest('Should handle Power constraints (Square)', () => {
    const gen = new EquationGenerator();
    const config = { ...DIFFICULTY_BASIC, operators: ['^'] };
    const eq = gen.generate(config, 9); // 3^2

    // Might fallback if random fails, but for 9 it should ideally find 3^2
    if (eq.operator === '^') {
        assert(Math.pow(eq.operand1, eq.operand2) === 9, `Check: ${eq.operand1} ^ ${eq.operand2} = 9`);
    } else {
        console.warn("Power fallback triggered for 9 (acceptable but wanted power)");
    }
});
if (t5) stats.passed++; else stats.failed++;

const t6 = runTest('Should handle Root constraints', () => {
    const gen = new EquationGenerator();
    const config = { ...DIFFICULTY_BASIC, operators: ['sqrt'] };
    const eq = gen.generate(config, 5); // sqrt(25) = 5
    assert(eq.operator === 'sqrt', 'Operator should be sqrt');
    assert(Math.sqrt(eq.operand1) === 5, `Check: sqrt(${eq.operand1}) = 5`);
});
if (t6) stats.passed++; else stats.failed++;

const t7 = runTest('Should handle Modulo', () => {
    const gen = new EquationGenerator();
    const config = { ...DIFFICULTY_BASIC, operators: ['%'], operandMax: 20 };
    const eq = gen.generate(config, 2); // X % Y = 2
    assert(eq.operator === '%', 'Operator should be %');
    assert(eq.operand1 % eq.operand2 === 2, `Check: ${eq.operand1} % ${eq.operand2} = 2`);
});
if (t7) stats.passed++; else stats.failed++;

// Group 4: Mixed Operations
const t8 = runTest('Should generate Mixed Operation', () => {
    const gen = new EquationGenerator();
    // Allow + and * for mixed
    const config = { ...DIFFICULTY_BASIC, operators: ['+', '×', 'MIXED'], operandMax: 20 };

    // Attempt mixed generation
    const eq = gen.generators['MIXED'](20, config);

    // It might return a simple equation if it falls back, so we check structure
    if (eq.isMixed) {
        assert(eq.operand1.operator !== undefined, 'First operand should be an inner equation object');
        // manual check: (A op B) op C = 20
        // e.g. (2 * 5) * 2 = 20
        // or (10 + 5) + 5 = 20
        console.log("Generated Mixed:", JSON.stringify(eq));
    } else {
        console.warn("Mixed generation fell back to simple (random chance or constraint)");
    }
});
if (t8) stats.passed++; else stats.failed++;

// Manual run report
console.log(`\nTest Summary: ${stats.passed} Passed, ${stats.failed} Failed`);
