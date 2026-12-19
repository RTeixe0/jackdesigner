// O original nunca é enviado ao servidor.
export async function preparar(file: File) {
  if (!file.size || file.size > 32 * 1024 * 1024)
    throw Error("Escolha uma foto de até 32 MB.");
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const jpeg = head[0] === 255 && head[1] === 216;
  const heic = /^ftyp(heic|heix|hevc|hevx|mif1|msf1)/.test(
    String.fromCharCode(...head.slice(4)),
  );
  if (!jpeg && !heic) throw Error("Escolha uma foto JPEG ou HEIC.");
  const img = new Image();
  async function decode(blob: Blob) {
    const url = URL.createObjectURL(blob);
    try {
      img.src = url;
      await img.decode();
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  try {
    await decode(file);
  } catch {
    if (!heic) throw Error("Não consegui ler esta foto.");
    const { heicTo } = await import("heic-to/next");
    await decode(
      await heicTo({ blob: file, type: "image/jpeg", quality: 0.94 }),
    );
  }
  const canvas = document.createElement("canvas");
  const ratio = Math.min(
    1,
    1920 / Math.max(img.naturalWidth, img.naturalHeight),
  );
  canvas.width = Math.round(img.naturalWidth * ratio);
  canvas.height = Math.round(img.naturalHeight * ratio);
  const ctx = canvas.getContext("2d");
  if (!ctx || Math.min(canvas.width, canvas.height) < 120)
    throw Error("Escolha uma foto maior.");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(Error("Tente outra foto."))),
      "image/jpeg",
      0.88,
    ),
  );
  canvas.width = canvas.height = 0;
  if (blob.size > 3200000) throw Error("Recorte a foto e tente de novo.");
  return blob;
}
