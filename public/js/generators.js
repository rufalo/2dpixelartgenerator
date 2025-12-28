class GenerativeArt {
    constructor(canvas) {
        this.canvas = canvas;
    }

    // Main generate function - dispatches to specific generators
    // All generators now output grayscale (0-255) only
    generate(type, params, grayscaleMode = true) {
        switch(type) {
            case 'brick': return this.generateBrickWall(params);
            case 'stone': return this.generateStone(params);
            case 'wood': return this.generateWood(params);
            case 'grass': return this.generateGrass(params);
            case 'dirt': return this.generateDirt(params);
            case 'stone-floor': return this.generateStoneFloor(params);
            case 'stripes': return this.generateStripes(params);
            case 'checks': return this.generateChecks(params);
            case 'hexagons': return this.generateHexagons(params);
            case 'waves': return this.generateWaves(params);
            case 'voronoi': return this.generateVoronoi(params);
            case 'cellular': return this.generateCellular(params);
            case 'noise': return this.generateNoise(params);
            case 'blue-noise': return this.generateBlueNoise(params);
            default: return this.generateNoise(params);
        }
    }

    // Utility functions
    seededRandom(seed) {
        let value = seed;
        return function() {
            value = (value * 9301 + 49297) % 233280;
            return value / 233280;
        };
    }

    randomColor() {
        const r = Math.floor(Math.random() * 256);
        const g = Math.floor(Math.random() * 256);
        const b = Math.floor(Math.random() * 256);
        return '#' + [r, g, b].map(x => {
            const hex = x.toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        }).join('');
    }

    hexToRgb(hex) {
        return {
            r: parseInt(hex.substr(1, 2), 16),
            g: parseInt(hex.substr(3, 2), 16),
            b: parseInt(hex.substr(5, 2), 16)
        };
    }

    // Simple Perlin-like noise
    noise(x, y, seed) {
        const random = this.seededRandom(seed + Math.floor(x) * 73856093 + Math.floor(y) * 19349663);
        return random();
    }

    // Value noise (simple interpolation-based noise)
    valueNoise(x, y, scale, seed) {
        const xi = Math.floor(x / scale);
        const yi = Math.floor(y / scale);
        const xf = (x / scale) - xi;
        const yf = (y / scale) - yi;
        
        const v1 = this.noise(xi, yi, seed);
        const v2 = this.noise(xi + 1, yi, seed);
        const v3 = this.noise(xi, yi + 1, seed);
        const v4 = this.noise(xi + 1, yi + 1, seed);
        
        // Smooth interpolation
        const i1 = v1 + (v2 - v1) * (xf * xf * (3 - 2 * xf));
        const i2 = v3 + (v4 - v3) * (xf * xf * (3 - 2 * xf));
        return i1 + (i2 - i1) * (yf * yf * (3 - 2 * yf));
    }

    // WALLS - Output grayscale values (0-255)

    generateBrickWall(params) {
        const { brickWidth = 4, brickHeight = 2, mortarWidth = 1, variation = 0.3, seed = 0 } = params;
        const width = this.canvas.width;
        const height = this.canvas.height;
        const random = this.seededRandom(seed);
        
        const brickRowHeight = brickHeight + mortarWidth;
        const brickUnitWidth = brickWidth + mortarWidth;
        
        // Base grayscale values: dark for mortar, lighter for bricks
        const mortarGray = 80;
        const brickGray1 = 140;
        const brickGray2 = 180;
        
        for (let y = 0; y < height; y++) {
            const brickY = Math.floor(y / brickRowHeight);
            const localY = y % brickRowHeight;
            
            const isOddRow = (brickY % 2 === 1);
            const rowOffset = isOddRow ? brickUnitWidth / 2 : 0;
            
            for (let x = 0; x < width; x++) {
                const patternX = ((x - rowOffset) % width + width) % width;
                const brickX = Math.floor(patternX / brickUnitWidth);
                const localX = patternX % brickUnitWidth;
                
                // Mortar (dark)
                if (localY < mortarWidth || localX < mortarWidth) {
                    this.canvas.setPixelGrayscale(x, y, mortarGray);
                } else {
                    // Brick with variation (lighter, with some variation)
                    const varAmount = (random() - 0.5) * variation;
                    const useGray2 = random() > 0.7;
                    const baseGray = useGray2 ? brickGray2 : brickGray1;
                    const gray = Math.max(0, Math.min(255, baseGray + varAmount * 50));
                    this.canvas.setPixelGrayscale(x, y, gray);
                }
            }
        }
        this.canvas.draw();
    }

    generateStone(params) {
        const { stoneSize = 8, noiseScale = 0.1, seed = 0 } = params;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        // Create Voronoi-like cells
        const cellCenters = [];
        const numCells = Math.ceil((width * height) / (stoneSize * stoneSize));
        const random = this.seededRandom(seed);
        
        for (let i = 0; i < numCells; i++) {
            cellCenters.push({
                x: random() * width,
                y: random() * height,
                grayValue: random() > 0.5 ? 120 : 160
            });
        }
        
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                let minDist = Infinity;
                let closestCell = cellCenters[0];
                
                for (const cell of cellCenters) {
                    const dx = x - cell.x;
                    const dy = y - cell.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < minDist) {
                        minDist = dist;
                        closestCell = cell;
                    }
                }
                
                // Add noise variation
                const noise = this.valueNoise(x, y, noiseScale * width, seed);
                const variation = (noise - 0.5) * 40;
                const gray = Math.max(0, Math.min(255, closestCell.grayValue + variation));
                this.canvas.setPixelGrayscale(x, y, gray);
            }
        }
        this.canvas.draw();
    }

    generateWood(params) {
        const { grainDirection = 0, ringSpacing = 4, variation = 0.3, seed = 0 } = params;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        const baseGray = 100;
        const ringGray = 150;
        
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                // Rotate coordinates for grain direction
                const angle = grainDirection * Math.PI / 180;
                const rotX = x * Math.cos(angle) - y * Math.sin(angle);
                const rotY = x * Math.sin(angle) + y * Math.cos(angle);
                
                // Create rings
                const ring = Math.sin(rotY / ringSpacing) * 0.5 + 0.5;
                const noise = this.valueNoise(x, y, 0.05 * width, seed);
                
                // Blend grayscale based on ring pattern
                const blend = ring * (1 - variation) + noise * variation;
                const gray = Math.floor(baseGray + (ringGray - baseGray) * blend);
                this.canvas.setPixelGrayscale(x, y, gray);
            }
        }
        this.canvas.draw();
    }

    // FLOORS

    generateGrass(params) {
        const { density = 0.7, bladeSize = 2, variation = 0.4, seed = 0 } = params;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        const baseGray = 120;
        const bladeGray = 80;
        
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const noise1 = this.valueNoise(x, y, 0.1 * width, seed);
                const noise2 = this.valueNoise(x, y, 0.05 * width, seed + 1000);
                
                // Create grass blade pattern
                const bladeX = x % (bladeSize * 2);
                const isBlade = bladeX < bladeSize && noise1 > (1 - density);
                
                let gray;
                if (isBlade) {
                    const varAmount = (noise2 - 0.5) * variation;
                    gray = Math.max(0, Math.min(255, bladeGray + varAmount * 40));
                } else {
                    gray = Math.max(0, Math.min(255, baseGray + (noise1 - 0.5) * 20));
                }
                
                this.canvas.setPixelGrayscale(x, y, gray);
            }
        }
        this.canvas.draw();
    }

    generateDirt(params) {
        const { grainSize = 3, variation = 0.5, seed = 0 } = params;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        const baseGray = 110;
        
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const noise1 = this.valueNoise(x, y, grainSize, seed);
                const noise2 = this.valueNoise(x, y, grainSize * 2, seed + 5000);
                
                const blend = noise1 * 0.7 + noise2 * 0.3;
                const varAmount = (noise2 - 0.5) * variation * 50;
                const gray = Math.max(0, Math.min(255, baseGray + varAmount));
                
                this.canvas.setPixelGrayscale(x, y, gray);
            }
        }
        this.canvas.draw();
    }

    generateStoneFloor(params) {
        return this.generateStone(params);
    }

    // PATTERNS

    generateStripes(params) {
        const { size = 4, rotation = 0 } = params;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        const gray1 = 255;
        const gray2 = 0;
        const angle = rotation * Math.PI / 180;
        
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const rotX = x * Math.cos(angle) - y * Math.sin(angle);
                const useGray1 = Math.floor(rotX / size) % 2 === 0;
                const gray = useGray1 ? gray1 : gray2;
                this.canvas.setPixelGrayscale(x, y, gray);
            }
        }
        this.canvas.draw();
    }

    generateChecks(params) {
        const { size = 4 } = params;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        const gray1 = 255;
        const gray2 = 0;
        
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const useGray1 = (Math.floor(x / size) + Math.floor(y / size)) % 2 === 0;
                const gray = useGray1 ? gray1 : gray2;
                this.canvas.setPixelGrayscale(x, y, gray);
            }
        }
        this.canvas.draw();
    }

    generateHexagons(params) {
        const { size = 6 } = params;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        const gray1 = 255;
        const gray2 = 0;
        const gray3 = 128;
        
        const h = size * Math.sqrt(3) / 2;
        
        for (let y = 0; y < height; y++) {
            const row = Math.floor(y / h);
            const isOddRow = (row % 2 === 1);
            const rowOffset = isOddRow ? size / 2 : 0;
            const localY = y % h;
            
            for (let x = 0; x < width; x++) {
                const patternX = ((x - rowOffset) % width + width) % width;
                const localX = patternX % size;
                
                // Check if point is inside hexagon
                const centerX = size / 2;
                const centerY = h / 2;
                const dx = Math.abs(localX - centerX);
                const dy = Math.abs(localY - centerY);
                const dist = dx + dy / Math.sqrt(3);
                
                let gray;
                if (dist < size / 2 - 0.5) {
                    gray = gray1;
                } else if (dist < size / 2) {
                    gray = gray3;
                } else {
                    gray = gray2;
                }
                
                this.canvas.setPixelGrayscale(x, y, gray);
            }
        }
        this.canvas.draw();
    }

    generateWaves(params) {
        const { frequency = 2, amplitude = 10, seed = 0 } = params;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        const baseGray = 128;
        const grayRange = 100;
        
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                // Create interference pattern
                const wave1 = Math.sin((x + y) * frequency * 0.1) * amplitude;
                const wave2 = Math.cos((x - y) * frequency * 0.1) * amplitude;
                const value = (wave1 + wave2) / (amplitude * 2);
                const gray = Math.max(0, Math.min(255, baseGray + value * grayRange));
                this.canvas.setPixelGrayscale(x, y, gray);
            }
        }
        this.canvas.draw();
    }

    generateVoronoi(params) {
        const { numPoints = 20, seed = 0 } = params;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        const random = this.seededRandom(seed);
        const points = [];
        
        // Generate random points with grayscale values
        for (let i = 0; i < numPoints; i++) {
            points.push({
                x: random() * width,
                y: random() * height,
                grayValue: Math.floor(random() * 256)
            });
        }
        
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                let minDist = Infinity;
                let closestPoint = points[0];
                
                for (const point of points) {
                    const dx = x - point.x;
                    const dy = y - point.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < minDist) {
                        minDist = dist;
                        closestPoint = point;
                    }
                }
                
                this.canvas.setPixelGrayscale(x, y, closestPoint.grayValue);
            }
        }
        this.canvas.draw();
    }

    generateCellular(params) {
        const { iterations = 3, seed = 0 } = params;
        const width = this.canvas.width;
        const height = this.canvas.height;
        const random = this.seededRandom(seed);
        
        // Initialize with random values
        let grid = [];
        for (let y = 0; y < height; y++) {
            grid[y] = [];
            for (let x = 0; x < width; x++) {
                grid[y][x] = random() > 0.5 ? 1 : 0;
            }
        }
        
        // Apply cellular automata rules (Game of Life-like)
        for (let i = 0; i < iterations; i++) {
            const newGrid = [];
            for (let y = 0; y < height; y++) {
                newGrid[y] = [];
                for (let x = 0; x < width; x++) {
                    let neighbors = 0;
                    for (let dy = -1; dy <= 1; dy++) {
                        for (let dx = -1; dx <= 1; dx++) {
                            if (dx === 0 && dy === 0) continue;
                            const ny = (y + dy + height) % height;
                            const nx = (x + dx + width) % width;
                            neighbors += grid[ny][nx];
                        }
                    }
                    // Rule: cell survives if 2-3 neighbors, or is born if 3 neighbors
                    newGrid[y][x] = (neighbors === 3 || (neighbors === 2 && grid[y][x] === 1)) ? 1 : 0;
                }
            }
            grid = newGrid;
        }
        
        // Render as grayscale (alive = white, dead = black)
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const gray = grid[y][x] * 255;
                this.canvas.setPixelGrayscale(x, y, gray);
            }
        }
        this.canvas.draw();
    }

    generateNoise(params) {
        const { scale = 50, intensity = 50, seed = 0 } = params;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        // Scale controls the noise frequency: smaller scale = finer detail, larger scale = coarser
        // Convert scale from 1-100 range to noise scale (inverse relationship)
        // Lower scale values (1) -> smaller noise scale (finer detail) 
        // Higher scale values (100) -> larger noise scale (coarser detail)
        // Map 1-100 to approximately 1-20 (smaller number = finer detail in valueNoise)
        const noiseScale = 1 + (scale / 5); // 1-100 maps to ~1-21
        
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                // Use value noise with the scale parameter to control frequency
                const noiseValue = this.valueNoise(x, y, noiseScale, seed);
                const normalizedValue = (noiseValue * 255); // Convert 0-1 to 0-255
                const gray = Math.floor(normalizedValue * (intensity / 100));
                this.canvas.setPixelGrayscale(x, y, Math.max(0, Math.min(255, gray)));
            }
        }
        this.canvas.draw();
    }

    generateBlueNoise(params) {
        const { density = 50, radius = 3, seed = 0 } = params;
        const width = this.canvas.width;
        const height = this.canvas.height;
        const random = this.seededRandom(seed);
        
        // Blue noise has points that are evenly spaced but irregularly distributed
        const minDistance = radius; // Minimum distance between points
        
        // Create a pattern where points respect minimum distance (Poisson disk sampling)
        const points = [];
        const attempts = Math.floor((width * height) * (density / 100) * 3);
        
        // Generate candidate points
        for (let i = 0; i < attempts; i++) {
            const x = Math.floor(random() * width);
            const y = Math.floor(random() * height);
            
            // Check if point is far enough from existing points
            let valid = true;
            for (const point of points) {
                const dx = x - point.x;
                const dy = y - point.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < minDistance) {
                    valid = false;
                    break;
                }
            }
            
            if (valid) {
                points.push({ x, y });
            }
        }
        
        // Create distance field and find actual maximum distance
        const distances = [];
        let actualMaxDist = 0;
        
        for (let y = 0; y < height; y++) {
            distances[y] = [];
            for (let x = 0; x < width; x++) {
                let minDist = Infinity;
                
                // Find closest point
                for (const point of points) {
                    const dx = x - point.x;
                    const dy = y - point.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    minDist = Math.min(minDist, dist);
                }
                
                distances[y][x] = minDist;
                actualMaxDist = Math.max(actualMaxDist, minDist);
            }
        }
        
        // Convert to grayscale using actual maximum distance for better contrast
        // Closer to points = brighter, farther = darker
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const normalizedDist = actualMaxDist > 0 ? distances[y][x] / actualMaxDist : 0;
                const gray = Math.floor((1 - normalizedDist) * 255);
                this.canvas.setPixelGrayscale(x, y, Math.max(0, Math.min(255, gray)));
            }
        }
        
        this.canvas.draw();
    }

    // ===================================================================
    // MULTI-STAGE LAYERED GENERATION SYSTEM
    // ===================================================================

    // Generate base noise layer and return as grayscale data array
    generateBaseNoise(type, params) {
        const width = this.canvas.width;
        const height = this.canvas.height;
        const data = new Uint8Array(width * height);

        switch(type) {
            case 'value-noise': {
                const { scale = 50, rotation = 0, seed = 0 } = params;
                const noiseScale = 1 + (scale / 5);
                const angle = rotation * Math.PI / 180;
                
                for (let y = 0; y < height; y++) {
                    for (let x = 0; x < width; x++) {
                        // Apply rotation
                        const cx = width / 2;
                        const cy = height / 2;
                        const rotX = (x - cx) * Math.cos(angle) - (y - cy) * Math.sin(angle) + cx;
                        const rotY = (x - cx) * Math.sin(angle) + (y - cy) * Math.cos(angle) + cy;
                        
                        const noiseValue = this.valueNoise(rotX, rotY, noiseScale, seed);
                        const gray = Math.floor(noiseValue * 255);
                        data[y * width + x] = Math.max(0, Math.min(255, gray));
                    }
                }
                break;
            }
            case 'white-noise': {
                const { seed = 0 } = params;
                const random = this.seededRandom(seed);
                
                for (let y = 0; y < height; y++) {
                    for (let x = 0; x < width; x++) {
                        data[y * width + x] = Math.floor(random() * 256);
                    }
                }
                break;
            }
            case 'blue-noise': {
                const { density = 50, radius = 3, seed = 0 } = params;
                const random = this.seededRandom(seed);
                const minDistance = radius;
                const points = [];
                const attempts = Math.floor((width * height) * (density / 100) * 3);
                
                // Generate points
                for (let i = 0; i < attempts; i++) {
                    const x = Math.floor(random() * width);
                    const y = Math.floor(random() * height);
                    let valid = true;
                    
                    for (const point of points) {
                        const dx = x - point.x;
                        const dy = y - point.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        if (dist < minDistance) {
                            valid = false;
                            break;
                        }
                    }
                    
                    if (valid) {
                        points.push({ x, y });
                    }
                }
                
                // Create distance field
                const distances = [];
                let actualMaxDist = 0;
                
                for (let y = 0; y < height; y++) {
                    distances[y] = [];
                    for (let x = 0; x < width; x++) {
                        let minDist = Infinity;
                        for (const point of points) {
                            const dx = x - point.x;
                            const dy = y - point.y;
                            const dist = Math.sqrt(dx * dx + dy * dy);
                            minDist = Math.min(minDist, dist);
                        }
                        distances[y][x] = minDist;
                        actualMaxDist = Math.max(actualMaxDist, minDist);
                    }
                }
                
                // Convert to grayscale
                for (let y = 0; y < height; y++) {
                    for (let x = 0; x < width; x++) {
                        const normalizedDist = actualMaxDist > 0 ? distances[y][x] / actualMaxDist : 0;
                        const gray = Math.floor((1 - normalizedDist) * 255);
                        data[y * width + x] = Math.max(0, Math.min(255, gray));
                    }
                }
                break;
            }
            default:
                // Default to value noise
                return this.generateBaseNoise('value-noise', params);
        }

        return data;
    }

    // Blend two grayscale data arrays using specified blend mode
    blendLayers(baseData, patternData, blendMode) {
        const width = this.canvas.width;
        const height = this.canvas.height;
        const result = new Uint8Array(width * height);

        for (let i = 0; i < width * height; i++) {
            const base = baseData[i] / 255;
            const pattern = patternData[i] / 255;
            let blended = 0;

            switch(blendMode) {
                case 'multiply':
                    blended = base * pattern;
                    break;
                case 'overlay':
                    blended = base < 0.5 
                        ? 2 * base * pattern 
                        : 1 - 2 * (1 - base) * (1 - pattern);
                    break;
                case 'add':
                    blended = Math.min(1, base + pattern);
                    break;
                case 'screen':
                    blended = 1 - (1 - base) * (1 - pattern);
                    break;
                case 'difference':
                    blended = Math.abs(base - pattern);
                    break;
                case 'mask':
                    // Pattern acts as mask: where pattern is white, show base; where black, show black
                    blended = base * pattern;
                    break;
                default:
                    blended = base;
            }

            result[i] = Math.floor(blended * 255);
        }

        return result;
    }

    // Generate pattern overlay and return as grayscale data array
    generatePattern(type, params, baseLayer) {
        const width = this.canvas.width;
        const height = this.canvas.height;
        const data = new Uint8Array(width * height);

        switch(type) {
            case 'brick-lines': {
                const { brickWidth = 4, brickHeight = 2, mortarWidth = 1, seed = 0 } = params;
                const random = this.seededRandom(seed);
                const brickRowHeight = brickHeight + mortarWidth;
                const brickUnitWidth = brickWidth + mortarWidth;
                
                for (let y = 0; y < height; y++) {
                    const brickY = Math.floor(y / brickRowHeight);
                    const localY = y % brickRowHeight;
                    const isOddRow = (brickY % 2 === 1);
                    const rowOffset = isOddRow ? brickUnitWidth / 2 : 0;
                    
                    for (let x = 0; x < width; x++) {
                        const patternX = ((x - rowOffset) % width + width) % width;
                        const localX = patternX % brickUnitWidth;
                        
                        // Mortar (dark) = 0, Bricks (bright) = 255
                        if (localY < mortarWidth || localX < mortarWidth) {
                            data[y * width + x] = 0;
                        } else {
                            data[y * width + x] = 255;
                        }
                    }
                }
                break;
            }
            case 'stripes': {
                const { size = 4, rotation = 0 } = params;
                const angle = rotation * Math.PI / 180;
                
                for (let y = 0; y < height; y++) {
                    for (let x = 0; x < width; x++) {
                        const rotX = x * Math.cos(angle) - y * Math.sin(angle);
                        const useGray1 = Math.floor(rotX / size) % 2 === 0;
                        data[y * width + x] = useGray1 ? 255 : 0;
                    }
                }
                break;
            }
            case 'checks': {
                const { size = 4 } = params;
                
                for (let y = 0; y < height; y++) {
                    for (let x = 0; x < width; x++) {
                        const useGray1 = (Math.floor(x / size) + Math.floor(y / size)) % 2 === 0;
                        data[y * width + x] = useGray1 ? 255 : 0;
                    }
                }
                break;
            }
            case 'hexagons': {
                const { size = 6 } = params;
                const h = size * Math.sqrt(3) / 2;
                
                for (let y = 0; y < height; y++) {
                    const row = Math.floor(y / h);
                    const isOddRow = (row % 2 === 1);
                    const rowOffset = isOddRow ? size / 2 : 0;
                    const localY = y % h;
                    
                    for (let x = 0; x < width; x++) {
                        const patternX = ((x - rowOffset) % width + width) % width;
                        const localX = patternX % size;
                        const centerX = size / 2;
                        const centerY = h / 2;
                        const dx = Math.abs(localX - centerX);
                        const dy = Math.abs(localY - centerY);
                        const dist = dx + dy / Math.sqrt(3);
                        
                        data[y * width + x] = dist < size / 2 ? 255 : 0;
                    }
                }
                break;
            }
            case 'wood-grain': {
                const { grainDirection = 0, ringSpacing = 4, seed = 0 } = params;
                const angle = grainDirection * Math.PI / 180;
                
                for (let y = 0; y < height; y++) {
                    for (let x = 0; x < width; x++) {
                        const rotX = x * Math.cos(angle) - y * Math.sin(angle);
                        const rotY = x * Math.sin(angle) + y * Math.cos(angle);
                        const ring = Math.sin(rotY / ringSpacing) * 0.5 + 0.5;
                        data[y * width + x] = Math.floor(ring * 255);
                    }
                }
                break;
            }
            case 'voronoi': {
                const { numPoints = 20, seed = 0 } = params;
                const random = this.seededRandom(seed);
                const points = [];
                
                for (let i = 0; i < numPoints; i++) {
                    points.push({
                        x: random() * width,
                        y: random() * height,
                        grayValue: Math.floor(random() * 256)
                    });
                }
                
                for (let y = 0; y < height; y++) {
                    for (let x = 0; x < width; x++) {
                        let minDist = Infinity;
                        let closestPoint = points[0];
                        
                        for (const point of points) {
                            const dx = x - point.x;
                            const dy = y - point.y;
                            const dist = Math.sqrt(dx * dx + dy * dy);
                            if (dist < minDist) {
                                minDist = dist;
                                closestPoint = point;
                            }
                        }
                        
                        data[y * width + x] = closestPoint.grayValue;
                    }
                }
                break;
            }
            case 'cellular': {
                const { iterations = 3, seed = 0 } = params;
                const random = this.seededRandom(seed);
                
                let grid = [];
                for (let y = 0; y < height; y++) {
                    grid[y] = [];
                    for (let x = 0; x < width; x++) {
                        grid[y][x] = random() > 0.5 ? 1 : 0;
                    }
                }
                
                for (let i = 0; i < iterations; i++) {
                    const newGrid = [];
                    for (let y = 0; y < height; y++) {
                        newGrid[y] = [];
                        for (let x = 0; x < width; x++) {
                            let neighbors = 0;
                            for (let dy = -1; dy <= 1; dy++) {
                                for (let dx = -1; dx <= 1; dx++) {
                                    if (dx === 0 && dy === 0) continue;
                                    const ny = (y + dy + height) % height;
                                    const nx = (x + dx + width) % width;
                                    neighbors += grid[ny][nx];
                                }
                            }
                            newGrid[y][x] = (neighbors === 3 || (neighbors === 2 && grid[y][x] === 1)) ? 1 : 0;
                        }
                    }
                    grid = newGrid;
                }
                
                for (let y = 0; y < height; y++) {
                    for (let x = 0; x < width; x++) {
                        data[y * width + x] = grid[y][x] * 255;
                    }
                }
                break;
            }
            default:
                // Default: return white (no pattern)
                data.fill(255);
        }

        return data;
    }

    // Main layered generation function
    generateLayered(layerConfig) {
        const { baseNoise, patterns = [] } = layerConfig;
        
        // Generate base noise layer
        let currentLayer = this.generateBaseNoise(baseNoise.type, baseNoise.params);
        
        // Apply each pattern layer
        for (const pattern of patterns) {
            const patternData = this.generatePattern(pattern.type, pattern.params, currentLayer);
            currentLayer = this.blendLayers(currentLayer, patternData, pattern.blendMode || 'multiply');
        }
        
        // Write result to canvas grayscale data
        const width = this.canvas.width;
        const height = this.canvas.height;
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                this.canvas.setPixelGrayscale(x, y, currentLayer[y * width + x]);
            }
        }
        
        // Note: Don't call draw() here - colors will be applied separately
        // The grayscale data is now stored in canvas.grayscaleData
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GenerativeArt;
}
