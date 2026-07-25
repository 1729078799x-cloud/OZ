import zlib
import struct

def crc32(data):
    crc = 0xffffffff
    table = []
    for i in range(256):
        c = i
        for j in range(8):
            c = (0xedb88320 ^ (c >> 1)) if (c & 1) else (c >> 1)
        table.append(c)
    for byte in data:
        crc = table[(crc ^ byte) & 0xff] ^ (crc >> 8)
    return (crc ^ 0xffffffff) & 0xffffffff

def create_chunk(chunk_type, chunk_data):
    length = struct.pack('>I', len(chunk_data))
    crc_data = chunk_type.encode('ascii') + chunk_data
    crc = struct.pack('>I', crc32(crc_data))
    return length + chunk_type.encode('ascii') + chunk_data + crc

def create_png(width, height):
    signature = b'\x89PNG\r\n\x1a\n'
    
    ihdr = struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0)
    ihdr_chunk = create_chunk('IHDR', ihdr)
    
    raw_data = bytearray()
    for y in range(height):
        raw_data.append(0)
        for x in range(width):
            cx, cy = width / 2, height / 2
            dist = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
            max_dist = min(width, height) / 2 - 4
            
            if dist < max_dist:
                raw_data.extend([26, 115, 232])
            elif dist < max_dist + 6:
                alpha = int(255 * (1 - (dist - max_dist) / 6))
                raw_data.extend([26, 115, 232])
            else:
                raw_data.extend([245, 247, 250])
    
    compressed = zlib.compress(bytes(raw_data))
    idat_chunk = create_chunk('IDAT', compressed)
    iend_chunk = create_chunk('IEND', b'')
    
    return signature + ihdr_chunk + idat_chunk + iend_chunk

sizes = [192, 512]
types = ['', '-maskable']

for size in sizes:
    for type_suffix in types:
        png_data = create_png(size, size)
        filename = f'icon{type_suffix}-{size}x{size}.png'
        with open(filename, 'wb') as f:
            f.write(png_data)
        print(f'Created {filename}')

print('All icons generated successfully!')