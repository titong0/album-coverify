# Generación de imágenes para album-coverify: análisis de costos y facilidad de uso

> Fecha del relevamiento: **30 de noviembre de 2026**. Los precios se tomaron de las páginas oficiales en esa fecha, salvo los marcados así:
> - **[3P]**: fuente de terceros o reseller.
> - **[no verif.]**: dato que no se pudo confirmar contra la fuente oficial.
> - **[est.]**: estimación propia.
>
> El mercado se movió mucho en 2026. Antes de implementar conviene volver a revisar el modelo elegido.

---

## 1. Qué es el proyecto y qué necesitaría de la generación de imágenes

### Estado actual del código (rama `V2`)

| Aspecto | Situación actual |
|---|---|
| Stack | Next.js 12 (Pages Router), React 18, TypeScript parcial y Tailwind. Deploy en Vercel (`album-coverify.vercel.app`). |
| Backend | **No hay.** No existe `pages/api/`, no se usan variables de entorno y no hay `fetch` a servicios externos. |
| Cómo funciona | El usuario sube una foto (máx. 2 MB, `imgFromInputEvent` en `src/utils.ts`), la recorta con `react-image-crop` y un `Drawer` (`src/Drawer.ts`) la compone en un `<canvas>` de **1000×1000** sobre fondos fijos (`public/assets/*_BG.png`). Ese canvas imita portadas conocidas: MBDTF, IGOR, Blonde, GKMC, TLOP y otras. Los textos se dibujan con fuentes propias (`public/fonts`). La descarga es un PNG que sale de `canvas.toBlob`. |
| Generación con IA | **No existe hoy.** Lo más cercano es `RemoveBgAlert`, que manda al usuario a remove.bg para quitar el fondo de la foto. |
| Monetización | Google AdSense (`pages/_document.js`). Es un proyecto personal con tráfico desconocido y sin cuentas de usuario. |

### Requisitos que salen de ese contexto

- **Formato:** cuadrado **1:1**. Alcanza con generar a **1024×1024** (~1 MP), porque el canvas es de 1000×1000. No hace falta 2K ni 4K, así que conviene siempre el precio del tier "1K / 1 MP".
- **Tipo de imagen.** Hay dos usos posibles y conviene separarlos:
  1. **Generar la "foto" o el fondo** que hoy sube el usuario, y que el canvas siga poniendo los textos con sus fuentes. En este caso el modelo **no** necesita escribir texto. Alcanza con un modelo barato y rápido.
  2. **Generar una portada original completa**, con artista y título dentro de la imagen. Acá la tipografía importa mucho y hace falta un modelo fuerte en texto: Ideogram, Nano Banana, Qwen-Image, Seedream, Recraft o FLUX 3/FLUX.2 pro.
- **Dónde corre:** **obligatoriamente en el servidor**, en una API Route de Next o un edge/worker. La API key no puede ir al cliente porque el sitio es público, anónimo y vive de publicidad.
- **Volumen:** no hay datos. Este análisis modela **100, 1.000 y 10.000 imágenes/mes**. Como el acceso es anónimo, el volumen real lo define **cuánto lo limitemos**: un free-for-all puede escalar sin control.
- **Restricción de moderación propia del proyecto.** Las plantillas imitan portadas reales de artistas famosos. Los prompts del estilo "portada estilo IGOR de Tyler, the Creator" o "Kanye en la portada" chocan con las políticas de **todos** los proveedores (figuras públicas y obras con copyright). OpenAI y Google son los que más rechazan. FLUX, Ideogram y Recraft, con su configuración por defecto, rechazan menos **[no verif.]**. Por eso conviene generar contenido **original** ("estilo", no "copia") y dejar que el canvas haga el resto.

---

## 2. Tabla comparativa

Precio por imagen 1:1 a ~1024×1024. El costo mensual es el precio por imagen × volumen, más planes y mínimos.

### 2.1 APIs directas de los creadores de modelos

