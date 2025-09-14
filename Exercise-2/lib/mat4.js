class Mat4 {
  // Multiply two 4x4 matrices (row-major)
  static multiply(a, b) {
    const out = this.identity();

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        let sum = 0
        for (let k = 0; k < 4; k++) {
          sum += a[r][k] * b[k][c]
        }
        out[r][c] = sum;
      }
    }
    return out;
  }

  // Apply matrix to a point {x, y, z, w}
  static apply(point, matrix) {
    const x = point[0], y = point[1], z = point[2];
    const w = (point.length > 3 && point[3] != null) ? point[3] : 1.0;

    return {
      x: matrix[0][0]*x + matrix[0][1]*y + matrix[0][2]*z + matrix[0][3]*w,
      y: matrix[1][0]*x + matrix[1][1]*y + matrix[1][2]*z + matrix[1][3]*w,
      z: matrix[2][0]*x + matrix[2][1]*y + matrix[2][2]*z + matrix[2][3]*w,
      w: matrix[3][0]*x + matrix[3][1]*y + matrix[3][2]*z + matrix[3][3]*w
    };
  }

  static rotationX(angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return [
      [1, 0,  0, 0],
      [0, c, -s, 0],
      [0, s,  c, 0],
      [0, 0,  0, 1]
    ];
  }

  static rotationY(angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return [
      [ c, 0, s, 0],
      [ 0, 1, 0, 0],
      [-s, 0, c, 0],
      [ 0, 0, 0, 1]
    ];
  }

  static rotationZ(angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return [
      [ c, -s, 0, 0],
      [ s,  c, 0, 0],
      [ 0,  0, 1, 0],
      [ 0,  0, 0, 1]
    ];
  }

  static translation(pos) {
    const x = pos[0], y = pos[1], z = pos[2];
    return [
      [1, 0, 0, x],
      [0, 1, 0, y],
      [0, 0, 1, z],
      [0, 0, 0, 1]
    ];
  }

  static scale(scale) {
    const x = scale[0], y = scale[1], z = scale[2];
    return [
      [x, 0, 0, 0],
      [0, y, 0, 0],
      [0, 0, z, 0],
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
    const f = 1 / Math.tan(fovy / 2);
    const nf = 1 / (near - far);
    return [
      [f / aspect, 0, 0,                              0],
      [0,          f, 0,                              0],
      [0,          0, (far + near) * nf,  (2 * far * near) * nf],
      [0,          0,            -1,                              0]
    ];
  }

  static lookAt(eye, center, up) {
    const fx = center[0] - eye[0];
    const fy = center[1] - eye[1];
    const fz = center[2] - eye[2];
    const fl = Math.hypot(fx, fy, fz) || 1;
    const f0 = fx / fl, f1 = fy / fl, f2 = fz / fl;

    const sx = f1 * up[2] - f2 * up[1];
    const sy = f2 * up[0] - f0 * up[2];
    const sz = f0 * up[1] - f1 * up[0];
    const sl = Math.hypot(sx, sy, sz) || 1;
    const s0 = sx / sl, s1 = sy / sl, s2 = sz / sl;

    const u0 = s1 * f2 - s2 * f1;
    const u1 = s2 * f0 - s0 * f2;
    const u2 = s0 * f1 - s1 * f0;

    const ex = eye[0], ey = eye[1], ez = eye[2];

    return [
      [  s0,   s1,   s2, -(s0*ex + s1*ey + s2*ez)],
      [  u0,   u1,   u2, -(u0*ex + u1*ey + u2*ez)],
      [  -f0,   -f1,   -f2, -(f0*ex + f1*ey + f2*ez)],
      [   0,    0,    0, 1]
    ];
  }
}

export default Mat4;
