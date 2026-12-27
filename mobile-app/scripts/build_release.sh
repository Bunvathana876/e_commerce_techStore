#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${APP_DIR}"

TARGET="${1:-verify}"
ENV_FILE="${ENV_FILE:-env.prod.json}"

usage() {
  cat <<'EOF'
Usage: ./scripts/build_release.sh <target>

Targets:
  verify       Validate env.prod.json, run flutter analyze and flutter test
  android-aab  Build signed Android App Bundle (.aab) for Google Play
  android-apk  Build signed release APK (.apk) for direct install testing
  ios-ipa      Build iOS release archive (.ipa) for TestFlight / App Store

Environment overrides:
  ENV_FILE=path/to/env.json   Default: env.prod.json
EOF
}

validate_env_file() {
  if [[ ! -f "${ENV_FILE}" ]]; then
    echo "Error: ${ENV_FILE} not found."
    echo "Copy env.prod.json.example to env.prod.json and set your live HTTPS API_URL."
    exit 1
  fi

  python3 - "${ENV_FILE}" <<'PY'
import json, sys, urllib.parse

path = sys.argv[1]
with open(path, "r", encoding="utf-8") as fh:
    data = json.load(fh)

api_url = str(data.get("API_URL", "")).strip()
if not api_url:
    sys.exit("Error: API_URL is missing in " + path)

parsed = urllib.parse.urlparse(api_url)
host = (parsed.hostname or "").lower()
if parsed.scheme != "https" or not host:
    sys.exit(f"Error: Release API_URL must use https:// (got: {api_url})")

if parsed.path not in ("", "/") or parsed.query or parsed.fragment or parsed.username:
    sys.exit(
        f"Error: API_URL must be an origin only without /api or path (got: {api_url})"
    )

blocked = {"localhost", "127.0.0.1", "0.0.0.0", "10.0.2.2", "api.your-domain.com", "api.example.com"}
if host in blocked or host.endswith(".localhost") or host.endswith(".invalid"):
    sys.exit(f"Error: Replace placeholder/local host in {path} (got: {api_url})")

print(f"Verified production API_URL: {parsed.scheme}://{parsed.netloc}")
PY
}

validate_android_signing() {
  local props="android/key.properties"
  if [[ ! -f "${props}" ]]; then
    echo "Error: ${props} not found."
    echo "Copy android/key.properties.example to android/key.properties and configure your upload keystore."
    exit 1
  fi
  if grep -q "REPLACE_LOCALLY" "${props}"; then
    echo "Error: ${props} still contains REPLACE_LOCALLY placeholders."
    exit 1
  fi
}

run_checks() {
  echo "==> Installing packages..."
  flutter pub get
  echo "==> Running flutter analyze..."
  flutter analyze
  echo "==> Running flutter test..."
  flutter test
}

case "${TARGET}" in
  verify)
    validate_env_file
    run_checks
    echo "==> Verification passed."
    ;;
  android-aab)
    validate_env_file
    validate_android_signing
    run_checks
    echo "==> Building signed Android App Bundle (.aab)..."
    flutter build appbundle \
      --release \
      --dart-define-from-file="${ENV_FILE}" \
      --obfuscate \
      --split-debug-info=build/symbols/android
    echo "==> Done: build/app/outputs/bundle/release/app-release.aab"
    ;;
  android-apk)
    validate_env_file
    validate_android_signing
    run_checks
    echo "==> Building signed Android release APK (.apk)..."
    flutter build apk \
      --release \
      --dart-define-from-file="${ENV_FILE}" \
      --obfuscate \
      --split-debug-info=build/symbols/android
    echo "==> Done: build/app/outputs/flutter-apk/app-release.apk"
    ;;
  ios-ipa)
    validate_env_file
    run_checks
    echo "==> Building iOS release archive (.ipa)..."
    flutter build ipa \
      --release \
      --dart-define-from-file="${ENV_FILE}" \
      --obfuscate \
      --split-debug-info=build/symbols/ios
    echo "==> Done: build/ios/ipa/"
    ;;
  -h|--help|help)
    usage
    ;;
  *)
    echo "Unknown target: ${TARGET}"
    usage
    exit 1
    ;;
esac
