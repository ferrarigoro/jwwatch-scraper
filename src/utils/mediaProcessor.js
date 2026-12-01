const sharp = require('sharp');

// Ajusta estos dos valores si luego quieres más o menos peso/nitidez
const IMAGE_WIDTH = 800;
const IMAGE_QUALITY = 75;

async function processImageToBase64(page, urlStr) {
  if (!urlStr) return null;

  const cleanUrlStr = urlStr.trim().replace(/[:\s]+$/, '');

  try {
    const fullUrl = cleanUrlStr.startsWith('http')
      ? cleanUrlStr
      : `https://wol.jw.org${cleanUrlStr}`;

    // Descargamos la imagen desde el propio navegador Puppeteer (hereda cookies y sesión)
    const downloadResult = await page.evaluate(async (url) => {
      try {
        const res = await fetch(url, { credentials: 'include' });
        if (!res.ok) {
          return { error: `HTTP ${res.status} ${res.statusText}` };
        }

        const contentType = res.headers.get('content-type') || '';
        const blob = await res.blob();

        if (blob.size === 0) {
          return { error: `El servidor devolvió 0 bytes (Content-Type: ${contentType})` };
        }

        if (!contentType.startsWith('image/')) {
          return { error: `La respuesta no es una imagen (Content-Type: ${contentType})` };
        }

        const base64Data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result.split(',')[1]);
          reader.onerror = () => reject(new Error('Error leyendo el archivo en el navegador'));
          reader.readAsDataURL(blob);
        });

        return { base64Data };
      } catch (err) {
        return { error: err.message };
      }
    }, fullUrl);

    if (downloadResult.error) {
      throw new Error(downloadResult.error);
    }

    const inputBuffer = Buffer.from(downloadResult.base64Data, 'base64');

    const outputBuffer = await sharp(inputBuffer)
      .resize({ width: IMAGE_WIDTH, withoutEnlargement: true })
      .webp({ quality: IMAGE_QUALITY, effort: 6 })
      .toBuffer();

    return `data:image/webp;base64,${outputBuffer.toString('base64')}`;
  } catch (error) {
    console.error(`Error procesando imagen ${cleanUrlStr}:`, error.message);
    return null;
  }
}

/**
 * Recorre los bloques de La Atalaya y procesa las imágenes.
 */
async function processMediaInBlocks(page, blocks) {
  if (!blocks || !Array.isArray(blocks)) return;

  for (let block of blocks) {
    if (block.type === 'image' && block.url) {
      block.base64 = await processImageToBase64(page, block.url);
    }
  }
}

/**
 * Procesa las imágenes anidadas en los items de Vida y Ministerio.
 */
async function processMeetingItemsMedia(page, items) {
  if (!items || !Array.isArray(items)) return;

  for (let item of items) {
    if (item.images && Array.isArray(item.images)) {
      await processMediaInBlocks(page, item.images);
    }
  }
}

module.exports = { processMediaInBlocks, processMeetingItemsMedia };