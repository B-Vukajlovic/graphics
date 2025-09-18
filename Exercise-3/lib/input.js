class Input {
    constructor() {
        this.isDragging = false;
        this.activeKeys = new Map(); // To track multiple active keys
        this.keyRepeatRate = 50;     // ms, adjustable if needed
    }

    onMouseDrag(callback) {
        let prevPos = { x: 0, y: 0 };

        const onMouseDown = (e) => {
            e.preventDefault();
            this.isDragging = true;
            prevPos = { x: e.clientX, y: e.clientY };
        };

        const onMouseMove = (e) => {
            if (!this.isDragging) return;
            const deltaPos = {
                x: e.clientX - prevPos.x,
                y: e.clientY - prevPos.y
            };

            callback({
                currentPos: { x: e.clientX, y: e.clientY },
                deltaPos
            });

            prevPos = { x: e.clientX, y: e.clientY };
        };

        const onMouseUp = () => {
            this.isDragging = false;
        };

        document.addEventListener('mousedown', onMouseDown);
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    }

    onKeyInput(key, callback, repeatRate = this.keyRepeatRate) {
        const keyDownHandler = (e) => {
            if (e.key !== key || this.activeKeys.has(key)) return;

            callback(e); // fire immediately
            const intervalId = setInterval(() => callback(e), repeatRate);
            this.activeKeys.set(key, intervalId);
        };

        const keyUpHandler = (e) => {
            if (e.key !== key) return;

            const intervalId = this.activeKeys.get(key);
            if (intervalId) {
                clearInterval(intervalId);
                this.activeKeys.delete(key);
            }
        };

        document.addEventListener('keydown', keyDownHandler);
        document.addEventListener('keyup', keyUpHandler);
    }
}

export {Input};
