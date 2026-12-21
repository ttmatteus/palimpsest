import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {put} from '@vercel/blob';
import {PRIVATE_ASSETS} from '../server/phases.js';

async function main() {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    console.error(
      'Missing BLOB_READ_WRITE_TOKEN. Set it in .env.local or your shell environment before running this script.',
    );
    process.exit(1);
  }

  const assetsDir = path.resolve(process.cwd(), 'private', 'assets');
  const entries = Object.values(PRIVATE_ASSETS);

  console.log(`Uploading ${entries.length} private assets to Vercel Blob (access: 'private')...\n`);

  for (const spec of entries) {
    const filePath = path.resolve(assetsDir, spec.localFilename);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing local private asset: ${filePath}`);
    }

    const buffer = await fs.promises.readFile(filePath);
    const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

    const result = await put(spec.blobPathname, buffer, {
      access: 'private',
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: spec.contentType,
      token,
    });

    console.log(
      `[OK] ${spec.key.padEnd(18)} -> ${result.pathname} (${buffer.length} bytes, sha256:${sha256.slice(0, 12)}...)`,
    );
  }

  console.log('\nDone. All assets uploaded privately and byte-for-byte unmodified.');
}

main().catch((err) => {
  console.error('Upload failed:', err);
  process.exit(1);
});
