/**
 * Equation Database - BEAST MODE EDITION
 * * Categories included:
 * - Basic Arithmetic & Negatives
 * - Algebra (Linear Equations)
 * - Geometry (Sides, Angles)
 * - Calculus (Derivatives, Limits, Integrals concept)
 * - Trigonometry (Sin, Cos, Tan)
 * - Logic & Sequences
 * - Science & General Culture
 */

export const EQUATION_DB = {
    // --- ZERO (0) ---
    "0": {
        "1": [
            // Aritmética Básica
            { operand1: 0, operand2: 0, operator: '+', result: 0 },
            { operand1: 15, operand2: 15, operator: '-', result: 0 },
            { operand1: 0, operand2: 99, operator: '×', result: 0 },
            { operand1: 0, operand2: 12, operator: '÷', result: 0 },
            // Negativos
            { operand1: -5, operand2: -5, operator: '+', result: 0 },
            { operand1: -8, operand2: 8, operator: '+', result: 0 },
            // Decimales
            { display: "0.5 - 0.5", result: 0 }
        ],
        "2": [
            // Combinadas y Visuales
            { display: "100 - 50 - 50", result: 0 },
            { display: "5 × (3 - 3)", result: 0 },
            { display: "123 × 0", result: 0 },
            { display: "(-10) + 10", result: 0 },
            { display: "5 + (-5)", result: 0 },
            { display: "|-5| - 5", result: 0 }, // Valor absoluto
            // Ecuaciones (Hallar x)
            { display: "x + 8 = 8", result: 0 },
            { display: "2x = 0", result: 0 },
            // Texto / Lógica
            { display: { es: "Caras de una esfera", en: "Faces of a sphere" }, result: 0 },
            { display: { es: "Número de esquinas en un círculo", en: "Corners in a circle" }, result: 0 }
        ],
        "3": [
            // Matemática Avanzada
            { display: "sin(0) + cos(90°)", result: 0 },
            { display: "ln(1)", result: 0 }, // Log natural de 1
            { display: "log₁₀(1)", result: 0 },
            { display: "0!", result: 1 }, // TRAMPA: 0! es 1. (No incluir aquí, movido a 1)
            { display: "d/dx (5)", result: 0 }, // Derivada de una constante
            { display: "lim(x→∞) 1/x", result: 0 }, // Límite
            { display: "(-2) × 0 × 500", result: 0 },
            { display: "∛0", result: 0 }
        ],
        "5": [
            // Cultura y Ciencia
            { display: { es: "Grados Kelvin en el Cero Absoluto", en: "Kelvin at Absolute Zero" }, result: 0 },
            { display: { es: "Masa en reposo de un fotón", en: "Rest mass of a photon" }, result: 0 },
            { display: { es: "Altura sobre el nivel del mar de una playa", en: "Elevation of sea level" }, result: 0 },
            { display: { es: "Suma de ángulos de un polígono de 2 lados", en: "Sum of angles of a 2-sided polygon" }, result: 0 }
        ]
    },

    // --- ONE (1) ---
    "1": {
        "1": [
            { operand1: 0, operand2: 1, operator: '+', result: 1 },
            { operand1: 100, operand2: 99, operator: '-', result: 1 },
            { operand1: 1, operand2: 1, operator: '×', result: 1 },
            { operand1: 7, operand2: 7, operator: '÷', result: 1 },
            { operand1: -4, operand2: 5, operator: '+', result: 1 },
            { operand1: 0.5, operand2: 2, operator: '×', result: 1 }
        ],
        "2": [
            { display: "1000 ÷ 1000", result: 1 },
            { display: "½ + ½", result: 1 },
            { display: "3 - 2 + 1 - 1", result: 1 },
            { display: "(-9) + 10", result: 1 },
            { display: "5⁰", result: 1 }, // Potencia cero
            { display: "0!", result: 1 }, // Factorial de 0
            // Ecuaciones
            { display: "2x - 2 = 0", result: 1 },
            { display: "x² = 1 (x>0)", result: 1 },
            // Texto
            { display: { es: "El número de la unidad", en: "The unit number" }, result: 1 },
            { display: { es: "Lunas de la Tierra", en: "Earth's moons" }, result: 1 }
        ],
        "3": [
            { display: "tan(45°)", result: 1 },
            { display: "sin²(θ) + cos²(θ)", result: 1 }, // Identidad trigonométrica
            { display: "e⁰", result: 1 },
            { display: "-e^{i\\pi}", result: 1 }, // Identidad de Euler
            { display: "0.999...", result: 1 }, // Serie infinita
            { display: "(-1)⁴", result: 1 },
            { display: "mod(5, 4)", result: 1 } // Módulo/Residuo
        ],
        "5": [
            { display: { es: "Número atómico del Hidrógeno", en: "Atomic number of Hydrogen" }, result: 1 },
            { display: { es: "Dimensiones de una línea", en: "Dimensions of a line" }, result: 1 },
            { display: { es: "Posición del Oro en el podio", en: "Gold medal position" }, result: 1 },
            { display: { es: "Neutralidad del pH del agua (÷7)", en: "Water pH neutrality (÷7)" }, result: 1 } // pH 7 / 7 = 1
        ]
    },

    // --- TWO (2) ---
    "2": {
        "1": [
            { operand1: 1, operand2: 1, operator: '+', result: 2 },
            { operand1: 8, operand2: 4, operator: '÷', result: 2 },
            { operand1: 2, operand2: 1, operator: '×', result: 2 },
            { operand1: -3, operand2: 5, operator: '+', result: 2 },
            { operand1: 10, operand2: 8, operator: '-', result: 2 }
        ],
        "2": [
            { display: "√4", result: 2 },
            { display: "1.5 + 0.5", result: 2 },
            { display: "10 ÷ 5", result: 2 },
            { display: "(-8) + 10", result: 2 },
            { display: "4 + (-2)", result: 2 },
            // Ecuaciones
            { display: "x + x = 4", result: 2 },
            { display: "x³ = 8", result: 2 },
            // Texto
            { display: { es: "Ruedas de una bicicleta", en: "Bicycle wheels" }, result: 2 },
            { display: { es: "El único primo par", en: "The only even prime" }, result: 2 }
        ],
        "3": [
            { display: "log₂(4)", result: 2 },
            { display: "2!", result: 2 },
            { display: "-2 × -1", result: 2 },
            { display: "(sin(90°) × 2)", result: 2 },
            { display: "lim(x→2) x", result: 2 },
            { display: "∛8", result: 2 },
            { display: "4! ÷ 12", result: 2 }
        ],
        "5": [
            { display: { es: "Número de cadenas en el ADN", en: "Strands in DNA" }, result: 2 },
            { display: { es: "Código binario (base)", en: "Binary code (base)" }, result: 2 },
            { display: { es: "Polos magnéticos de un imán", en: "Magnetic poles" }, result: 2 },
            { display: { es: "Quarks 'Up' en un protón", en: "Up quarks in a proton" }, result: 2 }
        ]
    },

    // --- THREE (3) ---
    "3": {
        "1": [
            { operand1: 1, operand2: 2, operator: '+', result: 3 },
            { operand1: 9, operand2: 3, operator: '÷', result: 3 },
            { operand1: 1, operand2: 3, operator: '×', result: 3 },
            { operand1: -2, operand2: 5, operator: '+', result: 3 },
            { operand1: 6, operand2: 2, operator: '÷', result: 3 }
        ],
        "2": [
            { display: "√9", result: 3 },
            { display: "2² - 1", result: 3 },
            { display: "10 - 7", result: 3 },
            { display: "(-7) + 10", result: 3 },
            { display: "9 ÷ 3", result: 3 },
            // Ecuaciones
            { display: "3x = 9", result: 3 },
            { display: "x² - 9 = 0 (x>0)", result: 3 },
            // Texto
            { display: { es: "Lados de un triángulo", en: "Triangle sides" }, result: 3 },
            { display: { es: "Colores primarios luz", en: "Primary light colors" }, result: 3 }
        ],
        "3": [
            { display: "log₂(8)", result: 3 },
            { display: "π (aprox. entero)", result: 3 },
            { display: "⌊π⌋", result: 3 }, // Función piso
            { display: "tan(atan(3))", result: 3 },
            { display: "1 + 1 + 1", result: 3 },
            { display: "2⁰ + 2", result: 3 },
            { display: "√(-3)²", result: 3 } // Raíz de 9 positivo
        ],
        "5": [
            { display: { es: "Dimensiones espaciales perceptibles", en: "Perceptible spatial dimensions" }, result: 3 },
            { display: { es: "Número atómico del Litio", en: "Lithium atomic number" }, result: 3 },
            { display: { es: "Leyes de la robótica de Asimov", en: "Asimov's laws of robotics" }, result: 3 },
            { display: { es: "Leyes de Newton", en: "Newton's laws" }, result: 3 }
        ]
    },

    // --- FOUR (4) ---
    "4": {
        "1": [
            { operand1: 2, operand2: 2, operator: '+', result: 4 },
            { operand1: 8, operand2: 2, operator: '÷', result: 4 },
            { operand1: 20, operand2: 16, operator: '-', result: 4 },
            { operand1: -1, operand2: 5, operator: '+', result: 4 },
            { operand1: 0.5, operand2: 8, operator: '×', result: 4 }
        ],
        "2": [
            { display: "2²", result: 4 },
            { display: "√16", result: 4 },
            { display: "100 ÷ 25", result: 4 },
            { display: "(-6) + 10", result: 4 },
            { display: "2 + 2", result: 4 },
            // Ecuaciones
            { display: "x² = 16 (x>0)", result: 4 },
            { display: "5x = 20", result: 4 },
            // Texto
            { display: { es: "Patas de una mesa estándar", en: "Standard table legs" }, result: 4 },
            { display: { es: "Estaciones del año", en: "Seasons" }, result: 4 }
        ],
        "3": [
            { display: "log₂(16)", result: 4 },
            { display: "(-2)²", result: 4 },
            { display: "4! ÷ 6", result: 4 }, // 24 / 6
            { display: "2 × log₁₀(100)", result: 4 },
            { display: "sin(30°) × 8", result: 4 },
            { display: "∛64", result: 4 }
        ],
        "5": [
            { display: { es: "Cámaras del corazón humano", en: "Human heart chambers" }, result: 4 },
            { display: { es: "Bases nitrogenadas del ADN", en: "DNA nitrogenous bases" }, result: 4 },
            { display: { es: "Número de evangelistas", en: "Number of evangelists" }, result: 4 },
            { display: { es: "Valencia principal del Carbono", en: "Carbon's main valence" }, result: 4 }
        ]
    },

    // --- FIVE (5) ---
    "5": {
        "1": [
            { operand1: 2, operand2: 3, operator: '+', result: 5 },
            { operand1: 25, operand2: 5, operator: '÷', result: 5 },
            { operand1: 1, operand2: 5, operator: '×', result: 5 },
            { operand1: -5, operand2: 10, operator: '+', result: 5 },
            { operand1: 10, operand2: 2, operator: '÷', result: 5 }
        ],
        "2": [
            { display: "10 ÷ 2", result: 5 },
            { display: "√25", result: 5 },
            { display: "2 + 3", result: 5 },
            { display: "(-5) + 10", result: 5 },
            { display: "100 ÷ 20", result: 5 },
            // Ecuaciones
            { display: "2x + 5 = 15", result: 5 },
            { display: "x/5 = 1", result: 5 },
            // Texto
            { display: { es: "Dedos de una mano", en: "Fingers on a hand" }, result: 5 },
            { display: { es: "Anillos olímpicos", en: "Olympic rings" }, result: 5 }
        ],
        "3": [
            { display: "log₂(32)", result: 5 },
            { display: "Fib(5)", result: 5 }, // 1,1,2,3,5
            { display: "120 ÷ 4!", result: 5 }, // 120 / 24
            { display: "Hipotenusa de catetos 3 y 4", result: 5 },
            { display: "(-1) × (-5)", result: 5 },
            { display: "20 × 0.25", result: 5 }
        ],
        "5": [
            { display: { es: "Sólidos Platónicos", en: "Platonic Solids" }, result: 5 },
            { display: { es: "Océanos del mundo", en: "World oceans" }, result: 5 },
            { display: { es: "Número atómico del Boro", en: "Boron atomic number" }, result: 5 },
            { display: { es: "Categoría máxima de huracanes", en: "Max hurricane category" }, result: 5 }
        ]
    },

    // --- SIX (6) ---
    "6": {
        "1": [
            { operand1: 3, operand2: 3, operator: '+', result: 6 },
            { operand1: 36, operand2: 6, operator: '÷', result: 6 },
            { operand1: 2, operand2: 3, operator: '×', result: 6 },
            { operand1: 12, operand2: 2, operator: '÷', result: 6 },
            { operand1: -4, operand2: 10, operator: '+', result: 6 }
        ],
        "2": [
            { display: "3!", result: 6 }, // 1x2x3
            { display: "2 × 3", result: 6 },
            { display: "√36", result: 6 },
            { display: "18 ÷ 3", result: 6 },
            { display: "(-4) + 10", result: 6 },
            // Ecuaciones
            { display: "x² = 36 (x>0)", result: 6 },
            { display: "2x = 12", result: 6 },
            // Texto
            { display: { es: "Lados de un hexágono", en: "Hexagon sides" }, result: 6 },
            { display: { es: "Media docena", en: "Half a dozen" }, result: 6 }
        ],
        "3": [
            { display: "log₂(64)", result: 6 },
            { display: "3! × 1", result: 6 },
            { display: "(-2) × (-3)", result: 6 },
            { display: "Perfect Number #1", result: 6 },
            { display: "Sum(1, 2, 3)", result: 6 },
            { display: "∛216", result: 6 }
        ],
        "5": [
            { display: { es: "Número atómico del Carbono", en: "Carbon atomic number" }, result: 6 },
            { display: { es: "Patas de un insecto", en: "Insect legs" }, result: 6 },
            { display: { es: "Caras de un cubo", en: "Faces of a cube" }, result: 6 },
            { display: { es: "Cuerdas de guitarra estándar", en: "Standard guitar strings" }, result: 6 }
        ]
    },

    // --- SEVEN (7) ---
    "7": {
        "1": [
            { operand1: 3, operand2: 4, operator: '+', result: 7 },
            { operand1: 49, operand2: 7, operator: '÷', result: 7 },
            { operand1: 1, operand2: 7, operator: '×', result: 7 },
            { operand1: 14, operand2: 2, operator: '÷', result: 7 },
            { operand1: -3, operand2: 10, operator: '+', result: 7 }
        ],
        "2": [
            { display: "√49", result: 7 },
            { display: "3.5 × 2", result: 7 },
            { display: "21 ÷ 3", result: 7 },
            { display: "(-3) + 10", result: 7 },
            { display: "1 + 2 + 4", result: 7 },
            // Ecuaciones
            { display: "x - 3 = 4", result: 7 },
            { display: "7x = 49", result: 7 },
            // Texto
            { display: { es: "Días de la semana", en: "Days of the week" }, result: 7 },
            { display: { es: "Colores del arcoíris", en: "Rainbow colors" }, result: 7 }
        ],
        "3": [
            { display: "log₇(49) + 5", result: 7 }, // 2 + 5
            { display: "7! ÷ 6!", result: 7 },
            { display: "10sin(45° aprox)", result: 7 }, // 7.07 (Quizas muy ambiguo, mejor quitar)
            { display: "2³ - 1", result: 7 }, // Mersenne Prime
            { display: "(-7) × (-1)", result: 7 },
            { display: "floor(e²)", result: 7 } // e^2 = 7.389
        ],
        "5": [
            { display: { es: "Número atómico del Nitrógeno", en: "Nitrogen atomic number" }, result: 7 },
            { display: { es: "Maravillas del Mundo Antiguo", en: "Wonders of the Ancient World" }, result: 7 },
            { display: { es: "Notas musicales (diatónicas)", en: "Musical notes (diatonic)" }, result: 7 },
            { display: { es: "Ph neutro", en: "Neutral pH" }, result: 7 }
        ]
    },

    // --- EIGHT (8) ---
    "8": {
        "1": [
            { operand1: 4, operand2: 4, operator: '+', result: 8 },
            { operand1: 64, operand2: 8, operator: '÷', result: 8 },
            { operand1: 2, operand2: 4, operator: '×', result: 8 },
            { operand1: 16, operand2: 2, operator: '÷', result: 8 },
            { operand1: -2, operand2: 10, operator: '+', result: 8 }
        ],
        "2": [
            { display: "2³", result: 8 },
            { display: "√64", result: 8 },
            { display: "2 × 4", result: 8 },
            { display: "32 ÷ 4", result: 8 },
            { display: "(-2) + 10", result: 8 },
            // Ecuaciones
            { display: "x³ = 512", result: 8 }, // Difícil
            { display: "2x = 16", result: 8 },
            // Texto
            { display: { es: "Patas de una araña", en: "Spider legs" }, result: 8 },
            { display: { es: "Bits en un Byte", en: "Bits in a Byte" }, result: 8 }
        ],
        "3": [
            { display: "log₂(256)", result: 8 },
            { display: "Fib(6)", result: 8 }, // 1,1,2,3,5,8
            { display: "4! ÷ 3", result: 8 }, // 24 / 3
            { display: "2⁴ ÷ 2", result: 8 },
            { display: "(-2)³ × (-1)", result: 8 },
            { display: "∛512", result: 8 }
        ],
        "5": [
            { display: { es: "Número atómico del Oxígeno", en: "Oxygen atomic number" }, result: 8 },
            { display: { es: "Planetas del sistema solar", en: "Solar system planets" }, result: 8 },
            { display: { es: "Vértices de un cubo", en: "Cube vertices" }, result: 8 },
            { display: { es: "Lados de un octágono", en: "Octagon sides" }, result: 8 }
        ]
    },

    // --- NINE (9) ---
    "9": {
        "1": [
            { operand1: 4, operand2: 5, operator: '+', result: 9 },
            { operand1: 81, operand2: 9, operator: '÷', result: 9 },
            { operand1: 3, operand2: 3, operator: '×', result: 9 },
            { operand1: 18, operand2: 2, operator: '÷', result: 9 },
            { operand1: -1, operand2: 10, operator: '+', result: 9 }
        ],
        "2": [
            { display: "3²", result: 9 },
            { display: "√81", result: 9 },
            { display: "27 ÷ 3", result: 9 },
            { display: "(-1) + 10", result: 9 },
            { display: "4.5 × 2", result: 9 },
            // Ecuaciones
            { display: "3x = 27", result: 9 },
            { display: "x² - 81 = 0 (x>0)", result: 9 },
            // Texto
            { display: { es: "Vidas de un gato (mito)", en: "Cat lives (myth)" }, result: 9 },
            { display: { es: "Jugadores de béisbol", en: "Baseball players" }, result: 9 }
        ],
        "3": [
            { display: "log₃(19683)", result: 9 }, // Extremo
            { display: "3! + 3", result: 9 },
            { display: "(-3)²", result: 9 },
            { display: "∫(0 a 3) 2x dx", result: 9 }, // Integral simple x^2 | 0 a 3 = 9
            { display: "Sum(2, 3, 4)", result: 9 },
            { display: "3 × π (aprox)", result: 9 }
        ],
        "5": [
            { display: { es: "Número atómico del Flúor", en: "Fluorine atomic number" }, result: 9 },
            { display: { es: "Sinfonías completas de Beethoven", en: "Beethoven's full symphonies" }, result: 9 },
            { display: { es: "Círculos del Infierno (Dante)", en: "Circles of Hell (Dante)" }, result: 9 },
            { display: { es: "Meses de gestación humana", en: "Human gestation months" }, result: 9 }
        ]
    }
};