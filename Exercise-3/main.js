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
    // Implement this: Convert a point from homogeneous clip space to screen space.
    // Use the w component to perform perspective division and map to canvas coordinates.
    // Return an object with x, y, z properties.
}

const projection = Mat4.perspective( Math.PI / 4, canvas.width / canvas.height, 0.01, 1000);

function nearestSample(imageData, u, v) {
    // Implement this: Implement nearest-neighbor texture sampling.
    // Given normalized UV coordinates (u, v), return the texel color from the texture.
    // Use Math.floor to select the nearest texel.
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
    // Implement this:
    // A.worldPos = 
    // B.worldPos = 
    // C.worldPos = 

    // Transform normals to world space
    // For normals, we use the normal transformation: inverse transpose of modelMatrix
    // Implement this:
    // A.worldNormal = 
    // B.worldNormal = 
    // C.worldNormal = 

    // Perspective correct attribute evaluation
    // Implement this:
    // A.oneOverW = 
    // B.oneOverW = 
    // C.oneOverW = 

    // A.uvOverW = 
    // B.uvOverW = 
    // C.uvOverW = 

    // A.normOverW = 
    // B.normOverW = 
    // C.normOverW = 

    // World position interpolation data
    // Implement this:
    // A.worldPosOverW = 
    // B.worldPosOverW = 
    // C.worldPosOverW = 

    // World normal interpolation data
    // Implement this:
    // A.worldNormOverW = 
    // B.worldNormOverW = 
    // C.worldNormOverW = 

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


function extractRotation(mat) {
    // Implement this: Return the upper-left 3x3 rotation matrix from a 4x4 matrix.
}

function multiplyMat3Vec3(m, v) {
    // Implement this: Multiply a 3x3 matrix with a 3D vector. Return the resulting vector.
}

function normalize(v) {
    // Implement this: Normalize a 3D vector. Return the normalized vector.
}

function dot(a, b) {
    // Implement this: Calculate the dot product of two 3D vectors.
}

function subtract(a, b) {
    // Implement this: Subtract vector b from vector a. Return the resulting vector.
}

function reflect(incident, normal) {
    // Implement this: Reflect incident vector around normal. Return the reflected vector.
}

// Calculate Phong lighting for a given pixel
function calculatePhongLighting(worldPos, nrml, worldNormal, cameraWorldPos, baseColor) {
    // Implement this:
    // Calculate ambient, diffuse, and specular components and return the final color as
    // {r, g, b} in the range [0, 255].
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