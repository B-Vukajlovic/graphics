
function setPixel(imageData, drawData, x, y, r, g, b, a = 255) {
    if(x < 0 || x >= imageData.width || y < 0 || y >= imageData.height) {
        return; // Out of bounds
    }
    const index = (y * imageData.width + x) * 4;
    drawData[index] = r;     // Red
    drawData[index + 1] = g; // Green
    drawData[index + 2] = b; // Blue
    drawData[index + 3] = a; // Alpha (255 = fully opaque)
}

export { setPixel };