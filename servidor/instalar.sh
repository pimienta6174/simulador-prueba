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
# MODO=gratis (predeterminado): el dictado lo hace Chrome, las diez voces son Chirp 3 HD y el aula se detiene a los
#   60.000 caracteres de voz, muy por debajo del millón gratis del mes. No se encienden Speech-to-Text ni Gemini.
# MODO=completo (solo con aprobación de Andrés): voz a texto de Google y Gemini para Rosa y Ernesto, con tope en pesos.
MODO=${MODO:-gratis}
TOPE_CHIRP_TOTAL=${TOPE_CHIRP_TOTAL:-60000}
if [ "$MODO" = "gratis" ]; then TOPE_PESOS=${TOPE_PESOS:-5000}; else TOPE_PESOS=${TOPE_PESOS:-20000}; fi
TOPE_USD=$(awk "BEGIN{printf \"%.2f\", $TOPE_PESOS/4000}")   # a 4.000 pesos por dólar, para quedar por debajo
REGION=us-central1
SERVICIO=aula
AQUI="$(cd "$(dirname "$0")" && pwd)"
PAGINA="https://pimienta6174.github.io/simulador-prueba/"
paso() { printf '\n\033[1;36m%s\033[0m\n' "$*"; }

paso "1/6 · Buscando el proyecto tvetlabs-aula"
# Nunca usa el proyecto que esté abierto en la consola (por ejemplo, el de Finix): solo el que se llama tvetlabs-aula.
PROYECTO=$(gcloud projects list --filter="name:tvetlabs-aula" --format="value(projectId)" --limit=1)
case "$PROYECTO" in *finix*) echo "El proyecto encontrado parece ser el de Finix ($PROYECTO). Me detengo para no tocarlo."; exit 1;; esac
if [ -z "$PROYECTO" ]; then
  PROYECTO="tvetlabs-aula-$(date +%m%d%H%M)"
  echo "No existe todavía. Creo un proyecto nuevo, aparte de los demás: $PROYECTO"
  gcloud projects create "$PROYECTO" --name="tvetlabs-aula" --quiet
fi
gcloud config set project "$PROYECTO" --quiet >/dev/null
echo "Proyecto del aula: $PROYECTO"

# Cuenta de cobro: solo la de la prueba gratis, y con su confirmación.
CUENTA_PAGO=$(gcloud billing projects describe "$PROYECTO" --format="value(billingAccountName)" 2>/dev/null || true)
if [ -z "$CUENTA_PAGO" ]; then
  mapfile -t CUENTAS < <(gcloud billing accounts list --filter=open=true --format="value(name,displayName)")
  if [ "${#CUENTAS[@]}" -eq 0 ]; then
    echo "Todavía no veo la prueba gratis activada. Actívela en console.cloud.google.com (botón «Activar» o «Empezar gratis») y vuelva a pegar la orden."; exit 1
  fi
  if [ "${#CUENTAS[@]}" -gt 1 ]; then
    echo "Su cuenta de Google tiene ${#CUENTAS[@]} cuentas de cobro y no sé cuál usar para el aula:"
    for C in "${CUENTAS[@]}"; do echo "   - ${C#*$'\t'}"; done
    echo "Me detengo sin cobrar nada. Dígale a Claude cuál quiere usar y él le ajusta la orden."; exit 1
  fi
  CUENTA_PAGO="${CUENTAS[0]%%$'\t'*}"; NOMBRE="${CUENTAS[0]#*$'\t'}"
else
  NOMBRE=$(gcloud billing accounts describe "${CUENTA_PAGO#billingAccounts/}" --format="value(displayName)")
fi
echo "La cuenta de cobro que usará el aula es: «$NOMBRE»."
if [ "$MODO" = "gratis" ]; then
  echo "En este modo el aula solo usa la parte gratis de Google: el dictado lo hace Chrome y las voces se detienen a los $TOPE_CHIRP_TOTAL caracteres."
  echo "Google le avisa por correo si el proyecto llegara a cobrar \$$TOPE_PESOS pesos."
else
  echo "Google le puede cobrar a la tarjeta de esa cuenta. El aula se detiene sola cuando lo cobrado llegue a \$$TOPE_PESOS pesos, y Google le avisa por correo."
fi
echo "¿Sigue? Escriba si y presione Enter. Si no está seguro, escriba no."
read -r OK
case "$OK" in [sS]|[sS][iíIÍ]) ;; *) echo "Me detengo sin cobrar nada. Consulte con Claude."; exit 1;; esac
gcloud billing projects link "$PROYECTO" --billing-account="${CUENTA_PAGO#billingAccounts/}" --quiet >/dev/null

