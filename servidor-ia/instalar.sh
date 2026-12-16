#!/usr/bin/env bash
# Instala FreeLLMAPI detrás de Caddy (https) en Ubuntu 22.04 o 24.04, para el asistente de IA de la app.
# Uso con dirección pública (recomendado):
#   sudo HTTPS=publico NOMBRE=ia.tuhospital.mx IPS_PERMITIDAS="201.0.113.10" bash instalar.sh
# Uso solo en red interna:
#   sudo NOMBRE=ia.hospital.interno bash instalar.sh
# Variables:
#   NOMBRE          nombre (o IP) con el que las tabletas llegan a este servidor. Obligatorio.
#   HTTPS           publico: certificado gratuito automático (Let's Encrypt). Requiere que NOMBRE sea un
#                   subdominio público que apunte a esta máquina y el puerto 80 abierto a internet.
#                   Sin HTTPS=publico: usa CERT y LLAVE o, si faltan, la autoridad propia de Caddy.
#   IPS_PERMITIDAS  IPs o rangos (separados por espacios) desde los que se puede usar la IA, por ejemplo
#                   la IP pública de salida del hospital. Obligatorio con HTTPS=publico.
#   ORIGEN_APP      origen desde el que se abre la app. Por defecto https://ggg12i.github.io
#   CERT, LLAVE     certificado y llave (PEM) que entregue sistemas (solo en red interna).
# Se puede volver a ejecutar: conserva la llave de cifrado y los datos de FreeLLMAPI.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Ejecuta con sudo."; exit 1; }
: "${NOMBRE:?Falta NOMBRE. Ejemplo: sudo HTTPS=publico NOMBRE=ia.tuhospital.mx IPS_PERMITIDAS=\"201.0.113.10\" bash instalar.sh}"
ORIGEN_APP="${ORIGEN_APP:-https://ggg12i.github.io}"
HTTPS="${HTTPS:-}"
IPS_PERMITIDAS="${IPS_PERMITIDAS:-}"
if [ "$HTTPS" = publico ] && [ -z "$IPS_PERMITIDAS" ]; then
  echo "Con HTTPS=publico indica IPS_PERMITIDAS (la IP pública del hospital) para no dejar la IA abierta a internet."; exit 1
fi
DIR=/opt/freellmapi

echo "== 1/4 Paquetes (Docker, Caddy, git)"
apt-get update -q
apt-get install -y -q docker.io docker-compose-v2 caddy git openssl
systemctl enable --now docker

echo "== 2/4 FreeLLMAPI en $DIR (solo escucha en 127.0.0.1:3001)"
[ -d "$DIR/.git" ] || git clone --depth 1 https://github.com/tashfeenahmed/freellmapi.git "$DIR"
cd "$DIR"
if [ ! -f .env ]; then
  (umask 077; printf 'ENCRYPTION_KEY=%s\nPORT=3001\n' "$(openssl rand -hex 32)" > .env)
fi
# DASHBOARD_ORIGINS: deja que la app llame al servidor desde el navegador (CORS).
# ALLOWED_HOSTS: solo responde a este nombre (y a localhost). TRUST_PROXY: hay un proxy (Caddy) delante.
for kv in "DASHBOARD_ORIGINS=$ORIGEN_APP" "ALLOWED_HOSTS=$NOMBRE" "TRUST_PROXY=1"; do
  k=${kv%%=*}; sed -i "/^$k=/d" .env; echo "$kv" >> .env
done
HOST_BIND=127.0.0.1 docker compose pull
HOST_BIND=127.0.0.1 docker compose up -d

echo "== 3/4 Caddy con https para $NOMBRE"
if [ "$HTTPS" = publico ]; then
  TLS="# https automático con Let's Encrypt (puerto 80 abierto a internet para obtenerlo y renovarlo)"
elif [ -n "${CERT:-}" ] && [ -n "${LLAVE:-}" ]; then
  install -d -o caddy -g caddy -m 700 /etc/caddy/tls
  install -o caddy -g caddy -m 600 "$CERT" /etc/caddy/tls/cert.pem
  install -o caddy -g caddy -m 600 "$LLAVE" /etc/caddy/tls/llave.pem
  TLS="tls /etc/caddy/tls/cert.pem /etc/caddy/tls/llave.pem"
else
  TLS="tls internal"
fi
# Solo se atiende a la IA desde las IPs permitidas; a todo lo demás se le responde «No disponible».
FILTRO_IP="# sin filtro por IP"
[ -n "$IPS_PERMITIDAS" ] && FILTRO_IP="remote_ip $IPS_PERMITIDAS"
[ -f /etc/caddy/Caddyfile ] && cp /etc/caddy/Caddyfile "/etc/caddy/Caddyfile.antes-$(date +%Y%m%d%H%M%S)"
cat > /etc/caddy/Caddyfile <<CADDY
# Solo publica lo que usa la app de valoración. El panel de FreeLLMAPI se abre por túnel SSH.
$NOMBRE {
	$TLS
	@app {
		path /v1/chat/completions
		$FILTRO_IP
	}
	handle @app {
		reverse_proxy 127.0.0.1:3001
	}
	handle {
		respond "No disponible" 404
	}
}
CADDY
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
systemctl enable caddy
systemctl restart caddy

echo "== 4/4 Comprobación"
for i in $(seq 1 30); do curl -fsS -o /dev/null http://127.0.0.1:3001/api/ping && break; sleep 2; done
curl -fsS -o /dev/null http://127.0.0.1:3001/api/ping && echo "FreeLLMAPI responde." || echo "AVISO: FreeLLMAPI aún no responde; revisa: cd $DIR && docker compose logs"
RAIZ=/var/lib/caddy/.local/share/caddy/pki/authorities/local/root.crt
if [ "$TLS" = "tls internal" ]; then
  for i in $(seq 1 15); do [ -f "$RAIZ" ] && break; sleep 2; done
  [ -f "$RAIZ" ] && cp "$RAIZ" /root/certificado-raiz-ia.crt
fi
cat <<FIN

Listo. Siguientes pasos (detalles en servidor-ia/LEEME.md):
 1. Desde tu computadora abre el panel con un túnel SSH:
      ssh -L 3001:127.0.0.1:3001 USUARIO@$NOMBRE
    y entra a http://localhost:3001 para crear la cuenta, agregar las claves de proveedores
    y copiar la clave unificada (freellmapi-...).
 2. Firewall de la nube: 443 solo para la red del hospital, 22 solo para quien administra
    y nunca el 3001. Con HTTPS=publico, el 80 abierto a todo internet (certificado).
FIN
[ "$TLS" = "tls internal" ] && echo " 3. Instala en cada tableta el certificado raíz: /root/certificado-raiz-ia.crt"
echo " · En la app: Piloto y datos → Configurar el asistente de IA → https://$NOMBRE"
