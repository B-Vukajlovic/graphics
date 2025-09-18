import {load} from "@loaders.gl/core";
import {GLBLoader} from "@loaders.gl/gltf";

async function OBJload(url) {
  const response = await fetch(url);
  const objTxt = await response.text();
  const lines = objTxt.split('\n');

  const positionsRaw = [];
  const colorsRaw = [];
  const normalsRaw = [];
  const uvsRaw = [];

  const finalPositions = [];
  const finalColors = [];
  const finalUVs = [];
  const finalNormals = [];
  const elements = [];

  for (const line of lines) {
    const parts = line.trim().split(/\s+/);
    if (parts[0] === 'v') {
      positionsRaw.push([+parts[1], +parts[2], +parts[3]]);
      if(parts.length >= 5) {
        colorsRaw.push([+parts[4], +parts[5], +parts[6]]); // Optional color
      }
    } else if (parts[0] === 'vt') {
      uvsRaw.push([+parts[1], parts[2]]); // Flip V coordinate
    } else if (parts[0] === 'vn') {
      normalsRaw.push([+parts[1], +parts[2], +parts[3]]);
    } else if (parts[0] === 'f') {
      const faceVerts = parts.slice(1).map(token => {
        const [vIdx, vtIdx, vnIdx] = token.split('/').map(n => parseInt(n, 10) - 1);
        return { vIdx, vtIdx, vnIdx };
      });

      // Triangulate quads and polygons
      for (let i = 1; i < faceVerts.length - 1; i++) {
        const tri = [faceVerts[0], faceVerts[i], faceVerts[i + 1]];
        const triIndices = [];

        for (const vert of tri) {
          finalPositions.push(positionsRaw[vert.vIdx]);
          finalColors.push(colorsRaw[vert.vIdx] || [1, 1, 1]); // Default color if not specified
          finalUVs.push(uvsRaw[vert.vtIdx] || [0, 0]);
          finalNormals.push(normalsRaw[vert.vnIdx] || [0, 0, 0]);
          triIndices.push(finalPositions.length - 1);
        }

        elements.push(triIndices);
      }
    }
  }

  return {
    positions: finalPositions,
    colors: finalColors,
    uvs: finalUVs,
    normals: finalNormals,
    elements: elements,
    name: url.split('/').pop().split('.')[0],
    url: url
  };
}

async function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous'; // necessary for same-origin policy

    image.onload = () => {
      // Create an offscreen canvas
      const canvas = document.getElementById('imageCanvas');
      canvas.width = image.width;
      canvas.height = image.height;

      console.log('Image size:', image.width, image.height);
      console.log('Canvas size:', canvas.width, canvas.height);

      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0);

      // Get pixel data
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

      resolve({
        image,
        width: image.width,
        height: image.height,
        data: imageData.data,  // Uint8ClampedArray [r,g,b,a,...]
        getPixel(x, y) {
          const i = (y * image.width + x) * 4;
          return {
            r: imageData.data[i],
            g: imageData.data[i + 1],
            b: imageData.data[i + 2],
            a: imageData.data[i + 3]
          };
        }
      });
    };

    image.onerror = reject;
    image.src = url;
  });
}


function extractAttribute(idx, json, binary, numComp){
  const accessor = json.accessors[idx];
  const count = accessor.count;
  const viewDef = json.bufferViews[accessor.bufferView];

  const viewStart = (viewDef.byteOffset || 0) + binary.byteOffset;
  const length = count * numComp;
  if(accessor.componentType === 5126) { // FLOAT
    return new Float32Array(
        binary.arrayBuffer,
        viewStart,
        length
    );
  }else if(accessor.componentType === 5123) { // UNSIGNED_SHORT
    return new Uint16Array(
        binary.arrayBuffer,
        viewStart,
        length
    );
  }
}

function extractImage(idx, json, binary) {
  const viewDef = json.bufferViews[idx];
  const byteOffset = (viewDef.byteOffset || 0) + binary.byteOffset;
  const byteLength = viewDef.byteLength;

  const imageArray = new Uint8Array(binary.arrayBuffer, byteOffset, byteLength);
  const blob = new Blob([imageArray], { type: 'image/png' }); // or use MIME from json.images[idx].mimeType
  return URL.createObjectURL(blob); // can be used as src for <img> or loaded into a texture
}

async function prepareGLBModels(url) {
  const glb = await load(url, GLBLoader);

  const json = glb.json;
  const binaryChunks = glb.binChunks;

  const binary = binaryChunks[0];

  let result = [];

  for (let key in json.meshes){
    const mesh = json.meshes[key];
    const prim = mesh.primitives[0];
    const node = json.nodes[key];
    const positions = extractAttribute(prim.attributes.POSITION, json, binary, 3);
    const normals = extractAttribute(prim.attributes.NORMAL, json, binary, 3);
    const uvs = extractAttribute(prim.attributes.TEXCOORD_0, json, binary, 2);
    const indices = extractAttribute(prim.indices, json, binary, 1);
    const textureID = json.images[json.textures[prim.material].source].bufferView;
    const texture = extractImage(textureID, json, binary);
    result.push({name: mesh.name, node:node, positions: positions, normals: normals, uvs:uvs, indices:indices, texture:texture});
  }

  return result;
}

async function GLBLoad(url){
    const resp = await fetch(url);
    console.log('Fetch status', resp.status);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return await prepareGLBModels(url);
}

export { OBJload, GLBLoad, loadImage };