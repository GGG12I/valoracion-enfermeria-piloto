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
- No se conecta a internet (ni siquiera para las tipografías).

## Cómo instalarla en los dispositivos
**Opción recomendada: publicarla en una dirección https** (intranet del hospital, GitHub Pages, Netlify u otro servicio). Sube los 4 archivos (`index.html`, `manifest.webmanifest`, `sw.js` e `icon.svg`) a la misma carpeta. En cada tableta o teléfono, abre la dirección y elige «Agregar a la pantalla de inicio» o «Instalar app». Después funciona sin internet.

**Opción sin servidor:** copia `index.html` al dispositivo y ábrelo con Chrome o Edge (en computadoras y Android). En iPhone y iPad hace falta la opción https.

Importante: los datos se quedan en el navegador y la dirección donde se abrió. Si cambian de navegador, de dirección o borran los datos de navegación, usen antes «Descargar respaldo cifrado».

## Antes de empezar
1. **Autorización**: presenta el proyecto a la jefatura de enfermería y, si se van a publicar los resultados, al comité de ética en investigación de la unidad.
2. **Aviso de privacidad**: confirma con el área jurídica o de transparencia que el uso cumple la ley de protección de datos personales que aplique a la institución. La app no envía datos a ningún lado, pero los guarda en el dispositivo.
3. **Expediente oficial**: la hoja impresa y firmada, o el registro institucional, sigue siendo el documento válido (NOM-004-SSA3-2012).
4. **Dispositivos**: de preferencia, tabletas de la unidad con bloqueo de pantalla. Evitar teléfonos personales compartidos.
5. **Capacitación** (30 a 45 min): los tres casos de práctica, guardar una valoración, entrega de turno, imprimir, bloquear y reportar un problema.
6. **Contraseña**: mínimo 8 caracteres, solo para el personal del piloto; cámbiala si alguien deja el servicio.

## Durante el piloto (sugerido: 2 a 4 semanas)
- Cada semana, la coordinación descarga **indicadores** y **comentarios** (CSV) y un **respaldo**.
- Revisar de inmediato cualquier reporte de «sugerencia incorrecta o peligrosa».
- Dar de alta del censo a los pacientes egresados (borra sus datos clínicos y conserva los indicadores anónimos).

## Indicadores que salen en el CSV
Valoraciones por turno y área, tiempo de captura, diagnósticos sugeridos y elegidos (y cuántos sugeridos se aceptaron), número de cuidados, escalas usadas, alertas, utilidad percibida (1 a 5), tiempo comparado con el método habitual y reportes de sugerencias incorrectas. Cada enfermera aparece con un código (E01, E02…); la relación código-nombre se ve en «Piloto y datos».

## Límites conocidos
- Cada dispositivo tiene sus propios datos: no se sincroniza entre tabletas.
- Las reglas clínicas no han sido validadas formalmente; el piloto sirve para eso.
- Los umbrales de glucosa (47 mg/dL en neonatos; 70 y 180 mg/dL en niños y adultos) deben ajustarse al protocolo de la unidad.
