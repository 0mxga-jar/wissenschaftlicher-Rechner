import groovy.json.JsonSlurper

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Die Version steht nur in package.json: 2.0.0 → Versionsnummer 20000
val webRoot = rootProject.projectDir.parentFile
val webVersion = (JsonSlurper().parse(webRoot.resolve("package.json")) as Map<*, *>)["version"] as String

android {
    namespace = "io.github.omxga.rechenwerk"
    compileSdk = 36

    defaultConfig {
        applicationId = "io.github.omxga.rechenwerk"
        minSdk = 26
        targetSdk = 35
        versionName = webVersion
        versionCode = webVersion.split(".").fold(0) { acc, part -> acc * 100 + part.toInt() }
    }

    // der fertige Web-Build (npm run build) wird vollständig in die App gepackt
    sourceSets["main"].assets.srcDir(webRoot.resolve("dist"))

    signingConfigs {
        // Fester Schlüssel, damit sich neue Versionen über die alte installieren lassen (siehe README).
        create("release") {
            storeFile = rootProject.file("signing/rechenwerk.keystore")
            storePassword = "rechenwerk-app"
            keyAlias = "rechenwerk"
            keyPassword = "rechenwerk-app"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    lint {
        checkReleaseBuilds = false
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
    }
}

// Ohne Web-Build entstünde eine leere App
tasks.named("preBuild") {
    doFirst {
        check(webRoot.resolve("dist/index.html").exists()) { "dist/ fehlt – erst „npm run build“ ausführen." }
    }
}
