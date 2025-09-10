const canvas = document.getElementById('myCanvas');
const ctx = canvas.getContext('2d');

const width = canvas.width;
const height = canvas.height;

const imageData = ctx.createImageData(width, height);

let drawData = imageData.data;
let copyData;

let myGameArea = {
    start: function () {
        let interval = setInterval(updateGameArea, 100);
        window.setGameInterval(interval); // Register the interval with the global system
    },
    clear: function () {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
}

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

function getPixel(imageData, drawData, x, y) {
    // read from copyData (previous generation). out of bounds is dead (0).
    if (x < 0 || x >= width || y < 0 || y >= height) return 0;
    const i = idx(x, y);

    // alive if red channel == 0 (we encode alive as black, dead as white)
    return copyData[i] === 0 ? 1 : 0;
}

function startGame() {
    myGameArea.clear();

    // initialize all cells to dead (white)
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            setPixel(imageData, drawData, x, y, { r: 255, g: 255, b: 255, a: 255 });
        }
    }

    // create some random living cells (density 25%)
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (Math.random() < 0.25) {
                setPixel(imageData, drawData, x, y, { r: 0, g: 0, b: 0, a: 255 });
            }
        }
    }

    ctx.putImageData(imageData, 0, 0);
    myGameArea.start();
}


function updateGameArea() {
    copyData = Array.from(drawData); // create a copy from "drawData" to read from
    myGameArea.clear(); // clear the canvas

    // iterate over every cell, apply conway's rules, and write next state to drawData
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const alive = getPixel(imageData, drawData, x, y);
            // count 8 neighbors
            let n = 0;
            n += getPixel(imageData, drawData, x - 1, y - 1);
            n += getPixel(imageData, drawData, x,     y - 1);
            n += getPixel(imageData, drawData, x + 1, y - 1);
            n += getPixel(imageData, drawData, x - 1, y);
            n += getPixel(imageData, drawData, x + 1, y);
            n += getPixel(imageData, drawData, x - 1, y + 1);
            n += getPixel(imageData, drawData, x,     y + 1);
            n += getPixel(imageData, drawData, x + 1, y + 1);

            let nextAlive = 0;
            if (alive) {
                nextAlive = (n === 2 || n === 3) ? 1 : 0;
            } else {
                nextAlive = (n === 3) ? 1 : 0;
            }

            if (nextAlive) {
                // alive -> black
                setPixel(imageData, drawData, x, y, { r: 0, g: 0, b: 0, a: 255 });
            } else {
                // dead -> white
                setPixel(imageData, drawData, x, y, { r: 255, g: 255, b: 255, a: 255 });
            }
        }
    }

    ctx.putImageData(imageData, 0, 0);
}

startGame();
