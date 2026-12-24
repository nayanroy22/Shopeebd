import { GoogleGenAI } from '@google/genai';
import type { CallTranscriptLine, Order, Product } from '../src/types.ts';

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getAudioClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export async function generateChatReply(params: {
  customerName: string;
  userMessage: string;
  history: { sender: string; text: string }[];
  products: Product[];
}): Promise<string> {
  const ai = getClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }

  const catalogSummary = params.products
    .map(
      (p) =>
        `[${p.businessName}] ${p.name} (${p.unit}): ৳${p.price}${p.originalPrice ? ` (was ৳${p.originalPrice})` : ''}, Brand: ${p.brand}, Stock: ${p.stock}`,
    )
    .join('\n');

  const conversation = params.history
    .slice(-8)
    .map((m) => `${m.sender === 'customer' ? 'Customer' : 'ShoppeeBD Agent'}: ${m.text}`)
    .join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction: `You are the friendly customer support assistant for ShoppeeBD, Bangladesh's all-in-one multi-business digital marketplace serving every type of business: Grocery, Medicine & Pharmacy, Restaurant & Hot Food, Electronics, Cosmetics & Beauty, Household & Living, Photocopy & Print Studio, Fashion & Apparel, Books & Digital, and Sports & Auto.
Reply concisely (2-3 sentences max). Match the customer's language automatically: if they write in Bangla or Banglish, reply warmly in natural Bangla; if in English, reply in crisp English.
Key policies you must know accurately:
- Instant Delivery (30–60 mins): Available for Grocery, Medicine & Pharmacy, and Restaurant orders via our OWN in-house rider fleet "ShoppeeBD Express" (৳50 inside Dhaka metro).
- Standard Nationwide Delivery: ৳60 inside Dhaka, ৳120 outside Dhaka, Free over ৳3,500 (via Pathao, Steadfast, REDX, Paperfly, Courier Fast, CarryBee).
- Pharmacy / Antibiotics (Rx Required): Customers MUST upload a valid doctor's prescription photo using the "Upload Prescription (Rx)" button. Our pharmacist reviews it and sends an itemized Price Quotation directly, which the customer can approve for instant delivery.
- Photocopy & Print Studio: Customers can calculate B&W/Color print & spiral binding costs right inside the Photocopy page and order online.
- Cash on Delivery, bKash, Nagad, and Card accepted nationwide.

Catalog:
${catalogSummary}`,
    input: `Customer name: ${params.customerName}
Recent conversation:
${conversation}
Latest customer message: ${params.userMessage}`,
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Empty response received from AI chat service.');
  }
  return text;
}

export interface GeneratedCallResult {
  outcome: 'Confirmed' | 'Cancelled' | 'Not Answered' | 'No Result';
  durationSec: number;
  summary: string;
  transcript: CallTranscriptLine[];
}

export async function generateCallConfirmation(params: {
  order: Order;
  language: 'Bangla' | 'English';
  agentName: string;
  openingScript: string;
  customerIntentHint?: 'confirm' | 'cancel' | 'reschedule' | 'auto';
}): Promise<GeneratedCallResult> {
  const ai = getClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }

  const itemSummary = params.order.items
    .map((i) => `${i.name} (${i.variant}) x${i.qty}`)
    .join(', ');

  const hintInstruction =
    params.customerIntentHint === 'confirm'
      ? 'The customer confirms the order politely.'
      : params.customerIntentHint === 'cancel'
        ? 'The customer asks to cancel the order politely.'
        : params.customerIntentHint === 'reschedule'
          ? 'The customer asks to be called back later.'
          : 'Pick a realistic outcome based on the customer fraud delivery rate: high delivery rate (>=80%) usually confirms; low (<65%) may cancel or not answer.';

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction: `You simulate an outbound AI Order Confirmation phone call placed by ${params.agentName} from ShoppeeBD multi-business marketplace.
Language of dialogue and summary: ${params.language}.
If language is Bangla, write speaker text in natural Bangladeshi Bangla and include an English translation in "translation".
If language is English, keep translation empty string.
Keep the dialogue realistic, short (4-6 lines total), warm, and focused on confirming the order items, total ৳ amount, and delivery address.
${hintInstruction}`,
    input: `Order No: ${params.order.orderNo}
Customer: ${params.order.customerName}
Phone: ${params.order.phone}
City/Address: ${params.order.address}, ${params.order.city}
Items: ${itemSummary}
Total COD: ৳${params.order.total}
Fraud Delivery Rate: ${params.order.fraudRate ?? 92}%
Opening script inspiration: ${params.openingScript}`,
    generation_config: { thinking_level: 'low' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          outcome: {
            type: 'string',
            enum: ['Confirmed', 'Cancelled', 'Not Answered', 'No Result'],
          },
          durationSec: { type: 'integer' },
          summary: { type: 'string' },
          transcript: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                speaker: { type: 'string', enum: ['agent', 'customer'] },
                text: { type: 'string' },
                translation: { type: 'string' },
              },
              required: ['speaker', 'text'],
            },
          },
        },
        required: ['outcome', 'durationSec', 'summary', 'transcript'],
      },
    },
    store: false,
  });

  const raw = interaction.output_text?.trim();
  if (!raw) {
    throw new Error('Empty call analysis returned from AI service.');
  }
  const parsed = JSON.parse(raw) as GeneratedCallResult;
  return {
    outcome: parsed.outcome || 'No Result',
    durationSec: Math.max(8, Math.min(180, Number(parsed.durationSec) || 28)),
    summary: parsed.summary || 'Call completed.',
    transcript: Array.isArray(parsed.transcript) ? parsed.transcript : [],
  };
}

export async function synthesizeCallSpeech(params: {
  text: string;
  voice: string;
  language: 'Bangla' | 'English';
}): Promise<string> {
  const audioAi = getAudioClient();
  if (!audioAi) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }

  const allowedVoices = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];
  const voice = allowedVoices.includes(params.voice) ? params.voice : 'Kore';

  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [
      {
        type: 'text',
        text: params.text.slice(0, 600),
        annotations: [
          {
            type: 'speech_metadata',
            style: 'Warm, polite e-commerce order confirmation phone agent from ShoppeeBD',
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: params.language === 'Bangla' ? 'bn-BD' : 'en-US',
          voice,
        },
      ],
    },
    store: false,
  });

  const data = interaction.output_audio?.data;
  if (!data) {
    throw new Error('Speech synthesis did not return audio data.');
  }
  return data;
}
