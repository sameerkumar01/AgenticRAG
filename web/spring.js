/**
 * Fluid spring physics solver parameterized by Apple's (dampingRatio, response).
 * Always animates from the live presentation value and preserves velocity on re-target.
 */
(function () {
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  function prefersReducedMotion() {
    return reducedMotionQuery.matches;
  }

  /**
   * Apple's momentum projection function (WWDC 2018 Designing Fluid Interfaces).
   * decelerationRate: 0.998 (normal scroll feel) or 0.99 (snappier).
   */
  function project(initialVelocityPxPerSec, decelerationRate = 0.998) {
    return ((initialVelocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
  }

  /**
   * Apple's rubber-band resistance past a boundary.
   */
  function rubberband(overshoot, dimension, constant = 0.55) {
    if (dimension <= 0) return 0;
    return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
  }

  /**
   * Multi-channel 60/120fps display-synced spring group.
   * Each channel runs an independent 2nd-order spring so 2D motion never desyncs.
   */
  class SpringGroup {
    constructor(initialValues, onUpdate, options = {}) {
      this.values = { ...initialValues };
      this.targets = { ...initialValues };
      this.velocities = {};
      Object.keys(initialValues).forEach((k) => {
        this.velocities[k] = 0;
      });

      this.onUpdate = onUpdate;
      this.dampingRatio = options.dampingRatio ?? 1.0;
      this.response = options.response ?? 0.35;
      this.precision = options.precision ?? 0.001;
      this.rafId = null;
      this.lastTime = null;
      this.onRest = null;
    }

    setImmediate(nextValues) {
      this.stop();
      Object.keys(nextValues).forEach((k) => {
        this.values[k] = nextValues[k];
        this.targets[k] = nextValues[k];
        this.velocities[k] = 0;
      });
      this.onUpdate(this.values);
    }

    to(nextTargets, opts = {}) {
      if (opts.dampingRatio !== undefined) this.dampingRatio = opts.dampingRatio;
      if (opts.response !== undefined) this.response = opts.response;
      this.onRest = opts.onRest || null;

      Object.keys(nextTargets).forEach((k) => {
        this.targets[k] = nextTargets[k];
        if (opts.velocity && opts.velocity[k] !== undefined) {
          this.velocities[k] = opts.velocity[k];
        }
      });

      if (prefersReducedMotion()) {
        this.setImmediate(this.targets);
        if (this.onRest) {
          const cb = this.onRest;
          this.onRest = null;
          cb();
        }
        return;
      }

      if (!this.rafId) {
        this.lastTime = performance.now();
        this.rafId = requestAnimationFrame((now) => this._tick(now));
      }
    }

    stop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.lastTime = null;
    }

    _tick(now) {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      // Clamp dt to prevent instability after tab backgrounding
      const dt = Math.min(Math.max(rawDt, 0.001), 0.032);

      // Convert Apple's (dampingRatio, response) -> stiffness & damping
      const omega = (2 * Math.PI) / Math.max(this.response, 0.05);
      const stiffness = omega * omega;
      const damping = 2 * this.dampingRatio * omega;

      let settled = true;
      const keys = Object.keys(this.values);

      // Sub-step twice for crisp stability on fast springs
      const steps = 2;
      const h = dt / steps;

      for (let s = 0; s < steps; s++) {
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i];
          const x = this.values[k];
          const target = this.targets[k];
          const v = this.velocities[k];
          const force = -stiffness * (x - target) - damping * v;
          const nextV = v + force * h;
          const nextX = x + nextV * h;
          this.velocities[k] = nextV;
          this.values[k] = nextX;
        }
      }

      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const dx = Math.abs(this.targets[k] - this.values[k]);
        const dv = Math.abs(this.velocities[k]);
        const threshold = Math.abs(this.targets[k]) > 10 ? 0.08 : this.precision;
        if (dx > threshold || dv > threshold * 10) {
          settled = false;
        }
      }

      if (settled) {
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i];
          this.values[k] = this.targets[k];
          this.velocities[k] = 0;
        }
        this.onUpdate(this.values);
        this.rafId = null;
        this.lastTime = null;
        if (this.onRest) {
          const cb = this.onRest;
          this.onRest = null;
          cb();
        }
        return;
      }

      this.onUpdate(this.values);
      this.rafId = requestAnimationFrame((t) => this._tick(t));
    }
  }

  window.FluidSpring = {
    SpringGroup,
    project,
    rubberband,
    prefersReducedMotion,
  };
})();
