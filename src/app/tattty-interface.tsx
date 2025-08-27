'use client';

import { useEffect, useState, useActionState, useRef } from 'react';
import { handleGenerateTattoo, handleRefineTattoo } from './actions';
import { useToast } from '@/hooks/use-toast';

import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Logo } from '@/components/icons';
import LoadingAnimation from '@/components/loading-animation';
import TattooResults from '@/components/tattoo-results';
import PulsatingOrb from '@/components/pulsating-orb';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

type AppState = 'initial' | 'listening' | 'loading' | 'results' | 'refining';

export default function TatttyInterface() {
  const { toast } = useToast();
  const [appState, setAppState] = useState<AppState>('initial');
  const [transcribedStory, setTranscribedStory] = useState('');
  const [manualStoryInput, setManualStoryInput] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  
  const [generateState, generateAction, isGenerating] = useActionState(handleGenerateTattoo, { error: null, image: null, analysis: null });
  const [refineState, refineAction, isRefining] = useActionState(handleRefineTattoo, { error: null, image: null });

  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = ''; // Auto-detect language
      
      recognition.onresult = (event) => {
        let interimTranscript = '';
        let latestFinalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            latestFinalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        setTranscribedStory(finalTranscript + interimTranscript);
        if (latestFinalTranscript) {
            setFinalTranscript(prev => prev + latestFinalTranscript + ' ');
        }
      };
  
      recognition.onerror = (event) => {
          if (event.error !== 'no-speech' && event.error !== 'aborted') {
            console.error('Speech recognition error', event.error);
            if (event.error === 'not-allowed') {
              toast({ variant: 'destructive', title: 'Permission Denied', description: 'Microphone access was denied. Please enable it in your browser settings.' });
            } else {
              toast({ variant: 'destructive', title: 'Speech Error', description: `An error occurred: ${event.error}` });
            }
          }
          setAppState('initial');
      };
      
      recognition.onend = () => {
          if (appState === 'listening') {
              setAppState('initial');
              const storyToSubmit = finalTranscript.trim();
              if (storyToSubmit.length >= 50) {
                const formData = new FormData();
                formData.append('story', storyToSubmit);
                generateAction(formData);
              } else if (storyToSubmit.length > 0) {
                toast({ variant: 'destructive', title: 'Story too short', description: 'Please share a bit more of your story, at least 50 characters.' });
              }
          }
      };
  
      recognitionRef.current = recognition;
    } else {
      console.warn('Speech recognition not supported in this browser.');
      toast({ variant: 'destructive', title: 'Unsupported Browser', description: 'Speech recognition is not supported in this browser.' });
    }
    
    return () => {
      if (recognitionRef.current && appState === 'listening') {
        recognitionRef.current.stop();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finalTranscript, appState]);


  const startListening = async () => {
    if (!recognitionRef.current) {
        toast({ variant: 'destructive', title: 'Unsupported Browser', description: 'Speech recognition is not supported here.' });
        return;
    }
    try {
      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Stop the tracks immediately since we're using SpeechRecognition API, not manual processing
      stream.getTracks().forEach(track => track.stop());

      // Now that we have permission, start recognition
      setTranscribedStory('');
      setFinalTranscript('');
      setAppState('listening');
      recognitionRef.current.start();

    } catch (error) {
      console.error('Error accessing microphone:', error);
      if ((error as Error).name === 'NotAllowedError') {
        toast({ variant: 'destructive', title: 'Microphone Error', description: 'Microphone access was denied. Please enable it in your browser settings.' });
      } else {
        toast({ variant: 'destructive', title: 'Microphone Error', description: 'Could not access the microphone.' });
      }
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && appState === 'listening') {
      recognitionRef.current.stop();
      // onend will handle the state change and submission
    }
  };
  
  const handleMicClick = () => {
    if (appState === 'listening') {
      stopListening();
    } else {
      startListening();
    }
  };
  
  const handleStorySubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const manualStory = formData.get('story') as string;
    
    if (manualStory.length >= 50) {
      generateAction(formData);
    } else {
       toast({ variant: 'destructive', title: 'Story too short', description: 'Please type a story of at least 50 characters.' });
    }
  }
  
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

  const onRefine = (formData: FormData) => {
    if (!currentImage) return;
    formData.append('initialImage', currentImage);
    refineAction(formData);
  };

  const onReset = () => {
    setAppState('initial');
    setCurrentImage(null);
    setAnalysis(null);
    setTranscribedStory('');
    setManualStoryInput('');
    setFinalTranscript('');
  }
  
  const renderContent = () => {
    switch (appState) {
      case 'loading':
        return <LoadingAnimation />;
      case 'initial':
      case 'listening':
        return (
          <form onSubmit={handleStorySubmit} className="w-full">
            <CardContent className="pt-6 flex flex-col gap-4">
              <Textarea
                name="story-output"
                value={transcribedStory || manualStoryInput}
                readOnly={appState==='listening'}
                onChange={(e) => {
                    setManualStoryInput(e.target.value)
                    if(transcribedStory) setTranscribedStory('');
                }}
                className={cn(
                  'bg-black/50 backdrop-blur-sm rounded-lg shadow-lg focus-visible:ring-primary',
                  'shadow-primary/20 border-primary/20',
                  'min-h-[120px] md:min-h-[100px]',
                  'text-base md:text-sm'
                )}
                placeholder="Your transcribed story will appear here..."
              />
              
              <div className="flex justify-center items-center my-[-25px] md:my-[-40px] z-10">
                 <PulsatingOrb isActive={appState === 'listening'} onClick={handleMicClick} />
              </div>

              <Textarea
                name="story"
                placeholder="Or type your story here (50 characters min)..."
                rows={5}
                value={manualStoryInput}
                onChange={(e) => {
                    setManualStoryInput(e.target.value);
                    if(transcribedStory) setTranscribedStory('');
                }}
                className={cn(
                  'bg-black/50 backdrop-blur-sm rounded-lg shadow-lg focus-visible:ring-primary',
                  'shadow-primary/20 border-primary/20',
                  'min-h-[120px] md:min-h-[100px]',
                  'text-base md:text-sm'
                )}
              />
              <Button type="submit" disabled={isGenerating} className="w-full md:w-auto md:self-end">
                Generate Tattoo
              </Button>
            </CardContent>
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
            onAiSpeakingChange={setIsAiSpeaking}
            isAiSpeaking={isAiSpeaking}
          />
        );
      default:
        return null;
    }
  };

  return (
    <Card className="w-full max-w-2xl shadow-2xl shadow-primary/20 overflow-hidden border-2 border-primary/20 bg-card/80 backdrop-blur-2xl relative z-10">
       <div className="p-2 bg-card-foreground/5 flex justify-center items-center gap-2 text-foreground/80 border-b border-border">
        <Logo className="h-6 w-6 text-primary" />
        <h1 className="text-xl font-bold tracking-wider uppercase">TaTTTy</h1>
       </div>
       <div className="relative">
          {renderContent()}
          {(appState === 'results' || appState === 'refining') && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2">
               <PulsatingOrb isActive={isAiSpeaking} isStatic={true} />
            </div>
          )}
       </div>
    </Card>
  );
}
