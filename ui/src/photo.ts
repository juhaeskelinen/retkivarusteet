const maxSide = 2000;

/** Scales a chosen image down and re-encodes it as JPEG, so that phone photos do not bloat the database. */
export async function preparePhoto(file: File): Promise<Blob> {
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file);
  } catch {
    throw new Error(`Tiedostoa ${file.name} ei voi lukea kuvana.`);
  }
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error(`Kuvaa ${file.name} ei voi pienentää.`);
  // JPEG has no transparency, so a transparent image gets a white background instead of a black one.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob) throw new Error(`Kuvaa ${file.name} ei voi pienentää.`);
  return blob;
}
