/**
 * EventBus - Sistema de eventos pub/sub desacoplado
 * 
 * Permite comunicación entre sistemas sin acoplarlos directamente.
 * Patrón Observer implementado como singleton.
 * 
 * @example
 * EventBus.on('player:moved', (data) => console.log(data));
 * EventBus.emit('player:moved', { x: 10, y: 20 });
 */

class EventBusClass {
    constructor() {
        /** @type {Map<string, Set<Function>>} */
        this.listeners = new Map();
    }

    /**
     * Suscribirse a un evento
     * @param {string} event - Nombre del evento
     * @param {Function} callback - Función a ejecutar cuando se emita el evento
     * @returns {Function} Función para desuscribirse
     */
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }
        this.listeners.get(event).add(callback);
        
        // Retorna función para desuscribirse
        return () => this.off(event, callback);
    }

    /**
     * Desuscribirse de un evento
     * @param {string} event - Nombre del evento
     * @param {Function} callback - Función a remover
     */
    off(event, callback) {
        if (this.listeners.has(event)) {
            this.listeners.get(event).delete(callback);
        }
    }

    /**
     * Emitir un evento con datos opcionales
     * @param {string} event - Nombre del evento
     * @param {*} [data] - Datos a pasar a los listeners
     */
    emit(event, data) {
        if (this.listeners.has(event)) {
            this.listeners.get(event).forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`Error en listener de '${event}':`, error);
                }
            });
        }
    }

    /**
     * Suscribirse a un evento solo una vez
     * @param {string} event - Nombre del evento
     * @param {Function} callback - Función a ejecutar
     */
    once(event, callback) {
        const onceWrapper = (data) => {
            this.off(event, onceWrapper);
            callback(data);
        };
        this.on(event, onceWrapper);
    }

    /**
     * Limpiar todos los listeners de un evento o todos los eventos
     * @param {string} [event] - Nombre del evento (opcional)
     */
    clear(event) {
        if (event) {
            this.listeners.delete(event);
        } else {
            this.listeners.clear();
        }
    }
}

// Singleton - única instancia del EventBus
const EventBus = new EventBusClass();

export default EventBus;
