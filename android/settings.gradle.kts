pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "BTCSCAM"
// admin: the staff app (orders, users, roles, hiding posts).
// reader: the public app (scam news, alerts, ScamCast, price) and its home-screen widgets.
include(":admin", ":reader")