paso "2/6 · Encendiendo los servicios de Google (tarda uno o dos minutos la primera vez)"
APIS="run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com storage.googleapis.com texttospeech.googleapis.com secretmanager.googleapis.com billingbudgets.googleapis.com"
if [ "$MODO" = "completo" ]; then APIS="$APIS speech.googleapis.com aiplatform.googleapis.com"; fi
gcloud services enable $APIS --quiet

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
  printf '%s' "$(openssl rand -hex 8)" | gcloud secrets create aula-codigo --data-file=- --replication-policy=automatic --quiet >/dev/null
fi
CODIGO=$(gcloud secrets versions access latest --secret=aula-codigo)
SA="aula-servicio@${PROYECTO}.iam.gserviceaccount.com"
gcloud iam service-accounts describe "$SA" >/dev/null 2>&1 || gcloud iam service-accounts create aula-servicio --display-name="Aula simulada" --quiet
ROLES="roles/serviceusage.serviceUsageConsumer"
if [ "$MODO" = "completo" ]; then ROLES="$ROLES roles/speech.client roles/aiplatform.user"; fi
for ROL in $ROLES; do
  gcloud projects add-iam-policy-binding "$PROYECTO" --member="serviceAccount:$SA" --role="$ROL" --condition=None --quiet >/dev/null
done
for S in anthropic-key aula-codigo; do
  gcloud secrets add-iam-policy-binding "$S" --member="serviceAccount:$SA" --role=roles/secretmanager.secretAccessor --quiet >/dev/null
done
CUBETA="${PROYECTO}-aula-uso"
gcloud storage buckets describe "gs://$CUBETA" >/dev/null 2>&1 || gcloud storage buckets create "gs://$CUBETA" --location="$REGION" --uniform-bucket-level-access --quiet >/dev/null
gcloud storage buckets add-iam-policy-binding "gs://$CUBETA" --member="serviceAccount:$SA" --role=roles/storage.objectAdmin --quiet >/dev/null
echo "Listo."

echo "Aviso de presupuesto en Google (correo al 50 %, 90 % y 100 % de \$$TOPE_PESOS):"
MONEDA=$(gcloud billing accounts describe "${CUENTA_PAGO#billingAccounts/}" --format="value(currencyCode)" 2>/dev/null || echo USD)
if [ "$MONEDA" = "COP" ]; then MONTO="${TOPE_PESOS}COP"; else MONTO="${TOPE_USD}${MONEDA}"; fi
if gcloud billing budgets list --billing-account="${CUENTA_PAGO#billingAccounts/}" --format="value(displayName)" 2>/dev/null | grep -qx "Aula simulada"; then echo "   ya existía."
else gcloud billing budgets create --billing-account="${CUENTA_PAGO#billingAccounts/}" --display-name="Aula simulada" \
  --budget-amount="$MONTO" --filter-projects="projects/$PROYECTO" --threshold-rule=percent=0.5 --threshold-rule=percent=0.9 --threshold-rule=percent=1.0 --quiet >/dev/null \
  && echo "   creado." || echo "   no se pudo crear el aviso (el tope del aula sigue activo)."; fi

paso "5/6 · Instalando el servicio en modo $MODO (unos 3 a 5 minutos)"
gcloud run deploy "$SERVICIO" --source "$AQUI" --region "$REGION" \
  --service-account "$SA" \
  --set-secrets "ANTHROPIC_API_KEY=anthropic-key:latest,CODIGO_ACCESO=aula-codigo:latest" \
  --set-env-vars "PROYECTO=${PROYECTO},ORIGENES=https://pimienta6174.github.io,CUBETA_USO=${CUBETA},TOPE_GOOGLE_USD=${TOPE_USD},MODO_GOOGLE=${MODO},TOPE_CHIRP_TOTAL=${TOPE_CHIRP_TOTAL}" \
  --min-instances 0 --max-instances 1 --concurrency 40 --memory 512Mi --cpu 1 \
  --timeout 3600 --session-affinity --allow-unauthenticated --quiet
URL=$(gcloud run services describe "$SERVICIO" --region "$REGION" --format="value(status.url)")

paso "6/6 · Comprobando"
curl -fsS "$URL/salud" >/dev/null && echo "El servicio responde."

printf '\n\033[1;32mListo, Andrés. Este es el enlace del aula con la versión definitiva:\033[0m\n\n  %s?servidor=%s&codigo=%s\n\n' "$PAGINA" "$URL" "$CODIGO"
echo "Ábralo en Chrome (computador o celular). El navegador lo recuerda; no comparta el enlace porque lleva su código."
echo "Para ver cuánto lleva gastado:  curl -s $URL/salud"
echo "Para apagar el servicio cuando termine la prueba:  gcloud run services delete $SERVICIO --region $REGION"
