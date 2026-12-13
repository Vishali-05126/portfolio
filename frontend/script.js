// Floating navigation and color mode
const navLinks = document.getElementById("navLinks");
const themeToggle = document.getElementById("themeToggle");
themeToggle.addEventListener("click", () => {
  const isLight = document.body.classList.toggle("light-theme");
  themeToggle.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
  themeToggle.innerHTML = `<i data-lucide="${isLight ? "sun" : "moon"}"></i>`;
  if (window.lucide) lucide.createIcons();
});

const moreToggle = document.getElementById("moreToggle");
const moreLinks = document.getElementById("moreLinks");
moreToggle.addEventListener("click", () => {
  const isOpen = moreToggle.getAttribute("aria-expanded") !== "true";
  moreToggle.setAttribute("aria-expanded", String(isOpen));
  moreLinks.hidden = !isOpen;
});
moreLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    moreToggle.setAttribute("aria-expanded", "false");
    moreLinks.hidden = true;
  });
});

// Cinematic loader: handle scripts that run before or after the load event.
const motionLoader = document.querySelector(".motion-loader");
if (motionLoader) {
  const dismissMotionLoader = () => {
    window.setTimeout(() => motionLoader.classList.add("done"), 500);
  };
  if (document.readyState === "complete") {
    dismissMotionLoader();
  } else {
    window.addEventListener("load", dismissMotionLoader, { once: true });
  }
  window.setTimeout(() => motionLoader.classList.add("done"), 3000);
}

// Reveal content as it enters the viewport.
const revealObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((element) => revealObserver.observe(element));

// Scroll progress and active section navigation.
const progressBar = document.getElementById("scrollProgress");
window.addEventListener("scroll", () => {
  const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollableHeight > 0 ? (window.scrollY / scrollableHeight) * 100 : 0;
  progressBar.style.width = `${progress}%`;
}, { passive: true });
document.getElementById("year").textContent = new Date().getFullYear();

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    document.querySelectorAll(".nav-links a,.more-links a").forEach((link) => {
      link.classList.toggle("active", link.hash === `#${entry.target.id}`);
    });
  });
}, { rootMargin: "-35% 0px -55% 0px" });
document.querySelectorAll("main section[id]").forEach((section) => sectionObserver.observe(section));

const motionOK = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer:fine)").matches;

