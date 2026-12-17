# BTCSCAM Android apps

Two apps in one Gradle project:

- `admin` — **BTCSCAM Admin**, for staff: store orders (status, tracking), users (roles,
  suspend, deactivate), hiding and unhiding posts, and a notification for each new order.
  It talks to the routes under `src/app/api/mobile` and signs in with a site account.
- `reader` — **BTCSCAM**, for everyone: scam news, alerts, ScamCast and the Bitcoin price
  in the reader's currency, plus three home-screen widgets (price, scam alerts, ScamCast).
  It reads the public routes under `src/app/api/app`.

## Build

Needs the Android SDK (`local.properties` → `sdk.dir=…`) and a JDK 17 in `JAVA_HOME`.

    ./gradlew assembleDebug        # both apps
    ./gradlew :admin:assembleDebug # one

The APKs land in `<module>/build/outputs/apk/debug/`.

A **debug** build talks to `http://10.0.2.2:3311`, which is the dev server on the computer
running the emulator. A **release** build talks to `https://btcscam.com` and must be signed
with your own key before it can be installed or uploaded to Play; never commit the keystore.

## New-order notifications

The admin app asks the site for new orders every 30 seconds while its Orders tab is open,
and about every 15 minutes in the background (the shortest interval Android allows for
scheduled work). Instant delivery would need Firebase Cloud Messaging.