| Proveedor / modelo | $/imagen 1K | Free tier / mínimo | Texto en imagen | Latencia | SDK / entrega | Licencia comercial | Notas |
|---|---|---|---|---|---|---|---|
| **Ideogram** 4.6 (Very Low / Low / Med / High) | **$0,008** / $0,03 / $0,06 / $0,10 | Créditos semanales en algunas cuentas free; recarga sin mínimo publicado | ★★★★★ (el mejor en tipografía) | ~5–15 s [no verif.] | REST sin SDK oficial; URL efímera (`exp`) | Comercial permitida, sin reclamo de propiedad [3P] | 10 requests concurrentes |
| Ideogram 3.0 (Turbo / Default / Quality) | $0,03 / $0,06 / $0,09 | — | ★★★★☆ | — | — | — | También en fal, Replicate y Runware al mismo precio |
| **Google** Nano Banana 2.1 (`gemini-nano-banana-2.1`) | $0,0336 (batch $0,0168) | **Sin free tier** | ★★★★☆ | ~5–20 s [no verif.] | `@google/genai`, base64 | Sin reclamo de propiedad; watermark SynthID | Hay reportes de 429 "limit: 0" en Tier 1 [3P] |
| Google Nano Banana Pro (`gemini-3-pro-image`) | $0,134 | No | ★★★★★ | 15–40 s | igual | igual | Caro para este uso |
| Google Imagen 4 | — | — | — | — | — | — | **Dado de baja en la Gemini API el 17/08/2026** |
| **OpenAI** `gpt-image-2.6-flare` | Se factura por tokens: $30/M tokens de imagen. Estimado de ~$0,006 (low) a ~$0,05–0,21 (high) [3P] | Sin free tier; tiers según lo gastado ($5 / $100 / $500) | ★★★★☆ | 10–60 s, hasta 2 min | SDK `openai` excelente; base64 | El output es tuyo | La moderación más estricta. `gpt-image-1`, `-1-mini` y `-1.5` dejan de existir en dic-2026; `gpt-image-2` el 10/02/2027 |
| **BFL** FLUX 3 Image / FLUX 3 Klein | $0,048 / **$0,009** | Sin free tier publicado; auto top-up desde $5 | FLUX 3: ★★★★☆ | 3–15 s, asíncrono (polling o webhook) | REST sin SDK; URL que **expira en 10 min y sin CORS** | Uso comercial vía API [no verif. la cláusula exacta] | Hasta 24 requests concurrentes |
| BFL FLUX.2 [pro] / [flex] / [max] | $0,03 / $0,05 / $0,07 | — | ★★★★☆ | — | — | — | — |
| **Recraft** V4.1 Flash V2 / V4.1 / V4.1 Pro | **$0,007** / $0,035 / $0,21 | Arranca en 0 créditos; $1 = 1.000 unidades, que no vencen | ★★★★☆ (diseño y texto) | ~5–15 s | API compatible con OpenAI (sirve el SDK `openai`) | Plan free: las imágenes son de Recraft. Plan pago: comerciales. Hay que **verificar** qué rige para la API | 100 img/min [3P] |
| **Stability** Core / SD3.5 Flash / Large / Ultra | $0,03 / $0,025 / $0,065 / $0,08 | **25 créditos gratis** | ★★☆☆☆ | 3–10 s | REST multipart, sin SDK JS | Te ceden los derechos del output | Quedó atrás en calidad de texto |
| ByteDance Seedream 5.0 Pro (BytePlus) | ~$0,045 [3P] | ? | ★★★★☆ | — | REST | — | Más fácil de usar vía agregadores |
| Alibaba Qwen-Image 2.1 Turbo / Pro | ~$0,016 / $0,04 [3P] | ? | ★★★★☆ (incluye CJK) | — | REST | Apache-2.0 (pesos) | — |
| Midjourney | — | — | — | — | **Sin API oficial** | — | Los wrappers de terceros violan sus términos |

### 2.2 Agregadores / hosts (una sola API key para muchos modelos)

