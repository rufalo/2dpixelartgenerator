class Canvas {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.width = 64;
        this.height = 64;
        this.zoom = 8;
        this.showGrid = false;
        this.imageData = null;
        this.grayscaleData = null; // Store grayscale values (0-255)
        
        this.init();
    }

    init() {
        this.resizeCanvas(this.width, this.height);
        this.clear();
    }

    resizeCanvas(width, height) {
        this.width = width;
        this.height = height;
        
        // Always restore to normal canvas dimensions (preview modes change this temporarily)
        this.canvas.width = width;
        this.canvas.height = height;
        
        // Get image data for pixel manipulation (must be created after setting canvas size)
        this.imageData = this.ctx.createImageData(width, height);
        this.grayscaleData = new Uint8Array(width * height);
        
        // Set display size based on zoom
        this.updateDisplaySize();
        
        this.clear();
    }

    updateDisplaySize() {
        // Adjust canvas display size based on preview mode
        // For now, just use zoom - preview modes will be handled in rendering
        this.canvas.style.width = (this.width * this.zoom) + 'px';
        this.canvas.style.height = (this.height * this.zoom) + 'px';
        if (this.imageData) {
            this.draw();
        }
    }

    setZoom(zoom) {
        this.zoom = Math.max(1, Math.min(20, zoom));
        this.updateDisplaySize();
    }

    setGrid(show) {
        this.showGrid = show;
        this.draw();
    }

    getPixel(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
            return null;
        }
        
        const index = (y * this.width + x) * 4;
        return {
            r: this.imageData.data[index],
            g: this.imageData.data[index + 1],
            b: this.imageData.data[index + 2],
            a: this.imageData.data[index + 3]
        };
    }

    setPixel(x, y, r, g, b, a = 255) {
        // Use actual canvas dimensions (may be larger in preview modes)
        const canvasWidth = this.canvas.width;
        const canvasHeight = this.canvas.height;
        
        if (x < 0 || x >= canvasWidth || y < 0 || y >= canvasHeight) {
            return;
        }
        
        const index = (y * canvasWidth + x) * 4;
        this.imageData.data[index] = r;
        this.imageData.data[index + 1] = g;
        this.imageData.data[index + 2] = b;
        this.imageData.data[index + 3] = a;
    }

    setPixelGrayscale(x, y, value) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
            return;
        }
        
        const index = y * this.width + x;
        this.grayscaleData[index] = Math.max(0, Math.min(255, value));
    }

    setPixelColor(x, y, color) {
        const r = parseInt(color.substr(1, 2), 16);
        const g = parseInt(color.substr(3, 2), 16);
        const b = parseInt(color.substr(5, 2), 16);
        this.setPixel(x, y, r, g, b);
    }

    clear(color = '#ffffff') {
        const r = parseInt(color.substr(1, 2), 16);
        const g = parseInt(color.substr(3, 2), 16);
        const b = parseInt(color.substr(5, 2), 16);
        
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                this.setPixel(x, y, r, g, b, 255);
                this.grayscaleData[y * this.width + x] = 255;
            }
        }
        this.draw();
    }

    getGrayscaleData() {
        return new Uint8Array(this.grayscaleData); // Return a copy
    }

    setGrayscaleData(data) {
        this.grayscaleData = new Uint8Array(data);
    }

    hexToRgb(hex) {
        return {
            r: parseInt(hex.substr(1, 2), 16),
            g: parseInt(hex.substr(3, 2), 16),
            b: parseInt(hex.substr(5, 2), 16)
        };
    }

    rgbToHex(rgb) {
        const r = rgb.r.toString(16).padStart(2, '0');
        const g = rgb.g.toString(16).padStart(2, '0');
        const b = rgb.b.toString(16).padStart(2, '0');
        return `#${r}${g}${b}`;
    }

    // Apply colors to grayscale data using gradient system
    applyColorsToGrayscale(grayscaleData, gradientConfig, previewMode = 'normal') {
        this.setGrayscaleData(grayscaleData);
        
        // Map grayscale values to colors using gradient
        if (previewMode === 'normal') {
            this.applyGradientNormal(gradientConfig);
        } else if (previewMode === 'tiled') {
            this.applyGradientTiled(gradientConfig, 3);
        } else if (previewMode === 'mirrored') {
            this.applyGradientMirrored(gradientConfig);
        }
        
        this.draw();
    }

    // Interpolate color from gradient stops based on position (0-255 for grayscale, 0-100 for positional)
    interpolateGradient(position, stops) {
        // Sort stops by position
        const sortedStops = [...stops].sort((a, b) => a.position - b.position);
        
        // Clamp position to valid range
        const minPos = sortedStops[0].position;
        const maxPos = sortedStops[sortedStops.length - 1].position;
        const clampedPos = Math.max(minPos, Math.min(maxPos, position));
        
        // Find the two stops that bracket the position
        let stopIndex = 0;
        for (let i = 0; i < sortedStops.length - 1; i++) {
            if (clampedPos >= sortedStops[i].position && clampedPos <= sortedStops[i + 1].position) {
                stopIndex = i;
                break;
            }
        }
        
        const stop1 = sortedStops[stopIndex];
        const stop2 = sortedStops[stopIndex + 1];
        
        // If exactly on a stop, return that color
        if (clampedPos === stop1.position) {
            return this.hexToRgb(stop1.color);
        }
        if (clampedPos === stop2.position) {
            return this.hexToRgb(stop2.color);
        }
        
        // Linear interpolation between the two stops
        const range = stop2.position - stop1.position;
        const t = (clampedPos - stop1.position) / range;
        
        const color1 = this.hexToRgb(stop1.color);
        const color2 = this.hexToRgb(stop2.color);
        
        return {
            r: Math.floor(color1.r + (color2.r - color1.r) * t),
            g: Math.floor(color1.g + (color2.g - color1.g) * t),
            b: Math.floor(color1.b + (color2.b - color1.b) * t)
        };
    }

    applyGradientNormal(gradientConfig) {
        // Restore original canvas dimensions if needed
        if (this.canvas.width !== this.width || this.canvas.height !== this.height) {
            this.canvas.width = this.width;
            this.canvas.height = this.height;
            this.imageData = this.ctx.createImageData(this.width, this.height);
        }
        
        const { stops, mode } = gradientConfig;
        
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                let position;
                
                if (mode === 'grayscale') {
                    // Use grayscale value directly (0-255)
                    position = this.grayscaleData[y * this.width + x];
                } else if (mode === 'horizontal') {
                    // Position based on x coordinate (0-100%)
                    position = (x / this.width) * 255;
                } else if (mode === 'vertical') {
                    // Position based on y coordinate (0-100%)
                    position = (y / this.height) * 255;
                } else if (mode === 'radial') {
                    // Position based on distance from center (0-100%)
                    const cx = this.width / 2;
                    const cy = this.height / 2;
                    const dx = x - cx;
                    const dy = y - cy;
                    const maxDist = Math.sqrt(cx * cx + cy * cy);
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    position = (dist / maxDist) * 255;
                } else {
                    // Default to grayscale
                    position = this.grayscaleData[y * this.width + x];
                }
                
                const color = this.interpolateGradient(position, stops);
                this.setPixel(x, y, color.r, color.g, color.b);
            }
        }
        
        // Update display size
        this.canvas.style.width = (this.width * this.zoom) + 'px';
        this.canvas.style.height = (this.height * this.zoom) + 'px';
    }
    
    // Legacy function - kept for backward compatibility
    applyColorsNormal(colors) {
        const stops = [
            { id: 0, position: 0, color: colors[0] ? this.rgbToHex(colors[0]) : '#000000', locked: false },
            { id: 1, position: 255, color: colors[1] ? this.rgbToHex(colors[1]) : '#ffffff', locked: false }
        ];
        this.applyGradientNormal({ stops, mode: 'grayscale' });
    }

    applyGradientTiled(gradientConfig, gridSize) {
        // Store original dimensions (this.width/this.height are the base tile dimensions)
        const tileWidth = this.width;
        const tileHeight = this.height;
        const totalWidth = tileWidth * gridSize;
        const totalHeight = tileHeight * gridSize;
        
        // Resize canvas for tiled view
        this.canvas.width = totalWidth;
        this.canvas.height = totalHeight;
        this.imageData = this.ctx.createImageData(totalWidth, totalHeight);
        
        const { stops, mode } = gradientConfig;
        
        // Draw tiles
        for (let ty = 0; ty < gridSize; ty++) {
            for (let tx = 0; tx < gridSize; tx++) {
                for (let y = 0; y < tileHeight; y++) {
                    for (let x = 0; x < tileWidth; x++) {
                        const srcIndex = y * tileWidth + x;
                        const grayValue = this.grayscaleData[srcIndex];
                        
                        let position;
                        if (mode === 'grayscale') {
                            position = grayValue;
                        } else if (mode === 'horizontal') {
                            position = (x / tileWidth) * 255;
                        } else if (mode === 'vertical') {
                            position = (y / tileHeight) * 255;
                        } else if (mode === 'radial') {
                            const cx = tileWidth / 2;
                            const cy = tileHeight / 2;
                            const dx = x - cx;
                            const dy = y - cy;
                            const maxDist = Math.sqrt(cx * cx + cy * cy);
                            const dist = Math.sqrt(dx * dx + dy * dy);
                            position = (dist / maxDist) * 255;
                        } else {
                            position = grayValue;
                        }
                        
                        const color = this.interpolateGradient(position, stops);
                        
                        const destX = tx * tileWidth + x;
                        const destY = ty * tileHeight + y;
                        this.setPixel(destX, destY, color.r, color.g, color.b);
                    }
                }
            }
        }
        
        // Update display size
        this.canvas.style.width = (totalWidth * this.zoom) + 'px';
        this.canvas.style.height = (totalHeight * this.zoom) + 'px';
    }
    
    // Legacy function - kept for backward compatibility
    applyColorsTiled(colors, gridSize) {
        const stops = [
            { id: 0, position: 0, color: colors[0] ? this.rgbToHex(colors[0]) : '#000000', locked: false },
            { id: 1, position: 255, color: colors[1] ? this.rgbToHex(colors[1]) : '#ffffff', locked: false }
        ];
        this.applyGradientTiled({ stops, mode: 'grayscale' }, gridSize);
    }

    applyGradientMirrored(gradientConfig) {
        // Use original dimensions (this.width/this.height are the base tile dimensions)
        const tileWidth = this.width;
        const tileHeight = this.height;
        const totalWidth = tileWidth * 2;
        const totalHeight = tileHeight * 2;
        
        // Resize canvas for mirrored view
        this.canvas.width = totalWidth;
        this.canvas.height = totalHeight;
        this.imageData = this.ctx.createImageData(totalWidth, totalHeight);
        
        const { stops, mode } = gradientConfig;
        
        // Helper function to draw a tile (original or mirrored)
        const drawGradientTile = (offsetX, offsetY, flipX, flipY) => {
            for (let y = 0; y < tileHeight; y++) {
                for (let x = 0; x < tileWidth; x++) {
                    const srcX = flipX ? (tileWidth - 1 - x) : x;
                    const srcY = flipY ? (tileHeight - 1 - y) : y;
                    const srcIndex = srcY * tileWidth + srcX;
                    const grayValue = this.grayscaleData[srcIndex];
                    
                    let position;
                    if (mode === 'grayscale') {
                        position = grayValue;
                    } else if (mode === 'horizontal') {
                        position = (x / tileWidth) * 255;
                    } else if (mode === 'vertical') {
                        position = (y / tileHeight) * 255;
                    } else if (mode === 'radial') {
                        const cx = tileWidth / 2;
                        const cy = tileHeight / 2;
                        const dx = x - cx;
                        const dy = y - cy;
                        const maxDist = Math.sqrt(cx * cx + cy * cy);
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        position = (dist / maxDist) * 255;
                    } else {
                        position = grayValue;
                    }
                    
                    const color = this.interpolateGradient(position, stops);
                    this.setPixel(offsetX + x, offsetY + y, color.r, color.g, color.b);
                }
            }
        };
        
        // Top-left: original
        drawGradientTile(0, 0, false, false);
        // Top-right: mirrored horizontally
        drawGradientTile(tileWidth, 0, true, false);
        // Bottom-left: mirrored vertically
        drawGradientTile(0, tileHeight, false, true);
        // Bottom-right: mirrored both
        drawGradientTile(tileWidth, tileHeight, true, true);
        
        // Update display size
        this.canvas.style.width = (totalWidth * this.zoom) + 'px';
        this.canvas.style.height = (totalHeight * this.zoom) + 'px';
    }
    
    // Legacy function - kept for backward compatibility
    applyColorsMirrored(colors) {
        const stops = [
            { id: 0, position: 0, color: colors[0] ? this.rgbToHex(colors[0]) : '#000000', locked: false },
            { id: 1, position: 255, color: colors[1] ? this.rgbToHex(colors[1]) : '#ffffff', locked: false }
        ];
        this.applyGradientMirrored({ stops, mode: 'grayscale' });
    }

    mapGrayscaleToColor(grayValue, colors) {
        if (colors.length === 1) {
            return colors[0];
        }
        
        // Map 0-255 to color gradient
        const t = grayValue / 255;
        const segmentCount = colors.length - 1;
        const segmentIndex = Math.min(Math.floor(t * segmentCount), segmentCount - 1);
        const segmentT = (t * segmentCount) - segmentIndex;
        
        const c1 = colors[segmentIndex];
        const c2 = colors[segmentIndex + 1];
        
        return {
            r: Math.floor(c1.r + (c2.r - c1.r) * segmentT),
            g: Math.floor(c1.g + (c2.g - c1.g) * segmentT),
            b: Math.floor(c1.b + (c2.b - c1.b) * segmentT)
        };
    }

    draw() {
        // Put image data to canvas (only if imageData exists)
        if (!this.imageData) {
            return;
        }
        this.ctx.putImageData(this.imageData, 0, 0);
        
        // Draw grid if enabled (only in normal mode with matching dimensions)
        if (this.showGrid && this.canvas.width === this.width && this.canvas.height === this.height) {
            this.drawGrid();
        }
    }

    drawGrid() {
        this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
        this.ctx.lineWidth = 0.5;
        
        // Vertical lines
        for (let x = 0; x <= this.width; x++) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.height);
            this.ctx.stroke();
        }
        
        // Horizontal lines
        for (let y = 0; y <= this.height; y++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.width, y);
            this.ctx.stroke();
        }
    }

    getImageDataArray() {
        return Array.from(this.imageData.data);
    }

    setImageDataArray(pixelArray) {
        this.imageData.data.set(pixelArray);
        
        // Extract grayscale from RGB data
        for (let i = 0; i < pixelArray.length; i += 4) {
            const r = pixelArray[i];
            const g = pixelArray[i + 1];
            const b = pixelArray[i + 2];
            const gray = Math.floor(0.299 * r + 0.587 * g + 0.114 * b);
            this.grayscaleData[i / 4] = gray;
        }
        
        this.draw();
    }

    getCanvasCoords(event) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        const x = Math.floor((event.clientX - rect.left) * scaleX);
        const y = Math.floor((event.clientY - rect.top) * scaleY);
        
        return { x, y };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Canvas;
}
