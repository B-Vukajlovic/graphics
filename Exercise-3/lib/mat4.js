class Mat4 {
  // Multiply two 4x4 matrices (row-major)
  static multiply(a, b) {
    const result = Array.from({ length: 4 }, () => Array(4).fill(0));
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        for (let k = 0; k < 4; k++) {
          result[i][j] += a[i][k] * b[k][j];
        }
      }
    }
    return result;
  }

  // Apply matrix to a point {x, y, z, w}
  static apply(point, matrix) {
    const [x, y, z] = [point[0], point[1], point[2]];
    let px = matrix[0][0] * x + matrix[0][1] * y + matrix[0][2] * z + matrix[0][3];
    let py = matrix[1][0] * x + matrix[1][1] * y + matrix[1][2] * z + matrix[1][3];
    let pz = matrix[2][0] * x + matrix[2][1] * y + matrix[2][2] * z + matrix[2][3];
    let pw = matrix[3][0] * x + matrix[3][1] * y + matrix[3][2] * z + matrix[3][3];

    return { x: px, y: py, z: pz, w: pw };
  }

  static rotationX(angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    return [
      [1, 0, 0, 0],
      [0, c, -s, 0],
      [0, s, c, 0],
      [0, 0, 0, 1]
    ];
  }

  static rotationY(angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    return [
      [c, 0, s, 0],
      [0, 1, 0, 0],
      [-s, 0, c, 0],
      [0, 0, 0, 1]
    ];
  }

  static rotationZ(angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    return [
      [c, -s, 0, 0],
      [s, c, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1]
    ];
  }

  static translation(pos) {
    return [
      [1, 0, 0, pos.x],
      [0, 1, 0, pos.y],
      [0, 0, 1, pos.z],
      [0, 0, 0, 1]
    ];
  }

  static scale(scale) {
    return [
      [scale.x, 0, 0, 0],
      [0, scale.y, 0, 0],
      [0, 0, scale.z, 0],
      [0, 0, 0, 1]
    ];
  }

  static identity() {
     return [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1]
    ];
  };

  static perspective(fovy, aspect, near, far) {
    const f = 1.0 / Math.tan(fovy / 2);
    const nf = 1 / (near - far);
    return [
      [f / aspect, 0, 0, 0],
      [0, f, 0, 0],
      [0, 0, (far + near) * nf, (2 * far * near) * nf],
      [0, 0, -1, 0]
    ];
  }

  static lookAt(eye, center, up) {
      var x0, x1, x2, y0, y1, y2, z0, z1, z2, len,
          eyex = eye[0],
          eyey = eye[1],
          eyez = eye[2],
          upx = up[0],
          upy = up[1],
          upz = up[2],
          centerx = center[0],
          centery = center[1],
          centerz = center[2];

      if (Math.abs(eyex - centerx) < 0.000001 &&
          Math.abs(eyey - centery) < 0.000001 &&
          Math.abs(eyez - centerz) < 0.000001) {
          return this.identity();
      }

      z0 = eyex - centerx;
      z1 = eyey - centery;
      z2 = eyez - centerz;

      len = 1 / Math.sqrt(z0 * z0 + z1 * z1 + z2 * z2);
      z0 *= len;
      z1 *= len;
      z2 *= len;

      x0 = upy * z2 - upz * z1;
      x1 = upz * z0 - upx * z2;
      x2 = upx * z1 - upy * z0;
      len = Math.sqrt(x0 * x0 + x1 * x1 + x2 * x2);
      if (!len) {
          x0 = 0;
          x1 = 0;
          x2 = 0;
      } else {
          len = 1 / len;
          x0 *= len;
          x1 *= len;
          x2 *= len;
      }

      y0 = z1 * x2 - z2 * x1;
      y1 = z2 * x0 - z0 * x2;
      y2 = z0 * x1 - z1 * x0;

      len = Math.sqrt(y0 * y0 + y1 * y1 + y2 * y2);
      if (!len) {
          y0 = 0;
          y1 = 0;
          y2 = 0;
      } else {
          len = 1 / len;
          y0 *= len;
          y1 *= len;
          y2 *= len;
      }

      return [
        [x0, x1, x2, -(x0 * eyex + x1 * eyey + x2 * eyez)],
        [y0, y1, y2, -(y0 * eyex + y1 * eyey + y2 * eyez)],
        [z0, z1, z2, -(z0 * eyex + z1 * eyey + z2 * eyez)],
        [ 0,  0,  0, 1]
      ];
  }

  static invertAffine(m) {
      const out = Mat4.identity();

      // Extract rotation/scale (upper 3x3)
      const r00 = m[0][0], r01 = m[0][1], r02 = m[0][2];
      const r10 = m[1][0], r11 = m[1][1], r12 = m[1][2];
      const r20 = m[2][0], r21 = m[2][1], r22 = m[2][2];

      // Extract translation
      const tx = m[0][3], ty = m[1][3], tz = m[2][3];

      // Invert 3x3 rotation/scale matrix (assumes orthonormal or uniform scale)
      const det =
      r00 * (r11 * r22 - r12 * r21) -
      r01 * (r10 * r22 - r12 * r20) +
      r02 * (r10 * r21 - r11 * r20);

      if (Math.abs(det) < 1e-6) {
          throw new Error("Matrix is not invertible");
      }

      const invDet = 1.0 / det;

      // Cofactor transpose (adjugate) of 3x3
      const ir00 =  (r11 * r22 - r12 * r21) * invDet;
      const ir01 = -(r01 * r22 - r02 * r21) * invDet;
      const ir02 =  (r01 * r12 - r02 * r11) * invDet;

      const ir10 = -(r10 * r22 - r12 * r20) * invDet;
      const ir11 =  (r00 * r22 - r02 * r20) * invDet;
      const ir12 = -(r00 * r12 - r02 * r10) * invDet;

      const ir20 =  (r10 * r21 - r11 * r20) * invDet;
      const ir21 = -(r00 * r21 - r01 * r20) * invDet;
      const ir22 =  (r00 * r11 - r01 * r10) * invDet;

      // Invert translation: -R⁻¹ * T
      const itx = -(ir00 * tx + ir01 * ty + ir02 * tz);
      const ity = -(ir10 * tx + ir11 * ty + ir12 * tz);
      const itz = -(ir20 * tx + ir21 * ty + ir22 * tz);

      // Build output matrix
      out[0][0] = ir00; out[0][1] = ir01; out[0][2] = ir02; out[0][3] = itx;
      out[1][0] = ir10; out[1][1] = ir11; out[1][2] = ir12; out[1][3] = ity;
      out[2][0] = ir20; out[2][1] = ir21; out[2][2] = ir22; out[2][3] = itz;
      out[3][0] = 0;    out[3][1] = 0;    out[3][2] = 0;    out[3][3] = 1;

      return out;
  }
}

export default Mat4;