| Host | Modelos baratos ($/img 1K) | Modelos buenos en texto ($/img 1K) | Free tier / mínimo | Rate limit inicial | Entrega del output | SDK JS | Notas |
|---|---|---|---|---|---|---|---|
| **fal.ai** | FLUX.1 schnell $0,003 · FLUX.2 Flash $0,005/MP · Z-Image Turbo $0,005/MP · FLUX.2 dev $0,012 | Ideogram v3 $0,03 / 0,06 / 0,09 · Qwen-Image $0,02 · Seedream 4.5 $0,04 · Nano Banana $0,0398 · Recraft v3 $0,04 | Créditos gratis de monto no publicado; los créditos vencen a los 365 días | **2 concurrentes** (sube a 40 según lo gastado). El excedente **se encola**, no se rechaza | URL en CDN, guardada **≥7 días** (configurable) | `@fal-ai/client` 1.11 (nov-2026, ~2M descargas/semana), con cola y webhooks | Badge de "Commercial use" por modelo. Incidentes en abr, may y sep 2026 |
| **Replicate** | **FLUX.2 klein 4B $0,001** · FLUX.1 schnell $0,003 · FLUX.2 dev $0,012 | Ideogram v3 $0,03 / 0,06 / 0,09 · Qwen-Image $0,025 · Qwen-Image-2 $0,035 · Seedream 4 $0,03 · Recraft v3/v4 $0,04 · Nano Banana $0,039 · gpt-image-2 low $0,012 | Crédito prepago obligatorio para cuentas nuevas (mínimo no publicado) | 600 predicciones/min | URL que **se borra a la hora** | `replicate` 1.4.0 (sin releases desde nov-2025) | Los modelos "official" están siempre calientes. Los de la comunidad tienen cold start. Permite explícitamente el uso comercial de FLUX dev |
| **Runware** | FLUX.2 klein 4B $0,0011 · schnell $0,002 · FLUX.1 dev ~$0,006 · FLUX 3 Klein ~$0,0012 (512²) | Ideogram 4.5/4.6 desde $0,008 · Ideogram v3 $0,03 · Seedream 5.5 $0,02 · Qwen-Image $0,012 | **$2 gratis** con email de empresa | No publicado | — | `@runware/sdk-js` (~28k descargas/semana, WebSocket) | El más barato en general, pero con menos tracción |
| **Together AI** | SDXL $0,0019 · Qwen-Image $0,0058 (a la menor resolución) | FLUX.2 pro $0,03 · Ideogram v3 $0,06 | Sin trial; **mínimo $15** en la primera compra | No documentado | URL o base64 | `together-ai` | Qwen-Image muy barato, pero el precio de lista es "a la menor resolución" |
| **DeepInfra** | schnell $0,002 · FLUX.1 dev $0,009 · FLUX.2 dev $0,01 | **FLUX.2 pro $0,015** (la mitad que en otros) · Seedream $0,04 | Sin free tier; prepago con tope de gasto | 200 concurrentes por modelo | URL | Solo HTTP | Su página de FLUX.1 dev dice **"non-commercial"**: evitar ese modelo ahí |
| **Cloudflare Workers AI** | **flux-1-schnell ≈$0,00063** · flux-2-klein-4b ≈$0,00115 | Leonardo lucid-origin ≈$0,03 (dice tener texto preciso, sin verificar) · phoenix ≈$0,026 | **10.000 neurons/día gratis**, equivale a ~**170 imágenes schnell/día** (~5.000/mes) | 720 requests/min | **base64 JPEG inline** | Binding de Workers o REST | flux-1-schnell no acepta parámetro de tamaño. Pasarse del free tier exige Workers Paid (~$5/mes [no verif.]) |
| **HF Inference Providers** | Lo mismo que fal y Replicate (precio sin markup) | ídem | **Usuarios free: $0** desde ~oct-2026. PRO: $2/mes de créditos | El del proveedor | bytes | `@huggingface/inference` | Solo enruta a fal, Replicate o WaveSpeed. No aporta nada sobre usar fal directo |
| **OpenRouter** | flux-3-image-klein $0,009 | flux-3-image $0,048 · Seedream 5.5 $0,02 · Qwen-Image-2.1-turbo $0,018 · Recraft v3 $0,04 | No verificado (posible fee al comprar créditos) | — | — | API estilo OpenAI | Útil si ya se usa para LLMs |
| Fireworks AI | — | — | — | — | — | — | **Sin modelos de imagen en su pricing actual.** Posiblemente discontinuado |

### 2.3 Self-host (pesos abiertos)

| Opción | $/imagen [est.] | 100 / 1.000 / 10.000 img/mes | Mantenimiento [est.] | Notas |
|---|---|---|---|---|
| **Modal** L4 + FLUX.2 klein 4B (Apache) o FLUX 3 Klein (gratis con facturación < $5M), con batching | ~$0,004 | $0 / $0 / ~$10 (después de los **$30/mes de crédito gratis**) | 6–12 h de setup + 1–3 h/mes | Si **cada** request arranca en frío: ~$0,021/img, o sea ~$180/mes a 10k |
| Modal H100 + Qwen-Image Lightning (Apache, el mejor en texto) | ~$0,017 batched / ~$0,13 en frío | $0 / $0 batched (~$100 en frío) / $140–1.280 | 3–6 h/mes a 10k | Cold starts de ~90 s con pesos de ~20B parámetros |
| RunPod Serverless / Baseten / Beam | Similar o más caro que Modal | — | ídem | RunPod L4 $0,75/h, 4090 $1,34/h |
| HF Inference Endpoints | Mala opción | — | — | Escala a cero recién después de >15 min ociosos; durante el arranque devuelve 502 |
| GPU dedicada (RunPod 4090 $0,34–0,89/h; Lambda A100 $1,99/h) | — | $200–650/mes si está siempre prendida | Alto | Solo conviene con uso continuo |
| **Oracle A1 Always Free (CPU)** | "Gratis" | Inviable | — | 30–60+ min por imagen FLUX a 1024 [est.]. Además le sacaría recursos a T3 Code y al agente en el host compartido |

