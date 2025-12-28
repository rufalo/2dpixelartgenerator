class DrawingTools {
    constructor(canvas) {
        this.canvas = canvas;
        this.currentTool = 'pencil';
        this.currentColor = '#000000';
        this.isDrawing = false;
        this.startX = 0;
        this.startY = 0;
        
        this.setupEventListeners();
    }

    setTool(tool) {
        this.currentTool = tool;
    }

    setColor(color) {
        this.currentColor = color;
    }

    setupEventListeners() {
        // Mouse events
        this.canvas.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        this.canvas.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        this.canvas.canvas.addEventListener('mouseup', (e) => this.onMouseUp(e));
        this.canvas.canvas.addEventListener('mouseleave', (e) => this.onMouseLeave(e));
    }

    onMouseDown(e) {
        this.isDrawing = true;
        const coords = this.canvas.getCanvasCoords(e);
        this.startX = coords.x;
        this.startY = coords.y;
        
        this.handleToolAction(coords.x, coords.y);
    }

    onMouseMove(e) {
        if (!this.isDrawing) return;
        
        const coords = this.canvas.getCanvasCoords(e);
        this.handleToolAction(coords.x, coords.y);
    }

    onMouseUp(e) {
        if (this.isDrawing && (this.currentTool === 'rectangle' || this.currentTool === 'circle' || this.currentTool === 'line')) {
            const coords = this.canvas.getCanvasCoords(e);
            this.finishShape(coords.x, coords.y);
        }
        this.isDrawing = false;
    }

    onMouseLeave(e) {
        this.isDrawing = false;
    }

    handleToolAction(x, y) {
        switch (this.currentTool) {
            case 'pencil':
                this.canvas.setPixelColor(x, y, this.currentColor);
                this.canvas.draw();
                break;
            case 'eraser':
                this.canvas.setPixel(x, y, 255, 255, 255);
                this.canvas.draw();
                break;
            case 'fill':
                const pixel = this.canvas.getPixel(x, y);
                if (pixel) {
                    this.canvas.fill(x, y, pixel, this.currentColor);
                }
                this.isDrawing = false;
                break;
            case 'rectangle':
            case 'circle':
            case 'line':
                // Shape tools are handled in finishShape
                break;
        }
    }

    finishShape(endX, endY) {
        const startX = this.startX;
        const startY = this.startY;
        
        switch (this.currentTool) {
            case 'rectangle':
                this.drawRectangle(startX, startY, endX, endY);
                break;
            case 'circle':
                this.drawCircle(startX, startY, endX, endY);
                break;
            case 'line':
                this.drawLine(startX, startY, endX, endY);
                break;
        }
        
        this.canvas.draw();
    }

    drawRectangle(x1, y1, x2, y2) {
        const minX = Math.min(x1, x2);
        const maxX = Math.max(x1, x2);
        const minY = Math.min(y1, y2);
        const maxY = Math.max(y1, y2);
        
        for (let y = minY; y <= maxY; y++) {
            for (let x = minX; x <= maxX; x++) {
                if (x === minX || x === maxX || y === minY || y === maxY) {
                    this.canvas.setPixelColor(x, y, this.currentColor);
                }
            }
        }
    }

    drawCircle(x1, y1, x2, y2) {
        const centerX = x1;
        const centerY = y1;
        const radius = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
        
        const r = parseInt(this.currentColor.substr(1, 2), 16);
        const g = parseInt(this.currentColor.substr(3, 2), 16);
        const b = parseInt(this.currentColor.substr(5, 2), 16);
        
        for (let y = Math.max(0, Math.floor(centerY - radius)); y <= Math.min(this.canvas.height - 1, Math.ceil(centerY + radius)); y++) {
            for (let x = Math.max(0, Math.floor(centerX - radius)); x <= Math.min(this.canvas.width - 1, Math.ceil(centerX + radius)); x++) {
                const dist = Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2));
                if (Math.abs(dist - radius) < 0.5) {
                    this.canvas.setPixel(x, y, r, g, b);
                }
            }
        }
    }

    drawLine(x1, y1, x2, y2) {
        const dx = Math.abs(x2 - x1);
        const dy = Math.abs(y2 - y1);
        const sx = x1 < x2 ? 1 : -1;
        const sy = y1 < y2 ? 1 : -1;
        let err = dx - dy;
        
        let x = x1;
        let y = y1;
        
        const r = parseInt(this.currentColor.substr(1, 2), 16);
        const g = parseInt(this.currentColor.substr(3, 2), 16);
        const b = parseInt(this.currentColor.substr(5, 2), 16);
        
        while (true) {
            this.canvas.setPixel(x, y, r, g, b);
            
            if (x === x2 && y === y2) break;
            
            const e2 = 2 * err;
            if (e2 > -dy) {
                err -= dy;
                x += sx;
            }
            if (e2 < dx) {
                err += dx;
                y += sy;
            }
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DrawingTools;
}

