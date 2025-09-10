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
    const x = point.x, y = point.y, z = point.z, w = point.w ?? 1.0;
    return {
      x: matrix[0][0]*x + matrix[0][1]*y + matrix[0][2]*z + matrix[0][3]*w,
      y: matrix[1][0]*x + matrix[1][1]*y + matrix[1][2]*z + matrix[1][3]*w,
      z: matrix[2][0]*x + matrix[2][1]*y + matrix[2][2]*z + matrix[2][3]*w,
      w: matrix[3][0]*x + matrix[3][1]*y + matrix[3][2]*z + matrix[3][3]*w
    };
  }

  static rotationX(angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
  }

  static rotationY(angle) {
    /* Implement this function */
    return this.identity();
  }

  static rotationZ(angle) {
    /* Implement this function */
    return this.identity();
  }

  static translation(pos) {
    /* Implement this function */
    return this.identity();
  }

  static scale(scale) {
    /* Implement this function */
    return this.identity();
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
    /* Implement this function */
    return this.identity();
  }

  static lookAt(eye, center, up) {
    /* Implement this function */
    return this.identity();
  }
}

export default Mat4;
