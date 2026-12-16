# Valoración de enfermería · Guía de la prueba piloto

## Qué cambió respecto al prototipo
- **Datos cifrados** (AES-256) en el dispositivo, con contraseña de la unidad y **bloqueo automático** a los 5 minutos sin uso o al volver a la app tras 2 minutos.
- **Identificación de quien valora**: nombre, cédula y turno; aparecen en la hoja impresa y en el historial.
- **Censo del turno**: pacientes por cama con alertas, pendientes y si ya se valoraron en el turno.
- **Historial por paciente**: cada valoración se agrega con fecha, turno y autor; nunca se sobrescribe la anterior. La siguiente valoración muestra los pendientes que dejó el turno anterior y conserva los diagnósticos elegidos.
- **Borrador automático**: si se bloquea o sale a mitad de una valoración, queda como «valoración sin terminar».
- **Nuevos datos**: TA (con hipotensión por edad según PALS) y glucosa capilar (con alerta de glucosa baja o alta).
- **Encuesta de 30 segundos** después de cada valoración y botón para **reportar sugerencias incorrectas**.
- **Indicadores en CSV sin datos de pacientes**, para que la coordinación los analice en Excel.
- **Respaldo cifrado**, restauración y cambio de contraseña.
- Los casos de ejemplo quedan como **casos de práctica** para capacitar; no se guardan.
- Lo marcado en el protocolo de **violencia sexual** se imprime, pero nunca se guarda en el dispositivo.
- No se conecta a internet (ni siquiera para las tipografías), salvo el **asistente de IA opcional**, que viene apagado (ver más abajo).

## Cómo instalarla en los dispositivos
**Opción recomendada: publicarla en una dirección https** (intranet del hospital, GitHub Pages, Netlify u otro servicio). Sube los 4 archivos (`index.html`, `manifest.webmanifest`, `sw.js` e `icon.svg`) a la misma carpeta. En cada tableta o teléfono, abre la dirección y elige «Agregar a la pantalla de inicio» o «Instalar app». Después funciona sin internet.

**Opción sin servidor:** copia `index.html` al dispositivo y ábrelo con Chrome o Edge (en computadoras y Android). En iPhone y iPad hace falta la opción https.

Importante: los datos se quedan en el navegador y la dirección donde se abrió. Si cambian de navegador, de dirección o borran los datos de navegación, usen antes «Descargar respaldo cifrado».

## Antes de empezar
1. **Autorización**: presenta el proyecto a la jefatura de enfermería y, si se van a publicar los resultados, al comité de ética en investigación de la unidad.
2. **Aviso de privacidad**: confirma con el área jurídica o de transparencia que el uso cumple la ley de protección de datos personales que aplique a la institución. Con el asistente de IA apagado, la app no envía datos a ningún lado, pero los guarda en el dispositivo. Si piensan activar el asistente, inclúyanlo en esta revisión.
3. **Expediente oficial**: la hoja impresa y firmada, o el registro institucional, sigue siendo el documento válido (NOM-004-SSA3-2012).
4. **Dispositivos**: de preferencia, tabletas de la unidad con bloqueo de pantalla. Evitar teléfonos personales compartidos.
5. **Capacitación** (30 a 45 min): los tres casos de práctica, guardar una valoración, entrega de turno, imprimir, bloquear y reportar un problema.
6. **Contraseña**: mínimo 8 caracteres, solo para el personal del piloto; cámbiala si alguien deja el servicio.

## Durante el piloto (sugerido: 2 a 4 semanas)
- Cada semana, la coordinación descarga **indicadores** y **comentarios** (CSV) y un **respaldo**.
- Revisar de inmediato cualquier reporte de «sugerencia incorrecta o peligrosa».
- Dar de alta del censo a los pacientes egresados (borra sus datos clínicos y conserva los indicadores anónimos).

## Asistente de IA opcional (FreeLLMAPI)
**Viene apagado.** Mientras siga así, la app no se conecta a ningún servidor.

**Qué hace.** Si la coordinación lo activa, cada valoración muestra el botón «Pedir segunda opinión a la IA». La app arma un texto con los datos clínicos, muestra exactamente qué va a salir y solo lo envía si la enfermera pulsa «Enviar». La respuesta aparece marcada como «no validada».
- **Se envía:** área (neonato, pediatría o adulto), edad (90 años o más se agrupa), signos vitales, signos y síntomas marcados, escalas, alertas, diagnósticos y cuidados que sugirió la app, diagnósticos elegidos y, si aplica, el protocolo de quemado con el cálculo de líquidos. Son solo números y opciones de las listas de la app.
- **Nunca se envía:** cama, expediente, iniciales, nombres de pacientes o del personal, cédula, unidad, fecha, pendientes (texto libre) ni nada del protocolo de violencia sexual.
- **En la hoja** solo se anota que se consultó la IA; su texto no se imprime. La respuesta queda en el historial del paciente (cifrada) para revisar reportes.