// A small raymarched WebGL sculpture adds real depth without a 3D framework.
const heroSceneCanvas = document.getElementById("heroSceneCanvas");
const heroSceneHost = document.querySelector(".hero-visual");
if (motionOK && window.matchMedia("(min-width: 701px)").matches && heroSceneCanvas && heroSceneHost) {
  const gl = heroSceneCanvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    powerPreference: "low-power",
    premultipliedAlpha: false
  });

  if (gl) {
    const vertexSource = `
      attribute vec2 aPosition;
      void main() {
        gl_Position = vec4(aPosition, 0.0, 1.0);
      }
    `;
    const fragmentSource = `
      precision highp float;
      uniform vec2 uResolution;
      uniform vec2 uPointer;
      uniform float uTime;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float sdTorus(vec3 p, vec2 t) {
        return length(vec2(length(p.xy) - t.x, p.z)) - t.y;
      }

      float mapScene(vec3 p) {
        vec3 ring = p;
        float spin = uTime * 0.16;
        ring.xz = mat2(cos(spin), -sin(spin), sin(spin), cos(spin)) * ring.xz;
        ring.xy = mat2(cos(spin * 0.7), -sin(spin * 0.7), sin(spin * 0.7), cos(spin * 0.7)) * ring.xy;
        float ripple = sin(ring.x * 3.2 + uTime * 0.7) * cos(ring.y * 3.8 - uTime * 0.5) * 0.018;
        float outerRing = sdTorus(ring, vec2(1.5, 0.105)) + ripple;

        vec3 inner = p + vec3(0.0, 0.22, 0.0);
        inner.yz = mat2(cos(-spin * 0.55), -sin(-spin * 0.55), sin(-spin * 0.55), cos(-spin * 0.55)) * inner.yz;
        float innerRing = sdTorus(inner, vec2(0.84, 0.045));

        vec3 satellite = p - vec3(sin(uTime * 0.42) * 1.48, cos(uTime * 0.36) * 1.48, 0.0);
        float orb = length(satellite) - 0.105;
        return min(outerRing, min(innerRing, orb));
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y * 2.0;
        vec3 rayOrigin = vec3(uPointer.x * 0.22, uPointer.y * 0.16, 3.45);
        vec3 rayDirection = normalize(vec3(uv + uPointer * 0.12, -1.65));
        float travel = 0.0;
        float distanceToScene = 0.0;
        bool hit = false;

        for (int stepIndex = 0; stepIndex < 44; stepIndex++) {
          vec3 point = rayOrigin + rayDirection * travel;
          distanceToScene = mapScene(point);
          if (distanceToScene < 0.0025) {
            hit = true;
            break;
          }
          travel += distanceToScene * 0.82;
          if (travel > 7.0) break;
        }

        vec3 color = vec3(0.0);
        float alpha = 0.0;
        if (hit) {
          vec3 point = rayOrigin + rayDirection * travel;
          vec2 epsilon = vec2(0.0015, 0.0);
          vec3 normal = normalize(vec3(
            mapScene(point + epsilon.xyy) - mapScene(point - epsilon.xyy),
            mapScene(point + epsilon.yxy) - mapScene(point - epsilon.yxy),
            mapScene(point + epsilon.yyx) - mapScene(point - epsilon.yyx)
          ));
          vec3 lightDirection = normalize(vec3(-0.55, 0.8, 1.2));
          vec3 viewDirection = normalize(rayOrigin - point);
          vec3 halfDirection = normalize(lightDirection + viewDirection);
          float diffuse = max(dot(normal, lightDirection), 0.0);
          float specular = pow(max(dot(normal, halfDirection), 0.0), 34.0);
          float fresnel = pow(1.0 - max(dot(normal, viewDirection), 0.0), 3.0);
          float hue = smoothstep(-0.75, 0.75, point.y + sin(point.x * 4.0 + uTime * 0.35) * 0.12);
          vec3 base = mix(vec3(0.55, 0.42, 1.0), vec3(0.2, 0.92, 0.78), hue);
          color = base * (0.18 + diffuse * 0.82) + vec3(1.0) * specular * 0.7 + base * fresnel * 0.6;
          alpha = clamp(0.38 + fresnel * 0.58 + specular * 0.42, 0.0, 0.96);
        }

        vec2 grid = uv * vec2(17.0, 19.0);
        vec2 cell = floor(grid);
        float seed = hash(cell);
        vec2 mote = fract(grid) - 0.5;
        mote -= vec2(sin(uTime * 0.28 + seed * 6.28), cos(uTime * 0.24 + seed * 9.0)) * 0.12;
        float sparkle = (1.0 - smoothstep(0.018, 0.075, length(mote))) * step(0.84, seed);
        sparkle *= 0.18 + 0.38 * (0.5 + 0.5 * sin(uTime * 1.7 + seed * 20.0));
        vec3 moteColor = mix(vec3(0.53, 0.48, 1.0), vec3(0.38, 0.92, 0.86), seed);
        color = mix(color, moteColor, sparkle);
        alpha = max(alpha, sparkle * 0.8);
        gl_FragColor = vec4(color, alpha);
      }
    `;

    const compileShader = (type, source) => {
      const shader = gl.createShader(type);
      if (!shader) {
        console.error("Could not create the hero WebGL shader.");
        return null;
      }
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error("Hero WebGL shader compilation failed:", gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vertexShader = compileShader(gl.VERTEX_SHADER, vertexSource);
    const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram();
    if (vertexShader && fragmentShader && program) {
      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragmentShader);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error("Hero WebGL program linking failed:", gl.getProgramInfoLog(program));
        heroSceneCanvas.hidden = true;
      } else {
        const vertices = gl.createBuffer();
        if (!vertices) {
          console.error("Could not create the hero WebGL vertex buffer.");
          heroSceneCanvas.hidden = true;
        } else {
          gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
          gl.useProgram(program);

          const positionLocation = gl.getAttribLocation(program, "aPosition");
          const resolutionLocation = gl.getUniformLocation(program, "uResolution");
          const pointerLocation = gl.getUniformLocation(program, "uPointer");
          const timeLocation = gl.getUniformLocation(program, "uTime");
          gl.enableVertexAttribArray(positionLocation);
          gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

          let sceneWidth = 0;
          let sceneHeight = 0;
          let pointerX = 0;
          let pointerY = 0;
          let targetX = 0;
          let targetY = 0;
          let sceneFrame = 0;
          let sceneVisible = false;

          const resizeScene = () => {
            const bounds = heroSceneHost.getBoundingClientRect();
            const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.35);
            sceneWidth = Math.max(1, Math.round(bounds.width * pixelRatio));
            sceneHeight = Math.max(1, Math.round(bounds.height * pixelRatio));
            if (heroSceneCanvas.width !== sceneWidth || heroSceneCanvas.height !== sceneHeight) {
              heroSceneCanvas.width = sceneWidth;
              heroSceneCanvas.height = sceneHeight;
              gl.viewport(0, 0, sceneWidth, sceneHeight);
            }
          };

          const renderScene = (timestamp) => {
            sceneFrame = 0;
            if (!sceneVisible || document.hidden) return;
            pointerX += (targetX - pointerX) * 0.055;
            pointerY += (targetY - pointerY) * 0.055;
            gl.uniform2f(resolutionLocation, sceneWidth, sceneHeight);
            gl.uniform2f(pointerLocation, pointerX, pointerY);
            gl.uniform1f(timeLocation, timestamp * 0.001);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            sceneFrame = requestAnimationFrame(renderScene);
          };

          const startScene = () => {
            if (sceneVisible && !document.hidden && !sceneFrame) {
              sceneFrame = requestAnimationFrame(renderScene);
            }
          };

          const sceneObserver = new IntersectionObserver(([entry]) => {
            sceneVisible = entry.isIntersecting;
            if (sceneVisible) {
              resizeScene();
              startScene();
            } else if (sceneFrame) {
              cancelAnimationFrame(sceneFrame);
              sceneFrame = 0;
            }
          }, { threshold: 0.01 });
          sceneObserver.observe(heroSceneHost);
          resizeScene();
          window.addEventListener("resize", resizeScene, { passive: true });
          document.addEventListener("visibilitychange", () => {
            if (document.hidden && sceneFrame) {
              cancelAnimationFrame(sceneFrame);
              sceneFrame = 0;
            } else {
              startScene();
            }
          });
          if (finePointer) {
            heroSceneHost.addEventListener("pointermove", (event) => {
              const bounds = heroSceneHost.getBoundingClientRect();
              targetX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2.0;
              targetY = (0.5 - (event.clientY - bounds.top) / bounds.height) * 2.0;
            }, { passive: true });
            heroSceneHost.addEventListener("pointerleave", () => {
              targetX = 0;
              targetY = 0;
            }, { passive: true });
          }
        }
      }
    } else {
      heroSceneCanvas.hidden = true;
    }
  } else {
    heroSceneCanvas.hidden = true;
  }
}

