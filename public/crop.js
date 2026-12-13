// Store the selection as fractions of the original. The same rectangle works
// for the photo, a lower-resolution mask, and the standalone Chaos editor.
const full = { x: 0, y: 0, width: 1, height: 1 };
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

export function adjustCrop(rect, handle, dx, dy) {
  let { x, y, width, height } = rect;
  if (handle === "move")
    return {
      ...rect,
      x: clamp(x + dx, 0, 1 - width),
      y: clamp(y + dy, 0, 1 - height),
    };
  const right = x + width,
    bottom = y + height;
  if (handle.includes("w")) x = clamp(x + dx, 0, right - 0.08);
  if (handle.includes("n")) y = clamp(y + dy, 0, bottom - 0.08);
  width = handle.includes("e") ? clamp(width + dx, 0.08, 1 - x) : right - x;
  height = handle.includes("s") ? clamp(height + dy, 0.08, 1 - y) : bottom - y;
  return { x, y, width, height };
}

export function openCrop(owner, src, initial, apply) {
  const dialog = document.createElement("dialog");
  dialog.className = "crop-dialog";
  dialog.setAttribute("aria-label", "Crop photo");
  dialog.innerHTML = `
    <h2>Crop photo</h2>
    <p>Drag the corners to trim. Drag inside to move.</p>
    <div class="crop-board">
      <img alt="Original photo" draggable="false">
      <div class="crop-area" tabindex="0" data-handle="move" aria-label="Move selection with arrow keys">
        <button type="button" data-handle="nw" aria-label="Top left corner"></button>
        <button type="button" data-handle="ne" aria-label="Top right corner"></button>
        <button type="button" data-handle="sw" aria-label="Bottom left corner"></button>
        <button type="button" data-handle="se" aria-label="Bottom right corner"></button>
      </div>
    </div>
    <div class="crop-actions">
      <button type="button" data-full>Full photo</button>
      <button type="button" data-square>Square</button>
      <button type="button" data-cancel>Cancel</button>
      <button type="button" data-apply disabled>Apply crop</button>
    </div>`;
  owner.closest(".deck-editor").append(dialog);
  const $ = (s) => dialog.querySelector(s);
  const board = $(".crop-board"),
    area = $(".crop-area"),
    img = $("img");
  let rect = initial || full,
    start;
  function display(next) {
    rect = next;
    Object.assign(area.style, {
      left: rect.x * 100 + "%",
      top: rect.y * 100 + "%",
      width: rect.width * 100 + "%",
      height: rect.height * 100 + "%",
    });
  }
  img.onload = () => {
    $("[data-apply]").disabled = false;
  };
  img.onerror = () => {
    $("p").textContent = "Could not open the photo. Close and try again.";
  };
  img.src = src;
  area.onpointerdown = (e) => {
    if (e.button || start) return;
    const { width, height } = board.getBoundingClientRect();
    start = {
      rect,
      width,
      height,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      handle: e.target.dataset.handle,
    };
    area.setPointerCapture(e.pointerId);
  };
  area.onpointermove = (e) => {
    if (start?.id !== e.pointerId) return;
    display(
      adjustCrop(
        start.rect,
        start.handle,
        (e.clientX - start.x) / start.width,
        (e.clientY - start.y) / start.height,
      ),
    );
  };
  area.onlostpointercapture = () => {
    start = null;
  };
  area.onkeydown = (e) => {
    const step = e.shiftKey ? 0.05 : 0.01;
    const delta = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[e.key];
    if (!delta) return;
    e.preventDefault();
    display(adjustCrop(rect, e.target.dataset.handle, ...delta));
  };
  $("[data-square]").onclick = () => {
    if (!img.naturalWidth) return;
    const ratio = img.naturalWidth / img.naturalHeight;
    const width = Math.min(1, 1 / ratio),
      height = Math.min(1, ratio);
    display({ x: (1 - width) / 2, y: (1 - height) / 2, width, height });
  };
  $("[data-full]").onclick = () => display(full);
  $("[data-cancel]").onclick = () => dialog.close();
  $("[data-apply]").onclick = () => {
    dialog.close();
    apply(rect.width === 1 && rect.height === 1 ? undefined : rect);
  };
  dialog.onclose = () => dialog.remove();
  display(rect);
  dialog.showModal();
}