Licencias de self-host:
- **FLUX.1 schnell, FLUX.2 klein 4B y Qwen-Image:** Apache-2.0.
- **FLUX 3 Klein:** gratis si la facturación es menor a $5M al año.
- **SD 3.5:** gratis si la facturación es menor a $1M al año.
- **FLUX.1 dev, FLUX.2 dev y klein 9B:** **no comerciales**. Hace falta licencia de BFL, con precio a cotizar.

**Conclusión sobre self-host:** a estos volúmenes **no ahorra plata frente a una API**. La API cuesta $0,10–$10/mes con klein 4B en Replicate o Runware, y el self-host agrega horas de mantenimiento, cold starts y la responsabilidad de filtrar contenido que exigen las licencias de BFL. Solo tendría sentido como ejercicio, o por arriba de ~50k imágenes/mes con tráfico sostenido.

---

## 3. Costo mensual a distintos volúmenes

Precio por imagen × volumen, sin contar reintentos. Para un usuario real conviene suponer **~2–3 generaciones por portada final**: la gente regenera.

| Escenario | Modelo / proveedor | $/img | 100/mes | 1.000/mes | 10.000/mes |
|---|---|---|---|---|---|
| Gratis | Cloudflare flux-1-schnell | ~$0,0006 | **$0** | **$0** | ~$8 (Workers Paid + excedente) |
| Ultra barato, sin texto | Replicate o Runware FLUX.2 klein 4B | $0,001 | $0,10 | $1 | $10 |
| Barato, sin texto | fal FLUX.2 Flash / Z-Image Turbo | $0,005 | $0,50 | $5 | $50 |
| Barato con algo de texto | Recraft V4.1 Flash V2 directo | $0,007 | $0,70 | $7 | $70 |
| **Texto bueno y barato** | **Ideogram 4.6 Very Low** (directo o Runware) | **$0,008** | **$0,80** | **$8** | **$80** |
| Texto bueno | BFL FLUX 3 Klein / OpenRouter | $0,009 | $0,90 | $9 | $90 |
| Texto bueno | fal Qwen-Image | $0,02 | $2 | $20 | $200 |
| Texto muy bueno | Ideogram v3 Turbo (fal / Replicate) | $0,03 | $3 | $30 | $300 |
| Texto muy bueno | Nano Banana 2.1 (Google directo) | $0,0336 | $3,36 | $33,60 | $336 |
| Premium | Ideogram 4.6 High / Nano Banana Pro | $0,10–0,134 | $10–13 | $100–134 | $1.000–1.340 |
| Self-host | Modal L4 klein, batched | ~$0,004 | $0 | $0 | ~$10 + 3–6 h/mes |

Costos adicionales que casi no mueven la aguja:
- **Almacenamiento:** solo hace falta si se quiere persistir la imagen. Con el diseño propuesto en la sección 5 no hace falta.
- **Ejecución de la API Route en Vercel:** si la ruta espera 5–30 s por imagen, cuenta como tiempo de función.

---

## 4. Top 3 recomendado para este proyecto

Criterio: **barato** y **fácil en el día a día** pesan igual.

### 🥇 1. fal.ai: el recomendado

- **Facilidad.** Es el mejor SDK del grupo: `@fal-ai/client` está activo (última versión del 14/11/2026), con cola, webhooks y reintentos. Además:
  - Los requests que exceden el límite se **encolan** en vez de fallar.
  - Las URLs duran **≥7 días**, cuando en Replicate se borran a la hora y en BFL a los 10 minutos.
  - No hay que gestionar cold starts.
- **Barato y flexible.** Con **una sola key** se puede usar un modelo de $0,003–0,005 (schnell, FLUX.2 Flash, Z-Image) para generar fondos o fotos sin texto. Para portadas con tipografía se cambia un string y se pasa a Ideogram v3 ($0,03), Qwen-Image ($0,02), Seedream o Nano Banana. Así se puede probar la calidad de texto con modelos distintos **sin integrar otro proveedor**.
- **Licencia.** Cada modelo indica "Commercial use" o "Research only".
- **Contras:**
  - Arranca con 2 requests concurrentes, aunque se encolan.
  - Tuvo un par de incidentes largos en 2026.
  - No se pudo confirmar el monto de los créditos gratis.
