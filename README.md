# JW Watch Scraper Backend

Backend *serverless* desarrollado en **Node.js** que extrae automáticamente contenido diario y semanal de `wol.jw.org`, optimiza las imágenes a formato **WebP (Base64)** para pantallas de smartwatch con soporte de zoom y despliega los datos como una **API estática en JSON** mediante **GitHub Pages** y **GitHub Actions**.

Este proyecto alimenta al ecosistema **JW Watch** (app móvil *companion* y aplicación para smartwatch Wear OS).

---

## Características principales

* **Extracción automatizada por lotes (Batch):**
  * **Textos diarios:** ventana móvil de 17 días (2 días atrás hasta 14 días a futuro) y detección automática de la fecha de la Conmemoración.
  * **Reuniones semanales:** 6 semanas en total (1 semana pasada, la actual y 4 a futuro), cubriendo *Estudio de La Atalaya* y *Vida y Ministerio Cristianos*.
  * **Canciones:** extracción automática de letras del cancionero (`sjj`) asociadas a cada reunión.
  * **Banco de preguntas privado:** integración con un repositorio privado (`jwwatch-database`) para exportar `question_bank.csv` a JSON durante el despliegue.
* **Procesamiento de imágenes para Wear OS:** descarga directa desde la sesión de Puppeteer (evitando bloqueos del servidor) y conversión con **Sharp** a **WebP** (`800px` de ancho, calidad `75`) embebido en Base64 para mantener nitidez al hacer zoom sin sacrificar velocidad de carga.
* **Despliegue continuo sin servidor:** workflow en GitHub Actions dividido en dos jobs (`scrape` y `deploy`) que corre todos los días a las **03:00 UTC** y permite ejecución manual (`workflow_dispatch`).

---

## Tecnologías utilizadas

* **Runtime:** Node.js 24
* **Scraping:** Puppeteer, `puppeteer-extra`, `puppeteer-extra-plugin-stealth`
* **Procesamiento de imágenes:** Sharp
* **Parseo de datos:** `csv-parser`
* **CI/CD y Hosting:** GitHub Actions + GitHub Pages

---

## Estructura del proyecto

```text
.
├── .github/
│   └── workflows/
│       └── scraper.yml            # Pipeline diario (scrape + deploy a GitHub Pages)
├── src/
│   ├── config/
│   │   └── puppeteer.config.js    # Configuración del navegador headless + Stealth
│   ├── scrapers/
│   │   ├── dailyTextScraper.js    # Extractor de textos diarios
│   │   ├── meetingsScraper.js     # Extractor de La Atalaya y Vida y Ministerio
│   │   └── songsScraper.js        # Extractor de letras de canciones
│   ├── services/
│   │   └── bankExporter.js        # Conversor de CSV privado a question_bank.json
│   ├── utils/
│   │   ├── fileSystem.js          # Escritura de archivos en ./output
│   │   └── mediaProcessor.js      # Descarga vía Puppeteer y optimización con Sharp
│   └── index.js                   # Orquestador principal del lote
└── package.json
```

---

## Endpoints JSON generados

Todos los archivos se generan en la carpeta `output/` y se publican en la raíz de GitHub Pages:

| Archivo | Descripción |
| :--- | :--- |
| `daily_text_YYYYMMDD.json` | Texto diario para cada fecha (encabezado, texto bíblico, comentario y notas adicionales). |
| `watchtower_YYYYMMDD.json` | Artículo de *La Atalaya* de la semana (título, tema, bloques de contenido con preguntas, subtítulos, imágenes en WebP Base64, repaso y canciones). |
| `midweek_YYYYMMDD.json` | Reunión *Vida y Ministerio* de la semana (lectura bíblica, secciones de Tesoros, Maestros y Vida Cristiana, videos, imágenes en Base64 y canciones). |
| `system_metadata.json` | Metadatos del sistema (como `memorialDateId` cuando se detecta en los textos diarios). |
| `question_bank.json` | Banco de preguntas exportado desde `private_data/question_bank.csv`. |

---

## Ejecución en local

### Requisitos previos
* **Node.js 20+** (se recomienda **Node.js 24** para coincidir con el entorno de GitHub Actions).
* **Git** instalado.

### Pasos

1. Clona el repositorio e instala las dependencias:
   ```bash
   git clone https://github.com/ferrarigoro/jwwatch-scraper.git
   cd jwwatch-scraper
   npm install
   ```

2. Ejecuta el scraper:
   ```bash
   npm start
   ```

3. Los archivos JSON generados quedarán disponibles en la carpeta `./output`.

> **Nota sobre la ejecución local:** Es normal ver el aviso `⚠️ No se encontró el archivo CSV en private_data. Saltando exportación del banco.` al correr el proyecto en tu computadora. Ese archivo se descarga automáticamente solo en GitHub Actions desde el repositorio privado `jwwatch-database`.

---

## Configuración en GitHub

Para que el despliegue automático funcione correctamente en tu repositorio:

1. **GitHub Pages:** Ve a **Settings → Pages** y en *Build and deployment → Source* selecciona **GitHub Actions**.
2. **Secreto del repositorio privado:** Ve a **Settings → Secrets and variables → Actions** y crea un secreto llamado `DATA_REPO_TOKEN` con un *Personal Access Token (PAT)* que tenga permiso de lectura sobre el repositorio privado `jwwatch-database`.
3. **Ejecución manual:** Puedes forzar una actualización en cualquier momento desde la pestaña **Actions → JW Scraper & Deploy to Pages → Run workflow**.

---

## Licencia

ISC