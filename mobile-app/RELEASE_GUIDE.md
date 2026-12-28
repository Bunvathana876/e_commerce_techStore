# Blue Panda Mobile — Online Release Guide

Production identity configured for both stores:

- **App Name:** Blue Panda
- **Android Application ID:** `com.bluepanda.shop`
- **iOS Bundle Identifier:** `com.bluepanda.shop`
- **Minimum OS:** Android API 21+ / iOS 15.0+

---

## 1. Configure Your Live Production Backend URL

Release builds strictly require a remote **HTTPS** origin (no `/api` suffix — endpoint constants already include `/api/v1`).

```bash
cd mobile-app
cp env.prod.json.example env.prod.json
```

Edit `env.prod.json` (gitignored) with your live backend origin:

```json
{
  "API_URL": "https://api.your-real-domain.com"
}
```

> Make sure your live FastAPI backend is reachable over HTTPS at `GET /health` and `/api/v1/products`, and that Stripe live keys are set on the backend if card payments are enabled.

---

## 2. Android Release Setup (Google Play)

### 2.1 Generate an upload keystore (one time, keep it backed up securely)

```bash
keytool -genkey -v \
  -keystore ~/bluepanda-upload-keystore.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias upload
```

### 2.2 Create `android/key.properties` (gitignored)

```bash
cp android/key.properties.example android/key.properties
```

Fill in your keystore path, alias, and passwords in `android/key.properties`.

### 2.3 Build the Play Store bundle (`.aab`)

```bash
./scripts/build_release.sh android-aab
```

Output: `build/app/outputs/bundle/release/app-release.aab`
Upload this `.aab` to Google Play Console (Internal Testing → Closed Testing → Production).

To build a signed APK for direct testing on a phone:

```bash
./scripts/build_release.sh android-apk
```

---

## 3. iOS Release Setup (TestFlight & App Store)

1. Open `mobile-app/ios/Runner.xcworkspace` in Xcode.
2. Select **Runner → Signing & Capabilities**:
   - Confirm **Bundle Identifier** is `com.bluepanda.shop`.
   - Select your Apple Developer **Team** and enable **Automatically manage signing**.
3. Create the matching app record in **App Store Connect** with bundle ID `com.bluepanda.shop`.
4. Build the release archive:

```bash
./scripts/build_release.sh ios-ipa
```

5. Upload `build/ios/ipa/*.ipa` via **Transporter** or **Xcode Organizer** to TestFlight and submit for App Store review.

---

## 4. Versioning Before Each Release

Increment `version: x.y.z+build` in `mobile-app/pubspec.yaml` before every store upload (e.g. `1.0.0+1` → `1.0.1+2`).
