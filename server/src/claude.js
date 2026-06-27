import Anthropic from '@anthropic-ai/sdk';

const MODEL = process.env.CLAUDE_MODEL || 'claude-opus-4-8';

let client = null;
function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) {
    const err = new Error(
      'ANTHROPIC_API_KEY is not set. Copy server/.env.example to server/.env and add your key.'
    );
    err.status = 503;
    throw err;
  }
  if (!client) client = new Anthropic();
  return client;
}

// JSON schema for the readings extracted from a test-strip photo.
// Numbers may be null when a pad is unreadable / not present on the strip.
const READING_SCHEMA = {
  type: 'object',
  properties: {
    free_chlorine: { type: ['number', 'null'], description: 'Free chlorine in ppm (mg/L)' },
    ph: { type: ['number', 'null'], description: 'pH value' },
    total_alkalinity: { type: ['number', 'null'], description: 'Total alkalinity in ppm' },
    total_hardness: { type: ['number', 'null'], description: 'Total/calcium hardness in ppm' },
    cyanuric_acid: { type: ['number', 'null'], description: 'Cyanuric acid (stabilizer) in ppm' },
    bromine: { type: ['number', 'null'], description: 'Bromine in ppm, if the strip measures it' },
    confidence: {
      type: 'string',
      enum: ['low', 'medium', 'high'],
      description: 'How confident the color-to-value match is overall',
    },
    notes: {
      type: 'string',
      description: 'Short note on reading quality, e.g. glare, unclear pads, strip type guessed',
    },
  },
  required: [
    'free_chlorine',
    'ph',
    'total_alkalinity',
    'total_hardness',
    'cyanuric_acid',
    'bromine',
    'confidence',
    'notes',
  ],
  additionalProperties: false,
};

/**
 * Analyze a test-strip photo and extract water-chemistry readings.
 * @param {Buffer} imageBuffer raw image bytes
 * @param {string} mediaType e.g. "image/jpeg"
 * @returns {Promise<object>} validated readings matching READING_SCHEMA
 */
export async function analyzeStrip(imageBuffer, mediaType) {
  const anthropic = getClient();
  const data = imageBuffer.toString('base64');

  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: mediaType, data },
          },
          {
            type: 'text',
            text:
              'This is a photo of a swimming-pool water test strip. Compare each color pad ' +
              'against a typical pool test-strip reference chart and estimate the value for each ' +
              'parameter. Read in standard pool units (ppm for chlorine/alkalinity/hardness/' +
              'cyanuric acid/bromine). If a pad is missing or unreadable, return null for it. ' +
              'Set "confidence" based on lighting and color clarity.',
          },
        ],
      },
    ],
    output_config: {
      format: { type: 'json_schema', schema: READING_SCHEMA },
    },
  });

  const textBlock = response.content.find((b) => b.type === 'text');
  if (!textBlock) throw new Error('No readings returned from the model.');
  return JSON.parse(textBlock.text);
}

/**
 * Produce treatment advice for a sample given the pool's static context.
 * @param {object} sample stored readings
 * @param {object} pool static pool info
 * @returns {Promise<string>} markdown advice
 */
export async function getAdvice(sample, pool) {
  const anthropic = getClient();

  const fmt = (v, unit) => (v === null || v === undefined ? 'not measured' : `${v} ${unit}`);

  const poolLines = [
    `Name: ${pool.name || 'Pool'}`,
    pool.volume_liters ? `Volume: ${pool.volume_liters} L` : null,
    pool.surface_type ? `Surface: ${pool.surface_type}` : null,
    pool.sanitizer_type ? `Sanitizer: ${pool.sanitizer_type}` : null,
    pool.location ? `Location: ${pool.location}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const readingLines = [
    `Free chlorine: ${fmt(sample.free_chlorine, 'ppm')}`,
    `pH: ${sample.ph ?? 'not measured'}`,
    `Total alkalinity: ${fmt(sample.total_alkalinity, 'ppm')}`,
    `Total hardness: ${fmt(sample.total_hardness, 'ppm')}`,
    `Cyanuric acid: ${fmt(sample.cyanuric_acid, 'ppm')}`,
    `Bromine: ${fmt(sample.bromine, 'ppm')}`,
  ].join('\n');

  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 2048,
    thinking: { type: 'adaptive' },
    system:
      'You are a knowledgeable pool-maintenance advisor. Give practical, safe, step-by-step ' +
      'treatment advice for a home pool owner. When you can, give approximate chemical dosing ' +
      'using the pool volume. Always remind the owner to add chemicals gradually, re-test after ' +
      'circulating, and never mix chemicals. Keep it concise and use Markdown with short sections.',
    messages: [
      {
        role: 'user',
        content:
          `Here is my pool:\n${poolLines}\n\n` +
          `Latest water test (taken ${sample.taken_at}):\n${readingLines}\n\n` +
          `Tell me whether the water is balanced, what is out of range, and exactly what to do ` +
          `to correct it. If everything looks good, say so.`,
      },
    ],
  });

  return response.content
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('\n')
    .trim();
}
