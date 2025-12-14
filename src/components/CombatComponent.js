export default class CombatComponent {
    constructor() {
        this.name = 'CombatComponent';
        this.active = false;
        this.headNumbers = []; // Array de números (e.g. [-5, 3, 9])
        this.targetNumbers = []; // Array original para resetear si hace falta o mostrar progreso
    }

    getType() {
        return 'CombatComponent';
    }
}
