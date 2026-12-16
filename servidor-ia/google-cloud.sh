#!/usr/bin/env bash
# Crea en Google Cloud la máquina del servidor de IA (opción A: dirección pública) y la instala sola.
# Se ejecuta en Cloud Shell (console.cloud.google.com → icono «>_»), con el proyecto ya elegido.
# Uso:
#   NOMBRE=ia.tuhospital.mx IPS_PERMITIDAS="201.0.113.10" bash google-cloud.sh
# Variables opcionales: REGION (por defecto northamerica-south1, Querétaro), ZONA, TIPO (e2-small).
#
# Primera vez: reserva la IP fija y se detiene para que sistemas cree el registro DNS.
# Cuando el subdominio ya apunte a esa IP, vuelve a ejecutarlo y crea la máquina.
# Se puede volver a ejecutar: lo que ya existe no se toca (salvo las IPs permitidas en el 443).
set -euo pipefail
: "${NOMBRE:?Falta NOMBRE, el subdominio. Ejemplo: NOMBRE=ia.tuhospital.mx IPS_PERMITIDAS=\"201.0.113.10\" bash google-cloud.sh}"
: "${IPS_PERMITIDAS:?Falta IPS_PERMITIDAS, la IP pública de salida del hospital}"
[[ "$NOMBRE" =~ ^[a-z0-9.-]+$ ]] || { echo "NOMBRE solo puede tener minúsculas, números, puntos y guiones."; exit 1; }
[[ "$IPS_PERMITIDAS" =~ ^[0-9./\ ]+$ ]] || { echo "IPS_PERMITIDAS debe ser una lista de IPs o rangos IPv4 separados por espacios."; exit 1; }
REGION="${REGION:-northamerica-south1}"
ZONA="${ZONA:-$REGION-a}"
TIPO="${TIPO:-e2-small}"
VM=ia-valoracion
RED=ia-red
# Versión fija del instalador (no cambia aunque cambie el repositorio)
SCRIPT_URL="https://raw.githubusercontent.com/GGG12I/valoracion-enfermeria-piloto/df19574dc4ebc34ca9239cf4b083bd86bff6a21e/servidor-ia/instalar.sh"

PROYECTO="$(gcloud config get-value project 2>/dev/null || true)"
[ -n "$PROYECTO" ] || { echo "Primero elige el proyecto: gcloud config set project ID_DEL_PROYECTO"; exit 1; }
echo "Proyecto $PROYECTO · zona $ZONA · máquina $TIPO"
existe(){ "$@" >/dev/null 2>&1; }

echo "== Servicios"
gcloud services enable compute.googleapis.com iap.googleapis.com

echo "== Red propia ($RED), separada de las reglas de la red default"
existe gcloud compute networks describe "$RED" || gcloud compute networks create "$RED" --subnet-mode=auto
RANGOS="$(echo "$IPS_PERMITIDAS" | tr -s ' ' '\n' | sed '/^$/d;/\//!s/$/\/32/' | paste -sd, -)"
regla(){ existe gcloud compute firewall-rules describe "$1" || gcloud compute firewall-rules create "$1" --network="$RED" --target-tags="$VM" "${@:2}"; }
regla ia-permitir-80 --allow=tcp:80 --source-ranges=0.0.0.0/0 --description="Let's Encrypt: obtener y renovar el certificado"
regla ia-permitir-ssh-iap --allow=tcp:22 --source-ranges=35.235.240.0/20 --description="SSH solo por IAP de Google"
if existe gcloud compute firewall-rules describe ia-permitir-443; then
  gcloud compute firewall-rules update ia-permitir-443 --source-ranges="$RANGOS"
else
  regla ia-permitir-443 --allow=tcp:443 --source-ranges="$RANGOS" --description="App de valoración, solo desde el hospital"
fi

echo "== IP fija"
existe gcloud compute addresses describe "$VM" --region="$REGION" || gcloud compute addresses create "$VM" --region="$REGION"
IP="$(gcloud compute addresses describe "$VM" --region="$REGION" --format='value(address)')"
DNS="$(getent ahostsv4 "$NOMBRE" 2>/dev/null | awk '{print $1; exit}' || true)"
if [ "$DNS" != "$IP" ] && [ -z "${SIN_ESPERAR_DNS:-}" ]; then
  cat <<FIN

La IP fija del servidor es: $IP
Pide a sistemas un registro DNS tipo A:  $NOMBRE → $IP
(ahora $NOMBRE apunta a: ${DNS:-nada}).
Cuando ya apunte a $IP, vuelve a ejecutar este mismo comando para crear la máquina.
FIN
  exit 0
fi

echo "== Máquina virtual $VM"
INICIO="$(mktemp)"
cat > "$INICIO" <<FIN
#!/bin/bash
# Se ejecuta en cada arranque; instala solo la primera vez.
[ -f /root/.ia-instalada ] && exit 0
curl -fsSL "$SCRIPT_URL" -o /root/instalar.sh
HTTPS=publico NOMBRE="$NOMBRE" IPS_PERMITIDAS="$IPS_PERMITIDAS" bash /root/instalar.sh > /var/log/instalar-ia.log 2>&1 && touch /root/.ia-instalada
FIN
if existe gcloud compute instances describe "$VM" --zone="$ZONA"; then
  echo "La máquina ya existe; no se modifica."
else
  gcloud compute instances create "$VM" --zone="$ZONA" --machine-type="$TIPO" \
    --image-family=ubuntu-2404-lts-amd64 --image-project=ubuntu-os-cloud --boot-disk-size=20GB \
    --network="$RED" --address="$IP" --tags="$VM" \
    --shielded-secure-boot --shielded-vtpm --shielded-integrity-monitoring \
    --metadata-from-file=startup-script="$INICIO"
fi
rm -f "$INICIO"

cat <<FIN

Listo. La instalación sigue sola dentro de la máquina (unos 5 a 10 minutos).
 · Ver el avance:
     gcloud compute ssh $VM --zone=$ZONA --tunnel-through-iap --command='sudo tail -f /var/log/instalar-ia.log'
 · Comprobar desde la red del hospital: https://$NOMBRE debe decir «No disponible», con candado y sin advertencias.
 · Panel de FreeLLMAPI, desde tu computadora con Google Cloud CLI instalado:
     gcloud compute ssh $VM --zone=$ZONA --tunnel-through-iap -- -L 3001:127.0.0.1:3001
   y abre http://localhost:3001
FIN
