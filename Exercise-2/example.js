import createREGL from 'regl';
import mat4 from 'gl-mat4';
import {OBJload} from "./lib/loader.js";
import {Input} from "./lib/input.js";

const canvas = document.getElementById('exampleCanvas');
const regl = createREGL({
  canvas: canvas,
  attributes: {
    antialias: false
  }});

const projection = mat4.perspective([], Math.PI / 4, canvas.width / canvas.height, 0.01, 1000);
let view = mat4.create();
const model = mat4.create();

let obj;
async function start() {
  obj = await OBJload('./models/cube.obj');

  const drawCube = regl({
    frag: `
      precision mediump float;
      varying vec3 vClr;
      void main () {
        gl_FragColor = vec4(vClr[0], vClr[1], vClr[2], 1);
      }`,
    vert: `
      precision mediump float;
      varying vec3 vClr;
      attribute vec3 position;
      attribute vec3 color;
      uniform mat4 projection, view, model;
      void main() {
        vClr = color;
        gl_Position = projection * view * model * vec4(position, 1.0);
      }`,
    attributes: {
      position: obj.positions,
      color: obj.colors
    },
    elements: obj.elements,
    uniforms: {
      projection: () => projection,
      view: () => view,
      model: () => model,
      color: regl.prop('color')
    }
  })

  regl.frame(({tick}) => {
  regl.clear({
    color: [1, 1, 1, 1], // ← 0-1 float range, not 0-255!
    depth: 1
  });

      // Create the view matrix
      mat4.lookAt(view, 
        [cameraTransform.position.x, cameraTransform.position.y, cameraTransform.position.z], // eye
        [0, 0, 0], // center/target
        [0, 1, 0]  // up
      );

      // === Animate model transform ===
      const angle = 0.01 * tick;
      mat4.identity(model);
      mat4.rotateY(model, model, angle);

      drawCube();
    });
}

let cameraTransform = {
    position: { x: 0, y: 0, z: -3},
    rotation: { x: 0, y: 0, z: 0}
};

function onDrag(event) {
    cameraTransform.rotation.x += event.deltaPos.y * 0.001; // Adjust rotation speed as needed
    cameraTransform.rotation.y += event.deltaPos.x * 0.001; // Adjust rotation speed as needed
}

function onKey(event) {
    if(event.key === 'w'){
        cameraTransform.position.z -= 0.1; // Move backward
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
