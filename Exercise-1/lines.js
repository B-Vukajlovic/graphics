const canvas = document.getElementById('myCanvas');
const ctx = canvas.getContext('2d');

const width = canvas.width;
const height = canvas.height;

const imageData = ctx.createImageData(width, height);
let drawData = imageData.data;

// convert (x,y) to starting index in the flat array
function idx(x, y) {
    return (y * width + x) * 4;
}

function setPixel(imageData, drawData, x, y, { r, g, b, a = 255 } ) {
    // ignore writes outside the canvas
    if (x < 0 || x >= width || y < 0 || y >= height) return;

    const i = idx(x, y);
    drawData[i + 0] = r;
    drawData[i + 1] = g;
    drawData[i + 2] = b;
    drawData[i + 3] = a;
}

function plotLineAllOctants(x0, y0, x1, y1) {
    let dx = x1 - x0;
    let dy = y1 - y0;

    // step directions (+1 or -1)
    let sx = (dx >= 0) ? 1 : -1;
    let sy = (dy >= 0) ? 1 : -1;

    let adx = Math.abs(dx);
    let ady = Math.abs(dy);

    // we split into two cases:
    // - shallow slope (dy <= dx): step along x
    // - steep slope (dy > dx): step along y

    if (adx >= ady) {
        // step in x, decide when to step in y
        let d = 2 * ady - adx;
        let x = x0;
        let y = y0;

        setPixel(imageData, drawData, x, y, { r: 0, g: 0, b: 0, a: 255 });

        // move x toward x1 in steps of sx
        while (x !== x1) {
            x += sx;

            // if the midpoint is above the line (d >= 0), we must step in y (using sy)
            if (d <= 0) {
                d += 2 * ady;
            } else {
                d += 2 * (ady - adx);
                y += sy;
            }

            setPixel(imageData, drawData, x, y, { r: 0, g: 0, b: 0, a: 255 });
        }

    } else {
        // step in y, decide when to step in x
        let d = 2 * adx - ady;
        let x = x0;
        let y = y0;

        setPixel(imageData, drawData, x, y, { r: 0, g: 0, b: 0, a: 255 });

        // move y toward y1 in steps of sy
        while (y !== y1) {
            y += sy;

            // If the midpoint is above the line (d >= 0), we must step in x (using sx)
            if (d <= 0) {
                d += 2 * adx;
            } else {
                d += 2 * (adx - ady);
                x += sx;
            }

            setPixel(imageData, drawData, x, y, { r: 0, g: 0, b: 0, a: 255 });
        }
    }
}


const startX = width/2;
const startY = height/2;
const amount = 22;
const length = 32;
for(let i = 0; i < amount; i++) {
    const angle = (i * 2 * Math.PI) / amount;
    const x1 = Math.round(startX + Math.cos(angle) * length);
    const y1 = Math.round(startY + Math.sin(angle) * length);
    plotLineAllOctants(startX,startY, x1, y1);
}

// Put the modified pixel data back onto the canvas
ctx.putImageData(imageData, 0, 0);
