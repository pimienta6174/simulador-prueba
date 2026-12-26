# Servicio del aula simulada (versión definitiva de prueba)

Une la voz del formador a texto (Google Speech-to-Text, chirp_3), las respuestas de los participantes (Claude Haiku 5.5) y la voz de cada participante (Google Chirp 3 HD y Gemini TTS, según `voces.json`). La página del aula no guarda ninguna clave.

## Instalar (Andrés, en Cloud Shell)

Antes: prueba gratis de Google Cloud activa (la tarjeta la pone usted) y la clave de Anthropic creada en platform.claude.com.

1. Abra console.cloud.google.com y presione el ícono «>_» (Activar Cloud Shell), arriba a la derecha. Abajo se abre una consola.
2. Pegue esta orden y presione Enter:

   ```
   git clone -q --depth 1 -b claude/project-thread-4u9bt2 https://github.com/pimienta6174/simulador-prueba ~/aula 2>/dev/null || git -C ~/aula pull -q; bash ~/aula/servidor/instalar.sh
   ```

3. Si Google pregunta «Authorize Cloud Shell», presione Autorizar.
4. Cuando la consola diga «Pegue aquí la clave de Anthropic», pegue la clave y presione Enter. No se ve mientras la pega: es normal. Queda guardada en Secret Manager de su cuenta y nadie más la ve.
5. Espere unos 5 minutos. Al final aparece en verde el enlace del aula. Ábralo en Chrome.

La orden se puede repetir sin daño: si la clave ya está guardada, no la vuelve a pedir.

## Candado y topes

- Solo responde a la página del aula (pimienta6174.github.io) y a quien tenga el código que trae el enlace.
- Un solo servidor a la vez, que se apaga solo cuando nadie lo usa.
- Modo gratis (el predeterminado): el dictado lo hace Chrome, las diez voces son Chirp 3 HD y el aula se detiene a los 60.000 caracteres de voz en total (el mes trae 1.000.000 gratis). Speech-to-Text y Gemini ni se encienden. El modo completo se instala con `MODO=completo` y solo con aprobación de Andrés.
- Topes diarios: 300 respuestas de participantes, 20.000 caracteres de voz y 90 minutos de voz a texto (variables `TOPE_IA_DIA`, `TOPE_VOZ_CHARS_DIA`, `TOPE_OIDO_MIN_DIA`).
- Tope total de Google en modo completo: el aula se detiene cuando lo cobrado por voz a texto y voces llega a $20.000 (estimado a precio de lista, sin descontar lo gratis; se guarda en Cloud Storage y sobrevive a reinicios). Además, aviso de presupuesto de Google por correo al 50, 90 y 100 %.
- Anthropic es prepago: nunca gasta más de lo cargado.
- El instalador nunca usa el proyecto abierto en la consola (p. ej. Finix): crea o escoge «tvetlabs-aula», muestra la cuenta de cobro y pide confirmación; si hay varias cuentas de cobro, se detiene.

Para apagarlo: `gcloud run services delete aula --region us-central1`.

## Para desarrollo

- `npm run ensayo` arranca sin servicios pagos (respuestas de ensayo). `npm run prueba` prueba las rutas.
- Con `SERVIR_AULA=../prototipo ORIGENES=http://localhost:8080 npm run ensayo` sirve también el aula en http://localhost:8080/?servidor=http://localhost:8080
- El aula usa el servicio con `?servidor=URL&codigo=...` (queda guardado en el navegador; `?servidor=no` lo quita). Si el servicio no responde, vuelve al camino de siempre.
