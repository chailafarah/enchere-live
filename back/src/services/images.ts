export const MAX_IMAGE_BYTES = 1_000_000;

// Le front convertit toutes les images en JPEG avant l'envoi
export const isJpeg = (data: Buffer) => data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
