# Video: datos y privacidad (Remotion)

Explainer de ~48 s sobre cómo la app protege los datos: cifrado AES-256, bloqueo automático, sin internet, protocolo de violencia sexual, respaldo cifrado y hoja impresa como documento oficial.

```bash
npm install
npm run studio     # vista previa y edición
npm run render     # genera out/privacidad-16x9.mp4 y out/privacidad-9x16.mp4
```

Todo el contenido está en `src/Privacidad.tsx` (textos, tiempos de cada escena en `ESCENAS`, colores de la app en `C`).

## Música
`public/musica.mp3` es una pista ambiental original generada por código (`python3 scripts/generar_musica.py salida.wav`, requiere numpy), así que no tiene restricciones de licencia. El volumen y los fundidos se ajustan en el `<Audio>` de `src/Privacidad.tsx`.
