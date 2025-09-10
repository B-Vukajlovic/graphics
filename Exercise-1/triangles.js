const canvas = document.getElementById('myCanvas');
const ctx = canvas.getContext('2d');

const width = canvas.width;
const height = canvas.height;

const imageData = ctx.createImageData(width, height);
let drawData = imageData.data;

// Debug mode variables
let debugMode = false;
let pixelAccessCount = new Array(width * height).fill(0);

// convert (x,y) to starting index in the flat array
function idx(x, y) {
    return (y * width + x) * 4;
}

function setPixel(imageData, drawData, x, y, { r, g, b, a = 255 } ) {
    // ignore writes outside the canvas
    if (x < 0 || x >= width || y < 0 || y >= height) return;

    const i = idx(x, y);
    drawData[i + 0] = r
    drawData[i + 1] = g
    drawData[i + 2] = b
    drawData[i + 3] = a
}

const startX = width/2;
const startY = height/2;

const a = {x: startX, y: startY-32};
const b = {x: startX+32, y: startY+32};
const c = {x: startX-32, y: startY+32};

function edge(a, b, x, y) {
    return (y - a.y) * (b.x - a.x) - (x - a.x) * (b.y - a.y);
}

function col(v) {
    return v && v.color ? v.color : { r: 0, g: 0, b: 0 };
}

function drawTriangle(A, B, C) {
    const sampleOffset = 0;

    const minX = Math.max(0, Math.floor(Math.min(A.x, B.x, C.x)));
    const maxX = Math.min(width - 1, Math.ceil(Math.max(A.x, B.x, C.x)));
    const minY = Math.max(0, Math.floor(Math.min(A.y, B.y, C.y)));
    const maxY = Math.min(height - 1, Math.ceil(Math.max(A.y, B.y, C.y)));

    const denomAlpha = edge(B, C, A.x, A.y); // alpha = f_BC(P)/f_BC(A)
    const denomBeta  = edge(C, A, B.x, B.y); // beta  = f_CA(P)/f_CA(B)
    const denomGamma = edge(A, B, C.x, C.y); // gamma = f_AB(P)/f_AB(C)

    const invDenA = 1.0 / denomAlpha;
    const invDenB = 1.0 / denomBeta;
    const invDenC = 1.0 / denomGamma;

    const OFF = { x: -1, y: -1 };
    const fBC_A   = denomAlpha;
    const fBC_OFF = edge(B, C, OFF.x, OFF.y);
    const fCA_B   = denomBeta;
    const fCA_OFF = edge(C, A, OFF.x, OFF.y);
    const fAB_C   = denomGamma;
    const fAB_OFF = edge(A, B, OFF.x, OFF.y);

    const cA = col(A), cB = col(B), cC = col(C);

    for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
            const sx = x + sampleOffset;
            const sy = y + sampleOffset;

            let fAlpha = edge(B, C, sx, sy);
            let fBeta  = edge(C, A, sx, sy);
            let fGamma = edge(A, B, sx, sy);

            let alpha = fAlpha * invDenA;
            let beta  = fBeta  * invDenB;
            let gamma = fGamma * invDenC;

            let inside = (alpha > 0 && beta > 0 && gamma > 0);

            if (!inside && alpha >= 0 && beta >= 0 && gamma >= 0) {
                let accept = true;
                if (alpha === 0 && !(fBC_A * fBC_OFF > 0)) accept = false;
                if (beta  === 0 && !(fCA_B * fCA_OFF > 0)) accept = false;
                if (gamma === 0 && !(fAB_C * fAB_OFF > 0)) accept = false;
                inside = accept;
            }

            if (!inside) continue;

            const pIndex = y * width + x;
            pixelAccessCount[pIndex]++;

            if (debugMode) {
                const count = pixelAccessCount[pIndex];
                if (count === 1) {
                    setPixel(imageData, drawData, x, y, { r: 128, g: 0, b: 0, a: 255 });
                } else if (count >= 2) {
                    setPixel(imageData, drawData, x, y, { r: 255, g: 0, b: 0, a: 255 });
                }
            } else {
                const r = Math.round(alpha * cA.r + beta * cB.r + gamma * cC.r);
                const g = Math.round(alpha * cA.g + beta * cB.g + gamma * cC.g);
                const b = Math.round(alpha * cA.b + beta * cB.b + gamma * cC.b);
                setPixel(imageData, drawData, x, y, { r, g, b, a: 255 });
            }
        }
    }
}

// Debug mode functions
function toggleDebugMode() {
    debugMode = !debugMode;
    console.log('Debug mode:', debugMode ? 'ON' : 'OFF');
    redrawScene();
}

