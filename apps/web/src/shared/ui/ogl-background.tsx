import type * as Ogl from "ogl";
import { useLayoutEffect, useRef } from "react";

let parkedBackground: ReturnType<typeof mountOglBackground>;

export function OglBackground({
  reuseOnNavigation = false,
  deferUntilIdle = false,
  snapshot = "landscape"
}: {
  reuseOnNavigation?: boolean;
  deferUntilIdle?: boolean;
  snapshot?: "landscape" | "portrait";
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || typeof IntersectionObserver === "undefined") return;

    const animatedDesktop = window.matchMedia(
      "(min-width: 64rem) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
    );
    let nearby = false;
    let visible = false;
    let disposed = false;
    let importStarted = false;
    let attempted = false;
    let mountFrame = 0;
    let canStart = !deferUntilIdle;
    let idleRequest = 0;
    let fallbackTimer = 0;
    let ogl: typeof Ogl | undefined;
    let background: ReturnType<typeof mountOglBackground>;

    const reuseBackground = () => {
      if (
        !reuseOnNavigation ||
        !parkedBackground ||
        !animatedDesktop.matches ||
        document.hidden ||
        !container.clientWidth ||
        !container.clientHeight
      ) {
        return;
      }

      const cached = parkedBackground;
      if (cached.attach(container)) {
        background = cached;
        attempted = true;
      }
      parkedBackground = undefined;
    };

    // A warm canvas can draw the opening frame in the new panel before its first paint.
    reuseBackground();

    const syncBackground = () => {
      if (disposed) return;

      if (!animatedDesktop.matches) {
        background?.dispose();
        background = undefined;
        attempted = false;
        if (reuseOnNavigation) {
          parkedBackground?.dispose();
          parkedBackground = undefined;
        }
      }

      const playing = visible && !document.hidden && animatedDesktop.matches;
      if (playing && !background) reuseBackground();
      if (canStart && animatedDesktop.matches && nearby && !background && !importStarted) {
        importStarted = true;
        void import("ogl")
          .then((module) => {
            ogl = module;
            syncBackground();
          })
          .catch(() => undefined);
      }

      background?.setVisible(playing);
      if (!playing) {
        cancelAnimationFrame(mountFrame);
        mountFrame = 0;
        return;
      }

      if (!ogl || attempted || mountFrame) return;
      const oglModule = ogl;
      // Let the browser paint the snapshot before compiling shaders.
      mountFrame = requestAnimationFrame(() => {
        mountFrame = requestAnimationFrame(() => {
          mountFrame = 0;
          if (!visible || document.hidden || !animatedDesktop.matches) return;
          attempted = true;
          background = mountOglBackground(container, oglModule);
          background?.setVisible(true);
        });
      });
    };

    const preloadObserver = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        nearby = true;
        preloadObserver.disconnect();
        syncBackground();
      },
      { rootMargin: "160px" }
    );
    const playbackObserver = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      syncBackground();
    });
    preloadObserver.observe(container);
    playbackObserver.observe(container);

    const scheduleBackground = () => {
      const start = () => {
        canStart = true;
        syncBackground();
      };
      if (typeof window.requestIdleCallback === "function") {
        idleRequest = window.requestIdleCallback(start, { timeout: 1500 });
      } else {
        fallbackTimer = window.setTimeout(start, 150);
      }
    };
    if (deferUntilIdle) {
      if (document.readyState === "complete") scheduleBackground();
      else window.addEventListener("load", scheduleBackground, { once: true });
    }

    document.addEventListener("visibilitychange", syncBackground);
    animatedDesktop.addEventListener("change", syncBackground);

    return () => {
      disposed = true;
      cancelAnimationFrame(mountFrame);
      if (idleRequest) window.cancelIdleCallback(idleRequest);
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
      window.removeEventListener("load", scheduleBackground);
      preloadObserver.disconnect();
      playbackObserver.disconnect();
      document.removeEventListener("visibilitychange", syncBackground);
      animatedDesktop.removeEventListener("change", syncBackground);
      if (reuseOnNavigation && background?.park()) {
        parkedBackground?.dispose();
        parkedBackground = background;
      } else {
        background?.dispose();
      }
    };
  }, [reuseOnNavigation, deferUntilIdle]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      data-snapshot={snapshot}
      className="ogl-background pointer-events-none absolute inset-0 -z-10"
    />
  );
}

const VERTEX_SHADER =
  /* glsl */ "#version 300 es\nin vec2 position;\nvoid main() { gl_Position = vec4(position, 0.0, 1.0); }";

