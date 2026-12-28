import assert from 'node:assert/strict';
import {openSync, readSync, closeSync} from 'node:fs';

const dimensions = new Map();

// Read just the container header. GPU-free atlas tests still need real
// dimensions for tile addressing, texture coordinates and bounds checks.
export function size(file) {
  if (dimensions.has(file)) return dimensions.get(file);
  const header = Buffer.alloc(30);
  const fd = openSync(file,'r');
  try { assert.equal(readSync(fd,header), header.length, file); }
  finally { closeSync(fd); }
  let width, height;
  if (file.endsWith('.webp')) {
    assert.equal(header.toString('ascii',8,16), 'WEBPVP8X', file);
    width = header.readUIntLE(24,3)+1;
    height = header.readUIntLE(27,3)+1;
  } else {
    assert.equal(header.toString('ascii',1,4), 'PNG', file);
    width = header.readUInt32BE(16);
    height = header.readUInt32BE(20);
  }
  assert.ok(width && height,file);
  const result = {width,height};
  dimensions.set(file,result);
  return result;
}