// Wide screens turn the project cards into a scroll-pinned horizontal story.
const projectStory = document.getElementById("projectStory");
const projectShowcase = projectStory ? projectStory.querySelector(".project-showcase") : null;
const projectTrack = projectStory ? projectStory.querySelector(".projects-grid") : null;
const projectProgress = projectStory ? projectStory.querySelector(".project-story-progress") : null;
const projectCount = projectStory ? projectStory.querySelector(".project-story-count") : null;
if (motionOK && projectStory && projectShowcase && projectTrack && projectProgress && projectCount) {
  const desktopStory = window.matchMedia("(min-width: 901px)");
  const projectCards = Array.from(projectTrack.querySelectorAll(".project-card"));
  let projectDistance = 0;
  let storyFrame = 0;

  const updateProjectStory = () => {
    storyFrame = 0;
    if (!desktopStory.matches) {
      projectStory.removeAttribute("data-enhanced");
      projectStory.style.removeProperty("--project-distance");
      projectTrack.style.removeProperty("--project-shift");
      projectProgress.setAttribute("aria-valuenow", "0");
      projectProgress.firstElementChild.style.transform = "scaleX(0)";
      projectCount.textContent = `01 / ${String(projectCards.length).padStart(2, "0")}`;
      return;
    }

    projectStory.dataset.enhanced = "true";
    projectDistance = Math.max(0, projectTrack.scrollWidth - projectShowcase.clientWidth);
    projectStory.style.setProperty("--project-distance", `${projectDistance}px`);

    const stickyTop = 96;
    const maxScroll = Math.max(1, projectStory.offsetHeight - projectShowcase.offsetHeight - stickyTop);
    const progress = Math.max(0, Math.min(1, (stickyTop - projectStory.getBoundingClientRect().top) / maxScroll));
    projectTrack.style.setProperty("--project-shift", `${-projectDistance * progress}px`);
    projectProgress.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
    projectProgress.firstElementChild.style.transform = `scaleX(${progress})`;
    const activeProject = Math.min(projectCards.length - 1, Math.floor(progress * projectCards.length));
    projectCount.textContent = `${String(activeProject + 1).padStart(2, "0")} / ${String(projectCards.length).padStart(2, "0")}`;
  };

  const scheduleProjectStoryUpdate = () => {
    if (!storyFrame) storyFrame = requestAnimationFrame(updateProjectStory);
  };
  window.addEventListener("scroll", scheduleProjectStoryUpdate, { passive: true });
  window.addEventListener("resize", scheduleProjectStoryUpdate, { passive: true });
  desktopStory.addEventListener("change", scheduleProjectStoryUpdate);
  updateProjectStory();
}

