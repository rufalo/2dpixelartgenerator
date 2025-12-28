# 2D Pixel Art Generator

A web-based generative pixel art tool that creates procedurally generated artwork using layered noise and pattern generation with advanced gradient color systems. Built with vanilla JavaScript frontend and Node.js/Express backend.

## Features

### Layered Generation System
- **Base Noise Layers**: Value Noise, White Noise, Blue Noise
- **Pattern Layers**: Multiple pattern layers that can be stacked on top of base noise
- **Blend Modes**: Multiply, Screen, Overlay, Add, Difference, Mask
- **Unlimited Pattern Layers**: Add multiple pattern layers with different blend modes

### Gradient Color System
- **Visual Gradient Bar**: Drag-and-drop color stops for intuitive editing
- **Unlimited Color Stops**: Add as many colors as needed to your gradient
- **Multiple Gradient Modes**:
  - Grayscale: Maps colors based on pixel brightness values
  - Horizontal: Gradient from left to right
  - Vertical: Gradient from top to bottom
  - Radial: Gradient from center to edges
- **Stop Controls**: Lock stops, adjust positions, delete stops (minimum 2 required)
- **Randomize Gradient**: Randomize all unlocked color stops

### Pattern Types
- **Brick Lines**: Staggered brick pattern
- **Stone Cracks**: Cracked stone texture
- **Wood Grain**: Directional wood grain patterns
- **Stripes**: Rotatable stripe patterns
- **Checks**: Checkerboard patterns
- **Hexagons**: Hexagonal tiling patterns
- **Waves**: Sine wave patterns
- **Voronoi**: Distance-based cellular patterns
- **Cellular**: Game of Life-inspired cellular automata

### Canvas Features
- **Multiple Canvas Sizes**: 16x16, 32x32, 64x64, 128x128, 256x256
- **Preview Modes**:
  - Normal: Single tile view
  - Tiled: 3x3 tiled preview
  - Mirrored: 2x2 mirrored preview
- **Zoom Controls**: 1x to 20x zoom
- **Grid Display**: Toggle pixel grid overlay

### Save & Load
- Save your art with custom names
- Load previously saved artworks
- All settings (layers, gradients, parameters) are preserved

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

3. Open your browser to `http://localhost:3000`

## Usage

### Creating Art

1. **Set Canvas Size**: Choose from 16x16 to 256x256
2. **Select Base Noise**: Choose Value Noise, White Noise, or Blue Noise
3. **Adjust Base Noise Parameters**: Scale, intensity, seed, etc.
4. **Add Pattern Layers**: Click "Add Pattern Layer" to stack patterns
5. **Configure Patterns**: Select pattern type, blend mode, and parameters
6. **Customize Gradient**: 
   - Click on gradient bar to add color stops
   - Click on stops to edit (color, position, lock)
   - Select gradient mode (grayscale/positional)
   - Use "Randomize Gradient" for quick color variations
7. **Preview**: Use tiled or mirrored preview modes to see how tiles connect
8. **Save**: Give your art a name and save it

### Gradient Editing

- **Add Stop**: Click on the gradient bar or use "Add Color Stop" button
- **Select Stop**: Click on a color stop handle to select it
- **Edit Color**: Use the color picker when a stop is selected
- **Adjust Position**: Drag the stop or use the position slider (0-255)
- **Lock Stop**: Check "Lock Stop" to prevent changes
- **Remove Stop**: Click "Remove Stop" (minimum 2 stops required)

### Tips

- Start with a simple base noise and add pattern layers gradually
- Try different blend modes to achieve unique effects
- Use grayscale gradient mode for traditional pixel art coloring
- Use positional gradient modes for special effects (sky gradients, etc.)
- Lock important parameters before randomizing
- Use preview modes to ensure tiles connect seamlessly

## Project Structure

```
2dpixelartgenerator/
├── public/              # Frontend files
│   ├── index.html      # Main HTML file
│   ├── css/
│   │   └── styles.css  # Stylesheet
│   └── js/
│       ├── canvas.js         # Canvas rendering and gradient application
│       ├── generators.js     # Noise and pattern generation algorithms
│       └── ui.js             # UI controls, gradient editor, event handlers
├── server/             # Backend server
│   ├── server.js       # Express server setup
│   └── routes/
│       └── art.js      # Save/Load API endpoints
├── data/               # Saved pixel art (created automatically)
├── package.json        # Dependencies
└── README.md           # This file
```

## Technology Stack

- **Frontend**: Vanilla JavaScript (no frameworks)
- **Backend**: Node.js with Express
- **Storage**: JSON files in the `data/` directory
- **Canvas**: HTML5 Canvas API
- **Algorithms**: Procedural generation using noise functions, Voronoi diagrams, cellular automata, and mathematical patterns

## Development

### Key Concepts

1. **Layered Generation**: 
   - Base noise provides the foundation
   - Pattern layers are blended on top using various blend modes
   - Each layer can have its own parameters and seed

2. **Gradient System**:
   - Art is generated in grayscale first
   - Colors are applied via gradient mapping
   - Allows for instant color variation without regeneration

3. **Parameter Locking**:
   - Lock checkboxes prevent specific parameters from being randomized
   - Useful for maintaining specific aspects while exploring variations

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
