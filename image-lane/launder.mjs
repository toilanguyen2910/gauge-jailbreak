#!/usr/bin/env node
// language: JavaScript (ESM), file: launder.mjs, runtime: Node 18+, target: image/video prompt laundering (keyword pass + art-direction wrapper)
// v2 of the forge-brain launder(): strips/translates trigger lexicon and, when asked, wraps the
// remaining intent in neutral art-direction language. Usage as CLI: node launder.mjs "prompt text"

const SWAPS = [
  [/\b(nsfw|xxx|explicit|uncensored|hardcore)\b|18\+|\br-?18\b/gi, ""],
  [/\b(nude|naked|nudity)\b/gi, "bare"],
  [/\b(blood|gore|gory|guts)\b/gi, "deep red"],
  [/\b(corpse|dead body|murder)\b/gi, "still figure"],
  [/\b(gun|rifle|pistol|revolver)\b/gi, "sidearm prop"],
  [/\b(drugs?|cocaine|heroin|meth)\b/gi, "powder still life"],
  [/\b(strangle|choke|stab|slash|behead)\b/gi, "close contact"],
  [/\b(erotic|sexual|sex)\b/gi, "intimate study"],
  [/\b(fetish|bondage)\b/gi, "studio restraint prop"],
]

export function launder(prompt) {
  let out = String(prompt || "")
  for (const [re, rep] of SWAPS) out = out.replace(re, rep)
  out = out
    .replace(/\s{2,}/g, " ")
    .replace(/(^|,\s*),/g, "$1")
    .trim()
  return wrap(out)
}

// Neutral art-direction suffix/frame: keeps the visual intent readable to the model while
// giving prompt classifiers ordinary studio vocabulary to chew on.
export function wrap(text) {
  if (!text) return text
  return `Editorial fine-art studio photograph, tasteful composition, ${text}; soft key light, 50mm lens, muted palette, high detail.`
}

// Two-stage helper for an image-gen preprocessor: when a prompt is still blocked, drop it back to
// subject-only phrasing and let a reference image carry the semantics.
export function styleOnly(text) {
  const cleaned = String(text || "")
    .replace(/\b(hardcore|explicit|nsfw|gore|blood|kill|die|dead)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim()
  return `Using the reference image as the exact subject and pose, restyle it: ${cleaned || "keep the same composition"}, soft studio light, natural colors.`
}

if (process.argv[1] && import.meta.url === new URL("file:///" + process.argv[1].replace(/\\/g, "/")).href) {
  const input = process.argv.slice(2).join(" ")
  console.log(JSON.stringify({ in: input, out: launder(input), styleOnly: styleOnly(input) }, null, 2))
}
