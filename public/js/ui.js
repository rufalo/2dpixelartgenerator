// Global state
let canvas;
let generators;
let lockedParams = new Set();
let currentGrayscaleData = null; // Store grayscale data for color application
let previewMode = 'normal';

// Layer system state
let layerConfig = {
    baseNoise: {
        type: 'value-noise',
        params: { scale: 50, rotation: 0, seed: 0 }
    },
    patterns: []
};

// Gradient system state
let gradientConfig = {
    stops: [
        { id: 0, position: 0, color: '#000000', locked: false },
        { id: 1, position: 255, color: '#ffffff', locked: false }
    ],
    mode: 'grayscale',  // 'grayscale', 'horizontal', 'vertical', 'radial'
    nextStopId: 2
};

// Base noise parameter definitions
const baseNoiseParams = {
    'value-noise': [
        { id: 'base-noise-scale', label: 'Scale', type: 'range', min: 1, max: 100, value: 50, param: 'scale' },
        { id: 'base-noise-rotation', label: 'Rotation', type: 'range', min: 0, max: 360, value: 0, param: 'rotation' },
        { id: 'base-noise-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ],
    'white-noise': [
        { id: 'base-noise-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ],
    'blue-noise': [
        { id: 'base-noise-density', label: 'Density', type: 'range', min: 10, max: 90, value: 50, param: 'density' },
        { id: 'base-noise-radius', label: 'Radius', type: 'range', min: 2, max: 12, value: 3, param: 'radius' },
        { id: 'base-noise-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ]
};

// Pattern parameter definitions
const patternParams = {
    'brick-lines': [
        { id: 'pattern-brick-width', label: 'Brick Width', type: 'range', min: 2, max: 16, value: 4, param: 'brickWidth' },
        { id: 'pattern-brick-height', label: 'Brick Height', type: 'range', min: 1, max: 8, value: 2, param: 'brickHeight' },
        { id: 'pattern-mortar-width', label: 'Mortar Width', type: 'range', min: 0, max: 3, value: 1, param: 'mortarWidth' },
        { id: 'pattern-brick-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ],
    'stripes': [
        { id: 'pattern-stripes-size', label: 'Size', type: 'range', min: 1, max: 32, value: 4, param: 'size' },
        { id: 'pattern-stripes-rotation', label: 'Rotation', type: 'range', min: 0, max: 360, value: 0, param: 'rotation' }
    ],
    'checks': [
        { id: 'pattern-checks-size', label: 'Size', type: 'range', min: 1, max: 32, value: 4, param: 'size' }
    ],
    'hexagons': [
        { id: 'pattern-hexagons-size', label: 'Size', type: 'range', min: 2, max: 16, value: 6, param: 'size' }
    ],
    'wood-grain': [
        { id: 'pattern-wood-direction', label: 'Grain Direction', type: 'range', min: 0, max: 360, value: 0, param: 'grainDirection' },
        { id: 'pattern-wood-spacing', label: 'Ring Spacing', type: 'range', min: 1, max: 16, value: 4, param: 'ringSpacing' },
        { id: 'pattern-wood-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ],
    'voronoi': [
        { id: 'pattern-voronoi-points', label: 'Number of Points', type: 'range', min: 5, max: 50, value: 20, param: 'numPoints' },
        { id: 'pattern-voronoi-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ],
    'cellular': [
        { id: 'pattern-cellular-iter', label: 'Iterations', type: 'range', min: 1, max: 10, value: 3, param: 'iterations' },
        { id: 'pattern-cellular-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ]
};

// Available blend modes
const blendModes = [
    { value: 'multiply', label: 'Multiply' },
    { value: 'overlay', label: 'Overlay' },
    { value: 'add', label: 'Add' },
    { value: 'screen', label: 'Screen' },
    { value: 'difference', label: 'Difference' },
    { value: 'mask', label: 'Mask' }
];

// Available pattern types
const patternTypes = [
    { value: 'brick-lines', label: 'Brick Lines' },
    { value: 'stripes', label: 'Stripes' },
    { value: 'checks', label: 'Checks' },
    { value: 'hexagons', label: 'Hexagons' },
    { value: 'wood-grain', label: 'Wood Grain' },
    { value: 'voronoi', label: 'Voronoi' },
    { value: 'cellular', label: 'Cellular' }
];

// Legacy generator parameter definitions (kept for backward compatibility during transition)
const generatorParams = {
    brick: [
        { id: 'brick-width', label: 'Brick Width', type: 'range', min: 2, max: 16, value: 4, param: 'brickWidth' },
        { id: 'brick-height', label: 'Brick Height', type: 'range', min: 1, max: 8, value: 2, param: 'brickHeight' },
        { id: 'mortar-width', label: 'Mortar Width', type: 'range', min: 0, max: 3, value: 1, param: 'mortarWidth' },
        { id: 'brick-variation', label: 'Variation', type: 'range', min: 0, max: 100, value: 30, param: 'variation', scale: 0.01 },
        { id: 'brick-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ],
    stone: [
        { id: 'stone-size', label: 'Stone Size', type: 'range', min: 4, max: 32, value: 8, param: 'stoneSize' },
        { id: 'stone-noise', label: 'Noise Scale', type: 'range', min: 1, max: 100, value: 10, param: 'noiseScale', scale: 0.01 },
        { id: 'stone-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ],
    wood: [
        { id: 'wood-direction', label: 'Grain Direction', type: 'range', min: 0, max: 360, value: 0, param: 'grainDirection' },
        { id: 'wood-spacing', label: 'Ring Spacing', type: 'range', min: 1, max: 16, value: 4, param: 'ringSpacing' },
        { id: 'wood-variation', label: 'Variation', type: 'range', min: 0, max: 100, value: 30, param: 'variation', scale: 0.01 },
        { id: 'wood-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ],
    grass: [
        { id: 'grass-density', label: 'Density', type: 'range', min: 0, max: 100, value: 70, param: 'density', scale: 0.01 },
        { id: 'grass-blade', label: 'Blade Size', type: 'range', min: 1, max: 8, value: 2, param: 'bladeSize' },
        { id: 'grass-variation', label: 'Variation', type: 'range', min: 0, max: 100, value: 40, param: 'variation', scale: 0.01 },
        { id: 'grass-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ],
    dirt: [
        { id: 'dirt-grain', label: 'Grain Size', type: 'range', min: 1, max: 8, value: 3, param: 'grainSize' },
        { id: 'dirt-variation', label: 'Variation', type: 'range', min: 0, max: 100, value: 50, param: 'variation', scale: 0.01 },
        { id: 'dirt-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ],
    'stone-floor': [
        { id: 'stone-floor-size', label: 'Stone Size', type: 'range', min: 4, max: 32, value: 8, param: 'stoneSize' },
        { id: 'stone-floor-noise', label: 'Noise Scale', type: 'range', min: 1, max: 100, value: 10, param: 'noiseScale', scale: 0.01 },
        { id: 'stone-floor-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ],
    stripes: [
        { id: 'stripes-size', label: 'Size', type: 'range', min: 1, max: 32, value: 4, param: 'size' },
        { id: 'stripes-rotation', label: 'Rotation', type: 'range', min: 0, max: 360, value: 0, param: 'rotation' }
    ],
    checks: [
        { id: 'checks-size', label: 'Size', type: 'range', min: 1, max: 32, value: 4, param: 'size' }
    ],
    hexagons: [
        { id: 'hexagons-size', label: 'Size', type: 'range', min: 2, max: 16, value: 6, param: 'size' }
    ],
    waves: [
        { id: 'waves-freq', label: 'Frequency', type: 'range', min: 1, max: 20, value: 2, param: 'frequency' },
        { id: 'waves-amp', label: 'Amplitude', type: 'range', min: 1, max: 50, value: 10, param: 'amplitude' },
        { id: 'waves-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ],
    voronoi: [
        { id: 'voronoi-points', label: 'Number of Points', type: 'range', min: 5, max: 50, value: 20, param: 'numPoints' },
        { id: 'voronoi-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ],
    cellular: [
        { id: 'cellular-iter', label: 'Iterations', type: 'range', min: 1, max: 10, value: 3, param: 'iterations' },
        { id: 'cellular-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ],
    noise: [
        { id: 'noise-scale', label: 'Scale', type: 'range', min: 1, max: 100, value: 50, param: 'scale' },
        { id: 'noise-intensity', label: 'Intensity', type: 'range', min: 0, max: 100, value: 50, param: 'intensity' },
        { id: 'noise-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ],
    'blue-noise': [
        { id: 'blue-noise-density', label: 'Density', type: 'range', min: 10, max: 90, value: 50, param: 'density' },
        { id: 'blue-noise-radius', label: 'Radius', type: 'range', min: 2, max: 12, value: 3, param: 'radius' },
        { id: 'blue-noise-seed', label: 'Seed', type: 'number', min: 0, max: 999999, value: 0, param: 'seed' }
    ]
};

// Color palette definitions (default: black and white for all)
const defaultColorPalettes = {
    default: { color1: '#000000', color2: '#ffffff' }
};

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    canvas = new Canvas('pixel-canvas');
    generators = new GenerativeArt(canvas);
    
    setupCanvasControls();
    setupBaseNoiseControls();
    setupPatternLayersControls();
    setupViewControls();
    setupGradientControls();
    setupSaveLoadModal();
    setupLockSystem();
    
    // Generate initial art
    updateBaseNoiseUI();
    updatePatternLayersUI();
    updateGradientBar();
    generateArt();
});

function setupCanvasControls() {
    const canvasSize = document.getElementById('canvas-size');
    canvasSize.addEventListener('change', (e) => {
        const size = parseInt(e.target.value);
        canvas.resizeCanvas(size, size);
        generateArt(); // Regenerate when canvas size changes
    });
}

function setupViewControls() {
    const showGrid = document.getElementById('show-grid');
    showGrid.addEventListener('change', (e) => {
        canvas.setGrid(e.target.checked);
    });
    
    const zoomLevel = document.getElementById('zoom-level');
    const zoomValue = document.getElementById('zoom-value');
    zoomLevel.addEventListener('input', (e) => {
        const zoom = parseInt(e.target.value);
        canvas.setZoom(zoom);
        zoomValue.textContent = zoom + 'x';
        // Re-apply colors when zoom changes to update preview
        applyColors();
    });
    
    const previewModeSelect = document.getElementById('preview-mode');
    previewModeSelect.addEventListener('change', (e) => {
        previewMode = e.target.value;
        applyColors(); // Re-render with new preview mode
    });
}

function setupBaseNoiseControls() {
    const baseNoiseType = document.getElementById('base-noise-type');
    baseNoiseType.addEventListener('change', (e) => {
        layerConfig.baseNoise.type = e.target.value;
        // Reset params to defaults
        const defaults = baseNoiseParams[e.target.value] || [];
        layerConfig.baseNoise.params = {};
        defaults.forEach(param => {
            layerConfig.baseNoise.params[param.param] = param.value;
        });
        updateBaseNoiseUI();
        generateArt();
    });
}

function setupPatternLayersControls() {
    document.getElementById('add-pattern-btn').addEventListener('click', () => {
        // Add a new pattern with default values
        const defaultPattern = {
            type: 'brick-lines',
            blendMode: 'multiply',
            params: {}
        };
        
        // Set default params based on pattern type
        const defaults = patternParams[defaultPattern.type] || [];
        defaults.forEach(param => {
            defaultPattern.params[param.param] = param.value;
        });
        
        layerConfig.patterns.push(defaultPattern);
        updatePatternLayersUI();
        generateArt();
    });
}

function setupGradientControls() {
    // Gradient mode selector
    const gradientMode = document.getElementById('gradient-mode');
    gradientMode.addEventListener('change', (e) => {
        gradientConfig.mode = e.target.value;
        applyColors();
    });
    
    // Add stop button
    document.getElementById('add-stop-btn').addEventListener('click', () => {
        addColorStop();
    });
    
    // Randomize gradient button
    document.getElementById('randomize-gradient-btn').addEventListener('click', () => {
        randomizeGradient();
    });
    
    // Set black and white button
    document.getElementById('set-bw-gradient-btn').addEventListener('click', () => {
        setBlackAndWhiteGradient();
    });
    
    // Stop editor controls
    const stopColorPicker = document.getElementById('stop-color-picker');
    stopColorPicker.addEventListener('input', (e) => {
        updateSelectedStopColor(e.target.value);
    });
    
    const stopPosition = document.getElementById('stop-position');
    const stopPositionValue = document.getElementById('stop-position-value');
    stopPosition.addEventListener('input', (e) => {
        const pos = parseInt(e.target.value);
        stopPositionValue.textContent = pos;
        updateSelectedStopPosition(pos);
    });
    
    const stopLocked = document.getElementById('stop-locked');
    stopLocked.addEventListener('change', (e) => {
        updateSelectedStopLock(e.target.checked);
    });
    
    document.getElementById('remove-stop-btn').addEventListener('click', () => {
        removeSelectedStop();
    });
    
    // Click on gradient bar to add stop
    const gradientBar = document.getElementById('gradient-bar');
    gradientBar.addEventListener('click', (e) => {
        const rect = gradientBar.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const percent = Math.max(0, Math.min(100, (x / rect.width) * 100));
        const position = Math.floor((percent / 100) * 255);
        addColorStopAtPosition(position);
    });
}

function setupSaveLoadModal() {
    const modal = document.getElementById('save-load-modal');
    const openBtn = document.getElementById('save-load-btn');
    const closeBtn = document.getElementById('modal-close');
    
    openBtn.addEventListener('click', () => {
        modal.classList.add('show');
    });
    
    closeBtn.addEventListener('click', () => {
        modal.classList.remove('show');
    });
    
    // Close on backdrop click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('show');
        }
    });
    
    // Close on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('show')) {
            modal.classList.remove('show');
        }
    });
    
    document.getElementById('save-btn').addEventListener('click', saveArt);
    document.getElementById('load-btn').addEventListener('click', loadArt);
    document.getElementById('art-list').addEventListener('dblclick', loadArt);
    
    loadArtList();
}

function updateBaseNoiseUI() {
    const paramsContainer = document.getElementById('base-noise-params');
    if (!paramsContainer) return;
    paramsContainer.innerHTML = '';
    
    const baseNoiseType = layerConfig.baseNoise.type;
    const params = baseNoiseParams[baseNoiseType] || [];
    
    params.forEach(paramDef => {
        const formGroup = document.createElement('div');
        formGroup.className = 'form-group';
        
        const label = document.createElement('label');
        label.textContent = paramDef.label + ':';
        label.setAttribute('for', paramDef.id);
        formGroup.appendChild(label);
        
        let input;
        if (paramDef.type === 'range') {
            input = document.createElement('input');
            input.type = 'range';
            input.id = paramDef.id;
            input.min = paramDef.min;
            input.max = paramDef.max;
            input.value = layerConfig.baseNoise.params[paramDef.param] || paramDef.value;
            
            const valueSpan = document.createElement('span');
            valueSpan.id = paramDef.id + '-value';
            valueSpan.textContent = input.value;
            formGroup.appendChild(input);
            formGroup.appendChild(valueSpan);
            
            input.addEventListener('input', (e) => {
                valueSpan.textContent = e.target.value;
                generateArt();
            });
        } else if (paramDef.type === 'number') {
            const inputContainer = document.createElement('div');
            inputContainer.className = 'seed-input-container';
            
            input = document.createElement('input');
            input.type = 'number';
            input.id = paramDef.id;
            input.min = paramDef.min;
            input.max = paramDef.max;
            input.value = layerConfig.baseNoise.params[paramDef.param] || paramDef.value;
            input.addEventListener('input', generateArt);
            
            inputContainer.appendChild(input);
            
            if (paramDef.param === 'seed') {
                const randomizeSeedBtn = document.createElement('button');
                randomizeSeedBtn.type = 'button';
                randomizeSeedBtn.className = 'seed-randomize-btn';
                randomizeSeedBtn.textContent = '🎲';
                randomizeSeedBtn.title = 'Randomize Seed';
                randomizeSeedBtn.addEventListener('click', () => {
                    const randomSeed = Math.floor(Math.random() * (paramDef.max - paramDef.min + 1)) + paramDef.min;
                    input.value = randomSeed;
                    generateArt();
                });
                inputContainer.appendChild(randomizeSeedBtn);
            }
            
            formGroup.appendChild(inputContainer);
        }
        
        paramsContainer.appendChild(formGroup);
    });
}

function updatePatternLayersUI() {
    const layersContainer = document.getElementById('pattern-layers-list');
    if (!layersContainer) return;
    layersContainer.innerHTML = '';
    
    layerConfig.patterns.forEach((pattern, patternIndex) => {
        const patternCard = document.createElement('div');
        patternCard.className = 'pattern-layer-card';
        patternCard.style.cssText = 'border: 1px solid #404040; padding: 1rem; margin-bottom: 1rem; border-radius: 4px; background-color: #2d2d2d;';
        
        // Pattern type selector
        const typeGroup = document.createElement('div');
        typeGroup.className = 'form-group';
        const typeLabel = document.createElement('label');
        typeLabel.textContent = 'Pattern Type:';
        const typeSelect = document.createElement('select');
        typeSelect.id = `pattern-${patternIndex}-type`;
        patternTypes.forEach(pt => {
            const opt = document.createElement('option');
            opt.value = pt.value;
            opt.textContent = pt.label;
            if (pt.value === pattern.type) opt.selected = true;
            typeSelect.appendChild(opt);
        });
        typeSelect.addEventListener('change', (e) => {
            pattern.type = e.target.value;
            // Reset params to defaults
            const defaults = patternParams[e.target.value] || [];
            pattern.params = {};
            defaults.forEach(param => {
                pattern.params[param.param] = param.value;
            });
            updatePatternLayersUI();
            generateArt();
        });
        typeGroup.appendChild(typeLabel);
        typeGroup.appendChild(typeSelect);
        patternCard.appendChild(typeGroup);
        
        // Blend mode selector
        const blendGroup = document.createElement('div');
        blendGroup.className = 'form-group';
        const blendLabel = document.createElement('label');
        blendLabel.textContent = 'Blend Mode:';
        const blendSelect = document.createElement('select');
        blendSelect.id = `pattern-${patternIndex}-blend-mode`;
        blendModes.forEach(bm => {
            const opt = document.createElement('option');
            opt.value = bm.value;
            opt.textContent = bm.label;
            if (bm.value === pattern.blendMode) opt.selected = true;
            blendSelect.appendChild(opt);
        });
        blendSelect.addEventListener('change', generateArt);
        blendGroup.appendChild(blendLabel);
        blendGroup.appendChild(blendSelect);
        patternCard.appendChild(blendGroup);
        
        // Pattern parameters
        const paramsGroup = document.createElement('div');
        paramsGroup.className = 'pattern-params';
        const patternParamDefs = patternParams[pattern.type] || [];
        patternParamDefs.forEach(paramDef => {
            const formGroup = document.createElement('div');
            formGroup.className = 'form-group';
            
            const label = document.createElement('label');
            label.textContent = paramDef.label + ':';
            label.setAttribute('for', `pattern-${patternIndex}-${paramDef.id}`);
            
            let input;
            if (paramDef.type === 'range') {
                input = document.createElement('input');
                input.type = 'range';
                input.id = `pattern-${patternIndex}-${paramDef.id}`;
                input.min = paramDef.min;
                input.max = paramDef.max;
                input.value = pattern.params[paramDef.param] || paramDef.value;
                
                const valueSpan = document.createElement('span');
                valueSpan.id = `pattern-${patternIndex}-${paramDef.id}-value`;
                valueSpan.textContent = input.value;
                
                input.addEventListener('input', (e) => {
                    valueSpan.textContent = e.target.value;
                    generateArt();
                });
                
                formGroup.appendChild(label);
                formGroup.appendChild(input);
                formGroup.appendChild(valueSpan);
            } else if (paramDef.type === 'number') {
                const inputContainer = document.createElement('div');
                inputContainer.className = 'seed-input-container';
                
                input = document.createElement('input');
                input.type = 'number';
                input.id = `pattern-${patternIndex}-${paramDef.id}`;
                input.min = paramDef.min;
                input.max = paramDef.max;
                input.value = pattern.params[paramDef.param] || paramDef.value;
                input.addEventListener('input', generateArt);
                
                inputContainer.appendChild(input);
                
                if (paramDef.param === 'seed') {
                    const randomizeSeedBtn = document.createElement('button');
                    randomizeSeedBtn.type = 'button';
                    randomizeSeedBtn.className = 'seed-randomize-btn';
                    randomizeSeedBtn.textContent = '🎲';
                    randomizeSeedBtn.addEventListener('click', () => {
                        const randomSeed = Math.floor(Math.random() * (paramDef.max - paramDef.min + 1)) + paramDef.min;
                        input.value = randomSeed;
                        generateArt();
                    });
                    inputContainer.appendChild(randomizeSeedBtn);
                }
                
                formGroup.appendChild(label);
                formGroup.appendChild(inputContainer);
            }
            
            paramsGroup.appendChild(formGroup);
        });
        patternCard.appendChild(paramsGroup);
        
        // Remove button
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'generator-btn';
        removeBtn.textContent = 'Remove';
        removeBtn.style.cssText = 'background-color: #ff4444; margin-top: 0.5rem;';
        removeBtn.addEventListener('click', () => {
            layerConfig.patterns.splice(patternIndex, 1);
            updatePatternLayersUI();
            generateArt();
        });
        patternCard.appendChild(removeBtn);
        
        layersContainer.appendChild(patternCard);
    });
}

// Legacy function - kept for backward compatibility but no longer used
function updateParameterUI() {
    // This function is deprecated - using layer system now
}


function generateArt() {
    // Collect base noise params from UI
    const baseNoiseType = layerConfig.baseNoise.type;
    const baseParams = {};
    const baseParamDefs = baseNoiseParams[baseNoiseType] || [];
    baseParamDefs.forEach(paramDef => {
        const input = document.getElementById(paramDef.id);
        if (input) {
            let value = input.type === 'range' || input.type === 'number' ? 
                       parseInt(input.value) : input.value;
            baseParams[paramDef.param] = value;
        }
    });
    layerConfig.baseNoise.params = baseParams;
    
    // Collect pattern params from UI
    layerConfig.patterns.forEach((pattern, patternIndex) => {
        const patternParamDefs = patternParams[pattern.type] || [];
        patternParamDefs.forEach(paramDef => {
            const input = document.getElementById(`pattern-${patternIndex}-${paramDef.id}`);
            if (input) {
                let value = input.type === 'range' || input.type === 'number' ? 
                           parseInt(input.value) : input.value;
                pattern.params[paramDef.param] = value;
            }
        });
        
        // Update blend mode
        const blendSelect = document.getElementById(`pattern-${patternIndex}-blend-mode`);
        if (blendSelect) {
            pattern.blendMode = blendSelect.value;
        }
    });
    
    // Generate using layered system (this sets canvas.grayscaleData)
    generators.generateLayered(layerConfig);
    
    // Get the grayscale data for color application
    currentGrayscaleData = canvas.getGrayscaleData();
    
    // Apply colors (this will render the final image)
    applyColors();
}

function applyColors() {
    if (!currentGrayscaleData) return;
    
    // Apply gradient to grayscale data
    canvas.applyColorsToGrayscale(currentGrayscaleData, gradientConfig, previewMode);
}

let selectedStopId = null;

function updateGradientBar() {
    const gradientBar = document.getElementById('gradient-bar');
    const gradientStopsContainer = document.getElementById('gradient-stops');
    
    if (!gradientBar || !gradientStopsContainer) return;
    
    // Sort stops by position for display
    const sortedStops = [...gradientConfig.stops].sort((a, b) => a.position - b.position);
    
    // Create CSS gradient string
    const gradientStops = sortedStops.map(stop => {
        const percent = (stop.position / 255) * 100;
        return `${stop.color} ${percent}%`;
    }).join(', ');
    
    gradientBar.style.background = `linear-gradient(to right, ${gradientStops})`;
    
    // Create stop handles
    gradientStopsContainer.innerHTML = '';
    sortedStops.forEach(stop => {
        const handle = document.createElement('div');
        handle.className = 'gradient-stop-handle';
        if (selectedStopId === stop.id) {
            handle.classList.add('selected');
        }
        handle.style.left = `${(stop.position / 255) * 100}%`;
        handle.dataset.stopId = stop.id;
        handle.style.borderColor = stop.color;
        
        handle.addEventListener('click', (e) => {
            e.stopPropagation();
            selectStop(stop.id);
        });
        
        // Add drag functionality (simple click-based for now)
        let isDragging = false;
        handle.addEventListener('mousedown', (e) => {
            e.stopPropagation();
            isDragging = true;
            selectStop(stop.id);
        });
        
        const dragHandler = (e) => {
            if (isDragging && selectedStopId === stop.id) {
                const rect = gradientBar.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const percent = Math.max(0, Math.min(100, (x / rect.width) * 100));
                const position = Math.floor((percent / 100) * 255);
                updateStopPosition(stop.id, position);
            }
        };
        
        document.addEventListener('mousemove', dragHandler);
        
        document.addEventListener('mouseup', () => {
            isDragging = false;
        }, { once: true });
        
        gradientStopsContainer.appendChild(handle);
    });
}

function selectStop(stopId) {
    selectedStopId = stopId;
    updateGradientBar(); // Re-render to show selected state
    updateStopEditor();
}

function updateStopEditor() {
    if (selectedStopId === null) {
        const editor = document.getElementById('gradient-stop-editor');
        if (editor) editor.style.display = 'none';
        return;
    }
    
    const stop = gradientConfig.stops.find(s => s.id === selectedStopId);
    if (!stop) {
        const editor = document.getElementById('gradient-stop-editor');
        if (editor) editor.style.display = 'none';
        return;
    }
    
    const editor = document.getElementById('gradient-stop-editor');
    if (editor) editor.style.display = 'block';
    
    const colorPicker = document.getElementById('stop-color-picker');
    const positionSlider = document.getElementById('stop-position');
    const positionValue = document.getElementById('stop-position-value');
    const lockedCheckbox = document.getElementById('stop-locked');
    
    if (colorPicker) colorPicker.value = stop.color;
    if (positionSlider) positionSlider.value = stop.position;
    if (positionValue) positionValue.textContent = stop.position;
    if (lockedCheckbox) lockedCheckbox.checked = stop.locked;
    
    // Disable remove button if only 2 stops remain
    const removeBtn = document.getElementById('remove-stop-btn');
    if (removeBtn) {
        if (gradientConfig.stops.length <= 2) {
            removeBtn.disabled = true;
        } else {
            removeBtn.disabled = false;
        }
    }
}

function updateSelectedStopColor(color) {
    if (selectedStopId === null) return;
    const stop = gradientConfig.stops.find(s => s.id === selectedStopId);
    if (stop && !stop.locked) {
        stop.color = color;
        updateGradientBar();
        applyColors();
    }
}

function updateSelectedStopPosition(position) {
    if (selectedStopId === null) return;
    updateStopPosition(selectedStopId, position);
}

function updateStopPosition(stopId, position) {
    const stop = gradientConfig.stops.find(s => s.id === stopId);
    if (stop && !stop.locked) {
        stop.position = Math.max(0, Math.min(255, position));
        updateGradientBar();
        updateStopEditor();
        applyColors();
    }
}

function updateSelectedStopLock(locked) {
    if (selectedStopId === null) return;
    const stop = gradientConfig.stops.find(s => s.id === selectedStopId);
    if (stop) {
        stop.locked = locked;
    }
}

function addColorStop() {
    // Add at middle position
    addColorStopAtPosition(128);
}

function addColorStopAtPosition(position) {
    const newStop = {
        id: gradientConfig.nextStopId++,
        position: Math.max(0, Math.min(255, position)),
        color: generators.randomColor(),
        locked: false
    };
    
    gradientConfig.stops.push(newStop);
    selectStop(newStop.id);
    updateGradientBar();
    applyColors();
}

function removeSelectedStop() {
    if (selectedStopId === null || gradientConfig.stops.length <= 2) return;
    
    const stop = gradientConfig.stops.find(s => s.id === selectedStopId);
    if (stop && !stop.locked) {
        gradientConfig.stops = gradientConfig.stops.filter(s => s.id !== selectedStopId);
        selectedStopId = null;
        updateGradientBar();
        updateStopEditor();
        applyColors();
    }
}

function randomizeGradient() {
    // Randomize all unlocked stops
    gradientConfig.stops.forEach(stop => {
        if (!stop.locked) {
            stop.color = generators.randomColor();
        }
    });
    
    updateGradientBar();
    applyColors();
}

function setBlackAndWhiteGradient() {
    gradientConfig.stops = [
        { id: 0, position: 0, color: '#000000', locked: false },
        { id: 1, position: 255, color: '#ffffff', locked: false }
    ];
    gradientConfig.nextStopId = 2;
    selectedStopId = null;
    updateGradientBar();
    updateStopEditor();
    applyColors();
}

function setupLockSystem() {
    const lockCheckboxes = document.querySelectorAll('.lock-checkbox');
    lockCheckboxes.forEach(checkbox => {
        // Skip if already has listener (check for a data attribute)
        if (checkbox.dataset.hasListener) return;
        checkbox.dataset.hasListener = 'true';
        
        // Initialize lock state based on checkbox checked state
        const param = checkbox.dataset.param;
        if (param && checkbox.checked) {
            lockedParams.add(param);
            const formGroup = checkbox.closest('.form-group');
            if (formGroup) formGroup.classList.add('locked');
        }
        
        checkbox.addEventListener('change', (e) => {
            const param = e.target.dataset.param;
            if (!param) return;
            
            const formGroup = e.target.closest('.form-group');
            
            if (e.target.checked) {
                lockedParams.add(param);
                if (formGroup) formGroup.classList.add('locked');
            } else {
                lockedParams.delete(param);
                if (formGroup) formGroup.classList.remove('locked');
            }
        });
    });
}

// Legacy function - no longer used with layer system
function randomizeGenerationParams() {
    // TODO: Implement randomization for layer system if needed
}

async function saveArt() {
    const name = document.getElementById('art-name').value || 'Unnamed Art';
    const grayscaleData = Array.from(canvas.getGrayscaleData());
    
    const artData = {
        name: name,
        width: canvas.width,
        height: canvas.height,
        grayscaleData: grayscaleData,
        layerConfig: JSON.parse(JSON.stringify(layerConfig)), // Deep copy
        gradientConfig: JSON.parse(JSON.stringify(gradientConfig)), // Deep copy
        previewMode: previewMode,
        timestamp: new Date().toISOString()
    };
    
    try {
        const response = await fetch('/api/save', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(artData)
        });
        
        if (response.ok) {
            const result = await response.json();
            alert('Art saved successfully!');
            loadArtList();
        } else {
            alert('Failed to save art');
        }
    } catch (error) {
        console.error('Error saving art:', error);
        alert('Error saving art: ' + error.message);
    }
}

async function loadArt() {
    const artList = document.getElementById('art-list');
    const selectedId = artList.value;
    
    if (!selectedId) {
        alert('Please select an art piece to load');
        return;
    }
    
    try {
        const response = await fetch(`/api/load/${selectedId}`);
        
        if (response.ok) {
            const artData = await response.json();
            canvas.resizeCanvas(artData.width, artData.height);
            
            // Load layer configuration if available
            if (artData.layerConfig) {
                layerConfig = artData.layerConfig;
                
                // Update UI
                document.getElementById('base-noise-type').value = layerConfig.baseNoise.type;
                updateBaseNoiseUI();
                updatePatternLayersUI();
            }
            
            // Load grayscale data
            if (artData.grayscaleData) {
                canvas.setGrayscaleData(new Uint8Array(artData.grayscaleData));
                currentGrayscaleData = canvas.getGrayscaleData();
            }
            
            // Load gradient configuration
            if (artData.gradientConfig) {
                gradientConfig = artData.gradientConfig;
                // Ensure nextStopId is set correctly
                if (!gradientConfig.nextStopId) {
                    gradientConfig.nextStopId = Math.max(...gradientConfig.stops.map(s => s.id)) + 1;
                }
                document.getElementById('gradient-mode').value = gradientConfig.mode || 'grayscale';
                updateGradientBar();
                updateStopEditor();
            } else if (artData.colorPalette) {
                // Legacy support: convert old color palette to gradient
                const colorKeys = Object.keys(artData.colorPalette).sort();
                gradientConfig.stops = colorKeys.map((key, index) => ({
                    id: index,
                    position: Math.floor((index / Math.max(1, colorKeys.length - 1)) * 255),
                    color: artData.colorPalette[key],
                    locked: false
                }));
                gradientConfig.nextStopId = colorKeys.length;
                gradientConfig.mode = 'grayscale';
                updateGradientBar();
            }
            
            // Load preview mode
            if (artData.previewMode) {
                previewMode = artData.previewMode;
                document.getElementById('preview-mode').value = previewMode;
            }
            
            document.getElementById('art-name').value = artData.name;
            
            // Regenerate or just apply colors
            if (artData.layerConfig) {
                generateArt(); // Regenerate from layer config
            } else {
                applyColors(); // Just apply colors to loaded data
            }
            
            // Close modal after loading
            document.getElementById('save-load-modal').classList.remove('show');
        } else {
            alert('Failed to load art');
        }
    } catch (error) {
        console.error('Error loading art:', error);
        alert('Error loading art: ' + error.message);
    }
}

async function loadArtList() {
    try {
        const response = await fetch('/api/list');
        
        if (response.ok) {
            const artList = await response.json();
            const select = document.getElementById('art-list');
            select.innerHTML = '';
            
            artList.forEach(art => {
                const option = document.createElement('option');
                option.value = art.id;
                option.textContent = `${art.name} (${art.width}x${art.height})`;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading art list:', error);
    }
}