const FRAGMENT_SHADER = /* glsl */ `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform float uTime;
out vec4 fragColor;

const vec3 copperDark = vec3(23.0, 13.0, 9.0) / 255.0;
const vec3 copperMid = vec3(163.0, 78.0, 53.0) / 255.0;
const vec3 copperLight = vec3(242.0, 181.0, 150.0) / 255.0;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0)), f.x),
    f.y
  );
}

vec3 copperGradient(vec2 uv, float aspect, float time) {
  vec2 p = (uv - 0.5) / 0.9;
  float gradientTime = time * 2.08;
  float degree = noise(vec2(gradientTime * 0.1, p.x * p.y) * 2.0);
  float angle = radians((degree - 0.5) * 500.0 + 180.0);
  float s = sin(angle);
  float c = cos(angle);
  p.y /= aspect;
  p = mat2(c, -s, s, c) * p;
  p.y *= aspect;
  float warpTime = gradientTime * 2.0;
  p.x += sin(p.y * 5.0 + warpTime) / 50.0;
  p.y += sin(p.x * 7.5 + warpTime) / 25.0;

  float blend = smoothstep(-0.35, 0.25, p.x);
  vec3 light = mix(copperLight, copperMid, blend);
  vec3 dark = mix(copperMid, copperDark, blend);
  vec3 color = mix(light, dark, 1.0 - smoothstep(-0.35, 0.55, p.y));
  color += (hash21(uv * 2.0 + floor(time * 25.0)) - 0.5) * 0.1;
  return clamp((color - 0.5) * 1.5 + 0.5, 0.0, 1.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float aspect = uResolution.x / uResolution.y;
  float time = uTime * mix(0.02, 0.28, 0.24);
  vec3 color = (copperGradient(uv, aspect, time) - 0.5) * 1.08 + 0.5;

  vec2 texel = 2.5 / uResolution;
  vec3 bloom = copperGradient(uv + vec2(texel.x, 0.0), aspect, time);
  bloom += copperGradient(uv - vec2(texel.x, 0.0), aspect, time);
  bloom += copperGradient(uv + vec2(0.0, texel.y), aspect, time);
  bloom += copperGradient(uv - vec2(0.0, texel.y), aspect, time);
  color = mix(color, bloom * 0.25 + color * 0.2, 0.48 * 0.55);

  float grain = hash21(gl_FragCoord.xy + floor(uTime * 24.0)) - 0.5;
  color += grain * 0.18 * 0.22;
  float vignette = 1.0 - smoothstep(0.18, 0.82, length((uv - 0.5) * vec2(aspect, 1.0)));
  color *= mix(1.0, vignette, 0.22 * 0.72);
  fragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`;

const PIXEL_BUDGET = 1280 * 720;
const FRAME_INTERVAL_MS = 1000 / 30;
const LOOP_DURATION_MS = 12_000;
const FADE_DURATION_MS = 500;

function getDrawingBufferSize(container: HTMLDivElement, devicePixelRatio: number) {
  const styles = getComputedStyle(container);
  const width = Number.parseFloat(styles.width);
  const height = Number.parseFloat(styles.height);
  if (!(width > 0 && height > 0)) return;

  const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(PIXEL_BUDGET / (width * height)));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale))
  };
}

