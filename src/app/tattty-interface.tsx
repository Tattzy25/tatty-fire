'use client';

import { useEffect, useState, useActionState, useRef } from 'react';
import { handleGenerateTattoo, handleRefineTattoo } from './actions';
import { useToast } from '@/hooks/use-toast';

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/icons';
import LoadingAnimation from '@/components/loading-animation';
import TattooResults from '@/components/tattoo-results';
import { Sparkles, Bot, Mic, Waves } from 'lucide-react';

type AppState = 'initial' | 'listening' | 'loading' | 'results' | 'refining';

export default function TatttyInterface() {
  const { toast } = useToast();
  const [appState, setAppState] = useState<AppState>('initial');
  const [story, setStory] = useState('');
  const [story2, setStory2] = useState('');

  const [generateState, generateAction, isGenerating] = useActionState(handleGenerateTattoo, { error: null, image: null, analysis: null });
  const [refineState, refineAction, isRefining] = useActionState(handleRefineTattoo, { error: null, image: null });

  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (isGenerating) setAppState('loading');
    else if (generateState.error) {
      toast({ variant: 'destructive', title: 'Error', description: generateState.error });
      setAppState('initial');
    } else if (generateState.image && generateState.analysis) {
      setCurrentImage(generateState.image);
      setAnalysis(generateState.analysis);
      setAppState('results');
    }
  }, [generateState, isGenerating, toast]);
  
  useEffect(() => {
    if (isRefining) setAppState('refining');
    else if (refineState.error) {
      toast({ variant: 'destructive', title: 'Error', description: refineState.error });
      setAppState('results');
    } else if (refineState.image) {
      setCurrentImage(refineState.image);
      setAppState('results');
    }
  }, [refineState, isRefining, toast]);

  const handleMicClick = () => {
    if (appState === 'listening') {
      recognitionRef.current?.stop();
      setAppState('initial');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({ variant: 'destructive', title: 'Error', description: "Your browser doesn't support Speech Recognition." });
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => setAppState('listening');
    recognition.onend = () => {
        setAppState('initial');
        // Automatically submit when the user stops talking.
        if (story.length >= 50) {
            const formData = new FormData();
            formData.append('story', story);
            generateAction(formData);
        }
    };
    recognition.onerror = (event) => {
      toast({ variant: 'destructive', title: 'Speech Error', description: event.error });
      setAppState('initial');
    };
    
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map(result => result[0])
        .map(result => result.transcript)
        .join('');
      setStory(transcript);
    };

    recognition.start();
    recognitionRef.current = recognition;
  };

  const onRefine = (formData: FormData) => {
    if (!currentImage) return;
    formData.append('initialImage', currentImage);
    refineAction(formData);
  };

  const onReset = () => {
    setAppState('initial');
    setCurrentImage(null);
    setAnalysis(null);
    setStory('');
  }

  const renderContent = () => {
    switch (appState) {
      case 'loading':
        return <LoadingAnimation />;
      case 'listening':
      case 'initial':
        return (
          <form action={generateAction} className="w-full">
            <CardContent className="pt-6 flex flex-col gap-8">
              <div className="grid w-full gap-2 relative">
                <Textarea
                  id="story"
                  name="story"
                  placeholder="Click the mic to speak or type your story here..."
                  rows={8}
                  required
                  minLength={50}
                  value={story}
                  onChange={(e) => setStory(e.target.value)}
                  className="bg-background/50 pr-12"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={handleMicClick}
                  className="absolute bottom-3 right-3 text-foreground/70 hover:text-primary hover:bg-primary/10"
                >
                  {appState === 'listening' ? <Waves className="h-5 w-5 text-primary animate-pulse" /> : <Mic className="h-5 w-5" />}
                  <span className="sr-only">Record your story</span>
                </Button>
              </div>
              <div className="grid w-full gap-2 relative">
                <Textarea
                  id="story2"
                  name="story2"
                  placeholder="Click the mic to speak or type your story here..."
                  rows={8}
                  required
                  minLength={50}
                  value={story2}
                  onChange={(e) => setStory2(e.target.value)}
                  className="bg-background/50 pr-12"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={handleMicClick}
                  className="absolute bottom-3 right-3 text-foreground/70 hover:text-primary hover:bg-primary/10"
                >
                  {appState === 'listening' ? <Waves className="h-5 w-5 text-primary animate-pulse" /> : <Mic className="h-5 w-5" />}
                  <span className="sr-only">Record your story</span>
                </Button>
              </div>
            </CardContent>
            <CardFooter className="flex-col gap-4 pt-6">
               {appState === 'listening' && <p className="text-sm text-primary animate-pulse">Listening...</p>}
            </CardFooter>
          </form>
        );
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
      default:
        return null;
    }
  };

  return (
    <Card className="w-full max-w-2xl shadow-2xl shadow-primary/20 overflow-hidden border-2 border-primary/20 bg-card/80 backdrop-blur-lg relative z-10">
       <div className="p-2 bg-card-foreground/5 flex justify-center items-center gap-2 text-foreground/80 border-b border-border">
        <Logo className="h-6 w-6 text-primary" />
        <h1 className="text-xl font-bold tracking-wider uppercase">TaTTTy</h1>
       </div>
       <div className="relative">
          {renderContent()}
       </div>
    </Card>
  );
}
