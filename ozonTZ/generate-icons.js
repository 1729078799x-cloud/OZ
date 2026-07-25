const fs = require('fs');

function createPNG(width, height) {
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    
    function crc32(data) {
        let crc = 0xffffffff;
        const table = [];
        for (let i = 0; i < 256; i++) {
            let c = i;
            for (let j = 0; j < 8; j++) {
                c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
            }
            table[i] = c;
        }
        for (let i = 0; i < data.length; i++) {
            crc = table[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
        }
        return (crc ^ 0xffffffff) >>> 0;
    }
    
    function createChunk(type, data) {
        const length = Buffer.alloc(4);
        length.writeUInt32BE(data.length);
        const typeBuffer = Buffer.from(type);
        const crcData = Buffer.concat([typeBuffer, data]);
        const crc = Buffer.alloc(4);
        crc.writeUInt32BE(crc32(crcData));
        return Buffer.concat([length, typeBuffer, data, crc]);
    }
    
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8;
    ihdr[9] = 2;
    ihdr[10] = 0;
    ihdr[11] = 0;
    ihdr[12] = 0;
    
    const rawData = [];
    for (let y = 0; y < height; y++) {
        rawData.push(0);
        for (let x = 0; x < width; x++) {
            const cx = width / 2, cy = height / 2;
            const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
            const maxDist = Math.min(width, height) / 2 - 4;
            
            if (dist < maxDist) {
                rawData.push(26, 115, 232);
            } else if (dist < maxDist + 6) {
                const alpha = Math.floor(255 * (1 - (dist - maxDist) / 6));
                rawData.push(26, 115, 232, alpha);
            } else {
                rawData.push(245, 247, 250);
            }
        }
    }
    
    const { deflateSync } = require('zlib');
    const compressed = deflateSync(Buffer.from(rawData));
    
    const ihdrChunk = createChunk('IHDR', ihdr);
    const idatChunk = createChunk('IDAT', compressed);
    const iendChunk = createChunk('IEND', Buffer.alloc(0));
    
    return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

const sizes = [192, 512];
const types = ['', '-maskable'];

sizes.forEach(size => {
    types.forEach(type => {
        const png = createPNG(size, size);
        const filename = `icon${type}-${size}x${size}.png`;
        fs.writeFileSync(filename, png);
        console.log(`Created ${filename}`);
    });
});

console.log('All icons generated successfully!');