# Servidor de IA para la app (FreeLLMAPI en una máquina en la nube)

Esta guía instala FreeLLMAPI en una máquina virtual con **Ubuntu 22.04 o 24.04**, con https y accesible **solo desde la red interna del hospital**. Antes de empezar, el asistente debe estar autorizado por la jefatura de enfermería y por el área jurídica o de transparencia (ver `LEEME-guia-del-piloto.md`).

## Cómo queda armado
```
Tableta (app) ──https──► Caddy :443 ──► FreeLLMAPI 127.0.0.1:3001 ──► servicios de IA gratuitos
```
- **Caddy** pone el https y solo deja pasar la ruta que usa la app (`/v1/chat/completions`). Todo lo demás, incluido el panel de FreeLLMAPI, responde «No disponible».
- **FreeLLMAPI** solo escucha dentro de la máquina. Su panel se abre con un túnel SSH.
- Solo acepta peticiones del navegador desde la dirección de la app (`DASHBOARD_ORIGINS`) y solo responde al nombre del servidor (`ALLOWED_HOSTS`).

## Lo que hay que pedir a sistemas
1. **Máquina virtual** con Ubuntu 22.04 o 24.04, 2 GB de RAM y 20 GB de disco. Debe tener salida a internet, porque FreeLLMAPI llama a los servicios de IA.
2. **Conexión desde la red del hospital** (VPN o enlace privado) hasta la IP privada de la máquina.
3. **Nombre interno** que apunte a esa IP, por ejemplo `ia.hospital.interno`. Si no hay DNS interno, se puede usar la IP privada.
4. **Certificado https** para ese nombre:
   - **Lo mejor:** que sistemas lo emita con la autoridad que las tabletas ya reconocen. Te entregan dos archivos PEM: certificado y llave.
   - **Si no es posible:** el script crea su propia autoridad. Entonces hay que instalar su certificado raíz en cada tableta (paso 4).
5. **Firewall de la nube:** abrir el **443** solo para los rangos de la red o VPN del hospital, y el **22** (SSH) solo para quien administra. **Nunca** abrir el 3001.

## 1. Instalar
Copia `instalar.sh` a la máquina y ejecuta **una** de estas opciones:
```bash
# Con el certificado de sistemas (recomendado)
sudo NOMBRE=ia.hospital.interno CERT=/ruta/cert.pem LLAVE=/ruta/llave.pem bash instalar.sh

# Sin certificado de sistemas (Caddy crea su propia autoridad)
sudo NOMBRE=ia.hospital.interno bash instalar.sh
```
Si la app no se abre desde `https://ggg12i.github.io`, agrega `ORIGEN_APP=https://tu-direccion`. El valor exacto lo muestra la app en **Piloto y datos → Configurar el asistente de IA**.

El script instala Docker, Caddy y FreeLLMAPI en `/opt/freellmapi`. Se puede volver a ejecutar sin perder datos.

## 2. Configurar FreeLLMAPI (desde tu computadora)
1. Abre un túnel SSH:
   ```bash
   ssh -L 3001:127.0.0.1:3001 usuario@ia.hospital.interno
   ```
2. Con el túnel abierto, entra en tu navegador a **http://localhost:3001** y crea la cuenta del panel. Por el túnel no pide código.
3. En la página **Keys**, agrega las claves de los proveedores autorizados. Cada proveedor da su clave gratis en su sitio. De preferencia usa solo proveedores cuyos términos no usan los datos para entrenar.
4. Copia la **clave unificada**: está en el encabezado de la página Keys y empieza con `freellmapi-`.

## 3. Activarlo en la app (en cada tableta)
**Piloto y datos → Asistente de IA → Configurar el asistente de IA.**
- **Dirección:** `https://ia.hospital.interno`
- **Clave:** la unificada
- **Modelo:** `auto`

Pulsa **Probar conexión**. Si el navegador pregunta si la app puede acceder a la red local, elige «Permitir». Después marca **Activar** y pulsa **Guardar**.

## 4. Solo si usaste la autoridad propia de Caddy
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
| «No se pudo conectar…» | VPN o red del hospital, firewall del 443, que el nombre resuelva a la IP, el certificado en la tableta y que `DASHBOARD_ORIGINS` en `/opt/freellmapi/.env` sea igual al origen que muestra la app. Después de cambiarlo: `sudo docker compose up -d` |
| «rechazó la clave unificada» | Copia otra vez la clave del panel. |
| «ningún modelo disponible» | Faltan claves de proveedores en el panel o están vencidas. |
| «límites gratuitos» | Se agotaron las cuotas del día; agrega más proveedores o espera. |