- **Costo estimado:** $0,30–$3 a 100/mes, $3–30 a 1.000/mes y $30–300 a 10.000/mes, según si se usa el modelo barato o el de texto.

### 🥈 2. Cloudflare Workers AI: el gratis para empezar

- **Barato.** Es el único con un free tier real y recurrente: 10k neurons por día, unas **170 imágenes flux-1-schnell por día** sin pagar. Cubre todo el escenario de 100 y 1.000/mes en $0.
- **Facilidad.** Funciona con REST (token de cuenta) llamado desde la API Route de Vercel, o como un Worker. Devuelve **base64 inline**, así que no hay URLs que venzan ni problemas de CORS con el canvas.
- **Contras:**
  - Catálogo chico.
  - Los modelos gratis (schnell, klein 4B) escriben texto mal.
  - flux-1-schnell no deja elegir el tamaño.
  - El único modelo que dice tener "texto preciso" (lucid-origin) cuesta ~$0,03, igual que en fal.
  - Al agotar el cupo diario devuelve error, así que hay que manejar el fallback.
- **Cuándo elegirlo:** si se implementa el **uso 1** (generar solo la foto o el fondo y que el canvas ponga el texto) y se quiere gastar $0.

### 🥉 3. Ideogram API directa: la mejor relación texto/precio

- **Barato.** Ideogram 4.6 "Very Low" cuesta **$0,008**: es la opción más barata del mercado con tipografía de primer nivel. Para el **uso 2** (portada completa con artista y título) es lo más eficiente.
- **Facilidad:**
  - El modelo hace bien lo difícil, que es escribir el texto correcto, y eso ahorra regeneraciones.
  - No tiene SDK JS. Es REST simple, con 10 requests concurrentes.
  - Las URLs son efímeras: hay que descargar la imagen enseguida.
- **Contras:**
  - Suma un proveedor más.
  - Moderación y licencia "comercial permitida" confirmadas solo vía terceros.
- **Alternativa equivalente:** Runware ofrece Ideogram 4.5/4.6 desde $0,008, junto con klein 4B a $0,0011, con una sola key. Es el más barato en general, pero tiene SDK y comunidad más chicos.

### Descartados, y por qué

| Opción | Motivo |
|---|---|
| OpenAI | La moderación más estricta del mercado, y este proyecto vive de imitar portadas de artistas reales. Precio por tokens poco predecible. Deprecaciones constantes (tres modelos dados de baja en 2026). |
| Google | Sin free tier, reportes de 429 en Tier 1, rechaza celebridades e Imagen 4 ya no está. Nano Banana se puede probar igual vía fal. |
| BFL directo | URLs de 10 minutos sin CORS y sin SDK. Mismos modelos disponibles en fal, Replicate y OpenRouter. |
| Stability | Peor en texto y no más barato. |
| HF Inference Providers | Desde octubre de 2026 no tiene créditos gratis y solo revende fal o Replicate. |
| Replicate | Muy buena opción, con klein 4B a $0,001, modelos oficiales calientes y uso comercial de FLUX explícito. Queda **cuarta** porque su SDK lleva un año sin releases y las URLs se borran a la hora. Es un buen plan B si fal falla. |
| Self-host | Sin ahorro real a este volumen. Agrega 1–6 h/mes de mantenimiento y cold starts. El host Oracle sin GPU es inviable. |

### Recomendación concreta

1. **Empezar por fal.ai** con un modelo barato para el uso 1. Agregar Ideogram v3 Turbo **en fal** para el uso 2, y comparar en un spike contra Qwen-Image y Nano Banana, que están en el mismo SDK.
2. **Si el gasto preocupa:** usar Cloudflare para el uso 1 (gratis) y fal o Ideogram solo para portadas con texto.
3. **Poner un tope duro de gasto desde el día 1.** Las alertas de presupuesto no frenan el gasto. Ver la sección 5.4.

---

## 5. Cómo se integraría fal.ai en el código actual (diseño, sin implementar)

### 5.1 Encaje con la arquitectura existente

Hoy toda imagen del usuario entra por un mismo camino: `imgFromInputEvent` → `URL.createObjectURL(file)` → `srcUrl` → `Drawer.drawScalableImage` / `imgBg` → `canvas.toBlob` → descarga.

