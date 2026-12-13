# Publicar Album Coverify en Cloudflare Pages

El sitio público es [Album Coverify](https://album-coverify.pages.dev). Pages sirve el export de Next desde `out/` y reenvía `/api/*` y `/p/*` al Worker privado por el binding `API`. Las 20 tapas se editan en el dispositivo. La primera carga de una foto puede descargar modelos de MediaPipe. Los editores no llaman a `/api/generate`.

## Salida del sampler y las tapas nuevas

Este cambio es de frontend. El Worker y el esquema de D1 ya desplegados se conservan. No se necesitan códigos, migraciones de la base ni generaciones pagas para probar una tapa.

1. Anotar el ID del despliegue actual de producción en Pages y el commit que se va a publicar. Mantener disponible Vercel durante el cambio.
2. Desde la raíz, con Node 26 y npm, ejecutar la verificación local. Instalar desde el lockfile en un directorio limpio.

   ```sh
   npm ci
   npm run check:release
   ```

   Incluye pruebas, export estático, TypeScript, los enlaces de las páginas y sus recursos, empaquetado de Pages Functions y simulación del Worker. No publica cambios.
3. Para publicar con autorización, usar el mismo export verificado. Comprobar que la cuenta sea la del proyecto y que la rama de producción sea `main`.

   ```sh
   npx wrangler whoami
   (cd cf-pages && npx wrangler pages deploy ../out --project-name album-coverify --branch main)
   npm run check:live
   ```

   El chequeo público falla si sigue el sitemap anterior, faltan páginas o recursos, hay versiones mezcladas, las canónicas están mal, falla la redirección de /tlop o no responde el estado del Worker. Comparar el ID de build con el de la prueba local.
4. Abrir los nueve enlaces de [los avisos](avisos-tapas.md) en una ventana privada. Probar en teléfono y escritorio con una foto nueva. Revisar el recorte, Frame, la descarga o el menú de compartir y volver al sampler. En A Great Chaos probar también Grillz y Reset. Confirmar que una pestaña abierta antes de publicar permite volver a editar. Recién entonces responder los pedidos.
5. Ante un fallo que impida editar o guardar, pausar los avisos, restaurar el despliegue anterior en Pages y verificar la portada y un editor anterior, por ejemplo `/editors/igor`. La verificación de la versión nueva debe fallar tras ese rollback. No revertir la base ni el Worker por un problema del frontend.

Las redirecciones de `public/_redirects` resuelven las rutas cortas históricas dentro de Pages. Los enlaces ya compartidos en el dominio de Vercel siguen dependiendo de ese proyecto. Cuando se decida trasladar ese tráfico, configurar allí la redirección conservando ruta y parámetros y comprobar enlaces reales antes de retirar el sitio anterior.

El origen canónico está en `src/site.ts`. Si cambia, actualizar también `public/sitemap.xml`, `public/robots.txt`, los enlaces de los avisos y la base de enlaces del script de promociones.

## Prueba local sin cuenta

Con Node 26 y npm se puede probar también la API local.

```sh
npm ci
npm run build:static
npx tsc --noEmit        # tras `npm run build` (next-env.d.ts importa .next/types)
npx tsc -p worker --noEmit
npm run cf:dev
```

`cf:dev` recompila e inicia Wrangler en modo local con `AI_PROVIDER=mock`: devuelve
los mismos bytes que recibe, aplica las migraciones de D1 locales (`wrangler d1 migrations apply DB --local`)
y usa D1 y limitación de peticiones locales. No requiere iniciar sesión. Para pruebas con códigos promocionales,
crear un `.dev.vars` (ignorado por Git) con `PROMO_PEPPER=<valor aleatorio>`. Desde otra terminal:

```sh
curl -i http://localhost:8787/contact
curl -f -F 'image=@foto.jpg;type=image/jpeg' -F pose=true -F laugh=false \
  http://localhost:8787/api/generate -o resultado.jpg
```

`POST /api/generate` acepta JPEG o PNG cuadrados de menos de 512 píxeles por lado (el cliente envía 510 × 510)
y 1 500 000 bytes. Comprueba el tipo declarado, la firma y las dimensiones.
`pose` y `laugh` son `true` o `false`; si faltan, valen `false`. Sin cambio de pose
se ignora `laugh`. No se admiten prompts del cliente. El auxiliar `src/aiGenerate.ts`
recorta al centro y envía un JPEG de 510 × 510. Quien lo llama debe liberar la URL
devuelta con `URL.revokeObjectURL` cuando ya no necesite dibujar la imagen.
`aiGenerate` acepta `promoCode` opcional y lanza `AiGenerateError` con `kind`
(`budget_exhausted` con `resetsAt`, `promo_invalid`, `rate_limited` o `failed`); `getStatus()` consulta
`/api/status` y `checkPromoCode()` consulta `/api/promo/check`. Todavía no hay interfaz.

## Caché y cambios de versión

- Los chunks bajo `/_next/static/` cambian de URL al cambiar su contenido o la
  compilación. `public/_headers` les da un año de caché con `immutable`.
- El HTML conserva `public, max-age=0, must-revalidate`: el navegador revalida con
  el `ETag` y puede reutilizar una copia sin descargarla otra vez. La API envía
  `Cache-Control: no-store` tanto en los resultados como en los errores.
- El despliegue es atómico **por versión**: el código y el manifiesto de archivos
  se publican juntos. La propagación entre ubicaciones no es simultánea. Una
  pestaña abierta puede pedir un chunk de la versión anterior; si falla su carga,
  la aplicación recarga una sola vez por compilación y pestaña (`sessionStorage`).

## Configuración y costes

| Variable o binding | Uso |
|---|---|
| `ASSETS` | Archivos de `out/`. |
| `AI_PROVIDER` | `cloudflare` por defecto; `mock` solo para pruebas. |
| `AI` | Workers AI llama a `@cf/black-forest-labs/flux-2-klein-4b` con `input_image_0`, prompt fijo, semilla y salida de 1024 × 1024. El modelo exige entradas de menos de 512 píxeles, así que el Worker rechaza las de 512 o más. |
| `IP_LIMIT` | Unas cinco peticiones por minuto por IP y ubicación de Cloudflare. El identificador numérico del limitador debe ser único en la cuenta. |
| `DB` (D1) | Base de datos `album-coverify` con las tablas `daily_usage` y `promo_codes` (`migrations/`). Sin `database_id` en `wrangler.jsonc`: Wrangler 4 la crea sola en el primer despliegue. Sustituye al antiguo KV `GENERATIONS` y a `DAILY_CAP`, que se han eliminado. |
| `NEURONS_PER_GENERATION` | 110 por defecto: una entrada de menos de 512 px y una salida de 1024 × 1024. |
| `PUBLIC_DAILY_NEURONS` | 6000 por defecto: tope diario de las generaciones públicas. |
| `TOTAL_DAILY_NEURONS` | 8000 por defecto: tope diario total; las generaciones con código promocional pueden usarlo entero. |
| `ACCOUNT_DAILY_NEURONS_GUARD` | 9500 por defecto. Solo actúa si existen `CF_ANALYTICS_TOKEN` y `CF_ACCOUNT_ID` (ver abajo). |
| `PROMO_LIMIT` | Límite de intentos con código por IP (10 por minuto). El `namespace_id` (8422) debe ser único en la cuenta. |
| `PROMO_PEPPER` | Secreto obligatorio para usar códigos: clave del HMAC-SHA256 con el que se guardan. |
| `CF_ANALYTICS_TOKEN` / `CF_ACCOUNT_ID` | Opcionales: guardia de la cuenta entera (ver abajo). |
| `TURNSTILE_SECRET` | Secreto opcional. Si está configurado, cada solicitud necesita `turnstileToken` válido. Antes de activarlo, configurar el widget para el dominio y conectar la clave pública en la futura interfaz. Sin secreto se omite la verificación. |

## Presupuesto de neuronas

Workers AI cobra en neuronas y el plan gratuito da 10 000 al día (00:00 UTC) para **toda la cuenta**.
El Worker lleva su propio presupuesto diario en D1 (`daily_usage(day, public_neurons, promo_neurons)`, `day` = fecha UTC):

- Antes de llamar al modelo se **reserva** `NEURONS_PER_GENERATION` con una única sentencia `INSERT … ON CONFLICT DO UPDATE … WHERE … RETURNING`.
  La condición se evalúa dentro de la propia escritura, así que las peticiones concurrentes no pueden superar el tope.
- Públicas: `public_neurons` ≤ `PUBLIC_DAILY_NEURONS` y `public + promo` ≤ `TOTAL_DAILY_NEURONS`.
  Con código promocional: solo `public + promo` ≤ `TOTAL_DAILY_NEURONS`. Así las 2 000 neuronas de diferencia quedan reservadas a los códigos.
- Si el proveedor falla se **devuelven** las neuronas (y el uso del código).
- Al agotarse: `429 {error, code:"daily_budget_exhausted", resetsAt}` con un mensaje en inglés para mostrar al usuario.
- `GET /api/status` → `{available, publicRemainingNeurons, generationsLeftApprox, resetsAt}` (`Cache-Control: no-store`),
  para mostrar «quedan X portadas hoy» y desactivar el botón.
- **Guardia opcional de la cuenta**: con el secreto `CF_ANALYTICS_TOKEN` y la variable `CF_ACCOUNT_ID`, el Worker consulta la API GraphQL de
  Analytics (`aiInferenceAdaptiveGroups`, `sum { totalNeurons }`, día UTC actual) y rechaza cuando el total ≥ `ACCOUNT_DAILY_NEURONS_GUARD`
  (9500), porque otros proyectos comparten esas 10 000. El resultado se guarda unos 60 s en memoria. Si falta el token o la consulta falla,
  se omite la guardia y se escribe un aviso en el log: nunca bloquea a los usuarios. El token solo necesita el permiso de cuenta
  **Account Analytics: Read**. Poner `CF_ACCOUNT_ID` en `vars` de `wrangler.jsonc` (no es secreto).
  Los datos de Analytics tienen algo de retraso; es un freno de seguridad, no un límite exacto.

## Códigos promocionales

- Formato personal (`--emails`): el código es lo que va antes del `@` (y antes de un `+tag`), en minúsculas, p. ej. `juan.perez`.
  Si dos correos dan el mismo código, el segundo recibe `juan.perez2`. El CSV de salida tiene `email,code,link`; el link es corto (`/p/juan.perez`) y el Worker redirige a `/editors/agc?code=juan.perez`.
  Es deliberadamente adivinable: el riesgo está acotado por los usos de cada código, el límite de intentos por IP y el tope diario.
- Formato aleatorio (`--count`): `xxxx-xxxx-xxxx` en base32 (60 bits), para lotes anónimos.
- Al validar se pasa a minúsculas y se quitan los espacios.
- En D1 solo se guarda `HMAC-SHA256(PROMO_PEPPER, código normalizado)` en hexadecimal; una filtración de la base no revela códigos.
  Si se pierde o cambia `PROMO_PEPPER`, todos los códigos emitidos dejan de valer.
  La columna `label` es solo para el propietario (nombre del lote); no guardar correos.
- Todo se valida en el servidor. `POST /api/generate` acepta el campo multipart opcional `promoCode`: limita los intentos por IP
  (`PROMO_LIMIT`), consume un uso de forma atómica (`UPDATE … WHERE uses_left > 0 AND expires_at > ahora RETURNING`), reserva del
  presupuesto TOTAL y devuelve `X-Promo-Uses-Left`. Código inexistente, caducado o agotado: el mismo `403 {code:"promo_invalid"}`.
  Si no queda presupuesto o falla el proveedor, se devuelve el uso.
- `POST /api/promo/check` con `{"promoCode":"…"}` → `{valid, usesLeft}`; limitado por IP y no consume usos.

### Crear, enviar y revocar

Ejecutar en la máquina del propietario, con `PROMO_PEPPER` igual al secreto del Worker y **fuera del repositorio**
(el script se niega a escribir dentro de él):

```sh
export PROMO_PEPPER='…'   # desde el gestor de secretos; no guardarlo en el repo
# códigos personales, uno por correo (un correo por línea, o CSV con el correo en la primera columna)
node scripts/mint-promo-codes.mjs --emails /ruta/absoluta/emails.txt --uses 3 --days 45 \
  --label "email-2026-12" --out /ruta/absoluta/fuera/del/repo/codes.csv
# o un lote de códigos aleatorios
node scripts/mint-promo-codes.mjs --count 50 --uses 3 --days 45 \
  --label "lote-anonimo" --out /ruta/absoluta/fuera/del/repo/random.csv
```

Genera `codes.csv` (`email,code,link,uses,expires`; los únicos códigos en claro, permisos 600) y `codes.sql` (solo hashes). Muestra el comando,
pero **no lo ejecuta**; revisar y aplicarlo:

```sh
npx wrangler d1 execute album-coverify --remote --file /ruta/absoluta/fuera/del/repo/codes.sql
```

Enviar cada código por el canal elegido (correo, mensaje…) y borrar o cifrar el CSV cuando ya no haga falta.
`--label` solo admite letras, dígitos, espacio y `. _ : -`.

Revocar un lote entero (deja `uses_left = 0`):

```sh
node scripts/mint-promo-codes.mjs --revoke-label "email-2026-12" --out /ruta/absoluta/fuera/del/repo/revoke.sql
npx wrangler d1 execute album-coverify --remote --file /ruta/absoluta/fuera/del/repo/revoke.sql
```

Para revisar el uso sin ver códigos: `npx wrangler d1 execute album-coverify --remote --command "SELECT label, count(*), sum(uses_left) FROM promo_codes GROUP BY label"`.

## Primer despliegue (solo cuando lo autorice el propietario)

1. En Cloudflare, crear un token restringido a la cuenta con **Workers Scripts: Edit**,
   **D1: Edit** y acceso a Workers AI. La aplicación invoca el modelo
   mediante el binding `AI`, sin token en tiempo de ejecución. Facilitar
   `CLOUDFLARE_API_TOKEN` al proceso desde un gestor de secretos; si hay varias cuentas,
   seleccionar la correcta mediante `CLOUDFLARE_ACCOUNT_ID` en el entorno. No guardar
   esos valores en el repositorio. Comprobar en la cuenta la disponibilidad y el coste
   del modelo antes de habilitar generación real.
2. Wrangler 4 crea la base D1 `DB` automáticamente en el primer `wrangler deploy` (no hay `database_id` en el archivo).
   Después de ese despliegue, aplicar las migraciones en remoto:

   ```sh
   npx wrangler d1 migrations apply DB --remote
   ```

   Hasta aplicarlas, las generaciones y `/api/status` devolverán 503. Si el Worker ya estaba desplegado con el KV `GENERATIONS`,
   ese namespace queda sin uso y puede borrarse a mano desde el panel de Cloudflare.
3. Secretos obligatorios y opcionales (uno aleatorio de al menos 32 caracteres para el pepper; guardarlo también en el gestor de secretos del propietario,
   porque el script de acuñado lo necesita):

   ```sh
   npx wrangler secret put PROMO_PEPPER
   npx wrangler secret put CF_ANALYTICS_TOKEN   # opcional; token con «Account Analytics: Read»
   ```

   Para la guardia de cuenta, añadir también `"CF_ACCOUNT_ID": "<id de la cuenta>"` a `vars` en `wrangler.jsonc`.
   Con Turnstile, además:

   ```sh
   npx wrangler secret put TURNSTILE_SECRET
   ```

   Antes de activar Turnstile, configurar el widget para el dominio y conectar la clave pública en la futura interfaz.
   Si Wrangler ofrece crear el Worker porque todavía no existe, confirmar solo al iniciar el despliegue autorizado.
4. Publicar código y archivos juntos:

   ```sh
   npm run cf:deploy
   ```

   Verificar `/`, `/editors/igor`, los encabezados de un chunk, `/api/status` y una generación
   real antes de cambiar el tráfico. No desconectar Vercel durante la prueba.
5. Para AdSense, añadir el dominio propio en **Workers → Settings → Domains & Routes
   → Add → Custom Domain**, en una zona gestionada por Cloudflare. Coordinar el cambio
   DNS con la retirada del destino anterior. Copiar la línea exacta facilitada por
   AdSense en `public/ads.txt`, volver a desplegar y comprobar que `https://DOMINIO/ads.txt`
   devuelve ese texto con estado 200 antes de pedir la verificación en AdSense.

## Referencia del dominio público

- La única URL pública es **https://album-coverify.pages.dev** (proyecto de Pages `album-coverify`, configurado en `cf-pages/`).
- Pages sirve el export estático (`out/`) y las funciones `cf-pages/functions/api/[[path]].ts` y `cf-pages/functions/p/[[path]].ts`
  reenvían `/api/*` y `/p/*` al Worker `album-coverify` por *service binding* (interno, mismo origen, sin CORS).
- El Worker tiene `workers_dev: false` y `preview_urls: false`: no se puede llamar directo desde internet, solo a través de Pages.
- Orden de deploy cuando cambia la API: primero `npm run cf:deploy` (Worker), después `npm run cf:deploy:pages` (sitio + funciones).
  Si solo cambia el sitio, alcanza con `npm run cf:deploy:pages`.
- Links personales de promo: `https://album-coverify.pages.dev/p/<código>` → `/editors/agc?code=<código>`.
