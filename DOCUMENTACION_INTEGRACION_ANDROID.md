# Integración de alarmas nativas Android en Planix (Next.js + Capacitor)

Este documento describe cómo se convirtió la PWA Next.js en una aplicación híbrida con **alarmas nativas de Android** (AlarmManager, BroadcastReceiver, NotificationManager, Full-Screen Intent, Activity a pantalla completa, servicio en primer plano y recuperación tras reinicio), sin eliminar ni reemplazar Next.js.

---

## 1. Arquitectura resumen

```
┌─────────────────────────────────────────────────────────────┐
│                    Next.js (frontend)                        │
│  /alarmas  →  native-alarms.ts  →  PlanixAlarms (Capacitor) │
└─────────────────────────────────────────────────────────────┘
                              │ (puente JS↔Java/Kotlin)
┌─────────────────────────────────────────────────────────────┐
│             Plugin nativo @planix/alarms (Kotlin)           │
│  AlarmPlugin  →  scheduleAlarm / cancelAlarm / snoozeAlarm  │
│              / stopAlarm / getAlarmStatus / permisos        │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                 Android nativo (AlarmManager)               │
│  AlarmReceiver (BroadcastReceiver)                           │
│  AlarmService (servicio en primer plano + AudioTrack)        │
│  AlarmActivity (pantalla completa, bloqueada o apagada)     │
│  BootReceiver (reprograma tras reinicio)                     │
│  NotificationHelper (notificación + Full-Screen Intent)      │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Qué se conservó y qué se añadió

### Conservado (sin cambios funcionales)
- Todo el frontend Next.js 16 (App Router, Turbopack, `output: "export"`).
- Rutas, diseño, Tailwind, lógica de `localStorage`, sonidos Web Audio en la PWA.
- El programador web `AppSchedulers` sigue funcionando en el navegador/PWA.
- `trailingSlash: true` y `basePath` para GitHub Pages (solo se desactiva `basePath` al build para Capacitor).

### Añadido
- `plugins/planix-alarms/` — plugin Capacitor nativo en Kotlin.
- `capacitor.config.ts` — configuración de Capacitor (`webDir: "out"`).
- `android/` — proyecto Android generado por Capacitor.
- `lib/native-alarms.ts` — capa de integración JS.
- `components/NativeAlarmSync.tsx` — sincroniza alarmas de Next.js con Android.
- `components/AppSchedulers.tsx` — desactiva el overlay web en Android nativo.
- `app/alarms/page.tsx` — aviso de permisos y botón de ajustes nativos.

---

## 3. Plugin nativo (`@planix/alarms`)

El plugin expone a JavaScript:

| Método | Descripción |
|--------|-------------|
| `scheduleAlarm(opts)` | Programa una alarma con `AlarmManager.setAlarmClock()`. Acepta `triggerAt` (época ms) para una activación exacta; si se omite, se calcula desde `time` y `days`. Devuelve `triggerAt`. |
| `cancelAlarm({id})` | Cancela y elimina una alarma programada. |
| `snoozeAlarm({id, minutes})` | Reprograma la alarma para dentro de N minutos. |
| `stopAlarm()` | Detiene sonido, vibración, notificación y pantalla de alarma. |
| `getAlarmStatus()` | Devuelve `{ ringing, alarms[] }`. |
| `checkAlarmPermissions()` | Estado de notificaciones, full-screen intent y alarmas exactas. |
| `requestAlarmPermissions()` | Solicita `POST_NOTIFICATIONS`. |
| `openAlarmSettings()` | Abre ajustes de Android (alarma exacta o detalles de app). |
| `addListener("alarmTriggered")` | Evento cuando una alarma se dispara. |
| `addListener("alarmRinging")` | Evento de inicio/fin de sonido. |

### Claves nativas del plugin
- **AlarmScheduler**: usa `AlarmManager.setAlarmClock(AlarmClockInfo, pendingIntent)` — exacto, funciona en Doze y no requiere el permiso de "alarmas exactas" en la mayoría de versiones. Muestra el icono de alarma nativo en la barra de estado.
- **AlarmReceiver**: `BroadcastReceiver` que dispara la alarma aunque la app esté cerrada, reprograma la siguiente ocurrencia recurrente y lanza `AlarmService` + `AlarmActivity`.
- **AlarmService**: servicio en primer plano (`FOREGROUND_SERVICE_MEDIA_PLAYBACK`) que reproduce el sonido con `AudioTrack` y mantiene vibración.
- **AlarmActivity**: `Activity` con `showWhenLocked`, `turnScreenOn`, `FLAG_KEEP_SCREEN_ON` — se muestra a pantalla completa incluso con pantalla bloqueada/apagada.
- **BootReceiver**: `RECEIVE_BOOT_COMPLETED` — reprograma todas las alarmas guardadas tras reiniciar.
- **AlarmStore**: persiste alarmas en `SharedPreferences` (independiente del proceso).
- **NotificationHelper**: canal de notificaciones de alta prioridad con `setFullScreenIntent` y acciones Posponer/Detener.

### Permisos declarados (`AndroidManifest.xml` del plugin)
`SCHEDULE_EXACT_ALARM`, `USE_EXACT_ALARM`, `USE_FULL_SCREEN_INTENT`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK`, `POST_NOTIFICATIONS`, `WAKE_LOCK`, `VIBRATE`, `RECEIVE_BOOT_COMPLETED`.

