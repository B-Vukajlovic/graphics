class Mat4 {
  // Multiply two 4x4 matrices (row-major)
  static multiply(a, b) {
    /* Implement this function */
    return this.identity();
  }

  // Apply matrix to a point {x, y, z, w}
  static apply(point, matrix) {
    /* Implement this function */
    return this.identity();
  }

  static rotationX(angle) {
    /* Implement this function */
    return this.identity();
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