function resetAccessCount() {
    pixelAccessCount.fill(0);
    console.log('Pixel access count reset');
    if (debugMode) {
        redrawScene();
    }
}

function redrawScene() {
    // Clear canvas
    const clearImageData = ctx.createImageData(width, height);
    ctx.putImageData(clearImageData, 0, 0);
    
    // Reset image data
    imageData.data.fill(0);

    // Use relative coordinates (as fractions of canvas dimensions)
    const centerX = width * 0.5;   // 50% of width
    const centerY = height * 0.5;  // 50% of height
    const triangleSize = Math.min(width, height) * 0.25;  // 25% of smallest dimension

    const a = {x: centerX, y: centerY - triangleSize, color: {r: 255, g: 0, b: 0}};    // Red (top)
    const b = {x: centerX + triangleSize, y: centerY + triangleSize, color: {r: 0, g: 255, b: 0}};  // Green (bottom right)
    const c = {x: centerX - triangleSize, y: centerY + triangleSize, color: {r: 0, g: 0, b: 255}};  // Blue (bottom left)

    // Center triangle with red, green and blue corners
    drawTriangle(a, b, c);

    // Grayscale triangle that shares the right edge with center triangle
    // It shares the edge between vertex a (top, red) and vertex b (bottom-right, green) but with grayscale colors
    // Note the winding order! The edge function is sensitive to the order of vertices.
    // drawTriangle(
    //     {x: a.x, y: a.y, color: {r: 255, g: 255, b: 255}}, // White (same position as center triangle's top vertex)
    //     {x: centerX + triangleSize * 1.4, y: centerY, color: {r: 128, g: 128, b: 128}}, // Gray vertex extending to the right
    //     {x: b.x, y: b.y, color: {r: 0, g: 0, b: 0}}        // Black (same position as center triangle's bottom-right vertex)
    // );
    // Same triangle but with different winding order
    // This is to demonstrate that the edge function is sensitive to the order of vertices
    drawTriangle(
        {x: a.x, y: a.y, color: {r: 255, g: 255, b: 255}}, // White (same position as center triangle's top vertex)
        {x: b.x, y: b.y, color: {r: 0, g: 0, b: 0}},        // Black (same position as center triangle's bottom-right vertex)
        {x: centerX + triangleSize * 1.4, y: centerY, color: {r: 128, g: 128, b: 128}} // Gray vertex extending to the right
    );

    // DEBUG: Let's try a simple test triangle first to make sure it's visible
    drawTriangle(
        {x: width * 0.8, y: height * 0.2, color: {r: 255, g: 0, b: 0}}, // Red
        {x: width * 0.9, y: height * 0.4, color: {r: 0, g: 255, b: 0}}, // Green  
        {x: width * 0.7, y: height * 0.4, color: {r: 0, g: 0, b: 255}}  // Blue
    );

    // Small triangle in top-left (5% margin, 8% size)
    const smallSize = Math.min(width, height) * 0.08;
    drawTriangle(
        {x: width * 0.05, y: height * 0.05, color: {r: 255, g: 255, b: 0}},     // Yellow
        {x: width * 0.05 + smallSize, y: height * 0.05, color: {r: 255, g: 0, b: 255}},    // Magenta
        {x: width * 0.05 + smallSize * 0.5, y: height * 0.05 + smallSize, color: {r: 0, g: 255, b: 255}}    // Cyan
    );
    
    // Triangle in top-right corner (warm colors)
    const topRightSize = Math.min(width, height) * 0.25;
    drawTriangle(
        {x: width * 0.7, y: height * 0.08, color: {r: 255, g: 100, b: 0}},    // Orange
        {x: width * 0.95, y: height * 0.08, color: {r: 255, g: 255, b: 100}},  // Light yellow
        {x: width * 0.825, y: height * 0.42, color: {r: 255, g: 50, b: 50}}     // Light red
    );
    
    // Triangle in bottom-left corner (cool colors)
    const bottomLeftSize = Math.min(width, height) * 0.33;
    drawTriangle(
        {x: width * 0.125, y: height * 0.5, color: {r: 0, g: 150, b: 255}},   // Sky blue
        {x: width * 0.375, y: height * 0.5, color: {r: 100, g: 255, b: 200}}, // Mint green
        {x: width * 0.25, y: height * 0.83, color: {r: 150, g: 100, b: 255}}  // Purple
    );

    // Three edge-sharing triangles using absolute pixel coordinates
    // These triangles will cause artifacts because shared edges get rasterized twice
    
    // Triangle 1: Base triangle (bright colors for visibility)
    drawTriangle(
        {x: 20, y: 20, color: {r: 255, g: 0, b: 0}},     // Bright red (top-left)
        {x: 50, y: 20, color: {r: 0, g: 255, b: 0}},     // Bright green (top-right)
        {x: 35, y: 45, color: {r: 0, g: 0, b: 255}}      // Bright blue (bottom-center)
    );
    
    // Triangle 2: Overlapping triangle that shares vertices but causes artifacts
    // Using the same vertices but different colors to create visible double-rasterization
    drawTriangle(
        {x: 50, y: 20, color: {r: 255, g: 255, b: 0}},   // Yellow (shared vertex, different color)
        {x: 35, y: 45, color: {r: 255, g: 0, b: 255}},   // Magenta (shared vertex, different color)  
        {x: 65, y: 32, color: {r: 0, g: 255, b: 255}}    // Cyan (new vertex)
    );
    
    // Triangle 3: Another overlapping triangle for more artifacts
    drawTriangle(
        {x: 35, y: 45, color: {r: 128, g: 128, b: 128}}, // Gray (shared vertex, different color again)
        {x: 65, y: 32, color: {r: 255, g: 128, b: 0}},   // Orange (shared vertex, different color)
        {x: 50, y: 65, color: {r: 128, g: 0, b: 128}}    // Purple (new vertex)
    );
        
    // Put the result on canvas
    ctx.putImageData(imageData, 0, 0);
}