**Riesgos que deben autorizar jefatura y jurídico.** FreeLLMAPI es un programa de código abierto que reparte las peticiones entre las versiones gratuitas de varios servicios de IA (Google, Groq y otros). Esos servicios **reciben los datos y pueden guardarlos o usarlos para entrenar sus modelos**, y sus límites gratuitos cambian sin aviso. Aunque no se envíen identificadores, es información de salud. Revisen los términos de cada proveedor que activen en FreeLLMAPI y, si es posible, usen solo los que no entrenan con los datos.

### Instalar FreeLLMAPI para la unidad (área de sistemas)
Para una máquina en la nube con Ubuntu hay un script y una guía paso a paso en `servidor-ia/` (`instalar.sh` y `LEEME.md`). Resumen:
1. En un equipo de la unidad que esté siempre encendido, instala FreeLLMAPI con Docker siguiendo su guía: https://github.com/tashfeenahmed/freellmapi
2. En su archivo `.env` agrega el origen desde el que se abre la app, para que el servidor la acepte:
   ```
   DASHBOARD_ORIGINS=https://ggg12i.github.io
   ```
   El valor exacto lo muestra la app en **Piloto y datos → Configurar el asistente de IA**. Es solo el inicio de la dirección, sin carpetas. Si publicaron la app en otra dirección (por ejemplo, la intranet), usa esa. Después reinicia con `docker compose up -d`.
3. Publica FreeLLMAPI con **https**: como la app se abre con https, el navegador no deja conectarse a un servidor http. Deja FreeLLMAPI escuchando solo en el propio equipo (así viene) y pon delante un proxy inverso con un certificado válido para las tabletas. Ejemplo con Caddy:
   ```
   ia.mihospital.mx {
       reverse_proxy 127.0.0.1:3001
   }
   ```
4. En el panel de FreeLLMAPI agrega las claves de los proveedores autorizados y copia la **clave unificada** (empieza con `freellmapi-`).

### Activarlo en cada dispositivo (coordinación)
1. **Piloto y datos → Asistente de IA (opcional) → Configurar el asistente de IA.**
2. Escribe la dirección del servidor (por ejemplo `https://ia.mihospital.mx`), la clave unificada y el modelo (`auto` deja que FreeLLMAPI elija).
3. Pulsa **Probar conexión**: la prueba no envía datos de pacientes. Si el navegador pregunta si la app puede acceder a dispositivos de la red local, elige «Permitir».
4. Marca **Activar el asistente** (implica confirmar que hay autorización) y pulsa **Guardar**. La app registra el código de quien lo activó.

La configuración es por dispositivo. La clave queda cifrada con la contraseña de la unidad y viaja dentro del respaldo cifrado. Para apagarlo, desmarca la casilla y guarda.

Durante el piloto, revisen la columna `utilidad_ia` y los reportes de «Sugerencia de la IA incorrecta o peligrosa». Si una respuesta fue peligrosa, apaguen el asistente hasta revisarla.

## Indicadores que salen en el CSV
Valoraciones por turno y área, tiempo de captura, diagnósticos sugeridos y elegidos (y cuántos sugeridos se aceptaron), número de cuidados, escalas usadas, alertas, utilidad percibida (1 a 5), tiempo comparado con el método habitual y reportes de sugerencias incorrectas. Si se usa el asistente de IA, también si se consultó en cada valoración (`ia_consultada`) y su utilidad percibida (`utilidad_ia`, de 1 a 5); el texto de la IA no sale en el CSV. Cada enfermera aparece con un código (E01, E02…); la relación código-nombre se ve en «Piloto y datos».

## Límites conocidos
- Cada dispositivo tiene sus propios datos: no se sincroniza entre tabletas.
- Las reglas clínicas no han sido validadas formalmente; el piloto sirve para eso.
- Los umbrales de glucosa (47 mg/dL en neonatos; 70 y 180 mg/dL en niños y adultos) deben ajustarse al protocolo de la unidad.
- Las respuestas del asistente de IA no están validadas, pueden cambiar de una consulta a otra (FreeLLMAPI elige el modelo) y dependen de servicios gratuitos que pueden fallar o desaparecer. Sin internet o sin el servidor, el resto de la app funciona igual.
