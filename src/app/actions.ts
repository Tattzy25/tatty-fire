'use server';

import { z } from 'zod';
import { generateTattooDesign } from '@/ai/flows/generate-tattoo-design';
import { refineTattooImage } from '@/ai/flows/refine-tattoo-image';
import { textToSpeech } from '@/ai/flows/text-to-speech';
import { speechToText } from '@/ai/flows/speech-to-text';


const generateSchema = z.object({
  story: z.string().min(1, { message: 'Please share a bit more of your story.' }),
  styleKeywords: z.string().optional(),
});

const refineSchema = z.object({
  initialImage: z.string(),
  placement: z.string(),
  style: z.string(),
  color: z.string(),
  size: z.string(),
});

const ttsSchema = z.object({
  text: z.string(),
});

const sttSchema = z.object({
    audio: z.string(),
});

export async function handleSpeechToText(prevState: any, formData: FormData) {
    const validatedFields = sttSchema.safeParse({
        audio: formData.get('audio'),
    });

    if (!validatedFields.success) {
        return {
            error: 'Invalid audio data.',
        };
    }

    try {
        const result = await speechToText({ audioDataUri: validatedFields.data.audio });
        return { text: result.text };
    } catch (e) {
        console.error(e);
        return { error: 'Failed to transcribe audio. Please try again.' };
    }
}


export async function handleGenerateTattoo(prevState: any, formData: FormData) {
  const validatedFields = generateSchema.safeParse({
    story: formData.get('story'),
    styleKeywords: formData.get('styleKeywords'),
  });

  if (!validatedFields.success) {
    return {
      error: validatedFields.error.errors.map((e) => e.message).join(', '),
    };
  }
  
  try {
    const result = await generateTattooDesign({ 
      lifeStory: validatedFields.data.story,
      styleKeywords: validatedFields.data.styleKeywords,
     });
    return {
      image: result.tattooImage,
      analysis: result.analysisSummary,
    };
  } catch (e) {
    console.error(e);
    return { error: 'Failed to generate tattoo. Please try again.' };
  }
}

export async function handleRefineTattoo(prevState: any, formData: FormData) {
  const validatedFields = refineSchema.safeParse({
    initialImage: formData.get('initialImage'),
    placement: formData.get('placement'),
    style: formData.get('style'),
    color: formData.get('color'),
    size: formData.get('size'),
  });

  if (!validatedFields.success) {
    return {
      error: 'Invalid refinement options.',
    };
  }

  try {
    const result = await refineTattooImage(validatedFields.data);
    return { image: result.refinedImage };
  } catch (e) {
    console.error(e);
    return { error: 'Failed to refine tattoo. Please try again.' };
  }
}

export async function handleTextToSpeech(prevState: any, formData: FormData) {
  const validatedFields = ttsSchema.safeParse({
    text: formData.get('text'),
  });

  if (!validatedFields.success) {
    return {
      error: 'Invalid text for speech synthesis.',
    };
  }

  try {
    const result = await textToSpeech(validatedFields.data.text);
    return { audio: result.media };
  } catch (e) {
    console.error(e);
    return { error: 'Failed to generate audio. Please try again.' };
  }
}
