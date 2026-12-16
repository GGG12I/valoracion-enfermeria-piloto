# Servidor de IA para la app (FreeLLMAPI en una máquina en la nube)

Esta guía instala FreeLLMAPI en una máquina virtual con **Ubuntu 22.04 o 24.04**, con https. Hay dos formas:

- **Con dirección pública (recomendada).** Por ejemplo `ia.tuhospital.mx`. El certificado https es gratuito y automático, y no hay que instalar nada en las tabletas. Solo se puede usar desde la IP pública del hospital.
- **Solo en red interna.** Requiere VPN o enlace privado, DNS interno y certificado de sistemas (o instalar un certificado raíz en cada tableta).

Antes de empezar, el asistente debe estar autorizado por la jefatura de enfermería y por el área jurídica o de transparencia (ver `LEEME-guia-del-piloto.md`).

## Cómo queda armado
```
Tableta (red del hospital) ──https──► Caddy :443 ──► FreeLLMAPI 127.0.0.1:3001 ──► servicios de IA gratuitos
```
- **Caddy** pone el https y solo deja pasar la ruta que usa la app (`/v1/chat/completions`). Con dirección pública, además, solo la deja pasar desde las IPs permitidas. Todo lo demás, incluido el panel de FreeLLMAPI, responde «No disponible».
- **FreeLLMAPI** solo escucha dentro de la máquina. Su panel se abre con un túnel SSH.
- Solo acepta peticiones del navegador desde la dirección de la app (`DASHBOARD_ORIGINS`) y solo responde al nombre del servidor (`ALLOWED_HOSTS`).

## Opción A: dirección pública

### Lo que hay que pedir a sistemas
1. **Subdominio** del dominio del hospital, por ejemplo `ia.tuhospital.mx`, con un registro **A** que apunte a la IP pública de la máquina virtual.
2. **IP pública de salida** del hospital: la dirección con la que la red del hospital sale a internet. Si hay varias, todas. Las tabletas solo podrán usar la IA conectadas a esa red, no con datos móviles.

### La máquina virtual
- Ubuntu 22.04 o 24.04, 2 GB de RAM y 20 GB de disco, con IP pública fija.
- **Firewall de la nube:**
  - **80** abierto a todo internet. Let's Encrypt lo necesita para dar y renovar el certificado; Caddy solo lo usa para eso y para redirigir a https.
  - **443** solo para la IP pública del hospital.
  - **22** (SSH) solo para quien administra.
  - **3001** nunca.

### Instalar
Cuando el subdominio ya apunte a la máquina, copia `instalar.sh` y ejecuta:
```bash
sudo HTTPS=publico NOMBRE=ia.tuhospital.mx IPS_PERMITIDAS="IP.PUBLICA.DEL.HOSPITAL" bash instalar.sh
```
Si hay varias IPs o rangos, sepáralos con espacios dentro de las comillas. Si la app no se abre desde `https://ggg12i.github.io`, agrega `ORIGEN_APP=https://tu-direccion`; el valor exacto lo muestra la app en **Piloto y datos → Configurar el asistente de IA**.

Para comprobarlo, abre `https://ia.tuhospital.mx` desde la red del hospital: debe decir «No disponible» y el candado del navegador debe aparecer sin advertencias.

### Atajo en Google Cloud
`google-cloud.sh` hace todo lo anterior desde **Cloud Shell**: la terminal que se abre en el navegador con el icono «>_» de console.cloud.google.com, con el proyecto ya elegido.

Crea una red propia con su firewall (80 abierto, 443 solo para el hospital, SSH solo por IAP de Google), una IP fija y una máquina `e2-small` con Ubuntu 24.04 en Querétaro (`northamerica-south1`). La máquina instala FreeLLMAPI sola al arrancar. Antes, revisa el costo en la calculadora de Google Cloud.

1. En Cloud Shell, descarga el script y ejecútalo:
   ```bash
   curl -fsSLO https://raw.githubusercontent.com/GGG12I/valoracion-enfermeria-piloto/main/servidor-ia/google-cloud.sh
   NOMBRE=ia.tuhospital.mx IPS_PERMITIDAS="IP.PUBLICA.DEL.HOSPITAL" bash google-cloud.sh
   ```
2. La primera vez reserva la IP fija y te la muestra. Pide a sistemas el registro **A** `ia.tuhospital.mx → esa IP`.
3. Cuando el subdominio ya apunte a la IP, ejecuta otra vez el mismo comando: ahora crea la máquina. La instalación tarda unos 5 a 10 minutos; el script te dice cómo ver el avance y cómo abrir el panel.

Si cambia la IP del hospital, vuelve a ejecutarlo con la nueva: se actualiza el firewall. También hay que volver a ejecutar `instalar.sh` en la máquina con la nueva `IPS_PERMITIDAS`.

