// Only the game chooses an image MIME type, resource URL, actor and animation.
// The package supplies canonical base64 raster bytes and bounded display data.
function check(ok, what) {
  if (!ok) throw Error('Invalid cpmap/2 presentation '+what);
}

function bytes(text, limit, name) {
  check(typeof text==='string' && text.length>=32 && text.length<=4*Math.ceil(limit/3) &&
    text.length%4===0 && /^[A-Za-z0-9+/]+={0,2}$/.test(text),name);
  const data=atob(text);
  check(data.length<=limit && btoa(data)===text,name);
  return data;
}

// One static VP8 keyframe. For an extended file check both the canvas and
// actual frame, including chunk boundaries, before allowing image decoding.
function webp(data, width, height) {
  const u8=i=>data.charCodeAt(i);
  const u16=i=>u8(i)+256*u8(i+1);
  const u24=i=>u16(i)+65536*u8(i+2);
  const u32=i=>u16(i)+65536*u16(i+2);
  check(data.startsWith('RIFF') && u32(4)+8===data.length && data.startsWith('WEBP',8),'WebP');
  let cursor=12;
  function chunk(tag) {
    const start=cursor+8, size=u32(cursor+4);
    check(data.startsWith(tag,cursor) && size>0 && start+size<=data.length,'WebP chunk');
    cursor=start+size+(size%2);
    if (size%2) check(u8(cursor-1)===0,'WebP padding');
    return {start,size};
  }
  if (data.startsWith('VP8X',cursor)) {
    const {start,size}=chunk('VP8X');
    const flags=u32(start);
    check(size===10 && !(flags & ~0x30) && u24(start+4)+1===width &&
      u24(start+7)+1===height,'WebP canvas');
    if (flags & 0x20) check(chunk('ICCP').size<=16384,'WebP profile');
    if (flags & 0x10) chunk('ALPH');
  }
  const {start,size}=chunk('VP8 ');
  check(cursor===data.length && size>10 && (u8(start)&17)===16 && (u24(start)>>>5)<size-10 &&
    u24(start+3)===0x2a019d && u16(start+6)===width && u16(start+8)===height,'WebP frame');
}

// The caller owns the target dimensions and byte limit, never a URL or MIME type.
export function validateWebp(text,limit,width,height,field) {
  webp(bytes(text,limit,field),width,height);
}

// A single baseline three-channel JPEG with one scan and no trailing payload.
function cover(data) {
  const u16=i=>data.charCodeAt(i)*256+data.charCodeAt(i+1);
  check(u16(0)===0xffd8 && u16(data.length-2)===0xffd9,'JPEG');
  let frame=false, tables=false, huffman=false, encoder=false, cursor=2;
  while (cursor<data.length-2) {
    const marker=u16(cursor), size=u16(cursor+2);
    check(size>=2 && cursor+2+size<data.length-2,'JPEG segment');
    if (marker===0xffc0) {
      const width=u16(cursor+7), height=u16(cursor+5);
      check(!frame && size===17 && data.charCodeAt(cursor+4)===8 && data.charCodeAt(cursor+9)===3 &&
        ((width===960 && height===540)||(width===1280 && height===720)),'JPEG dimensions');
      frame=true;
    } else if (marker===0xfffe) {
      // Some covers retain a single short encoder version in the COM segment.
      check(!frame && !encoder && size<=24 &&
        /^Lavc\d{1,3}\.\d{1,3}\.\d{1,3}\0$/.test(data.slice(cursor+4,cursor+2+size)),'JPEG encoder');
      encoder=true;
    } else if (marker===0xffdb) tables=true;
    else if (marker===0xffc4) huffman=true;
    else if (marker===0xffda) {
      check(frame && tables && huffman && size===12 && data.charCodeAt(cursor+4)===3 &&
        !/\xff[^\x00\xd0-\xd7]/.test(data.slice(cursor+2+size,-2)),'JPEG scan');
      return;
    } else {
      check((marker===0xffe0 && data.startsWith('JFIF\0',cursor+4)) ||
        (marker===0xffe2 && data.startsWith('ICC_PROFILE\0',cursor+4) && size<=16384) ||
        (marker===0xffdd && size===4),'JPEG marker');
    }
    cursor+=2+size;
  }
  throw Error('Missing cpmap/2 cover image');
}

export function validatePresentation(p) {
  const fields=['cover','poster','deck','ops','mrc','weather','first','haze','landmark','signal'];
  const optional=['exit','relays','follower','backup'];
  check(p && Object.getPrototypeOf(p)===Object.prototype && fields.every(k=>Object.hasOwn(p,k)) &&
    Object.keys(p).every(k=>fields.includes(k) || optional.includes(k)),'fields');
  check(['gi_7','navtac','sonder_9','c_squadron'].includes(p.ops) &&
    ['free_rifles','red_cell','cold_front','jackal_crew'].includes(p.mrc) &&
    ['OPS','MRC'].includes(p.first),'actors');
  check(['rain','snow','embers'].includes(p.weather) && ['none','rapids','linen','harbour','packets','impeller','shutter','gantry','doorway','windpump','garage','chimneys','awning','train'].includes(p.signal) &&
    typeof p.haze==='string' && /^#[0-9a-f]{6}$/i.test(p.haze),'effects');
  const caption = pair => Array.isArray(pair) && pair.length===2 && pair.every(s=>
    typeof s==='string' && s.trim()===s && /^[\p{L}\p{M}\p{N} .,'’·()&-]{1,72}$/u.test(s));
  check(caption(p.landmark),'landmark');
  if (Object.hasOwn(p,'exit')) check(caption(p.exit),'exit');
  if (Object.hasOwn(p,'relays')) check(Array.isArray(p.relays) && p.relays.length===3 &&
    p.relays.every(caption),'relays');
  if (Object.hasOwn(p,'backup')) check(typeof p.backup==='string' && /^[a-z0-9-]{1,48}$/.test(p.backup),'backup');
  if (Object.hasOwn(p,'follower')) validateWebp(p.follower,192*1024,1840,220,'follower');
  cover(bytes(p.cover,384*1024,'cover'));
  validateWebp(p.poster,512*1024,1672,941,'poster');
  validateWebp(p.deck,256*1024,1672,310,'deck');
}

export function presentationEntry(p) {
  validatePresentation(p);
  const image='data:image/jpeg;base64,'+p.cover;
  const {ops,mrc,weather,first,haze,signal,landmark}=p;
  const loading={ops,mrc,weather,first,haze,signal,landmark:[...landmark],
    poster:'data:image/webp;base64,'+p.poster,deck:'data:image/webp;base64,'+p.deck};
  if (p.exit) loading.exit=[...p.exit];
  if (p.relays) loading.relays=p.relays.map(pair=>[...pair]);
  if (p.backup) loading.backup=p.backup;
  if (p.follower) loading.follower='data:image/webp;base64,'+p.follower;
  return {image,vintageImage:image,loading};
}
