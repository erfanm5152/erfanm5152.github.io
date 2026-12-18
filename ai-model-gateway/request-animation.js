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
let routeAnimation;
let arrivalAnimation;
let nextRequest;

function chooseBackend() {
  if (remaining.length === 0) {
    remaining = [...backends];
  }
  // Choose each backend once per round and avoid a repeat between rounds.
  const choices = remaining.length === backends.length
    ? remaining.filter(backend => backend !== lastBackend)
    : remaining;
  return choices[Math.floor(Math.random() * choices.length)];
}

function playRequest() {
  const backend = chooseBackend();
  const diagram = canvas.getBoundingClientRect();
  const client = notebook.getBoundingClientRect();
  const gateway = router.getBoundingClientRect();
  const destination = backend.getBoundingClientRect();
  const branch = getComputedStyle(backendList, "::before");
  const branchX = backendList.getBoundingClientRect().left
    + parseFloat(branch.left) + parseFloat(branch.width) / 2;
  const flowY = gateway.top + gateway.height / 2;
  const backendY = destination.top + destination.height / 2;
  const startX = client.left + client.width / 2;
  const routerX = gateway.left + gateway.width / 2;
  const endX = destination.left + destination.width * 0.055;

  function point(offset, x, y, opacity = 1) {
    return {
      offset,
      left: 100 * (x - diagram.left) / diagram.width + "%",
      top: 100 * (y - diagram.top) / diagram.height + "%",
      opacity,
    };
  }

  marker.hidden = false;
  const run = marker.animate([
    point(0, startX, flowY, 0),
    point(0.07, startX, flowY),
    point(0.4, routerX, flowY),
    point(0.5, routerX, flowY),
    point(0.67, branchX, flowY),
    point(0.85, branchX, backendY),
    point(0.96, endX, backendY),
    point(1, endX, backendY, 0),
  ], { duration: 2050, easing: "linear" });
  routeAnimation = run;

  run.onfinish = () => {
    if (routeAnimation !== run) return;
    marker.hidden = true;
    remaining.splice(remaining.indexOf(backend), 1);
    lastBackend = backend;
    arrivalAnimation = backend.animate([
      { borderColor: "var(--apricot)" },
      { borderColor: getComputedStyle(backend).borderColor },
    ], { duration: 550, easing: "ease-out" });
    nextRequest = setTimeout(playRequest, 3000);
  };
}

function syncAnimation() {
  clearTimeout(nextRequest);
  routeAnimation?.cancel();
  routeAnimation = undefined;
  arrivalAnimation?.cancel();
  marker.hidden = true;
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