function mountOglBackground(container: HTMLDivElement, ogl: typeof Ogl) {
  let devicePixelRatio = window.devicePixelRatio;
  const size = getDrawingBufferSize(container, devicePixelRatio);
  if (!size) return;

  const canvas = document.createElement("canvas");
  const contextOptions = { alpha: false, antialias: false, depth: false };
  let context: WebGL2RenderingContext | null = null;
  let renderer: Ogl.Renderer;
  let program: Ogl.Program | undefined;
  let geometry: Ogl.Triangle | undefined;
  let mesh: Ogl.Mesh;
  let resizeObserver: ResizeObserver | undefined;
  let host: HTMLDivElement | null = container;
  let visible = false;
  let disposed = false;
  let playbackFrame = 0;
  let lastDraw = 0;
  let resumedAt = 0;
  let elapsedPlayback = 0;
  let drawnLoop = 0;
  const resolution = { value: new Float32Array(2) };
  const time = { value: 0 };

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(playbackFrame);
    resizeObserver?.disconnect();
    host = null;
    canvas.removeEventListener("webglcontextlost", dispose);
    canvas.remove();
    geometry?.remove();
    program?.remove();
    if (context && !context.isContextLost()) context.getExtension("WEBGL_lose_context")?.loseContext();
  }

  function updateResolution() {
    canvas.style.removeProperty("width");
    canvas.style.removeProperty("height");
    resolution.value[0] = renderer.gl.drawingBufferWidth;
    resolution.value[1] = renderer.gl.drawingBufferHeight;
  }

  function draw() {
    try {
      renderer.render({ scene: mesh });
    } catch {
      dispose();
    }
  }

  function updateSize() {
    if (!host) return;
    devicePixelRatio = window.devicePixelRatio;
    const size = getDrawingBufferSize(host, devicePixelRatio);
    if (!size) return;
    const { width, height } = size;
    if (renderer.width === width && renderer.height === height) return;
    renderer.setSize(width, height);
    updateResolution();
    return true;
  }

  function resize() {
    if (visible && !disposed && updateSize()) draw();
  }

  function setLoopOpacity(loopTime: number) {
    const fade = Math.min(loopTime, LOOP_DURATION_MS - loopTime, FADE_DURATION_MS) / FADE_DURATION_MS;
    const opacity = String(fade * fade * (3 - 2 * fade));
    if (canvas.style.opacity !== opacity) canvas.style.opacity = opacity;
  }

  function animate(now: number) {
    if (window.devicePixelRatio !== devicePixelRatio) {
      resize();
      if (disposed) return;
    }
    const elapsed = now - lastDraw;
    if (elapsed >= FRAME_INTERVAL_MS) {
      const frameTime = elapsed - (elapsed % FRAME_INTERVAL_MS);
      lastDraw += frameTime;
      const playbackTime = elapsedPlayback + now - resumedAt;
      const loop = Math.floor(playbackTime / LOOP_DURATION_MS);
      if (loop === drawnLoop) {
        time.value += Math.min(frameTime, 40) / 1000;
        setLoopOpacity(playbackTime % LOOP_DURATION_MS);
      } else {
        drawnLoop = loop;
        time.value = 0;
        setLoopOpacity(0);
      }
      draw();
    }
    if (!disposed) playbackFrame = requestAnimationFrame(animate);
  }

  function setVisible(next: boolean) {
    if (disposed || visible === next) return;
    visible = next;
    if (next) {
      resize();
      if (disposed) return;
      resumedAt = performance.now();
      lastDraw = resumedAt;
      playbackFrame = requestAnimationFrame(animate);
    } else {
      cancelAnimationFrame(playbackFrame);
      elapsedPlayback += performance.now() - resumedAt;
    }
  }

  try {
    // OGL falls back to WebGL 1, but this shader requires WebGL 2.
    context = canvas.getContext("webgl2", contextOptions) as WebGL2RenderingContext | null;
    if (!context) return;
    renderer = new ogl.Renderer({
      canvas,
      webgl: 2,
      ...size,
      dpr: 1,
      autoClear: false,
      ...contextOptions
    });
    const gl = renderer.gl;
    program = new ogl.Program(gl, {
      vertex: VERTEX_SHADER,
      fragment: FRAGMENT_SHADER,
      uniforms: { uResolution: resolution, uTime: time },
      cullFace: false,
      depthTest: false,
      depthWrite: false
    });
    gl.deleteShader(program.vertexShader);
    gl.deleteShader(program.fragmentShader);
    if (!gl.getProgramParameter(program.program, gl.LINK_STATUS)) {
      dispose();
      return;
    }

    geometry = new ogl.Triangle(gl);
    mesh = new ogl.Mesh(gl, { geometry, program });
    updateResolution();
    canvas.className = "block size-full";
    setLoopOpacity(0);
    canvas.addEventListener("webglcontextlost", dispose);
    container.appendChild(canvas);
    draw();
    if (disposed || gl.isContextLost()) {
      dispose();
      return;
    }

    canvas.dataset.ready = "";
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);
    }
  } catch {
    dispose();
    return;
  }

  return {
    setVisible,
    park() {
      if (disposed) return false;
      setVisible(false);
      resizeObserver?.disconnect();
      host = null;
      canvas.remove();
      return true;
    },
    attach(nextHost: HTMLDivElement) {
      if (disposed) return false;
      try {
        host = nextHost;
        nextHost.appendChild(canvas);
        updateSize();
        elapsedPlayback = 0;
        drawnLoop = 0;
        time.value = 0;
        setLoopOpacity(0);
        draw();
        if (disposed || renderer.gl.isContextLost()) {
          dispose();
          return false;
        }
        resizeObserver?.observe(nextHost);
        return true;
      } catch {
        dispose();
        return false;
      }
    },
    dispose
  };
}
