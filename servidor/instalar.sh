#!/usr/bin/env bash
# Instala el servicio del aula simulada en Google Cloud Run, desde Cloud Shell.
# Lo pega Andrés en Cloud Shell; no pide programar nada. Se puede repetir sin daño.
#
#   git clone -q --depth 1 -b claude/project-thread-4u9bt2 https://github.com/pimienta6174/simulador-prueba ~/aula 2>/dev/null || git -C ~/aula pull -q; bash ~/aula/servidor/instalar.sh
#
# Qué hace, en orden:
#  1. Escoge el proyecto «tvetlabs-aula».
#  2. Enciende los servicios de Google que usa el aula.
#  3. Si todavía no está, le pide pegar la clave de Anthropic (no se ve al pegarla) y la guarda en Secret Manager.
#  4. Crea el código de acceso del aula y una cuenta de servicio solo para el aula.
#  5. Instala el servicio con candado: un solo servidor a la vez, solo responde a la página del aula y a quien tenga el código.
#  6. Le muestra el enlace del aula listo para abrir.
set -euo pipefail
REGION=us-central1
SERVICIO=aula
AQUI="$(cd "$(dirname "$0")" && pwd)"
PAGINA="https://pimienta6174.github.io/simulador-prueba/"
paso() { printf '\n\033[1;36m%s\033[0m\n' "$*"; }

paso "1/6 · Buscando el proyecto tvetlabs-aula"
PROYECTO=$(gcloud projects list --filter="name:tvetlabs-aula" --format="value(projectId)" --limit=1)
if [ -z "$PROYECTO" ]; then
  PROYECTO="tvetlabs-aula-$(date +%m%d%H%M)"
  echo "No existe todavía. Lo creo: $PROYECTO"
  gcloud projects create "$PROYECTO" --name="tvetlabs-aula" --quiet
fi
gcloud config set project "$PROYECTO" --quiet >/dev/null
CUENTA_PAGO=$(gcloud billing projects describe "$PROYECTO" --format="value(billingAccountName)" 2>/dev/null || true)
if [ -z "$CUENTA_PAGO" ]; then
  CUENTA_PAGO=$(gcloud billing accounts list --filter=open=true --format="value(name)" --limit=1)
  if [ -z "$CUENTA_PAGO" ]; then echo "No encuentro la prueba gratis activa. Actívela en console.cloud.google.com y vuelva a pegar la orden."; exit 1; fi
  gcloud billing projects link "$PROYECTO" --billing-account="${CUENTA_PAGO#billingAccounts/}" --quiet >/dev/null
fi
echo "Proyecto: $PROYECTO"

paso "2/6 · Encendiendo los servicios de Google (tarda uno o dos minutos la primera vez)"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  speech.googleapis.com texttospeech.googleapis.com aiplatform.googleapis.com secretmanager.googleapis.com --quiet

paso "3/6 · Clave de Anthropic"
if gcloud secrets describe anthropic-key >/dev/null 2>&1; then
  echo "Ya está guardada en Secret Manager. No la vuelvo a pedir."
else
  echo "Pegue aquí la clave de Anthropic y presione Enter. Por seguridad no se ve mientras la pega."
  read -rs CLAVE; echo
  case "$CLAVE" in sk-ant-*) ;; *) echo "Eso no parece una clave de Anthropic (empieza por sk-ant-). Vuelva a pegar la orden."; exit 1;; esac
  printf '%s' "$CLAVE" | gcloud secrets create anthropic-key --data-file=- --replication-policy=automatic --quiet >/dev/null
  unset CLAVE
  echo "Guardada en Secret Manager."
fi

paso "4/6 · Código de acceso y cuenta del aula"
if ! gcloud secrets describe aula-codigo >/dev/null 2>&1; then
  head -c 32 /dev/urandom | base64 | tr -dc 'a-zA-Z0-9' | head -c 12 | gcloud secrets create aula-codigo --data-file=- --replication-policy=automatic --quiet >/dev/null
fi
CODIGO=$(gcloud secrets versions access latest --secret=aula-codigo)
SA="aula-servicio@${PROYECTO}.iam.gserviceaccount.com"
gcloud iam service-accounts describe "$SA" >/dev/null 2>&1 || gcloud iam service-accounts create aula-servicio --display-name="Aula simulada" --quiet
for ROL in roles/speech.client roles/aiplatform.user roles/serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding "$PROYECTO" --member="serviceAccount:$SA" --role="$ROL" --condition=None --quiet >/dev/null
done
for S in anthropic-key aula-codigo; do
  gcloud secrets add-iam-policy-binding "$S" --member="serviceAccount:$SA" --role=roles/secretmanager.secretAccessor --quiet >/dev/null
done
echo "Listo."

paso "5/6 · Instalando el servicio (unos 3 a 5 minutos)"
gcloud run deploy "$SERVICIO" --source "$AQUI" --region "$REGION" \
  --service-account "$SA" \
  --set-secrets "ANTHROPIC_API_KEY=anthropic-key:latest,CODIGO_ACCESO=aula-codigo:latest" \
  --set-env-vars "PROYECTO=${PROYECTO},ORIGENES=https://pimienta6174.github.io" \
  --min-instances 0 --max-instances 1 --concurrency 40 --memory 512Mi --cpu 1 \
  --timeout 3600 --session-affinity --allow-unauthenticated --quiet
URL=$(gcloud run services describe "$SERVICIO" --region "$REGION" --format="value(status.url)")

paso "6/6 · Comprobando"
curl -fsS "$URL/salud" >/dev/null && echo "El servicio responde."

printf '\n\033[1;32mListo, Andrés. Este es el enlace del aula con la versión definitiva:\033[0m\n\n  %s?servidor=%s&codigo=%s\n\n' "$PAGINA" "$URL" "$CODIGO"
echo "Ábralo en Chrome (computador o celular). El navegador lo recuerda; no comparta el enlace porque lleva su código."
echo "Para apagar el servicio cuando termine la prueba:  gcloud run services delete $SERVICIO --region $REGION"