Una imagen generada tiene que entrar **por el mismo camino, como `Blob` same-origin**. Hay un detalle técnico importante: `loadAndCacheImage` (`src/utils.ts`) crea `new Image()` **sin `crossOrigin`**. Si se dibuja una URL de fal.ai o Replicate directamente, el canvas queda "tainted" y `canvas.toBlob` **falla**, con lo que se rompe la descarga. La solución:
- Que la API Route **descargue la imagen en el servidor** y devuelva los bytes.
- Que el cliente la convierta con `URL.createObjectURL(blob)`, igual que un archivo subido.

Así no hace falta storage propio y la URL del proveedor nunca llega al canvas.

```
[Editor (cliente)]
   └─ <GenerateImageInput>  (prompt + botón "Generar", junto a DetailedImageHandler)
         │ POST /api/generate { prompt, kind: "photo" | "cover", aspect }
         ▼
[pages/api/generate.ts  (Vercel, server)]
   1. valida input (longitud, kind permitido)
   2. rate-limit por IP + captcha (Turnstile)  ← protección de costo
   3. fal.subscribe(modelo según kind, { prompt, image_size: "square_hd" })
   4. fetch(result.images[0].url) → bytes
   5. responde image/jpeg|png
         ▼
[cliente] blob → URL.createObjectURL → changeOneValue("srcUrl", url) → redibuja canvas
```

### 5.2 Archivos que se tocarían

| Archivo | Cambio |
|---|---|
| `package.json` | Agregar `@fal-ai/client`, solo en el servidor. |
| `pages/api/generate.ts` (nuevo) | API Route. Lee `process.env.FAL_KEY`, elige el modelo según `kind` (por ejemplo, uno barato para `photo` e Ideogram v3 para `cover`, con los nombres exactos del catálogo de fal) y devuelve los bytes de la imagen. Fija el tamaño (1024×1024 o el aspecto que pida cada editor, por ejemplo 800/1100 en Graduation). |
| `src/utils.ts` | Nueva función `imgFromGeneration(prompt, opts): Promise<string>` que hace el `fetch` a `/api/generate` y devuelve `URL.createObjectURL(blob)`. Es la contraparte de `imgFromInputEvent`. |
| `components/Inputs/GenerateImageInput.tsx` (nuevo) | Textarea más botón, con estados de carga y error. Recibe el mismo `setSrcUrl` / `changeOneValue` que ya usan `SimpleImage` y `DetailedImageHandler`. Opcionalmente se integra como subcomponente `DetailedImageHandler.Generate`, siguiendo el patrón existente (`SizeHandler`, etc.). |
| `components/Editors/*Editor.tsx` | Agregar `<GenerateImageInput>` en los editores donde tenga sentido. No hace falta cambiar nada del `Drawer`. |
| `.gitignore` | Agregar `.env*.local`. Hoy solo ignora `.next` y `node_modules`. |
| Vercel → Environment Variables | `FAL_KEY`, y si se usa Cloudflare también `CF_ACCOUNT_ID` / `CF_API_TOKEN`. **Nunca en el repo.** En local van en `.env.local`. |

### 5.3 Puntos de operación diaria

- **Timeouts.** Los modelos rápidos tardan 2–7 s y entran en una función normal. Ideogram Quality o gpt-image pueden pasar los 25–45 s. Hay dos caminos:
  - Subir `maxDuration` de la ruta. Hay que verificar el límite del plan de Vercel.
  - Usar la cola de fal (`fal.queue.submit` + polling desde el cliente, o webhook) para no tener la función abierta.
- **Proxy oficial.** fal tiene un proxy para Next.js (`@fal-ai/server-proxy`) que permite llamar desde el cliente sin exponer la key. **[no verif.]** si soporta Next 12. Igual, la ruta propia del punto 5.1 es preferible, porque centraliza el rate limit y evita el problema de CORS del canvas.
- **Moderación.** Hay que capturar los errores de contenido bloqueado y mostrar un mensaje claro ("probá con una descripción sin nombres de artistas reales"). También conviene prefiltrar nombres propios obvios.
- **Fallback.** Si fal devuelve un error 5xx, se puede reintentar una vez, o caer a Replicate o Cloudflare detrás de la misma interfaz `generateImage(kind, prompt)`. Si la abstracción se diseña así desde el principio, cambiar de proveedor es cambiar un archivo.
- **Versionado de modelos.** Conviene dejar el nombre del modelo en una constante o variable de entorno (`IMAGE_MODEL_PHOTO`, `IMAGE_MODEL_COVER`). En 2026 OpenAI dio de baja tres modelos de imagen y Google uno, así que hay que poder cambiarlo sin deploy de código.

