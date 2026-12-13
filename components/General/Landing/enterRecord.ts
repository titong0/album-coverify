// Keep a single compositor layer above the page swap. Paint the grooves once,
// at a fixed resolution, instead of resampling CSS gradients on every frame.
export async function enterRecord(
  record: HTMLElement,
  navigate: () => Promise<boolean>,
) {
  if (document.querySelector(".record-flight")) return;
  const rect = record.getBoundingClientRect();
  const disc = document.createElement("canvas");
  disc.width = disc.height = 960;
  const ctx = disc.getContext("2d");
  if (!ctx?.createConicGradient || !rect.width) return navigate();

  ctx.translate(480, 480);
  ctx.beginPath();
  ctx.arc(0, 0, 480, 0, 2 * Math.PI);
  ctx.clip();
  ctx.fillStyle = getComputedStyle(record).getPropertyValue("--vinyl");
  ctx.fillRect(-480, -480, 960, 960);
  const sheen = ctx.createConicGradient(-0.45, 0, 0);
  for (const turn of [0, 0.5]) {
    sheen.addColorStop(turn, "#090712bb");
    sheen.addColorStop(turn + 0.08, "#fff7");
    sheen.addColorStop(turn + 0.15, "#160f1a99");
    sheen.addColorStop(turn + 0.34, "#060605dd");
    sheen.addColorStop(turn + 0.41, "#ffffff38");
    sheen.addColorStop(turn + 0.5, "#090712bb");
  }
  ctx.fillStyle = sheen;
  ctx.fillRect(-480, -480, 960, 960);
  for (let r = 115; r < 480; r += 4) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 2 * Math.PI);
    ctx.strokeStyle = r % 80 === 35 ? "#fff6" : "#0007";
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 114, 0, Math.PI * 2);
  ctx.fillStyle = "#171714";
  ctx.fill();

  const size = Math.hypot(innerWidth, innerHeight) * 1.04;
  const x = rect.left + rect.width / 2 - innerWidth / 2;
  const y = rect.top + rect.height / 2 - innerHeight / 2;
  disc.className = "record-flight";
  disc.style.width = "960px";
  disc.setAttribute("aria-hidden", "true");
  document.body.append(disc);
  try {
    await disc.animate(
      [
        {
          transform: `translate(${x}px,${y}px) scale(${rect.width / 960})`,
          opacity: 0,
        },
        { opacity: 1, offset: 0.16 },
        { transform: `translate(0,0) scale(${size / 960})`, opacity: 1 },
      ],
      { duration: 420, easing: "cubic-bezier(.42,0,.25,1)", fill: "both" },
    ).finished;
    if (record.isConnected) await navigate();
    await disc.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 190,
      fill: "both",
    }).finished;
  } finally {
    disc.remove();
  }
}