// Custom cursor with a gently trailing ring.
const cursorDot = document.querySelector(".cursor-dot");
const cursorRing = document.querySelector(".cursor-ring");
if (motionOK && finePointer && cursorDot && cursorRing) {
  document.body.classList.add("custom-cursor");
  let ringX = 0;
  let ringY = 0;
  let mouseX = 0;
  let mouseY = 0;

  window.addEventListener("pointermove", (event) => {
    mouseX = event.clientX;
    mouseY = event.clientY;
    cursorDot.style.transform = `translate(${mouseX}px,${mouseY}px) translate(-50%,-50%)`;
  }, { passive: true });

  const animateCursor = () => {
    ringX += (mouseX - ringX) * 0.14;
    ringY += (mouseY - ringY) * 0.14;
    cursorRing.style.transform = `translate(${ringX}px,${ringY}px) translate(-50%,-50%)`;
    requestAnimationFrame(animateCursor);
  };
  animateCursor();

  document.querySelectorAll("a,button,.project-card,.skill-card").forEach((element) => {
    element.addEventListener("mouseenter", () => cursorRing.classList.add("active"));
    element.addEventListener("mouseleave", () => cursorRing.classList.remove("active"));
  });
}

// Hero portrait and project cards respond to pointer depth.
const heroVisual = document.querySelector(".hero-visual");
if (motionOK && finePointer && heroVisual) {
  const orbitElement = heroVisual.querySelector(".hero-type-orbit");
  heroVisual.addEventListener("pointermove", (event) => {
    const rect = heroVisual.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    heroVisual.style.transform = `rotateY(${x * 9}deg) rotateX(${y * -7}deg)`;
    if (orbitElement) {
      orbitElement.style.setProperty("--orbit-x", `${x * -9}px`);
      orbitElement.style.setProperty("--orbit-y", `${y * -9}px`);
    }
  });
  heroVisual.addEventListener("pointerleave", () => {
    heroVisual.style.transform = "rotateY(0deg) rotateX(0deg)";
    if (orbitElement) {
      orbitElement.style.removeProperty("--orbit-x");
      orbitElement.style.removeProperty("--orbit-y");
    }
  });
}

// Scroll progress adds a restrained second rotation layer to the orbit and project art.
if (motionOK) {
  const scrollRotateTargets = Array.from(document.querySelectorAll(".hero-type-orbit,.project-art"));
  let scrollRotateFrame = 0;
  const updateScrollRotation = () => {
    scrollRotateFrame = 0;
    scrollRotateTargets.forEach((element) => {
      const bounds = element.getBoundingClientRect();
      if (bounds.bottom < -120 || bounds.top > window.innerHeight + 120) return;
      const progress = Math.max(0, Math.min(1, (window.innerHeight - bounds.top) / (window.innerHeight + bounds.height)));
      element.style.setProperty("--scroll-rotation", `${(progress - 0.5) * 48}deg`);
    });
  };
  const scheduleScrollRotation = () => {
    if (!scrollRotateFrame) scrollRotateFrame = requestAnimationFrame(updateScrollRotation);
  };
  window.addEventListener("scroll", scheduleScrollRotation, { passive: true });
  window.addEventListener("resize", scheduleScrollRotation, { passive: true });
  updateScrollRotation();
}

