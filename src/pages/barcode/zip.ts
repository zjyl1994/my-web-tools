import { zipSync } from 'fflate';

export async function createPngZip(items: Array<{ number: number; url: string }>) {
  const files: Record<string, Uint8Array> = {};
  for (const item of items) {
    if (!item.url) continue;
    const response = await fetch(item.url);
    files[`${item.number}.png`] = new Uint8Array(await response.arrayBuffer());
  }
  // PNG data is already compressed; store it without recompressing.
  return zipSync(files, { level: 0 });
}
