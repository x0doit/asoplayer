/*
 * Экземпляр, часть 12: снимок кадра видео. Ответ — {dataUrl (PNG), width, height, time}; отказ — ошибка с code:
 * not_ready (кадра ещё нет), not_allowed (источник без разрешения на чтение кадров — CORS), blank (кадр не
 * отрисовался) и текстом из словаря. Пустой кадр (Safari до первой отрисовки) — ещё попытка через ImageCapture.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
  const shotError = (code, message) => Object.assign(new Error(message), { code });
  const waitForDrawableFrame = (item) => new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      try { item.removeEventListener("loadeddata", finish); } catch (_) {}
      resolve();
    };
    try {
      if (item.readyState < 2) item.addEventListener("loadeddata", finish, { once: true });
      if (typeof item.requestVideoFrameCallback === "function") item.requestVideoFrameCallback(finish);
    } catch (_) {}
    requestAnimationFrame(() => requestAnimationFrame(finish));
    setTimeout(finish, 450);
  });
  const canvasLooksEmpty = (canvas) => {
    const probe = doc.createElement("canvas");
    const width = Math.min(24, Math.max(1, canvas.width));
    const height = Math.min(24, Math.max(1, canvas.height));
    probe.width = width;
    probe.height = height;
    const ctx = probe.getContext("2d", { willReadFrequently: true });
    if (!ctx) return false;
    ctx.drawImage(canvas, 0, 0, width, height);
    const data = ctx.getImageData(0, 0, width, height).data;
    let alpha = 0;
    for (let i = 3; i < data.length; i += 4) alpha += data[i];
    return alpha < width * height * 8;
  };
  const drawViaImageCapture = async (item) => {
    try {
      if (!item.captureStream || !window.ImageCapture) return null;
      const stream = item.captureStream();
      const track = stream && stream.getVideoTracks ? stream.getVideoTracks()[0] : null;
      if (!track) return null;
      try {
        const bitmap = await new ImageCapture(track).grabFrame();
        const canvas = doc.createElement("canvas");
        canvas.width = bitmap.width || item.videoWidth;
        canvas.height = bitmap.height || item.videoHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) return null;
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        if (bitmap.close) bitmap.close();
        return canvasLooksEmpty(canvas) ? null : canvas;
      } finally {
        try { track.stop(); } catch (_) {}
      }
    } catch (_) {
      return null;
    }
  };
  const makeFrameCanvas = async (item) => {
    await waitForDrawableFrame(item);
    const canvas = doc.createElement("canvas");
    canvas.width = item.videoWidth;
    canvas.height = item.videoHeight;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("canvas unavailable");
    ctx.drawImage(item, 0, 0, canvas.width, canvas.height);
    if (canvasLooksEmpty(canvas)) {
      const fallback = await drawViaImageCapture(item);
      if (fallback) return fallback;
      throw new Error("blank frame");
    }
    return canvas;
  };
  const canvasToDataUrl = (canvas) => new Promise((resolve, reject) => {
    if (canvas.toBlob && window.FileReader) {
      canvas.toBlob((blob) => {
        if (!blob) { reject(new Error("empty blob")); return; }
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("reader failed"));
        reader.readAsDataURL(blob);
      }, "image/png");
    } else {
      try { resolve(canvas.toDataURL("image/png")); } catch (err) { reject(err); }
    }
  });
  const captureScreenshot = async () => {
    if (!video.videoWidth || !video.videoHeight) throw shotError("not_ready", t.shotNotReady);
    try {
      const canvas = await makeFrameCanvas(video);
      const dataUrl = await canvasToDataUrl(canvas);
      return { dataUrl, width: canvas.width, height: canvas.height, time: Number(video.currentTime) || 0 };
    } catch (err) {
      const name = err && err.name ? String(err.name) : "";
      throw name === "SecurityError" ? shotError("not_allowed", t.shotNotAllowed) : shotError("blank", t.shotBlank);
    }
  };
