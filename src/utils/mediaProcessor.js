const axios = require('axios');
const sharp = require('sharp');

async function processImageToBase64(urlStr) {
  if (!urlStr) return null;

  // Limpiamos espacios y posibles residuos por seguridad
  const cleanUrlStr = urlStr.trim().replace(/[:\s]+$/, '');

  try {
    const fullUrl = cleanUrlStr.startsWith('http') ? cleanUrlStr : `https://wol.jw.org${cleanUrlStr}`;
    
    // Añadimos cabeceras de navegador para evitar que el servidor bloquee la descarga (0 bytes)
    const response = await axios.get(fullUrl, { 
      responseType: 'arraybuffer',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'image/webp,image/jpeg,image/png,image/*,*/*;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
        'Referer': 'https://wol.jw.org/'
      }
    });

    // Validamos que el búfer no esté vacío antes de pasarlo a sharp
    if (!response.data || response.data.length === 0) {
      throw new Error("El servidor devolvió un archivo vacío (0 bytes).");
    }

    const buffer = await sharp(response.data)
      .resize({ width: 300, withoutEnlargement: true })
      .webp({ quality: 40 })
      .toBuffer();
      
    return `data:image/webp;base64,${buffer.toString('base64')}`;
  } catch (error) {
    console.error(`Error procesando imagen ${cleanUrlStr}:`, error.message);
    return null; // Si falla, devuelve null para que el proceso no se detenga
  }
}

/**
 * Recorre recursivamente un objeto o arreglo y procesa los bloques de imagen.
 */
async function processMediaInBlocks(blocks) {
    if (!blocks || !Array.isArray(blocks)) return;
    
    for (let block of blocks) {
        if (block.type === 'image' && block.url) {
            block.base64 = await processImageToBase64(block.url);
        }
    }
}

/**
 * Procesa las imágenes anidadas en los items de Vida y Ministerio
 */
async function processMeetingItemsMedia(items) {
    if (!items || !Array.isArray(items)) return;
    for (let item of items) {
        if (item.images && Array.isArray(item.images)) {
            await processMediaInBlocks(item.images);
        }
    }
}

module.exports = { processMediaInBlocks, processMeetingItemsMedia };