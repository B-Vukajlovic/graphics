import { setPixel } from './lib/canvas.js';
import Mat4 from './lib/mat4.js';
import {OBJload, loadImage} from "./lib/loader.js"
import {Input} from "./lib/input.js";

const canvas = document.getElementById('myCanvas');
const ctx = canvas.getContext('2d');

const width = canvas.width;
const height = canvas.height;

// Start Implementation

let input = new Input();

let zBuffer = new Float32Array(width * height);

let cameraTransform = {
    position: { x: 0, y: 0, z: 3},
    rotation: { x: 0, y: 0, z: 0}
};

// Rendering options
let useTexturing = true;
let usePhongShading = true;

// Light properties for Phong shading
const lightDir = [1, 1, 1];
const lightLength = Math.sqrt(lightDir[0]*lightDir[0] + lightDir[1]*lightDir[1] + lightDir[2]*lightDir[2]);
const lightDirection = [lightDir[0]/lightLength, lightDir[1]/lightLength, lightDir[2]/lightLength]; // Normalized world space light direction
const ambientColor = { r: 0.2, g: 0.2, b: 0.2 };
const diffuseColor = { r: 1.0, g: 0.5, b: 0.5 };
const specularColor = { r: 0.2, g: 0.2, b: 1.0 };
const shininess = 32.0;

function clipToScreen(point) {
    // perspective divide
    const invW = 1.0 / point.w;
    const ndcX = point.x * invW;
    const ndcY = point.y * invW;
    const ndcZ = point.z * invW; // in [-1, 1]

    // map to screen
    const sx = (ndcX * 0.5 + 0.5) * width;
    const sy = (1.0 - (ndcY * 0.5 + 0.5)) * height;

    return { x: sx, y: sy, z: ndcZ };
}

const projection = Mat4.perspective( Math.PI / 4, canvas.width / canvas.height, 0.01, 1000);

function nearestSample(imageData, u, v) {
    // wrap UVs into [0,1)
    const uw = ((u % 1) + 1) % 1;
    const vw = ((v % 1) + 1) % 1;

    const tw = imageData.width;
    const th = imageData.height;
    const data = imageData.data;

    // nearest-neighbor
    const tx = Math.min(tw - 1, Math.max(0, Math.floor(uw * tw)));
    const ty = Math.min(th - 1, Math.max(0, Math.floor(vw * th)));

    const idx = (ty * tw + tx) * 4;
    return { r: data[idx], g: data[idx + 1], b: data[idx + 2] };
}

