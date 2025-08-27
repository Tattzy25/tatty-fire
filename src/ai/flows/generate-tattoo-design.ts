'use server';

/**
 * @fileOverview Generates a tattoo design based on a user's life story.
 *
 * - generateTattooDesign - A function that generates a tattoo design based on the user's life story.
 * - GenerateTattooDesignInput - The input type for the generateTattooDesign function.
 * - GenerateTattooDesignOutput - The return type for the generateTattooDesign function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import wav from 'wav';

const GenerateTattooDesignInputSchema = z.object({
  lifeStory: z
    .string()
    .describe('A detailed description of the user\'s life story.'),
  tattooStyle: z.string().optional().describe('The desired style of the tattoo.'),
  tattooPlacement: z
    .string()
    .optional()
    .describe('The desired placement of the tattoo on the body.'),
});
export type GenerateTattooDesignInput = z.infer<typeof GenerateTattooDesignInputSchema>;

const GenerateTattooDesignOutputSchema = z.object({
  tattooImage: z
    .string()
    .describe(
      'A data URI containing the generated tattoo image in Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.' + //
        'The actual image generated here is very large and unoptimized (~1MB).'
    ),
  analysisSummary: z.string().describe('A summary of the key moments and emotions from the life story.'),
});

export type GenerateTattooDesignOutput = z.infer<typeof GenerateTattooDesignOutputSchema>;

export async function generateTattooDesign(input: GenerateTattooDesignInput): Promise<GenerateTattooDesignOutput> {
  return generateTattooDesignFlow(input);
}

const analyzeLifeStoryTool = ai.defineTool({
  name: 'analyzeLifeStory',
  description: 'Analyzes a life story to identify key moments, emotions, and themes that would translate well into a tattoo design.',
  inputSchema: z.object({
    lifeStory: z.string().describe('The life story to analyze.'),
  }),
  outputSchema: z.string().describe('A summary of the key moments and emotions from the life story.'),
},
async (input) => {
  const { text } = await ai.generate({
    prompt: `Analyze the following life story and identify key moments, emotions, and themes that would translate well into a tattoo design.  Focus on identifying specific images or symbols that would be meaningful.  Output a concise summary:

${input.lifeStory}`,
    model: 'googleai/gemini-2.5-flash',
  });
  return text;
});

const generateTattooImagePrompt = ai.definePrompt({
  name: 'generateTattooImagePrompt',
  input: {schema: GenerateTattooDesignInputSchema},
  output: {schema: GenerateTattooDesignOutputSchema},
  tools: [analyzeLifeStoryTool],
  prompt: `Based on the user's life story and the analysis, generate a tattoo design.

Life Story: {{{lifeStory}}}
Tattoo Style: {{{tattooStyle}}}
Tattoo Placement: {{{tattooPlacement}}}

Analysis Summary: {{await tools.analyzeLifeStory({lifeStory: lifeStory})}}

Create a tattoo image that represents the user's journey. Return the image as a data URI.
`,
});

const generateTattooDesignFlow = ai.defineFlow(
  {
    name: 'generateTattooDesignFlow',
    inputSchema: GenerateTattooDesignInputSchema,
    outputSchema: GenerateTattooDesignOutputSchema,
  },
  async input => {
    const analysisSummary = await analyzeLifeStoryTool({ lifeStory: input.lifeStory });

    const { media } = await ai.generate({
      model: 'googleai/imagen-4.0-fast-generate-001',
      prompt: `Based on the user's life story and the analysis, generate a tattoo design. Life Story: ${input.lifeStory}. Tattoo Style: ${input.tattooStyle}. Tattoo Placement: ${input.tattooPlacement}. Analysis Summary: ${analysisSummary}. Create a tattoo image that represents the user's journey.`,
    });

    return {
      tattooImage: media.url,
      analysisSummary: analysisSummary,
    };
  }
);
