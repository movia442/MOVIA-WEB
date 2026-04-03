# buildozer.spec - Para generar el APK de movIA con todas las dependencias incluidas.
# Uso: buildozer android debug
# Las dependencias de requirements.txt (incl. google-auth-oauthlib, requests) se instalan al construir.

[app]
title = movIA
package.name = movia
package.domain = org.movia
source.dir = .
source.include_exts = py,kv,task,json,wav
source.main = main.py
version = 0.1
requirements = python3,kivy==2.3.0,mediapipe,opencv-python,numpy,google-auth-oauthlib,google-auth-httplib2,requests,Pillow
orientation = portrait
fullscreen = 0

[buildozer]
log_level = 2
warn_on_root = 1

[android]
permissions = CAMERA,INTERNET
android.accept_sdk_license = True