function edgeFunction(a, b, p){
    return (b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
}

function drawTriangle(mvp, A, B, C, texture, modelMatrix) {
    let clipA = Mat4.apply(A.vert, mvp);
    let clipB = Mat4.apply(B.vert, mvp);
    let clipC = Mat4.apply(C.vert, mvp);

    //simple test for rejecting triangles that are not in front of the camera
    if (clipA.w <= 0 || clipB.w <= 0 || clipC.w <= 0) return;

    // Transform vertices to world space for lighting calculations
    const Aw = Mat4.apply(A.vert, modelMatrix);
    const Bw = Mat4.apply(B.vert, modelMatrix);
    const Cw = Mat4.apply(C.vert, modelMatrix);

    A.worldPos = { x: Aw.x / Aw.w, y: Aw.y / Aw.w, z: Aw.z / Aw.w };
    B.worldPos = { x: Bw.x / Bw.w, y: Bw.y / Bw.w, z: Bw.z / Bw.w };
    C.worldPos = { x: Cw.x / Cw.w, y: Cw.y / Cw.w, z: Cw.z / Cw.w };

    // Transform normals to world space
    const normalMat3 = extractRotation(modelMatrix);
    const nAw = normalize(multiplyMat3Vec3(normalMat3, { x: A.normal[0], y: A.normal[1], z: A.normal[2] }));
    const nBw = normalize(multiplyMat3Vec3(normalMat3, { x: B.normal[0], y: B.normal[1], z: B.normal[2] }));
    const nCw = normalize(multiplyMat3Vec3(normalMat3, { x: C.normal[0], y: C.normal[1], z: C.normal[2] }));

    A.worldNormal = nAw;
    B.worldNormal = nBw;
    C.worldNormal = nCw;

    // Perspective correct attribute evaluation
    A.oneOverW = 1.0 / clipA.w;
    B.oneOverW = 1.0 / clipB.w;
    C.oneOverW = 1.0 / clipC.w;

    A.uvOverW = [A.uv[0] * A.oneOverW, A.uv[1] * A.oneOverW];
    B.uvOverW = [B.uv[0] * B.oneOverW, B.uv[1] * B.oneOverW];
    C.uvOverW = [C.uv[0] * C.oneOverW, C.uv[1] * C.oneOverW];

    const nAobj = normalize({ x: A.normal[0], y: A.normal[1], z: A.normal[2] });
    const nBobj = normalize({ x: B.normal[0], y: B.normal[1], z: B.normal[2] });
    const nCobj = normalize({ x: C.normal[0], y: C.normal[1], z: C.normal[2] });

    A.normOverW = [nAobj.x * A.oneOverW, nAobj.y * A.oneOverW, nAobj.z * A.oneOverW];
    B.normOverW = [nBobj.x * B.oneOverW, nBobj.y * B.oneOverW, nBobj.z * B.oneOverW];
    C.normOverW = [nCobj.x * C.oneOverW, nCobj.y * C.oneOverW, nCobj.z * C.oneOverW];

    // World position interpolation data
    A.worldPosOverW = [A.worldPos.x * A.oneOverW, A.worldPos.y * A.oneOverW, A.worldPos.z * A.oneOverW];
    B.worldPosOverW = [B.worldPos.x * B.oneOverW, B.worldPos.y * B.oneOverW, B.worldPos.z * B.oneOverW];
    C.worldPosOverW = [C.worldPos.x * C.oneOverW, C.worldPos.y * C.oneOverW, C.worldPos.z * C.oneOverW];

    // World normal interpolation data
    A.worldNormOverW = [A.worldNormal.x * A.oneOverW, A.worldNormal.y * A.oneOverW, A.worldNormal.z * A.oneOverW];
    B.worldNormOverW = [B.worldNormal.x * B.oneOverW, B.worldNormal.y * B.oneOverW, B.worldNormal.z * B.oneOverW];
    C.worldNormOverW = [C.worldNormal.x * C.oneOverW, C.worldNormal.y * C.oneOverW, C.worldNormal.z * C.oneOverW];

    const screenA = clipToScreen(clipA);
    const screenB = clipToScreen(clipB);
    const screenC = clipToScreen(clipC);

    const ABC = edgeFunction(screenA, screenB, screenC);

    // Loop through all the pixels of the canvas
    for (var y = 0; y < height; y++) {
        for (var x = 0; x < width; x++) {
            const P = {x: x + 0.5, y: y + 0.5};

            // Calculate our edge functions
            const ABP = edgeFunction(screenA, screenB, P);
            const BCP = edgeFunction(screenB, screenC, P);
            const CAP = edgeFunction(screenC, screenA, P);

            // Get the weight of P towards each vertex (Barycentric coordinates)
            const weightA = BCP / ABC;
            const weightB = CAP / ABC;
            const weightC = ABP / ABC;

            // If all the edge functions are positive, the point is inside the triangle
            if (ABP <= 0 && BCP <= 0 && CAP <= 0) {

                const depth = weightA * screenA.z + weightB * screenB.z + weightC * screenC.z;
                const index = (y * width + x);

                // Check if the pixel is closer than the current zBuffer value
                if (depth < zBuffer[index]) {
                    zBuffer[index] = depth;

                    // Interpolate the UV coordinates and normals using the weights

                    const oneOverW = weightA * A.oneOverW + weightB * B.oneOverW + weightC * C.oneOverW;

                    let baseColor = { r: 1, g: 1, b: 1 }; // Default white color

                    // If texturing is enabled, sample the texture
                    if (useTexturing) {
                        // Interpolate UVs
                        const uOverW = weightA * A.uvOverW[0] + weightB * B.uvOverW[0] + weightC * C.uvOverW[0];
                        const vOverW = weightA * A.uvOverW[1] + weightB * B.uvOverW[1] + weightC * C.uvOverW[1];

                        const u = uOverW / oneOverW;
                        const v = vOverW / oneOverW;

                        // Sample texture
                        const clr = nearestSample(texture, u, v);
                        baseColor = { r: clr.r / 255, g: clr.g / 255, b: clr.b / 255 };
                    }

                    let finalColor = baseColor;
                    
                    // If Phong shading is enabled, calculate lighting
                    if (usePhongShading) {
                        // Interpolate normals
                        const normX = (weightA * A.normOverW[0] + weightB * B.normOverW[0] + weightC * C.normOverW[0]) / oneOverW;
                        const normY = (weightA * A.normOverW[1] + weightB * B.normOverW[1] + weightC * C.normOverW[1]) / oneOverW;
                        const normZ = (weightA * A.normOverW[2] + weightB * B.normOverW[2] + weightC * C.normOverW[2]) / oneOverW;
                        const normal = { x: normX, y: normY, z: normZ };

                        const worldNormX = (weightA * A.worldNormOverW[0] + weightB * B.worldNormOverW[0] + weightC * C.worldNormOverW[0]) / oneOverW;
                        const worldNormY = (weightA * A.worldNormOverW[1] + weightB * B.worldNormOverW[1] + weightC * C.worldNormOverW[1]) / oneOverW;
                        const worldNormZ = (weightA * A.worldNormOverW[2] + weightB * B.worldNormOverW[2] + weightC * C.worldNormOverW[2]) / oneOverW;
                        const worldNormal = { x: worldNormX, y: worldNormY, z: worldNormZ };

                        // Interpolate world position
                        const worldPosX = (weightA * A.worldPosOverW[0] + weightB * B.worldPosOverW[0] + weightC * C.worldPosOverW[0]) / oneOverW;
                        const worldPosY = (weightA * A.worldPosOverW[1] + weightB * B.worldPosOverW[1] + weightC * C.worldPosOverW[1]) / oneOverW;
                        const worldPosZ = (weightA * A.worldPosOverW[2] + weightB * B.worldPosOverW[2] + weightC * C.worldPosOverW[2]) / oneOverW;
                        const worldPos = { x: worldPosX, y: worldPosY, z: worldPosZ };

                        // Camera position in world space
                        const cameraWorldPos = {
                            x: cameraTransform.position.x,
                            y: cameraTransform.position.y,
                            z: cameraTransform.position.z
                        };

                        // Use calculatePhongLighting function to determine pixel's lit color
                        const litColor = calculatePhongLighting(worldPos, normal, worldNormal, cameraWorldPos, baseColor);
                        finalColor = { r: litColor.r, g: litColor.g, b: litColor.b };
                    } else {
                        // Convert base color to 0-255 range if not using Phong shading
                        finalColor = { 
                            r: Math.round(baseColor.r * 255), 
                            g: Math.round(baseColor.g * 255), 
                            b: Math.round(baseColor.b * 255) 
                        };
                    }

                    setPixel(imageData, drawData, x, y, finalColor.r, finalColor.g, finalColor.b);
                }
            }
        }
    }
}


function extractRotation(m) {
    // Implement this: Return the upper-left 3x3 rotation matrix from a 4x4 matrix.
    return [
        m[0][0], m[1][0], m[2][0],  // column 0
        m[0][1], m[1][1], m[2][1],  // column 1
        m[0][2], m[1][2], m[2][2],  // column 2
    ];
}

function multiplyMat3Vec3(m, v) {
    // Implement this: Multiply a 3x3 matrix with a 3D vector. Return the resulting vector.
    return {
        x: m[0] * v.x + m[3] * v.y + m[6] * v.z,
        y: m[1] * v.x + m[4] * v.y + m[7] * v.z,
        z: m[2] * v.x + m[5] * v.y + m[8] * v.z,
    };
}

function normalize(v) {
    // Implement this: Normalize a 3D vector. Return the normalized vector.
    const len = Math.hypot(v.x, v.y, v.z);
    if (len === 0) return { x: 0, y: 0, z: 0 };
    const inv = 1.0 / len;
    return { x: v.x * inv, y: v.y * inv, z: v.z * inv };
}

function dot(a, b) {
    // Implement this: Calculate the dot product of two 3D vectors.
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

function subtract(a, b) {
    // Implement this: Subtract vector b from vector a. Return the resulting vector.
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function reflect(incident, normal) {
    // Implement this: Reflect incident vector around normal. Return the reflected vector.
    const d = 2.0 * dot(incident, normal);
    return {
        x: incident.x - d * normal.x,
        y: incident.y - d * normal.y,
        z: incident.z - d * normal.z,
    };
}

// Calculate Phong lighting for a given pixel
function calculatePhongLighting(worldPos, nrml, worldNormal, cameraWorldPos, baseColor) {
    // Implement this:
    // Calculate ambient, diffuse, and specular components and return the final color as
    // {r, g, b} in the range [0, 255].
    // normalize inputs

    const N = normalize(worldNormal);
    const L = { x: lightDirection[0], y: lightDirection[1], z: lightDirection[2] }; // light dir (to surface)
    const V = normalize(subtract(cameraWorldPos, worldPos));                         // view dir (to camera)

    const R = reflect({ x: -L.x, y: -L.y, z: -L.z }, N);

    const ndotl = Math.max(0.0, dot(N, L));
    const spec = Math.pow(Math.max(0.0, dot(R, V)), shininess);

    const r = ambientColor.r * baseColor.r + diffuseColor.r * baseColor.r * ndotl + specularColor.r * spec;
    const g = ambientColor.g * baseColor.g + diffuseColor.g * baseColor.g * ndotl + specularColor.g * spec;
    const b = ambientColor.b * baseColor.b + diffuseColor.b * baseColor.b * ndotl + specularColor.b * spec;

    // Clamp to [0,255]
    return {
        r: Math.max(0, Math.min(255, Math.round(r * 255))),
        g: Math.max(0, Math.min(255, Math.round(g * 255))),
        b: Math.max(0, Math.min(255, Math.round(b * 255))),
    };
}

// Implement this: Render a skybox by sampling a spherical environment map texture.
// This creates the illusion of an infinitely distant environment surrounding the scene.
function drawSkybox(texture) {
    // Steps to implement:
    // 1. Extract the rotation part of the view matrix (camera orientation without translation)
    //    - Use extractRotation(view) to get the 3x3 rotation matrix
    //
    // 2. For each pixel on the screen (loop from y=0 to height, x=0 to width):
    //    a) Convert screen coordinates (x, y) to normalized device coordinates (NDC)
    //       - NDC x should range from -1 to +1: ndcX = (2 * x / width) - 1
    //       - NDC y should range from -1 to +1: ndcY = 1 - (2 * y / height)
    //    
    //    b) Create a direction vector in NDC space pointing into the scene
    //       - Use dirNDC = { x: ndcX, y: ndcY, z: 1 } to point forward
    //    
    //    c) Transform this direction by the camera's rotation matrix
    //       - Use multiplyMat3Vec3(camRot, dirNDC) to rotate the direction
    //       - Normalize the resulting direction vector with normalize()
    //    
    //    d) Convert the 3D direction to spherical coordinates (phi, theta)
    //       - phi = Math.atan2(dir.z, dir.x) for azimuth angle
    //       - theta = Math.acos(dir.y) for polar angle
    //    
    //    e) Convert spherical coordinates to UV texture coordinates
    //       - u = (phi + Math.PI) / (2 * Math.PI) to map [-π, π] to [0, 1]
    //       - v = theta / Math.PI to map [0, π] to [0, 1]
    //    
    //    f) Sample the texture at (u, v) and set the pixel color
    //       - Use nearestSample(texture, u, v) to get the color
    //       - Use setPixel(imageData, drawData, x, y, clr.r, clr.g, clr.b) to draw the pixel
    // 1) camera rotation (ignore translation)
    const camRot = extractRotation(view);

    // 2) iterate pixels
    for (let y = 0; y < height; y++) {
        const ndcY = 1.0 - (2.0 * (y + 0.5) / height);
        for (let x = 0; x < width; x++) {
            const ndcX = (2.0 * (x + 0.5) / width) - 1.0;

            // 3) direction in camera space (simple ray)
            const dirNDC = { x: ndcX, y: ndcY, z: 1.0 };

            // 4) rotate by camera orientation and normalize
            const dirWorld = normalize(multiplyMat3Vec3(camRot, dirNDC));

            // 5) spherical mapping
            const phi = Math.atan2(dirWorld.z, dirWorld.x); // [-π, π]
            const theta = Math.acos(Math.max(-1, Math.min(1, dirWorld.y))); // [0, π]

            // 6) to UV
            const u = (phi + Math.PI) / (2.0 * Math.PI);
            const v = theta / Math.PI;

            // 7) sample + draw
            const clr = nearestSample(texture, u, v);
            setPixel(imageData, drawData, x, y, clr.r, clr.g, clr.b);
        }
    }
}


function drawObject(object, mvp, texture, modelMatrix) {
    for(const idc of object.elements) {

        // We need to flip the Y coordinate of the UVs to match the texture coordinates
        const Auv = [object.uvs[idc[0]][0], 1.0-object.uvs[idc[0]][1]];
        const Buv = [object.uvs[idc[1]][0], 1.0-object.uvs[idc[1]][1]];
        const Cuv = [object.uvs[idc[2]][0], 1.0-object.uvs[idc[2]][1]];

        drawTriangle(
            mvp,
            {vert: object.positions[idc[0]], uv: Auv, color:object.colors[idc[0]], normal: object.normals[idc[0]]},
            {vert: object.positions[idc[1]], uv: Buv, color:object.colors[idc[1]], normal: object.normals[idc[1]]},
            {vert: object.positions[idc[2]], uv: Cuv, color:object.colors[idc[2]], normal: object.normals[idc[2]]},
            texture,
            modelMatrix
        );
    }
}

let view;
let model;

function applyTransformations(transform, cameraTransform) {

    // Model matrix: T * R * S (matching WebGL version order)
    const T = Mat4.translation(transform.position);
    const Rx = Mat4.rotationX(transform.rotation.x);
    const Ry = Mat4.rotationY(transform.rotation.y);
    const Rz = Mat4.rotationZ(transform.rotation.z);
    const S = Mat4.scale(transform.scale);
    const R = Mat4.multiply(Mat4.multiply(Rz, Ry), Rx);
    model = Mat4.multiply(Mat4.multiply(T, R), S);

    // Camera matrix: T * Rx * Ry * Rz
    const T_cam = Mat4.translation(cameraTransform.position);
    const Rx_cam = Mat4.rotationX(cameraTransform.rotation.x);
    const Ry_cam = Mat4.rotationY(cameraTransform.rotation.y);
    const Rz_cam = Mat4.rotationZ(cameraTransform.rotation.z);

    // Build cameraMatrix
    let cameraMatrix= Mat4.multiply(T_cam,  Rx_cam);
    cameraMatrix = Mat4.multiply(cameraMatrix, Ry_cam);
    cameraMatrix = Mat4.multiply(cameraMatrix, Rz_cam);

    // View is inverse of cameraMatrix
    view   = Mat4.invertAffine(cameraMatrix);

    const mv= Mat4.multiply(view,  model);
    const mvp= Mat4.multiply(projection, mv);
    return mvp;
}

let imageData = ctx.createImageData(width, height);
let drawData = imageData.data;

let obj;

let skyboxTexture, carTexture;
let frame = 0;

function animate() {
    frame++;
    imageData = ctx.createImageData(width, height);
    drawData = imageData.data;

    let transform = {
        position: { x: 0, y:0 , z: -4}, // translation
        rotation: { x: 0, y: frame * 0.01, z: 0}, // rotation (45 degrees around Z)  x: 0, y: seconds, z: seconds*2
        scale: { x: 1, y: 1, z: 1 } // scale
    };

    // Get the combined Model-View-Projection matrix
    let mvp = applyTransformations(transform, cameraTransform);

    drawSkybox(skyboxTexture);                // Draw skybox first (background)
    zBuffer.fill(Infinity);                   // Reset zBuffer for the new frame
    drawObject(obj, mvp, carTexture, model);  // Draw the car model

    ctx.putImageData(imageData, 0, 0);
    requestAnimationFrame(animate);
}

async function start() {
    obj = await OBJload('./models/car.obj');
    carTexture = await loadImage('./models/car.png');
    skyboxTexture = await loadImage('./models/skybox.png');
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


input.onMouseDrag(onDrag);
input.onKeyInput('w', onKey);
input.onKeyInput('s', onKey);

// Setup toggle switch event listeners
function setupToggleListeners() {
    const texturingToggle = document.getElementById('texturingToggle');
    const phongToggle = document.getElementById('phongToggle');
    const texturingStatus = document.getElementById('texturingStatus');
    const phongStatus = document.getElementById('phongStatus');
    
    if (texturingToggle) {
        // Explicitly set the initial state
        texturingToggle.checked = useTexturing;
        if (texturingStatus) {
            texturingStatus.textContent = useTexturing ? 'ON' : 'OFF';
        }
        
        texturingToggle.addEventListener('toggle-change', (event) => {
            useTexturing = event.detail.checked;
            if (texturingStatus) {
                texturingStatus.textContent = event.detail.checked ? 'ON' : 'OFF';
            }
        });
    }
    
    if (phongToggle) {
        // Explicitly set the initial state
        phongToggle.checked = usePhongShading;
        if (phongStatus) {
            phongStatus.textContent = usePhongShading ? 'ON' : 'OFF';
        }
        
        phongToggle.addEventListener('toggle-change', (event) => {
            usePhongShading = event.detail.checked;
            if (phongStatus) {
                phongStatus.textContent = event.detail.checked ? 'ON' : 'OFF';
            }
        });
    }
}

// Wait for DOM to be ready before setting up listeners
document.addEventListener('DOMContentLoaded', setupToggleListeners);

start();
// End Implementation