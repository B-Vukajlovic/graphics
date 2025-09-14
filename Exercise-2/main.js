import { setPixel } from './lib/canvas.js';
import Mat4 from './lib/mat4.js';
import {OBJload} from "./lib/loader.js";
import {Input} from "./lib/input.js";

const canvas = document.getElementById('myCanvas');
const ctx = canvas.getContext('2d');

const width = canvas.width;
const height = canvas.height;

// Start Implementation

let zBuffer = new Float32Array(width * height);

function clipToScreen(point) {
    const ndcX = point.x/point.w; //bring homogeneous back to Euclidean space (NDC)
    const ndcY = point.y/point.w;

    // Convert from NDC to screen coordinates
    const screenX = (ndcX * 0.5 + 0.5) * canvas.width;
    const screenY = (1 - (ndcY * 0.5 + 0.5)) * canvas.height; // flip Y

    return {
        x: screenX,
        y: screenY,
        z: point.z
    };
}

// Create the projection matrix
const projection = Mat4.perspective( Math.PI / 4, canvas.width / canvas.height, 0.01, 1000);

function edgeFunction(a, b, p){
    return (b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
}

function drawTriangle(mvp, A, B, C) {

    let clipA = Mat4.apply(A.vert, mvp); //We don't clip the vertices - just apply the MVP matrix
    let clipB = Mat4.apply(B.vert, mvp);
    let clipC = Mat4.apply(C.vert, mvp);

    //simple fix for rejecting triangles that are not in front of the camera
    if (clipA.w <= 0 || clipB.w <= 0 || clipC.w <= 0) return;

    const screenA = clipToScreen(clipA);
    const screenB = clipToScreen(clipB);
    const screenC = clipToScreen(clipC);

    const ABC = edgeFunction(screenA, screenB, screenC);

    A.oneOverW = 1 / clipA.w;
    B.oneOverW = 1 / clipB.w;
    C.oneOverW = 1 / clipC.w;

    A.colorOverW = A.color.map(c => c * A.oneOverW);
    B.colorOverW = B.color.map(c => c * B.oneOverW);
    C.colorOverW = C.color.map(c => c * C.oneOverW);

    // Loop through all the pixels of the canvas
    for (var y = 0; y < height; y++) {
        for (var x = 0; x < width; x++) {
            const P = {x: x+0.5, y: y+0.5}; // Make sure to sample at the center of the pixel

            // Calculate our edge functions
            const ABP = edgeFunction(screenA, screenB, P);
            const BCP = edgeFunction(screenB, screenC, P);
            const CAP = edgeFunction(screenC, screenA, P);
            // If the area of the triangle is zero, we skip it
            // If all the edge functions are positive, the point is inside the triangle
            // This has to do with the winding order of the triangle vertices
            if (ABP >= 0 && BCP >= 0 && CAP >= 0) {

                // Get the weight of P towards each vertex (Barycentric coordinates)
                const weightA = BCP / ABC;
                const weightB = CAP / ABC;
                const weightC = ABP / ABC;

                const depth = weightA * screenA.z + weightB * screenB.z + weightC * screenC.z;
                const index = (y * width + x);
                // Check if the pixel is closer than the current zBuffer value
                if (depth < zBuffer[index]) {
                    zBuffer[index] = depth;

                    // Calculate the color using the perspective adjusted weights and the color of each vertex
                    const rOverW =
                        weightA * A.colorOverW[0] +
                        weightB * B.colorOverW[0] +
                        weightC * C.colorOverW[0];

                    const gOverW =
                        weightA * A.colorOverW[1] +
                        weightB * B.colorOverW[1] +
                        weightC * C.colorOverW[1];

                    const bOverW =
                        weightA * A.colorOverW[2] +
                        weightB * B.colorOverW[2] +
                        weightC * C.colorOverW[2];

                    const oneOverW =
                        weightA * A.oneOverW +
                        weightB * B.oneOverW +
                        weightC * C.oneOverW;

                    const r = (rOverW / oneOverW) * 255;
                    const g = (gOverW / oneOverW) * 255;
                    const b = (bOverW / oneOverW) * 255;

                    setPixel(imageData, drawData, x, y, r, g, b);
                }
            }
        }
    }
}

function drawObject(object, mvp) {
    for(const idc of object.elements) {
        drawTriangle(
            mvp,
            {vert: object.positions[idc[0]], uv: object.uvs[idc[0]], color:object.colors[idc[0]]},
            {vert: object.positions[idc[1]], uv: object.uvs[idc[1]], color:object.colors[idc[1]]},
            {vert: object.positions[idc[2]], uv: object.uvs[idc[2]], color:object.colors[idc[2]]},
        );
    }
}

function applyTransformations(transform, cameraTransform){
  const S  = Mat4.scale([transform.scale.x, transform.scale.y, transform.scale.z]);
  const Rx = Mat4.rotationX(transform.rotation.x);
  const Ry = Mat4.rotationY(transform.rotation.y);
  const Rz = Mat4.rotationZ(transform.rotation.z);
  const T  = Mat4.translation([transform.position.x, transform.position.y, transform.position.z]);

  const R   = Mat4.multiply(Mat4.multiply(Rz, Ry), Rx);
  const RS  = Mat4.multiply(R, S);
  const M   = Mat4.multiply(T, RS);

  const eye = [cameraTransform.position.x, cameraTransform.position.y, cameraTransform.position.z];
  const center = [eye[0], eye[1], eye[2] - 1];
  const up = [0, 1, 0];

  const V = Mat4.lookAt(eye, center, up);

  const MV  = Mat4.multiply(V, M);
  const MVP = Mat4.multiply(projection, MV);
  return MVP;
}

let imageData = ctx.createImageData(width, height);
let drawData = imageData.data;

let obj;
let frame = 0;

let cameraTransform = {
    position: { x: 0, y: 0, z: -3},
    rotation: { x: 0, y: 0, z: 0}
};

function animate() {
    frame++;
    imageData = ctx.createImageData(width, height);
    drawData = imageData.data;
    zBuffer.fill(Infinity);

    const transform = {
        position: { x: 0, y: 0, z: 0}, // translation
        rotation: { x: 0, y: frame*0.01, z: 0}, // rotation
        scale: { x: 1, y: 1, z: 1 } // scale
    };

    let mvp = applyTransformations(transform, cameraTransform);
    drawObject(obj, mvp);

    ctx.putImageData(imageData, 0, 0);
    requestAnimationFrame(animate);
}

async function start() {
    obj = await OBJload('./models/cube.obj');
    requestAnimationFrame(animate);
}

function onDrag(event) {
    cameraTransform.rotation.x += event.deltaPos.y * 0.001; // Adjust rotation speed as needed
    cameraTransform.rotation.y += event.deltaPos.x * 0.001; // Adjust rotation speed as needed
}

function onKey(event) {
    if(event.key === 'w'){
        cameraTransform.position.z -= 0.1; // Move forward
    }
    if(event.key === 's'){
        cameraTransform.position.z += 0.1; // Move forward
    }
}

let input = new Input();

input.onMouseDrag(onDrag);
input.onKeyInput('w', onKey);
input.onKeyInput('s', onKey);

start();

// End Implementation