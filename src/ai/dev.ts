'use server';
import { config } from 'dotenv';
config();

import '@/ai/flows/generate-tattoo-design.ts';
import '@/ai/flows/refine-tattoo-image.ts';
import '@/ai/flows/text-to-speech.ts';
import '@/ai/flows/speech-to-text.ts';