const tiltTargets = document.querySelectorAll(".skill-card,.project-card,.recognition-card,.cert-card,.education-card");
tiltTargets.forEach((card) => {
  card.addEventListener("pointermove", (event) => {
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.setProperty("--pointer-x", `${(x + 0.5) * 100}%`);
    card.style.setProperty("--pointer-y", `${(y + 0.5) * 100}%`);
    if (motionOK && finePointer) {
      card.style.transform = `translateY(-7px) perspective(900px) rotateX(${y * -3}deg) rotateY(${x * 3}deg)`;
    }
  });
  card.addEventListener("pointerleave", () => {
    card.style.removeProperty("--pointer-x");
    card.style.removeProperty("--pointer-y");
    card.style.transform = "";
  });
});

// Gentle scroll-linked depth.
if (motionOK && !(window.gsap && window.ScrollTrigger)) {
  window.addEventListener("scroll", () => {
    document.querySelectorAll(".section-heading h2").forEach((heading) => {
      const rect = heading.getBoundingClientRect();
      const offset = (rect.top - window.innerHeight * 0.5) * -0.025;
      heading.style.transform = `translateY(${Math.max(-12, Math.min(12, offset))}px)`;
    });
  }, { passive: true });
}

// Ambient particle network, kept intentionally light for mobile.
const canvas = document.getElementById("motionCanvas");
if (motionOK && canvas) {
  const context = canvas.getContext("2d");
  let particles = [];
  let width = 0;
  let height = 0;

  const resizeCanvas = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = width < 700 ? 22 : 46;
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.16,
      vy: (Math.random() - 0.5) * 0.16,
      radius: Math.random() * 1.4 + 0.4,
      alpha: Math.random() * 0.28 + 0.08
    }));
  };

  let particleFrame = 0;
  const animateParticles = () => {
    particleFrame = 0;
    if (document.hidden) return;
    context.clearRect(0, 0, width, height);
    particles.forEach((particle, index) => {
      particle.x += particle.vx;
      particle.y += particle.vy;
      if (particle.x < -10) particle.x = width + 10;
      if (particle.x > width + 10) particle.x = -10;
      if (particle.y < -10) particle.y = height + 10;
      if (particle.y > height + 10) particle.y = -10;

      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fillStyle = `rgba(185,179,255,${particle.alpha})`;
      context.fill();

      for (let nextIndex = index + 1; nextIndex < particles.length; nextIndex += 1) {
        const other = particles[nextIndex];
        const dx = particle.x - other.x;
        const dy = particle.y - other.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 110) {
          context.beginPath();
          context.moveTo(particle.x, particle.y);
          context.lineTo(other.x, other.y);
          context.strokeStyle = `rgba(112,213,209,${(1 - distance / 110) * 0.07})`;
          context.stroke();
        }
      }
    });
    particleFrame = requestAnimationFrame(animateParticles);
  };

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(particleFrame);
      particleFrame = 0;
    } else if (!particleFrame) {
      animateParticles();
    }
  });
  animateParticles();
}

// Use the visitor's email app instead of simulating a backend submission.
const contactForm = document.getElementById("contactForm");
contactForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!contactForm.reportValidity()) return;
  const formData = new FormData(contactForm);
  const subject = encodeURIComponent(formData.get("subject"));
  const body = encodeURIComponent(`Name: ${formData.get("name")}\nEmail: ${formData.get("email")}\n\n${formData.get("message")}`);
  window.location.href = `mailto:vaishuvishali55@gmail.com?subject=${subject}&body=${body}`;
});

// Add certificate previews and direct downloads.
document.querySelectorAll(".cert-card a[href]").forEach((link) => {
  const card = link.closest(".cert-card");
  const title = card.querySelector("h3").textContent.trim();
  const preview = document.createElement("img");
  preview.src = link.href;
  preview.alt = `Preview of ${title} certificate`;
  preview.loading = "lazy";
  preview.className = "certificate-preview";
  card.prepend(preview);

  const download = document.createElement("a");
  download.href = link.href;
  download.download = "";
  download.textContent = "Download ↓";
  download.className = "certificate-download";
  card.querySelector("div").append(download);
});

if (window.lucide) lucide.createIcons();

