'use server';

/**
 * @fileOverview This file defines a Genkit flow for refining a tattoo image based on user preferences.
 *
 * refineTattooImage - A function that takes an initial tattoo image and refinement options, and returns a refined tattoo image.
 * RefineTattooImageInput - The input type for the refineTattooImage function.
 * RefineTattooImageOutput - The return type for the refineTattooImage function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const RefineTattooImageInputSchema = z.object({
  initialImage: z
    .string()
    .describe(
      'The initial tattoo image as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.'
    ),
  placement: z.string().describe('The desired placement of the tattoo on the body.'),
  style: z.string().describe('The desired style of the tattoo (e.g., minimalist, traditional).'),
  color: z.string().describe('The desired color scheme of the tattoo.'),
  size: z.string().describe('The desired size of the tattoo (e.g., small, medium, large).'),
});
export type RefineTattooImageInput = z.infer<typeof RefineTattooImageInputSchema>;

const RefineTattooImageOutputSchema = z.object({
  refinedImage: z
    .string()
    .describe(
      'The refined tattoo image as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.'
    ),
});
export type RefineTattooImageOutput = z.infer<typeof RefineTattooImageOutputSchema>;

export async function refineTattooImage(input: RefineTattooImageInput): Promise<RefineTattooImageOutput> {
  return refineTattooImageFlow(input);
}

const refineTattooImageFlow = ai.defineFlow(
  {
    name: 'refineTattooImageFlow',
    inputSchema: RefineTattooImageInputSchema,
    outputSchema: RefineTattooImageOutputSchema,
  },
  async (input) => {
    const { media } = await ai.generate({
      model: 'googleai/gemini-2.0-flash-preview-image-generation',
      prompt: [
        { media: { url: input.initialImage } },
        { text: `Refine the given tattoo image based on the following specifications: Placement: ${input.placement}, Style: ${input.style}, Color: ${input.color}, Size: ${input.size}. Generate a new image that incorporates these refinements.` },
      ],
       config: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    });
    
    if (!media.url) {
        throw new Error("The AI failed to generate a refined image.");
    }
    
    return {
      refinedImage: media.url
    };
  }
);