// Benchmark functionality
function generateRandomTriangle() {
    // Allow coordinates to extend 10% beyond canvas edges for partial off-screen triangles
    const extendX = width * 0.1;   // 10% extension on each side
    const extendY = height * 0.1;  // 10% extension on top and bottom

    const minX = -extendX;         // Can go 10% to the left of canvas
    const maxX = width + extendX;  // Can go 10% to the right of canvas
    const minY = -extendY;         // Can go 10% above canvas
    const maxY = height + extendY; // Can go 10% below canvas
    
    return {
        A: {
            x: Math.random() * (maxX - minX) + minX,
            y: Math.random() * (maxY - minY) + minY,
            color: {
                r: Math.floor(Math.random() * 256),
                g: Math.floor(Math.random() * 256),
                b: Math.floor(Math.random() * 256)
            }
        },
        B: {
            x: Math.random() * (maxX - minX) + minX,
            y: Math.random() * (maxY - minY) + minY,
            color: {
                r: Math.floor(Math.random() * 256),
                g: Math.floor(Math.random() * 256),
                b: Math.floor(Math.random() * 256)
            }
        },
        C: {
            x: Math.random() * (maxX - minX) + minX,
            y: Math.random() * (maxY - minY) + minY,
            color: {
                r: Math.floor(Math.random() * 256),
                g: Math.floor(Math.random() * 256),
                b: Math.floor(Math.random() * 256)
            }
        }
    };
}

function runBenchmark() {
    const benchmarkBtn = document.getElementById('benchmarkBtn');
    const benchmarkResult = document.getElementById('benchmarkResult');
    
    benchmarkBtn.disabled = true;
    benchmarkBtn.textContent = 'Running benchmark...';
    benchmarkResult.textContent = '';
    
    // Clear canvas
    const clearImageData = ctx.createImageData(width, height);
    ctx.putImageData(clearImageData, 0, 0);
    
    // Generate 10000 random triangles
    const triangles = [];
    for (let i = 0; i < 10000; i++) {
        triangles.push(generateRandomTriangle());
    }
    
    // Time the drawing
    const startTime = performance.now();
    
    triangles.forEach(triangle => {
        drawTriangle(triangle.A, triangle.B, triangle.C);
    });
    
    // Put the result on canvas
    ctx.putImageData(imageData, 0, 0);
    
    const endTime = performance.now();
    const duration = endTime - startTime;

    benchmarkResult.textContent = `Rendered 10000 triangles in ${duration.toFixed(2)}ms (${(10000/duration*1000).toFixed(0)} triangles/second)`;
    benchmarkBtn.disabled = false;
    benchmarkBtn.textContent = 'Run Benchmark (10000 triangles)';
}

// Add event listeners
document.getElementById('debugBtn').addEventListener('click', () => {
    toggleDebugMode();
    document.getElementById('debugStatus').textContent = debugMode ? 'Debug Mode: ON' : 'Debug Mode: OFF';
});

document.getElementById('resetBtn').addEventListener('click', resetAccessCount);
document.getElementById('benchmarkBtn').addEventListener('click', runBenchmark);

// Initialize debug status
document.getElementById('debugStatus').textContent = 'Debug Mode: OFF';

console.log("width", width, "height", height);

redrawScene();

// End Implementation

// Put the modified pixel data back onto the canvas
ctx.putImageData(imageData, 0, 0);