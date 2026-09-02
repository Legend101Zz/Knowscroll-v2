// Verify the H3 endpoints and their LIVE schemas before spending anything (D-007, D-018, Q9).
//
// The founding prompt locks the product to fal-ai/minimax-h3-turbo/*, but research found the
// alias renders no price and that minimax/h3-max-turbo/reference-to-video 404s. This spike
// costs nothing: it reads the OpenAPI schema for each candidate slug and reports which exist
// and what fields they actually take.
import { record, ok, bad, info } from './_spike.mjs';

const SLUGS = [
  'fal-ai/minimax-h3-turbo/text-to-video',
  'fal-ai/minimax-h3-turbo/image-to-video',
  'fal-ai/minimax-h3-turbo/reference-to-video',
  'minimax/h3-max-turbo/text-to-video',
  'minimax/h3-max-turbo/image-to-video',
  'minimax/h3-max-turbo/reference-to-video',
  'minimax/h3-max/reference-to-video',
];

const out = {};
for (const slug of SLUGS) {
  const url = `https://fal.ai/api/openapi/queue/openapi.json?endpoint_id=${encodeURIComponent(slug)}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!res.ok) {
      bad(`${slug} — HTTP ${res.status}`);
      out[slug] = { exists: false, status: res.status };
      continue;
    }
    const spec = await res.json();
    const schemas = spec.components?.schemas ?? {};
    const inputName = Object.keys(schemas).find((k) => /Input$/.test(k));
    const outputName = Object.keys(schemas).find((k) => /Output$/.test(k));
    const input = schemas[inputName] ?? {};
    const output = schemas[outputName] ?? {};
    const props = input.properties ?? {};
    const field = (n) => {
      const p = props[n];
      if (!p) return null;
      return {
        type: p.type ?? (p.anyOf ? p.anyOf.map((a) => a.type).join('|') : '?'),
        enum: p.enum ?? undefined,
        default: p.default ?? undefined,
        max: p.maxLength ?? p.maximum ?? undefined,
        min: p.minLength ?? p.minimum ?? undefined,
      };
    };
    out[slug] = {
      exists: true,
      inputSchema: inputName,
      required: input.required ?? [],
      hasAspectRatio: Boolean(props.aspect_ratio),
      fields: Object.fromEntries(
        ['prompt', 'duration', 'resolution', 'aspect_ratio', 'image_url', 'end_image_url', 'prompt_expansion_mode', 'seed', 'sync_mode', 'enable_safety_checker']
          .map((n) => [n, field(n)])
          .filter(([, v]) => v)
      ),
      outputFields: Object.keys(output.properties ?? {}),
    };
    ok(`${slug}`);
    info(`required: ${(input.required ?? []).join(', ') || '(none)'}`);
    info(`aspect_ratio present: ${Boolean(props.aspect_ratio)}   output: ${Object.keys(output.properties ?? {}).join(', ')}`);
    if (props.resolution?.enum) info(`resolution: ${props.resolution.enum.join('|')} default=${props.resolution.default}`);
    if (props.duration) info(`duration: ${props.duration.minimum}..${props.duration.maximum} default=${props.duration.default}`);
    if (props.prompt?.maxLength) info(`prompt maxLength: ${props.prompt.maxLength}`);
  } catch (e) {
    bad(`${slug} — ${e.message}`);
    out[slug] = { exists: false, error: e.message };
  }
}

record('fal-h3-schema', { slugs: out });