// Magnetic movement stays limited to key calls to action on precise pointers.
if (motionOK && finePointer) {
  document.querySelectorAll(".hero-actions .button,.contact-form button").forEach((button) => {
    button.addEventListener("pointermove", (event) => {
      const rect = button.getBoundingClientRect();
      const x = Math.max(-0.5, Math.min(0.5, (event.clientX - rect.left) / rect.width - 0.5));
      const y = Math.max(-0.5, Math.min(0.5, (event.clientY - rect.top) / rect.height - 0.5));
      button.style.setProperty("--mag-x", `${x * 7}px`);
      button.style.setProperty("--mag-y", `${y * 5}px`);
    });
    button.addEventListener("pointerleave", () => {
      button.style.removeProperty("--mag-x");
      button.style.removeProperty("--mag-y");
    });
  });
}

// Reveal timeline progress in sync with scroll without a scroll animation library.
const experienceSection = document.getElementById("experience");
const timeline = experienceSection ? experienceSection.querySelector(".timeline") : null;
if (motionOK && experienceSection && timeline) {
  let timelineFrame = 0;
  const updateTimelineProgress = () => {
    if (timelineFrame) return;
    timelineFrame = requestAnimationFrame(() => {
      const rect = timeline.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (window.innerHeight * 0.68 - rect.top) / rect.height));
      experienceSection.style.setProperty("--timeline-progress", progress.toFixed(3));
      timelineFrame = 0;
    });
  };
  window.addEventListener("scroll", updateTimelineProgress, { passive: true });
  window.addEventListener("resize", updateTimelineProgress);
  updateTimelineProgress();
}

// GSAP adds section-specific depth motion when its CDN is available. The
// existing CSS/IntersectionObserver animations remain the offline fallback.
if (motionOK && window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const motionMedia = gsap.matchMedia();
  motionMedia.add("(min-width: 701px)", () => {
    gsap.utils.toArray(".skill-card").forEach((card, index) => {
      gsap.fromTo(card.querySelector(".skill-icon"),
        { rotateY: index % 2 ? 72 : -72, rotateZ: index % 2 ? -9 : 9, y: 22, scale: .72 },
        { rotateY: 0, rotateZ: 0, y: 0, scale: 1, duration: .9, ease: "back.out(1.7)",
          scrollTrigger: { trigger: card, start: "top 88%", once: true } });
    });

    gsap.utils.toArray(".timeline-item").forEach((item, index) => {
      const marker = item.querySelector(".timeline-marker");
      gsap.fromTo(marker, { scale: 0, rotate: index % 2 ? 135 : -135 },
        { scale: 1, rotate: 0, duration: .7, ease: "back.out(2.4)",
          scrollTrigger: { trigger: item, start: "top 86%", once: true } });
      gsap.fromTo(item.querySelectorAll(".timeline-content li"),
        { x: index % 2 ? 22 : -22, autoAlpha: 0 },
        { x: 0, autoAlpha: 1, duration: .55, stagger: .1, ease: "power2.out",
          scrollTrigger: { trigger: item, start: "top 84%", once: true } });
    });

    gsap.utils.toArray(".recognition-card").forEach((card, index) => {
      gsap.fromTo(card.querySelector(":scope > svg"),
        { rotateY: index % 2 ? 100 : -100, z: -36, scale: .68 },
        { rotateY: 0, z: 0, scale: 1, duration: .8, ease: "back.out(1.9)",
          scrollTrigger: { trigger: card, start: "top 88%", once: true } });
    });

    gsap.utils.toArray(".cert-card").forEach((card, index) => {
      const preview = card.querySelector(".certificate-preview");
      if (!preview) return;
      gsap.fromTo(preview, { rotateY: index % 2 ? -24 : 24, scale: .82, x: index % 2 ? 18 : -18 },
        { rotateY: 0, scale: 1, x: 0, duration: .85, ease: "power3.out",
          scrollTrigger: { trigger: card, start: "top 90%", once: true } });
    });

    gsap.fromTo(".contact-inner h2", { y: 34, rotateX: 14, transformPerspective: 700, autoAlpha: .35 },
      { y: 0, rotateX: 0, autoAlpha: 1, duration: 1, ease: "power3.out",
        scrollTrigger: { trigger: ".contact-inner", start: "top 78%", once: true } });
    gsap.fromTo(".contact-form label", { y: 18, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: .55, stagger: .07, ease: "power2.out",
        scrollTrigger: { trigger: ".contact-form", start: "top 88%", once: true } });
  });
}