### 5.4 Control de costos (imprescindible en un sitio anónimo)

1. **Rate limit por IP**: por ejemplo, 5 generaciones/día con Upstash Redis o Vercel KV, que tienen tier gratis. Agregar **Cloudflare Turnstile** (gratis) antes de generar.
2. **Tope global diario** en la propia ruta, con un contador en KV. Si se supera, la ruta devuelve 429. Además, **límite de gasto o auto-recarga apagada** en la cuenta del proveedor, porque las alertas de presupuesto no cortan el gasto.
3. **Modelo barato por defecto** y el modelo caro solo para la portada con texto, o al final del flujo.
4. Loguear `modelo`, `latencia` y `costo estimado` por request para revisar el gasto real cada mes.

### 5.5 Mejora adyacente barata

Los mismos proveedores ofrecen **remoción de fondo**: BiRefNet o rembg en fal y Replicate, por fracciones de centavo. Con eso se reemplaza el `RemoveBgAlert` que hoy manda al usuario a remove.bg, en las 8 plantillas que lo necesitan, usando la misma API Route. Puede ser un primer paso más útil y barato que la generación completa.

### 5.6 Riesgo a revisar aparte

El sitio tiene AdSense y está en Vercel. Si está en el **plan Hobby**, sus términos son para uso no comercial. Sumar una API paga hace más visible ese tema, así que conviene revisarlo antes de escalar.

---

## 6. Fuentes (consultadas el 30/11/2026)