## Opción B: solo red interna

### Lo que hay que pedir a sistemas
1. **Máquina virtual** con Ubuntu 22.04 o 24.04, 2 GB de RAM y 20 GB de disco. Debe tener salida a internet, porque FreeLLMAPI llama a los servicios de IA.
2. **Conexión desde la red del hospital** (VPN o enlace privado) hasta la IP privada de la máquina.
3. **Nombre interno** que apunte a esa IP, por ejemplo `ia.hospital.interno`. Si no hay DNS interno, se puede usar la IP privada.
4. **Certificado https** para ese nombre:
   - **Lo mejor:** que sistemas lo emita con la autoridad que las tabletas ya reconocen. Te entregan dos archivos PEM: certificado y llave.
   - **Si no es posible:** el script crea su propia autoridad. Entonces hay que instalar su certificado raíz en cada tableta (ver más abajo).
5. **Firewall de la nube:** abrir el **443** solo para los rangos de la red o VPN del hospital, y el **22** (SSH) solo para quien administra. **Nunca** abrir el 3001.

### Instalar
Copia `instalar.sh` a la máquina y ejecuta **una** de estas opciones:
```bash
# Con el certificado de sistemas (recomendado)
sudo NOMBRE=ia.hospital.interno CERT=/ruta/cert.pem LLAVE=/ruta/llave.pem bash instalar.sh

# Sin certificado de sistemas (Caddy crea su propia autoridad)
sudo NOMBRE=ia.hospital.interno bash instalar.sh
```
Si la app no se abre desde `https://ggg12i.github.io`, agrega `ORIGEN_APP=https://tu-direccion`.

En los dos casos, el script instala Docker, Caddy y FreeLLMAPI en `/opt/freellmapi`. Se puede volver a ejecutar sin perder datos.

## Después de instalar: configurar FreeLLMAPI (desde tu computadora)
1. Abre un túnel SSH:
   ```bash
   ssh -L 3001:127.0.0.1:3001 usuario@ia.tuhospital.mx
   ```
2. Con el túnel abierto, entra en tu navegador a **http://localhost:3001** y crea la cuenta del panel. Por el túnel no pide código.
3. En la página **Keys**, agrega las claves de los proveedores autorizados. Cada proveedor da su clave gratis en su sitio. De preferencia usa solo proveedores cuyos términos no usan los datos para entrenar.
4. Copia la **clave unificada**: está en el encabezado de la página Keys y empieza con `freellmapi-`.

## Activarlo en la app (en cada tableta)
**Piloto y datos → Asistente de IA → Configurar el asistente de IA.**
- **Dirección:** `https://ia.tuhospital.mx` (o el nombre interno)
- **Clave:** la unificada
- **Modelo:** `auto`

Pulsa **Probar conexión**. Si el navegador pregunta si la app puede acceder a la red local, elige «Permitir». Después marca **Activar** y pulsa **Guardar**.

## Solo en la opción B, si usaste la autoridad propia de Caddy
El script deja el certificado raíz en `/root/certificado-raiz-ia.crt`. Cópialo a cada tableta e instálalo como certificado de autoridad (CA):
- **Android:** Ajustes → Seguridad → Cifrado y credenciales → Instalar un certificado → Certificado de CA.
- **iPad:** abre el archivo para instalarlo como perfil. Luego actívalo en Ajustes → General → Información → Ajustes de confianza de certificados.

## Mantenimiento
- **Actualizar:** `cd /opt/freellmapi && sudo docker compose pull && sudo docker compose up -d`
- **Ver registros:** `cd /opt/freellmapi && sudo docker compose logs -f`
- **Respaldar:** guarda el archivo `/opt/freellmapi/.env`, que tiene la llave de cifrado. Sin él no se pueden leer las claves guardadas.
- **Cambiar la clave unificada** (por ejemplo, si se pierde una tableta): genera una nueva en el panel y actualízala en cada tableta.

## Si algo falla
| Mensaje en la app | Qué revisar |
|---|---|
| «No se pudo conectar…» | Que la tableta esté en la red del hospital (no en datos móviles), que su IP de salida esté en `IPS_PERMITIDAS` (para cambiarla, vuelve a ejecutar el script), VPN, firewall del 443, que el nombre resuelva a la IP, el certificado en la tableta y que `DASHBOARD_ORIGINS` en `/opt/freellmapi/.env` sea igual al origen que muestra la app. Después de cambiarlo: `sudo docker compose up -d` |
| «rechazó la clave unificada» | Copia otra vez la clave del panel. |
| «ningún modelo disponible» | Faltan claves de proveedores en el panel o están vencidas. |
| «límites gratuitos» | Se agotaron las cuotas del día; agrega más proveedores o espera. |
