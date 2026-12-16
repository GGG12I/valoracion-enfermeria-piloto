#!/usr/bin/env bash
# Instala FreeLLMAPI detrás de Caddy (https) en Ubuntu 22.04 o 24.04, para el asistente de IA de la app.
# Uso:
#   sudo NOMBRE=ia.hospital.interno bash instalar.sh
# Variables:
#   NOMBRE      nombre interno (o IP privada) con el que las tabletas llegan a este servidor. Obligatorio.
#   ORIGEN_APP  origen desde el que se abre la app. Por defecto https://ggg12i.github.io
#   CERT, LLAVE certificado y llave (PEM) que entregue sistemas. Si no se dan, Caddy crea su
#               propia autoridad (tls internal) y hay que instalar su certificado raíz en las tabletas.
# Se puede volver a ejecutar: conserva la llave de cifrado y los datos de FreeLLMAPI.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Ejecuta con sudo."; exit 1; }
: "${NOMBRE:?Falta NOMBRE. Ejemplo: sudo NOMBRE=ia.hospital.interno bash instalar.sh}"
ORIGEN_APP="${ORIGEN_APP:-https://ggg12i.github.io}"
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
if [ -n "${CERT:-}" ] && [ -n "${LLAVE:-}" ]; then
  install -d -o caddy -g caddy -m 700 /etc/caddy/tls
  install -o caddy -g caddy -m 600 "$CERT" /etc/caddy/tls/cert.pem
  install -o caddy -g caddy -m 600 "$LLAVE" /etc/caddy/tls/llave.pem
  TLS="tls /etc/caddy/tls/cert.pem /etc/caddy/tls/llave.pem"
else
  TLS="tls internal"
fi
[ -f /etc/caddy/Caddyfile ] && cp /etc/caddy/Caddyfile "/etc/caddy/Caddyfile.antes-$(date +%Y%m%d%H%M%S)"
cat > /etc/caddy/Caddyfile <<CADDY
# Solo publica lo que usa la app de valoración. El panel de FreeLLMAPI se abre por túnel SSH.
$NOMBRE {
	$TLS
	@app path /v1/chat/completions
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
 2. En la nube, abre el puerto 443 solo para la red o VPN del hospital. Nunca abras el 3001.
FIN
[ "$TLS" = "tls internal" ] && echo " 3. Instala en cada tableta el certificado raíz: /root/certificado-raiz-ia.crt"
echo " · En la app: Piloto y datos → Configurar el asistente de IA → https://$NOMBRE"