**APIs directas**
- OpenAI: [pricing](https://developers.openai.com/api/docs/pricing) · [image generation guide](https://developers.openai.com/api/docs/guides/image-generation) · [deprecations](https://developers.openai.com/api/docs/deprecations) · [rate limits](https://developers.openai.com/api/docs/guides/rate-limits) · estimaciones de terceros: [Segmind](https://www.segmind.com/models/gpt-image-2.6-flare/pricing), [kie.ai](https://kie.ai/blog/gpt-image-2-6-pricing)
- Google: [Gemini API pricing](https://aistudio.google.com/docs/pricing) · [deprecations](https://aistudio.google.com/docs/deprecations) · [rate limits](https://aistudio.google.com/docs/rate-limits) · [hilo del foro sobre 429](https://discuss.ai.google.dev/t/free-tier-api-image-generation/177423)
- Black Forest Labs: [pricing](https://bfl.ai/pricing) · [docs pricing](https://docs.bfl.ml/quick_start/pricing.md) · [credits](https://docs.bfl.ml/account_management/credits_billing.md) · [integration guidelines](https://docs.bfl.ml/api_integration/integration_guidelines.md) · [API terms](https://bfl.ai/legal/flux-api-service-terms) · [licencias self-host](https://bfl.ai/pricing/licensing) · [FLUX 3 Klein](https://bfl.ai/blog/flux-3-image-klein) · [licencia non-commercial](https://bfl.ai/legal/non-commercial-license-terms)
- Stability: [pricing](https://docs.stability.ai/pricing) · [rate limits](https://kb.stability.ai/knowledge-base/api-key-rate-limit-information) · [ToS](https://stability.ai/terms-of-service) · [licencia](https://stability.ai/license)
- Ideogram: [API pricing](https://ideogram.ai/pricing/?pricing_tab=api) · [licensing](https://ideogram.ai/licensing/) · [API ToS](https://ideogram.ai/legal/api-tos)
- Recraft: [API pricing](https://www.recraft.ai/docs/api-reference/pricing) · [derechos comerciales](https://www.recraft.ai/docs/plans-and-billing/commercial-rights-ownership-and-copyright)
- Seedream [3P]: [Atlas Cloud](https://www.atlascloud.ai/de/blog/ai-updates/seedream-5-0-pro-price) · Qwen-Image: [blog de Alibaba Cloud](https://www.alibabacloud.com/blog/qwen-image-2-1-pro-and-turbo-apis-are-live-one-7b-model-to-generate-edit-and-cut-out_603679), [Model Studio](https://www.alibabacloud.com/help/en/model-studio/qwen-image-3-0) · Midjourney sin API [3P]: [aifreeapi](https://www.aifreeapi.com/en/posts/midjourney-api-guide.md)

**Agregadores**
- fal: [pricing](https://fal.ai/pricing) · [FAQ](https://fal.ai/docs/model-apis/faq) · [status](https://status.fal.ai/default/history/1) · páginas `llms.txt` de [Ideogram v3](https://fal.ai/models/fal-ai/ideogram/v3/llms.txt), [Qwen-Image](https://fal.ai/models/fal-ai/qwen-image/llms.txt), [FLUX.2 pro](https://fal.ai/models/fal-ai/flux-2-pro/llms.txt) y [Recraft v3](https://fal.ai/models/fal-ai/recraft/v3/text-to-image/llms.txt)
- Replicate: [pricing](https://replicate.com/pricing) · [retención de datos](https://replicate.com/docs/topics/predictions/data-retention) · [rate limits](https://replicate.com/docs/topics/predictions/rate-limits) · [official models](https://replicate.com/docs/topics/models/official-models) · [crédito prepago](https://replicate.com/changelog/2025-07-29-prepaid-credit) · [FLUX dev, uso comercial](https://replicate.com/black-forest-labs/flux-dev)
- Runware: [pricing](https://runware.ai/pricing) · [modelos](https://runware.ai/docs/models/bfl-flux-1-schnell.md)
- Together: [pricing](https://www.together.ai/pricing) · [créditos](https://docs.together.ai/docs/billing-credits) · [imágenes](https://docs.together.ai/docs/images-overview)
- DeepInfra: [pricing](https://deepinfra.com/pricing) · [FLUX-1-dev](https://deepinfra.com/black-forest-labs/FLUX-1-dev)
- Cloudflare: [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [limits](https://developers.cloudflare.com/workers-ai/platform/limits/) · [flux-1-schnell](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/) · [lucid-origin](https://developers.cloudflare.com/workers-ai/models/lucid-origin/)
- Hugging Face: [Inference Providers pricing](https://huggingface.co/docs/inference-providers/pricing) · [text-to-image](https://huggingface.co/docs/inference-providers/tasks/text-to-image)
- OpenRouter: [comparación de modelos de imagen](https://openrouter.ai/blog/insights/image-generation-models-compared/) · Fireworks: [pricing](https://fireworks.ai/pricing) · WaveSpeed: [pricing](https://wavespeed.ai/pricing)

**Self-host**
- [Modal pricing](https://modal.com/pricing) · [Modal cold starts](https://modal.com/docs/guide/cold-start) · [memory snapshots](https://modal.com/blog/mem-snapshots) · [FLUX 3× más rápido](https://modal.com/blog/flux-3x-faster)
- [RunPod serverless](https://www.runpod.io/serverless-api) · [RunPod pricing](https://www.runpod.io/pricing) · [Baseten](https://www.baseten.co/pricing/) · [Beam](https://www.beam.cloud/pricing) · [HF Inference Endpoints](https://huggingface.co/docs/inference-endpoints/pricing) · [Lambda](https://lambda.com/pricing)
- Benchmarks [3P]: [JarvisLabs](https://jarvislabs.ai/ai-faqs/best-gpu-for-flux) · [PyTorch + diffusers](https://pytorch.org/blog/torch-compile-and-diffusers-a-hands-on-guide-to-peak-performance/) · [Baseten, Qwen-Image](https://www.baseten.co/blog/sub-second-image-generation-flux2-and-qwen-image/) · [fastsdcpu](https://github.com/rupeshs/fastsdcpu) · [FLUX en CPU](https://zenn.dev/syoyo/articles/a2779def150fbb)
- Licencias: [FLUX.1 dev](https://huggingface.co/black-forest-labs/FLUX.1-dev/blob/main/LICENSE.md) · [FLUX.2 klein 4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B) · [Qwen-Image-2512](https://huggingface.co/Qwen/Qwen-Image-2512) · [HiDream-I1](https://huggingface.co/HiDream-ai/HiDream-I1-Fast)

### Datos que no se pudieron verificar y conviene confirmar antes de decidir

- Costo real por imagen de `gpt-image-2.6-flare`.
- Créditos gratis iniciales de fal.ai, BFL y Recraft.
- Si los outputs de la API de Recraft siguen la regla de propiedad de su plan pago.
- Cláusulas exactas de propiedad del output en BFL e Ideogram.
- Precio de Imagen 4 en Replicate y fal (posiblemente ya no esté disponible).
- Precio de Workers Paid en Cloudflare.
- Todas las latencias son aproximadas: hay que medirlas en un spike con los 2–3 modelos finalistas y prompts reales de portadas.
