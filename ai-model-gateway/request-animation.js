const canvas = document.querySelector(".request-canvas");
const notebook = canvas.querySelector(".request-client");
const router = canvas.querySelector(".request-router");
const backendList = canvas.querySelector(".request-backends");
const backends = Array.from(backendList.children);
const marker = canvas.querySelector(".request-pulse");
const control = document.querySelector(".request-animation-control");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

let remaining = [];
let lastBackend;
let paused = false;
let activeBox;
let routeAnimation;
let nextRequest;

function chooseBackend() {
  if (remaining.length === 0) {
    remaining = [...backends];
  }
  // Choose each backend once per round and avoid repeating across rounds.
  const choices = remaining.length === backends.length
    ? remaining.filter(backend => backend !== lastBackend)
    : remaining;
  return choices[Math.floor(Math.random() * choices.length)];
}

function highlight(box) {
  activeBox?.classList.remove("is-active");
  activeBox = box;
  activeBox?.classList.add("is-active");
}

function moveOnConnectors(source, target, duration, onArrival) {
  const diagram = canvas.getBoundingClientRect();
  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const flowY = from.top + from.height / 2;
  const targetY = to.top + to.height / 2;

  marker.hidden = false;
  const clearance = marker.getBoundingClientRect().width / 2 + diagram.width * 0.0035;
  const points = [[from.right + clearance, flowY]];
  if (source === router) {
    // Use the rendered junction shared by the four visible backend connectors.
    const branch = getComputedStyle(backendList, "::before");
    const branchX = backendList.getBoundingClientRect().left
      + parseFloat(branch.left) + parseFloat(branch.width) / 2;
    points.push([branchX, flowY], [branchX, targetY]);
  }
  points.push([to.left - clearance, targetY]);

  let distance = 0;
  const positions = points.map(([x, y], index) => {
    if (index) {
      const [lastX, lastY] = points[index - 1];
      distance += Math.hypot(x - lastX, y - lastY);
    }
    return {
      distance,
      left: 100 * (x - diagram.left) / diagram.width + "%",
      top: 100 * (y - diagram.top) / diagram.height + "%",
    };
  });
  const frames = positions.map(({ distance: traveled, left, top }) => ({
    left,
    top,
    opacity: 1,
    offset: 0.08 + 0.84 * traveled / Math.max(distance, 1),
  }));
  const run = marker.animate([
    { ...frames[0], opacity: 0, offset: 0 },
    ...frames,
    { ...frames[frames.length - 1], opacity: 0, offset: 1 },
  ], { duration, easing: "linear" });
  routeAnimation = run;
  run.onfinish = () => {
    if (routeAnimation !== run) return;
    routeAnimation = undefined;
    marker.hidden = true;
    onArrival();
  };
}

function playRequest() {
  const backend = chooseBackend();
  highlight(notebook);
  nextRequest = setTimeout(() => {
    moveOnConnectors(notebook, router, 360, () => {
      highlight(router);
      // The router's highlight represents the handoff between its two edges.
      nextRequest = setTimeout(() => {
        moveOnConnectors(router, backend, 1000, () => {
          highlight(backend);
          remaining.splice(remaining.indexOf(backend), 1);
          lastBackend = backend;
          nextRequest = setTimeout(() => {
            highlight();
            nextRequest = setTimeout(playRequest, 2350);
          }, 650);
        });
      }, 390);
    });
  }, 260);
}

function syncAnimation() {
  clearTimeout(nextRequest);
  routeAnimation?.cancel();
  routeAnimation = undefined;
  marker.hidden = true;
  highlight();
  control.hidden = reducedMotion.matches;
  control.textContent = paused ? "Resume animation" : "Pause animation";
  if (!reducedMotion.matches && !paused) {
    playRequest();
  }
}

if (typeof marker.animate === "function") {
  control.addEventListener("click", () => {
    paused = !paused;
    syncAnimation();
  });
  reducedMotion.addEventListener("change", syncAnimation);
  syncAnimation();
}