---

## 4. Estructura de archivos creados/modificados

### Nuevos
```
capacitor.config.ts
lib/native-alarms.ts
components/NativeAlarmSync.tsx
plugins/planix-alarms/package.json
plugins/planix-alarms/tsconfig.json
plugins/planix-alarms/src/definitions.ts
plugins/planix-alarms/src/index.ts
plugins/planix-alarms/src/web.ts
plugins/planix-alarms/planix-alarms.podspec
plugins/planix-alarms/android/build.gradle
plugins/planix-alarms/android/src/main/AndroidManifest.xml
plugins/planix-alarms/android/src/main/java/com/planix/alarms/*.kt   (11 archivos)
plugins/planix-alarms/android/src/main/res/**                      (diseño de la pantalla de alarma)
android/                                                           (proyecto Capacitor generado)
android/app/src/main/java/com/planix/app/MainActivity.java
android/app/src/main/java/com/planix/app/DeepLinkWebViewClient.java
```

### Modificados
- `package.json` — dependencias Capacitor, scripts, plugin local.
- `next.config.ts` — `basePath = ""` cuando `CAPACITOR_BUILD=1`.
- `eslint.config.mjs` — ignora `android/` y `plugins/**/dist/`.
- `components/Providers.tsx` — añade `<NativeAlarmSync />`.
- `components/AppSchedulers.tsx` — salta el overlay web en Android nativo.
- `app/alarms/page.tsx` — aviso de permisos nativos y botón de ajustes.

---

## 5. Requisitos del entorno

| Herramienta | Versión detectada | Notas |
|-------------|-------------------|-------|
| Node.js | 20.20.2 | Compatible con Capacitor 7 (Capacitor 8 exige Node 22) |
| npm | 11.21.1 | — |
| JDK | 21 (`C:\Program Files\Java\jdk-21`) | `JAVA_HOME` debe apuntar aquí |
| Android SDK | `C:\Users\Admin\AppData\Local\Android\Sdk` | `ANDROID_HOME` / `ANDROID_SDK_ROOT` |
| Platforms | android-35, android-36, android-37 | — |
| Build-tools | 34, 35, 36, 37 | — |

---

## 6. Cómo generar el APK

### Primera vez (solo una vez)
```bash
# Instalar dependencias (incluye Capacitor y el plugin local)
npm install

# Añadir plataforma Android (ya hecho en este proyecto)
npx cap add android
```

### Build completo (web + Android + APK)
```bash
# 1. Exporta Next.js a out/ (basePath vacío para localhost) y sincroniza con Android
npm run build:capacitor

# 2. Abrir en Android Studio (opcional)
npm run android:open

# 3. Generar APK de depuración
npm run android:apk

# APK resultante:
# android/app/build/outputs/apk/debug/app-debug.apk
```

### Instalar y ejecutar en dispositivo/emulador
```bash
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
& $adb install -r android\app\build\outputs\apk\debug\app-debug.apk
& $adb shell am start -n com.planix.app/.MainActivity
```

### Build de release (para Play Store)
```bash
cd android
.\gradlew.bat assembleRelease
# Firmar con tu keystore antes de subir a Play Console
```

---

## 7. Cómo probar las alarmas

Desde la app instalada en Android:

1. **Abrir Planix** → menú → **Alarmas**.
2. Crear una alarma (nombre, hora, días, sonido, vibración, duración, posposición).
3. Activarla con el interruptor.
   - En Android nativo se sincroniza con `AlarmManager` (no requiere que la app esté abierta).
