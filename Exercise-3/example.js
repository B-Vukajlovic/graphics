import createREGL from 'regl';
import mat4 from 'gl-mat4';
import {OBJload, loadImage} from "./lib/loader.js";
import {Input} from "./lib/input.js";

const canvas = document.getElementById('exampleCanvas');

const regl = createREGL({
    canvas: canvas,
    attributes: {
        antialias: false
    }
});

const projection = mat4.perspective([], Math.PI / 4, canvas.width / canvas.height, 0.01, 1000);
const view = mat4.create();
const model = mat4.create();

// Rendering options (matching main.js)
let useTexturing = true;
let usePhongShading = true;

// Light properties for Phong shading (matching main.js)
const lightDir = [1, 1, 1];
const lightLength = Math.sqrt(lightDir[0]*lightDir[0] + lightDir[1]*lightDir[1] + lightDir[2]*lightDir[2]);
const lightDirection = [lightDir[0]/lightLength, lightDir[1]/lightLength, lightDir[2]/lightLength]; // Normalized world space light direction
const ambientColor = [0.2, 0.2, 0.2];
const diffuseColor = [1.0, 0.5, 0.5];
const specularColor = [0.2, 0.2, 1.0];
const shininess = 32.0;

async function start() {
    const obj = await OBJload('./models/car.obj');
    const image = await loadImage('./models/car.png');
    const envImage = await loadImage('./models/skybox.png');

    const texture = regl.texture({
        flipY: true,
        data: image.image,
        mag: 'nearest',
        min: 'nearest'
    });

    const envmap = regl.texture({
        data: envImage.image,
        mag: 'nearest',
        min: 'nearest'
    });

    const setupEnvMap = regl({
        frag: `
      precision mediump float;
      uniform sampler2D envmap;
      varying vec3 reflectDir;
    
      #define PI ${Math.PI}
    
      vec4 lookupEnv (vec3 dir) {
        float lat = atan(dir.z, dir.x);
        float lon = acos(dir.y / length(dir));
        return texture2D(envmap, vec2(0.5 + lat / (2.0 * PI), lon / PI));
      }
    
      void main () {
        gl_FragColor = lookupEnv(reflectDir);
      }`,

        uniforms: {
            envmap: envmap,

            view: regl.prop('view'),

            projection: ({viewportWidth, viewportHeight}) =>
                mat4.perspective([],
                    Math.PI / 4,
                    viewportWidth / viewportHeight,
                    0.01,
                    1000),

            invView: (context, {view}) => mat4.invert([], view)
        }
    })

    const drawBackground = regl({
        vert: `
            precision mediump float;
            attribute vec2 position;
            uniform mat4 view;
            varying vec3 reflectDir;
            void main() {
                reflectDir = (view * vec4(position, 1, 0)).xyz;
                gl_Position = vec4(position, 0, 1);
            }`,

        attributes: {
            position: [
                -4, -4,
                -4, 4,
                8, 0]
        },

        depth: {
            mask: false,
            enable: false
        },

        count: 3
    })


    const drawModel = regl({
        frag: `
          precision mediump float;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;
          uniform sampler2D tex;
          uniform vec3 lightDirection;
          uniform vec3 cameraPosition;
          uniform vec3 ambientColor;
          uniform vec3 diffuseColor;
          uniform vec3 specularColor;
          uniform float shininess;
          uniform bool useTexturing;
          uniform bool usePhongShading;
 
          #define PI ${Math.PI}
        
          void main () {
            vec3 baseColor = vec3(1.0, 1.0, 1.0);
            
            if (useTexturing) {
              baseColor = texture2D(tex, vUv).rgb;
            }
            
            vec3 finalColor = baseColor;
            
            if (usePhongShading) {
              // Normalize interpolated normal
              vec3 normal = normalize(vWorldNormal);
              
              // Light direction (normalized)
              vec3 lightDir = normalize(lightDirection);
              
              // View direction
              vec3 viewDir = normalize(cameraPosition - vWorldPos);
              
              // Ambient component
              vec3 ambient = ambientColor * baseColor;
              
              // Diffuse component
              float lightDotNormal = max(0.0, dot(lightDir, normal));
              vec3 diffuse = diffuseColor * baseColor * lightDotNormal;
              
              // Specular component
              vec3 reflectDir = reflect(-lightDir, normal);
              float specDot = max(0.0, dot(viewDir, reflectDir));
              vec3 specular = specularColor * pow(specDot, shininess);
              
              // Combine all components (clamp to prevent overflow)
              finalColor = clamp(ambient + diffuse + specular, 0.0, 1.0);
            }
            
            gl_FragColor = vec4(finalColor, 1.0); 
          }`,
        vert: `
          precision mediump float;
          attribute vec3 position, normal;
          attribute vec2 uv;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;
          uniform mat4 projection, view, model, invView;
          varying vec3 reflectDir;
          
          void main() {
            vec3 worldPos = (model * vec4(position, 1.0)).xyz;
            vWorldPos = worldPos;
            
            // Transform normal to world space (assuming no non-uniform scaling)
            vWorldNormal = (model * vec4(normal, 0.0)).xyz;
            
            vUv = uv;
            gl_Position = projection * view * vec4(worldPos, 1.0);
          }`,
        attributes: {
            position: obj.positions,
            uv: obj.uvs,
            normal: obj.normals
        },
        elements: obj.elements,
        uniforms: {
            projection: () => projection,
            view: () => view,
            model: () => model,
            tex: regl.prop('texture'),
            lightDirection: () => lightDirection,
            cameraPosition: () => [cameraTransform.position.x, cameraTransform.position.y, cameraTransform.position.z],
            ambientColor: () => ambientColor,
            diffuseColor: () => diffuseColor,
            specularColor: () => specularColor,
            shininess: () => shininess,
            useTexturing: () => useTexturing,
            usePhongShading: () => usePhongShading
        }
    })


    regl.frame(({tick}) => {
        const t = 0.01 * tick
        regl.clear({
            color: [255, 255, 255, 255],
            depth: 1
        })

        const cameraMatrix = mat4.create();

        // Apply translation
        mat4.translate(cameraMatrix, cameraMatrix, [
            cameraTransform.position.x,
            cameraTransform.position.y,
            cameraTransform.position.z
        ]);

        // Apply rotations (note: in camera space, so we invert later)
        mat4.rotateX(cameraMatrix, cameraMatrix, cameraTransform.rotation.x);
        mat4.rotateY(cameraMatrix, cameraMatrix, cameraTransform.rotation.y);
        mat4.rotateZ(cameraMatrix, cameraMatrix, cameraTransform.rotation.z);

        // Invert to get view matrix
        mat4.invert(view, cameraMatrix);

        // Rotate the model matrix around Y axis
        const angle = 0.01 * tick; // radians; you can adjust speed
        mat4.identity(model); // reset
        mat4.translate(model, model, [0, 0, -4]); // match software renderer position
        mat4.rotateY(model, model, angle); // apply Y rotation

        setupEnvMap({
            view: view
        }, () => {
            drawBackground();
            drawModel({texture});
        })
    })
}

let cameraTransform = {
    position: {x: 0, y: 0, z: 3},
    rotation: {x: 0, y: 0, z: 0}
};

function onDrag(event) {
    cameraTransform.rotation.x += event.deltaPos.y * 0.001; // Adjust rotation speed as needed
    cameraTransform.rotation.y += event.deltaPos.x * 0.001; // Adjust rotation speed as needed
}

function onKey(event) {
    if (event.key === 'w') {
        cameraTransform.position.z -= 0.1; // Move forward
    }
    if (event.key === 's') {
        cameraTransform.position.z += 0.1; // Move forward
    }
    // Apply translation (moves the camera in world space)
    mat4.translate(view, view, [
        cameraTransform.position.x,
        cameraTransform.position.y,
        cameraTransform.position.z
    ]);
}

// Setup toggle switch event listeners (shared with main.js)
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

let input = new Input();
input.onMouseDrag(onDrag);
input.onKeyInput('w', onKey);
input.onKeyInput('s', onKey);
start();
