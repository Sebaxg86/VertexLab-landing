# VertexLab Landing (`vertexlab.racing`)

Sitio web oficial de **VertexLab** (HTML + CSS + JS estático puro) diseñado para desplegarse en **Cloudflare Pages** con URLs limpias (`/`, `/privacy`, `/terms`).

## Estructura

- `index.html`: Landing oficial con showcase dual real de VertexLab (`assets/showcase-gr86.json` + clips sincronizados `assets/media/gr86-v5.mp4` y `gr86-v6.mp4`), secciones de producto, descarga Windows y apoyo con Buy Me a Coffee.
- `privacy.html`: Política de Privacidad pública lista para verificación de Google OAuth (`drive.file` + cláusula oficial *Limited Use*).
- `terms.html`: Términos de Servicio.
- `config.js`: Configuración central de URLs, correo de soporte, versión del instalador y medios opcionales.
- `styles.css` / `app.js`: Estilos motorsport y lógica interactiva sin dependencias externas.
- `_headers`: Cabeceras de seguridad y caché para Cloudflare Pages.
- `assets/media/`: Carpeta lista para agregar un clip nativo MP4/WebM en loop (`showcase.mp4`) o capturas reales.

## Vista previa local

```powershell
python -m http.server 8780
```

Abre `http://localhost:8780/`.

## Personalización rápida (`config.js`)

1. **Buy Me a Coffee:** pega tu URL en `buyMeACoffeeUrl`.
2. **Video nativo en la pestaña Análisis:** guarda un clip corto MP4 (H.264, 5–15 MB) en `assets/media/showcase.mp4` y pon `showcaseVideoUrl: 'assets/media/showcase.mp4'`.
3. **Correo de soporte:** configura `support@vertexlab.racing` en Cloudflare Email Routing apuntando a tu correo personal.

## Despliegue en Cloudflare Pages

1. Conecta el repositorio `Sebaxg86/VertexLab-landing` en **Cloudflare Dashboard → Workers & Pages → Create → Pages**.
2. Framework preset: **None**, Build command: *(vacío)*, Output directory: `/`.
3. Conecta el dominio personalizado `vertexlab.racing` (y apunta `app.vertexlab.racing` por `CNAME` al visor web).
