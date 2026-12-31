# Esquema de YouTube (extensión para Chrome y Edge)

Transcribe el vídeo de YouTube que tienes abierto y lo convierte en un esquema ordenado.

## Instalar

1. Descomprime la carpeta y déjala en un sitio fijo.
2. Abre `chrome://extensions` y activa **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y elige esta carpeta.
4. Abre un vídeo de YouTube y pulsa el icono de la extensión.

## Cómo funciona

- Lee los subtítulos del vídeo. No necesita clave.
- Si no hay subtítulos, Gemini escucha el audio (solo vídeos públicos). Necesita clave.
- El esquema lo hace Gemini. Necesita clave: https://aistudio.google.com/apikey
- Sin clave, **Copiar para Claude** copia el texto con las instrucciones para pegarlo en Claude.

La clave y los vídeos guardados se quedan en tu navegador.