4. **Cerrar la app** (o apagar la pantalla/bloquear el dispositivo).
5. A la hora programada:
   - Suena la alarma con sonido continuo y vibración.
   - Aparece la **pantalla de alarma a pantalla completa** (hora, nombre, botones Posponer / Detener), incluso con la pantalla bloqueada.
6. Tocar **Posponer** → reprograma para `snoozeInterval` minutos.
7. Tocar **Detener** → detiene sonido y pantalla.

### Permisos (Android 13+)
Al crear/activar una alarma, la app solicita:
- **Notificaciones** (`POST_NOTIFICATIONS`) — obligatorio para mostrar la alarma.
- **Pantalla completa** (`USE_FULL_SCREEN_INTENT`, Android 14+) — para interrumpir a pantalla completa.
Si faltan, aparece un aviso en la pantalla de Alarmas con botón **"Abrir ajustes"**.

### Botón "Probar alarma nativa (30s)"
En la pantalla de Alarmas (`/alarms`) aparece el botón **"Probar alarma nativa (30s)"** (solo en Android). Al pulsarlo:
1. Solicita los permisos de notificaciones.
2. Programa una alarma nativa para sonar en **30 segundos**.
3. Guarda la alarma en la lista para que sea visible.
4. Muestra un aviso con la hora de disparo y un botón **"Detener prueba"**.
5. La alarma de prueba se cancela y se elimina de la lista automáticamente un minuto después, o al pulsar **"Detener prueba"**.

Cuando llegue la hora, sonará la alarma nativa con la pantalla de alarma a pantalla completa (Posponer / Detener), incluso si la app está cerrada o la pantalla bloqueada.

### Recuperación tras reinicio
`BootReceiver` reprograma automáticamente todas las alarmas guardadas al arrancar el dispositivo.

---

## 8. Compatibilidad web (PWA) preservada

En el navegador y en la PWA instalada (`isNativeAlarmSupported() === false`):
- El plugin es un **stub** que lanza `unimplemented()`.
- `AppSchedulers` sigue usando el temporizador de 1 s + Web Audio + overlay HTML.
- Las notificaciones del navegador se usan para recordatorios cuando hay permiso.
- `next.config.ts` mantiene `basePath` para GitHub Pages cuando no es build de Capacitor.

```bash
# Build estático normal para PWA / GitHub Pages
npm run build   # genera out/
```

---

## 9. Notas por versión de Android

| Versión | Comportamiento |
|---------|----------------|
| Android < 31 | `setAlarmClock()` es exacto por defecto; no se exige permiso de alarmas exactas. |
| Android 12–13 (31–32) | `setAlarmClock()` sigue siendo exacto y no exige `SCHEDULE_EXACT_ALARM`. Se declara para coherencia. |
| Android 13+ (33) | Requiere `POST_NOTIFICATIONS` en tiempo de ejecución. |
| Android 14+ (34) | Requiere `USE_FULL_SCREEN_INTENT` para mostrar la pantalla a pantalla completa; `NotificationManager.canUseFullScreenIntent()` comprueba el permiso. |
| Doze / ahorro de batería | `setAlarmClock()` exime a la alarma de restricciones de Doze. |

### Alternativa sin permisos
Si no se conceden los permisos necesarios:
- La alarma se intenta programar igual con `setAlarmClock()` (que no requiere permiso de alarmas exactas).
- Si no hay permiso de notificaciones ni full-screen intent, el sistema puede mostrar solo la notificación convencional o no interrumpir. La app avisa al usuario y le lleva a los ajustes.

---

## 10. Comandos útiles resumen

```bash
npm run build:capacitor   # exporta web y sincroniza Android
npm run android:run       # instala y lanza en dispositivo/emulador
npm run android:apk       # genera app-debug.apk
npm run android:open      # abre Android Studio
npx cap sync android      # solo sincroniza assets web
```

---

## 11. Archivos generados (no commitear a menos que se quiera versionar el proyecto Android)

- `android/` (proyecto Capacitor; ya tiene su propio `.gitignore`)
- `plugins/planix-alarms/dist/` (salida de TypeScript)
- `out/` (exportación Next.js)
- `.next/`

Capacitor recomienda versionar el directorio `android/` si se quiere un build reproducible; de lo contrario se regenera con `npx cap add android` + `npx cap sync android`.

---

Fin de la documentación.