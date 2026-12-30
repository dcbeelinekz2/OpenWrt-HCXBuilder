import type { GeneratedFile } from './generators';

function writeString(buf: Uint8Array, offset: number, str: string, maxLen: number) {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(str);
  buf.set(bytes.slice(0, maxLen), offset);
}

function writeOctal(buf: Uint8Array, offset: number, value: number, length: number) {
  const oct = value.toString(8).padStart(length - 1, '0');
  writeString(buf, offset, oct, length - 1);
  buf[offset + length - 1] = 0;
}

/**
 * Builds a valid POSIX ustar tar archive from generated text files.
 * Preserves Unix permissions (0755 for scripts) so extraction on Linux/WSL/Docker works directly.
 */
export function buildTarArchive(files: GeneratedFile[], rootDir: string): Uint8Array {
  const encoder = new TextEncoder();
  const blocks: Uint8Array[] = [];
  const mtime = Math.floor(Date.now() / 1000);

  for (const file of files) {
    const contentBytes = encoder.encode(file.content);
    const fullPath = `${rootDir}/${file.bundlePath}`;
    const header = new Uint8Array(512);

    // Split path into name (<=100) and prefix (<=155) if needed
    let name = fullPath;
    let prefix = '';
    if (encoder.encode(fullPath).length > 100) {
      const idx = fullPath.lastIndexOf('/');
      if (idx > 0) {
        prefix = fullPath.slice(0, idx);
        name = fullPath.slice(idx + 1);
      }
    }

    writeString(header, 0, name, 100);
    writeOctal(header, 100, file.mode, 8);
    writeOctal(header, 108, 0, 8); // uid
    writeOctal(header, 116, 0, 8); // gid
    writeOctal(header, 124, contentBytes.length, 12);
    writeOctal(header, 136, mtime, 12);
    // Checksum placeholder (8 spaces)
    header.fill(0x20, 148, 156);
    // Typeflag '0' (regular file)
    header[156] = 0x30;
    // ustar magic + version
    writeString(header, 257, 'ustar', 6);
    header[263] = 0x30;
    header[264] = 0x30;
    writeString(header, 265, 'root', 32);
    writeString(header, 297, 'root', 32);
    if (prefix) {
      writeString(header, 345, prefix, 155);
    }

    let checksum = 0;
    for (let i = 0; i < 512; i++) {
      checksum += header[i];
    }
    const chkStr = checksum.toString(8).padStart(6, '0');
    writeString(header, 148, chkStr, 6);
    header[154] = 0;
    header[155] = 0x20;

    blocks.push(header);
    blocks.push(contentBytes);

    const rem = contentBytes.length % 512;
    if (rem > 0) {
      blocks.push(new Uint8Array(512 - rem));
    }
  }

  // End-of-archive: two 512-byte zero blocks
  blocks.push(new Uint8Array(1024));

  const totalLen = blocks.reduce((acc, b) => acc + b.length, 0);
  const out = new Uint8Array(totalLen);
  let cursor = 0;
  for (const b of blocks) {
    out.set(b, cursor);
    cursor += b.length;
  }
  return out;
}

export async function downloadBundleTarGz(
  files: GeneratedFile[],
  baseName: string
): Promise<'tar.gz' | 'tar'> {
  const tarBytes = buildTarArchive(files, baseName);

  let finalBytes: Uint8Array = tarBytes;
  let ext: 'tar.gz' | 'tar' = 'tar';
  let mime = 'application/x-tar';

  if (typeof CompressionStream !== 'undefined') {
    const cs = new CompressionStream('gzip');
    const writer = cs.writable.getWriter();
    writer.write(new Uint8Array(tarBytes));
    writer.close();
    const compressed = await new Response(cs.readable).arrayBuffer();
    finalBytes = new Uint8Array(compressed);
    ext = 'tar.gz';
    mime = 'application/gzip';
  }

  const blob = new Blob([new Uint8Array(finalBytes)], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${baseName}.${ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return ext;
}

export function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
