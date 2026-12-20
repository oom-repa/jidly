// Fotka receptu z mobilu bývá několik MB: v prohlížeči ji zmenšíme na JPEG, ať projde limitem requestu.

export type EncodedImage = { media_type: "image/jpeg"; data: string; preview: string };

export async function resizeImage(file: File, maxSide = 1600, quality = 0.85): Promise<EncodedImage> {
  if (!file.type.startsWith("image/")) throw new Error("Vyberte prosím obrázek (fotku receptu).");
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("Fotku se nepodařilo načíst. Zkuste JPEG nebo PNG.");
  });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Prohlížeč neumí zpracovat obrázek.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const preview = canvas.toDataURL("image/jpeg", quality);
  const data = preview.slice(preview.indexOf(",") + 1);
  if (data.length > 4_000_000) throw new Error("Fotka je příliš velká.");
  return { media_type: "image/jpeg", data, preview };
}
