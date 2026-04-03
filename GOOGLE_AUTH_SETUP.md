# Configurar inicio de sesión con Google en movIA

Si ves **"Error 401: invalid_client"** o **"The OAuth client was not found"**, necesitas crear credenciales reales en Google Cloud Console.

## Pasos detallados

### 1. Ir a Google Cloud Console
Abre en tu navegador: **https://console.cloud.google.com/**

### 2. Crear un proyecto
- Clic en el selector de proyectos (arriba)
- "Nuevo proyecto"
- Nombre: `movIA` (o el que prefieras)
- Crear

### 3. Configurar pantalla de consentimiento OAuth
- Menú (≡) > **APIs y servicios** > **Pantalla de consentimiento de OAuth**
- Tipo de usuario: **Externo**
- Crear
- Nombre de la aplicación: `movIA`
- Correo de asistencia: tu email
- Guardar y continuar (puedes omitir el resto)

### 4. Crear credenciales OAuth
- Menú > **APIs y servicios** > **Credenciales**
- **+ Crear credenciales** > **ID de cliente de OAuth**
- Tipo de aplicación: **Aplicación de escritorio**
- Nombre: `movIA`
- **Crear**

### 5. Descargar el archivo JSON
- En la tabla de credenciales, clic en el ID de cliente que acabas de crear
- Clic en **Descargar JSON**
- Se descargará un archivo como `client_secret_XXXXX.json`

### 6. Colocar el archivo en movIA
- Renombra el archivo a: **`client_secrets.json`**
- Cópialo a la carpeta del proyecto movIA (donde está `main.py`)

Ruta ejemplo:
```
...\MOVIA CURSOR\client_secrets.json
```

### 7. Listo
- Cierra y vuelve a ejecutar movIA
- Haz clic en "Google"
- Se abrirá el navegador para iniciar sesión

## Solución de problemas

- **Error 401**: Las credenciales no están configuradas o el archivo está en la carpeta incorrecta.
- **"OAuth client was not found"**: El `client_id` en el JSON no es válido. Asegúrate de usar el archivo descargado de Google, no la plantilla.
