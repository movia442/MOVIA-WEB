# Guía de Deploy - MOVIA en Vercel

## 1. Instalar Git (si no lo tienes)

Descarga e instala Git desde: https://git-scm.com/download/win

Después de instalar, cierra y vuelve a abrir la terminal.

---

## 2. Inicializar Git y conectar a GitHub

### 2.1 Crear repositorio en GitHub

1. Ve a https://github.com/new
2. Nombre del repositorio: `movia` (o el que prefieras)
3. Deja **"Public"** y **no** marques "Add a README"
4. Clic en **Create repository**

### 2.2 Inicializar Git y subir código

Abre la terminal en la carpeta del proyecto y ejecuta:

```bash
cd "c:\Users\benzm\OneDrive\Documentos\UNITEC-INGENIERIA SISTEMAS COMPUTACIONALES\ACTIVIDADES CUATRIMESTRALES\11_ONCEAVO CUATRIMESTRE ACT\MOVIA CURSOR"

# Inicializar Git
git init

# Agregar todos los archivos
git add .

# Primer commit
git commit -m "Initial commit: MOVIA Web app"

# Renombrar rama a main (si es necesario)
git branch -M main

# Conectar al repositorio (reemplaza TU_USUARIO y TU_REPO con tus datos)
git remote add origin https://github.com/TU_USUARIO/TU_REPO.git

# Subir a GitHub
git push -u origin main
```

Cuando Git te pida credenciales, usa tu usuario de GitHub y un **Personal Access Token** como contraseña (no tu contraseña normal). Crea uno en: GitHub → Settings → Developer settings → Personal access tokens.

---

## 3. Deploy en Vercel

### 3.1 Conectar el proyecto

1. Ve a https://vercel.com e inicia sesión (o crea cuenta con GitHub)
2. Clic en **"Add New..."** → **"Project"**
3. Importa tu repositorio de GitHub
4. **Importante:** En **Root Directory**, haz clic en **Edit** y selecciona `web`
5. Vercel detectará automáticamente Vite. Configuración:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
6. Si usas variables de entorno (ej. `VITE_GOOGLE_CLIENT_ID`), añádelas en **Environment Variables**
7. Clic en **Deploy**

### 3.2 Después del deploy

Tu app estará en: `https://tu-proyecto.vercel.app`

---

## 4. Conectar dominio personalizado en Vercel

### 4.1 Añadir dominio

1. En el dashboard de Vercel, abre tu proyecto
2. Ve a **Settings** → **Domains**
3. En el campo, escribe tu dominio (ej. `miempresa.com` o `app.miempresa.com`)
4. Clic en **Add**

### 4.2 Configurar DNS

Vercel te mostrará los registros DNS que debes configurar en tu proveedor de dominio (GoDaddy, Namecheap, Cloudflare, etc.):

**Opción A: Usar subdominio (ej. `app.tudominio.com`)**
- Añade un registro **CNAME**:
  - **Name:** `app` (o el subdominio que prefieras)
  - **Value:** `cname.vercel-dns.com`

**Opción B: Usar dominio raíz (ej. `tudominio.com`)**
- Añade un registro **A**:
  - **Name:** `@`
  - **Value:** `76.76.21.21`
- Añade un registro **CNAME** para www:
  - **Name:** `www`
  - **Value:** `cname.vercel-dns.com`

### 4.3 Verificar

Los cambios DNS pueden tardar hasta 48 horas (normalmente 5–15 minutos). Vercel verificará automáticamente y activará HTTPS.

### 4.4 Resumen de pasos comunes

| Proveedor | Dónde configurar |
|-----------|------------------|
| GoDaddy | My Products → Domains → DNS |
| Namecheap | Domain List → Manage → Advanced DNS |
| Cloudflare | DNS → Records |
| Google Domains | DNS → Custom records |

---

## 5. Variables de entorno (si usas Google Sign-In)

En Vercel → Settings → Environment Variables, añade:

| Name | Value |
|------|-------|
| `VITE_GOOGLE_CLIENT_ID` | Tu Client ID de Google Cloud Console |

En Google Cloud Console, añade tu dominio de Vercel a "Authorized JavaScript origins":
- `https://tu-proyecto.vercel.app`
- `https://tudominio.com` (si usas dominio)

---

## 6. Actualizaciones futuras

Para subir cambios:

```bash
git add .
git commit -m "Descripción del cambio"
git push
```

Vercel desplegará automáticamente cada push a `main`.
