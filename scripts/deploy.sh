#!/bin/bash

set -euo pipefail

: "${AZURE_KEYVAULT_NAME:?Environment variable AZURE_KEYVAULT_NAME is required}"
: "${SERVER_IMAGE:?Set the versioned server image to deploy}"
if [[ ! "$SERVER_IMAGE" =~ ^ghcr\.io/.+(:[1-9][0-9]*|@sha256:[a-f0-9]{64})$ ]]; then
    printf '%s\n' 'SERVER_IMAGE must use GHCR with a release version or sha256 digest.' >&2
    exit 1
fi

# The legacy application's names: at cutover these releases replace the legacy
# ones in place, keeping the namespace, host, identity and storage volume.
NAMESPACE=learn-language
SERVER_RELEASE_NAME=learn-language-server
CLIENT_RELEASE_NAME=learn-language-client
SERVICE_ACCOUNT_NAME=learn-language-api-workload-identity

AZURE_KEYVAULT_ENDPOINT="https://${AZURE_KEYVAULT_NAME}.vault.azure.net/"

# Keep the kubeconfig in RAM and delete it on exit.
KUBECONFIG=$(mktemp /dev/shm/kubeconfig.XXXXXX)
export KUBECONFIG
trap 'rm -f "$KUBECONFIG"' EXIT

NAMESPACE=$NAMESPACE "$(dirname "$0")/pull_kubeconfig.sh"

secret() {
    az keyvault secret show --vault-name "$AZURE_KEYVAULT_NAME" --name "$1" --query value -o tsv
}

HOSTNAME=$(secret hostname)
API_CLIENT_ID=$(secret api-client-id)
AUTH_CONFIG=$(secret forward-auth-config)
AUTH_RELEASE=$(jq -er '.release_name | select(type == "string" and length > 0)' <<<"$AUTH_CONFIG")
PROXY_AUTH=$(jq -ce '.auth | select(.proxyService | type == "string" and length > 0) | select(.proxyPort | type == "number") | select(.mode == "api-token")' <<<"$AUTH_CONFIG")
CLIENT_STORAGE_CONFIG=$(secret client-storage-config)
CLIENT_ORIGIN=$(jq -er '.hostname | select(test("^[a-z0-9.-]+\\.web\\.core\\.windows\\.net$"))' <<<"$CLIENT_STORAGE_CONFIG")

echo "Updating Helm repositories..."
helm repo add mucsi96 https://mucsi96.github.io/k8s-helm-charts --force-update

# Look versions up in https://mucsi96.github.io/k8s-helm-charts/index.yaml.
serverChartVersion=8.0.0
staticClientAppChartVersion=5.0.0

helm status "$AUTH_RELEASE" --namespace "$NAMESPACE" >/dev/null
helm show chart mucsi96/rust-app --version "$serverChartVersion" >/dev/null
helm show chart mucsi96/static-client-app --version "$staticClientAppChartVersion" >/dev/null

echo "Deploying server: $SERVER_IMAGE using rust-app chart $serverChartVersion"

# The storage volume is the legacy release's `learn-language-app` volume with
# the same claim, so audio and images stay where the legacy server kept them.
# APP_ORIGIN is the origin the legacy server requires on mutating requests.
# Resources start from the template's measured Rust server and must be
# re-measured once the migrated features run here. Set the CPU limit to a real
# value, never `null`: Helm 4 renders `cpu: null`, which server-side apply
# reads as a limit of 0.
helm upgrade "$SERVER_RELEASE_NAME" mucsi96/rust-app \
    --install \
    --reset-values \
    --namespace "$NAMESPACE" \
    --version "$serverChartVersion" \
    --set-string image="$SERVER_IMAGE" \
    --set host="$HOSTNAME" \
    --set-json auth="$PROXY_AUTH" \
    --set clientId="$API_CLIENT_ID" \
    --set serviceAccountName="$SERVICE_ACCOUNT_NAME" \
    --set env.AZURE_KEYVAULT_ENDPOINT="$AZURE_KEYVAULT_ENDPOINT" \
    --set-string env.APP_ORIGIN="https://$HOSTNAME" \
    --set env.STORAGE_DIRECTORY=/app/storage \
    --set 'persistentVolumeClaims[0].name=learn-language-pvc' \
    --set 'persistentVolumeClaims[0].volumeName=learn-language-app' \
    --set 'persistentVolumeClaims[0].mountPath=/app/storage' \
    --set 'persistentVolumeClaims[0].accessMode=ReadWriteOnce' \
    --set-string 'persistentVolumeClaims[0].storageClassName=' \
    --set 'persistentVolumeClaims[0].storage=5Gi' \
    --set resources.requests.memory=16Mi \
    --set resources.requests.cpu=10m \
    --set resources.limits.memory=128Mi \
    --set resources.limits.cpu=500m \
    --wait

echo "Updating client gateway using static-client-app chart $staticClientAppChartVersion"

helm upgrade "$CLIENT_RELEASE_NAME" mucsi96/static-client-app \
    --install \
    --reset-values \
    --namespace "$NAMESPACE" \
    --version "$staticClientAppChartVersion" \
    --set-string staticOrigin="$CLIENT_ORIGIN" \
    --set host="$HOSTNAME" \
    --set-json auth="$PROXY_AUTH" \
    --wait
