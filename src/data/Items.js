export const ITEM_TYPES = {
    POTION: 'POTION',
    SCROLL: 'SCROLL',
    KEY: 'KEY',
    ARTIFACT: 'ARTIFACT'
};

export const ITEMS = {
    // === CONSUMABLES ===
    POTION_HP: {
        id: 'POTION_HP',
        type: ITEM_TYPES.POTION,
        name: 'Poción Salud',
        icon: '🧪',
        color: '#ff4444',
        description: 'Recupera 3 corazones.',
        effect: { type: 'HEAL', value: 3 }
    },
    POTION_MANA: {
        id: 'POTION_MANA',
        type: ITEM_TYPES.POTION,
        name: 'Éter',
        icon: '💧',
        color: '#4444ff',
        description: 'Recarga 50% de energía.',
        effect: { type: 'CHARGE', value: 50 }
    },

    // === SCROLLS ===
    SCROLL_FIRE: {
        id: 'SCROLL_FIRE',
        type: ITEM_TYPES.SCROLL,
        name: 'Pergamino Ígneo',
        icon: '📜',
        color: '#ff8800',
        description: 'Daña a todos los enemigos visibles.',
        effect: { type: 'AOE_DAMAGE', value: 5 }
    },

    // === KEY ITEMS ===
    KEY_BOSS: {
        id: 'KEY_BOSS',
        type: ITEM_TYPES.KEY,
        name: 'Llave Maestra',
        icon: '🔑',
        color: '#ffd700',
        description: 'Abre la puerta del jefe.',
        effect: { type: 'UNLOCK_BOSS' }
    }
};

export const LOOT_TABLE_COMMON = [
    { item: ITEMS.POTION_HP, weight: 50 },
    { item: ITEMS.POTION_MANA, weight: 30 },
    { item: ITEMS.SCROLL_FIRE, weight: 10 }
];

export function getRandomLoot() {
    const roll = Math.random() * 100;
    let accumulated = 0;
    for (const entry of LOOT_TABLE_COMMON) {
        accumulated += entry.weight;
        if (roll < accumulated) return entry.item;
    }
    return ITEMS.POTION_HP; // Fallback
}
