/* Custom blue flow. One color field avoids overlapping gradient halos.
   No library, remote asset, input processing or model call is involved. */
(() => {
  const host = document.querySelector('.savant-idle-wash');
  const composer = host?.closest('.input-composer');
  if (!host || !composer) return;
  const shell = composer.closest('.input-composer-shell');
  const choices = [...document.querySelectorAll('[data-glow-choice]')];
  function setPlacement(placement, updateUrl = false) {
    shell.dataset.glowPlacement = placement;
    if (placement === 'behind') shell.prepend(host);
    else composer.prepend(host);
    choices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.glowChoice === placement)));
    if (updateUrl) {
      const url = new URL(location.href);
      if (placement === 'behind') url.searchParams.set('glow', 'behind');
      else url.searchParams.delete('glow');
      history.replaceState(null, '', url);
    }
    host.dispatchEvent(new Event('savant-glow-change'));
  }
  choices.forEach(button => button.addEventListener('click', () => setPlacement(button.dataset.glowChoice, true)));
  setPlacement(new URLSearchParams(location.search).get('glow') === 'behind' ? 'behind' : 'inside');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return;

  const vertex = `attribute vec2 position;
    varying vec2 uv;
    void main(){uv=vec2(position.x*.5+.5,.5-position.y*.5);gl_Position=vec4(position,0.,1.);}`;
  const fragment = `precision highp float;
    varying vec2 uv;
    uniform float time, behind;
    uniform vec3 sapphire, electric, sky, ice;
    float weight(vec2 p,vec2 center){vec2 d=p-center;return exp(-8.0*d.x*d.x-3.0*d.y*d.y);}
    void main(){
      // Broad, gently warped fields, blended by normalized weights. Every pixel
      // has one final color: no translucent rings, grey cores or stacked blur.
      vec2 p=uv+vec2(.12*sin(uv.y*3.5+time*.55),.10*sin(uv.x*4.0-time*.45));
      float a=weight(p,vec2(.03+.32*sin(time*.65),.68));
      float b=weight(p,vec2(.52+.36*sin(time*.60+1.8),.70+.15*cos(time*.55)));
      float c=weight(p,vec2(.95+.25*cos(time*.70),.65));
      float d=weight(p,vec2(.60+.48*cos(time*.50+2.4),1.15));
      vec3 blue=(sapphire*a+sky*b+ice*c+electric*d)/(a+b+c+d);
      float rise=uv.y+.16*sin(uv.x*4.5-time*.65);
      float tide=.68+.32*sin(p.x*4.5+p.y*2.0-time*.75);
      float strength=.94*tide*smoothstep(.02,.70,rise)*(1.0-.82*smoothstep(.58,1.0,uv.y));
      vec3 color=mix(vec3(1.0),blue,strength);
      // Sub-pixel dithering prevents visible 8-bit bands; it is stationary.
      float noise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      if(behind>.5){
        // Only the outer edge is exposed. Move the light itself across that
        // edge, rather than hiding the color movement underneath the card.
        float center=.5+.55*sin(time*.95);
        float distance=uv.x-center;
        float sweep=exp(-18.0*distance*distance);
        float alpha=(.025+.36*sweep)*smoothstep(.08,.95,uv.y);
        vec3 halo=mix(electric,sky,.35+.25*sin(time*.95));
        gl_FragColor=vec4(clamp(halo+noise/255.0,0.0,1.0)*alpha,alpha);
      }else{
        gl_FragColor=vec4(clamp(color+noise/255.0,0.0,1.0),1.0);
      }
    }`;
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      throw new Error('Savant gradient shader unavailable');
    }
    return shader;
  };
  let program, buffer;
  try {
    program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = compile(type, source);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Savant gradient unavailable');
    gl.useProgram(program);
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const tokens = getComputedStyle(document.documentElement);
    for (const name of ['sapphire', 'electric', 'sky', 'ice']) {
      const hex = tokens.getPropertyValue('--savant-motion-' + name).trim().slice(1);
      const rgb = [0, 2, 4].map(start => parseInt(hex.slice(start, start + 2), 16) / 255);
      gl.uniform3fv(gl.getUniformLocation(program, name), rgb);
    }
  } catch {
    if (program) gl.deleteProgram(program);
    if (buffer) gl.deleteBuffer(buffer);
    return; // The CSS fallback remains available.
  }
  host.append(canvas);
  host.classList.add('is-rendered');
  const timeUniform = gl.getUniformLocation(program, 'time');
  const behindUniform = gl.getUniformLocation(program, 'behind');
  let frameId = 0, previous = 0, time = 3.2, disposed = false, inView = false;

  function draw() {
    if (!canvas.width || !canvas.height || disposed) return;
    gl.uniform1f(timeUniform, time);
    gl.uniform1f(behindUniform, shell.dataset.glowPlacement === 'behind' ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  function animate(now) {
    frameId = 0;
    if (disposed) return;
    time += previous ? Math.min((now - previous) / 1000, .25) : 0;
    previous = now;
    draw();
    frameId = requestAnimationFrame(animate);
  }
  function sync() {
    if (disposed) return;
    const active = inView && !document.hidden && composer.classList.contains('is-empty') && !composer.classList.contains('is-dictating') &&
      !composer.matches(':focus-within') && !composer.querySelector('[aria-expanded="true"]');
    const running = active;
    host.dataset.motion = running ? 'running' : 'paused';
    if (running && !frameId) { previous = 0; frameId = requestAnimationFrame(animate); }
    if (!running && frameId) { cancelAnimationFrame(frameId); frameId = 0; previous = 0; }
    if (!running) draw();
  }
  const resize = new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    const width = Math.round(host.clientWidth * ratio), height = Math.round(host.clientHeight * ratio);
    if (!width || !height) return;
    canvas.width = width; canvas.height = height;
    gl.viewport(0, 0, width, height);
    draw(); sync();
  });
  resize.observe(host);
  const visibility = new IntersectionObserver(entries => { inView = entries[0].isIntersecting; sync(); });
  visibility.observe(host);
  const state = new MutationObserver(sync);
  state.observe(composer, { attributes: true, subtree: true, attributeFilter: ['class', 'aria-expanded'] });
  host.addEventListener('savant-glow-change', () => { draw(); sync(); });
  document.addEventListener('visibilitychange', sync);
  composer.addEventListener('focusin', sync);
  composer.addEventListener('focusout', () => queueMicrotask(sync));
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frameId);
    resize.disconnect(); visibility.disconnect(); state.disconnect();
    document.removeEventListener('visibilitychange', sync);
    gl.deleteBuffer(buffer); gl.deleteProgram(program);
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault(); dispose(); canvas.remove(); host.classList.remove('is-rendered');
  });
  window.addEventListener('pagehide', event => { if (!event.persisted) dispose(); });
})();
