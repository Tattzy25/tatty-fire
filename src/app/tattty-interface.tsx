'use client';

import { useEffect, useState, useTransition } from 'react';
import { useFormState } from 'react-dom';
import Image from 'next/image';
import { handleGenerateTattoo, handleRefineTattoo } from './actions';
import { useToast } from '@/hooks/use-toast';

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/icons';
import LoadingAnimation from '@/components/loading-animation';
import TattooResults from '@/components/tattoo-results';
import { Sparkles, Bot } from 'lucide-react';

type AppState = 'initial' | 'loading' | 'results' | 'refining';

export default function TatttyInterface() {
  const { toast } = useToast();
  const [appState, setAppState] = useState<AppState>('initial');

  const [generateState, generateAction] = useFormState(handleGenerateTattoo, { error: null, image: null, analysis: null });
  const [refineState, refineAction] = useFormState(handleRefineTattoo, { error: null, image: null });

  const [isPending, startTransition] = useTransition();

  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);

  useEffect(() => {
    if (generateState.error) {
      toast({ variant: 'destructive', title: 'Error', description: generateState.error });
      setAppState('initial');
    }
    if (generateState.image && generateState.analysis) {
      setCurrentImage(generateState.image);
      setAnalysis(generateState.analysis);
      setAppState('results');
    }
  }, [generateState, toast]);
  
  useEffect(() => {
    if (refineState.error) {
      toast({ variant: 'destructive', title: 'Error', description: refineState.error });
      setAppState('results');
    }
    if (refineState.image) {
      setCurrentImage(refineState.image);
      setAppState('results');
    }
  }, [refineState, toast]);

  const onRefine = (formData: FormData) => {
    if (!currentImage) return;
    formData.append('initialImage', currentImage);
    setAppState('refining');
    startTransition(() => {
       refineAction(formData);
    });
  };

  const onReset = () => {
    setAppState('initial');
    setCurrentImage(null);
    setAnalysis(null);
  }

  const renderContent = () => {
    switch (appState) {
      case 'loading':
        return <LoadingAnimation />;
      case 'refining':
      case 'results':
        return (
          <TattooResults
            image={currentImage!}
            analysis={analysis!}
            onRefine={onRefine}
            isRefining={appState === 'refining'}
            onReset={onReset}
          />
        );
      case 'initial':
      default:
        return (
          <form action={(formData) => { setAppState('loading'); startTransition(() => generateAction(formData)); }} className="w-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl font-bold">
                <Bot className="text-primary" /> TaTTTy is listening...
              </CardTitle>
              <CardDescription>
                Share your life story, a cherished memory, or a powerful emotion. I&apos;ll transform your words into a unique tattoo design that tells your tale.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid w-full gap-2">
                <Label htmlFor="story">Your Story</Label>
                <Textarea
                  id="story"
                  name="story"
                  placeholder="Tell me about a journey, a struggle, a triumph... What story do you want your ink to tell?"
                  rows={8}
                  required
                  minLength={50}
                  className="bg-background/50"
                />
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" disabled={isPending} className="w-full">
                <Sparkles className="mr-2 h-4 w-4" />
                Generate My Tattoo
              </Button>
            </CardFooter>
          </form>
        );
    }
  };

  return (
    <Card className="w-full max-w-2xl shadow-2xl shadow-primary/10 overflow-hidden">
       <div className="p-2 bg-card-foreground/5 flex justify-center items-center gap-2 text-foreground/80">
        <Logo className="h-6 w-6 text-primary" />
        <h1 className="text-xl font-bold tracking-wider">TaTTTy</h1>
       </div>
       <div className="relative">
          {renderContent()}
       </div>
    </Card>
  );
}
