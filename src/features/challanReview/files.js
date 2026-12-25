export async function privateImage(file) {
  if (
    !file ||
    file.type !== 'image/png' ||
    !file.name.toLowerCase().endsWith('.png') ||
    file.size > 2000000 ||
    file.size < 33
  )
    throw Error();
  const header = new DataView(await file.slice(0, 24).arrayBuffer());
  if (
    header.getUint32(0) !== 0x89504e47 ||
    header.getUint32(4) !== 0x0d0a1a0a ||
    header.getUint32(12) !== 0x49484452 ||
    header.getUint32(16) > 3000 ||
    header.getUint32(20) > 3000
  )
    throw Error();
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext('2d').drawImage(bitmap, 0, 0);
    return canvas.toDataURL('image/png');
  } finally {
    bitmap.close();
  }
}
export function save(content, name, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
