'use client';

import { useEffect, useState, useActionState, useRef } from 'react';
import { handleGenerateTattoo, handleRefineTattoo } from './actions';
import { useToast } from '@/hooks/use-toast';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Logo } from '@/components/icons';
import LoadingAnimation from '@/components/loading-animation';
import TattooResults from '@/components/tattoo-results';
import { Mic, MicOff } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';


type AppState = 'initial' | 'listening' | 'loading' | 'results' | 'refining';

export default function TatttyInterface() {
  const { toast } = useToast();
  const [appState, setAppState] = useState<AppState>('initial');
  const [story, setStory] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  
  const [generateState, generateAction, isGenerating] = useActionState(handleGenerateTattoo, { error: null, image: null, analysis: null });
  const [refineState, refineAction, isRefining] = useActionState(handleRefineTattoo, { error: null, image: null });

  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);

  const [hasMicPermission, setHasMicPermission] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const getMicPermission = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        setHasMicPermission(true);
        stream.getTracks().forEach(track => track.stop()); // We don't need to keep the stream open
      } catch (error) {
        console.error('Error accessing microphone:', error);
        setHasMicPermission(false);
        toast({
          variant: 'destructive',
          title: 'Microphone Access Denied',
          description: 'Please enable microphone permissions in your browser settings to use voice input.',
        });
      }
    };
    getMicPermission();
  }, [toast]);
  
  useEffect(() => {
    if (typeof window !== 'undefined' && hasMicPermission) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        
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
          setStory(finalTranscript + interimTranscript);
          if (latestFinalTranscript) {
             setFinalTranscript(prev => prev + latestFinalTranscript + ' ');
          }
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error', event.error);
            if (event.error !== 'no-speech') {
              toast({ variant: 'destructive', title: 'Speech Error', description: 'Could not start speech recognition. Please check your microphone permissions.' });
            }
            setAppState('initial');
        };
        
        recognition.onend = () => {
          if (appState === 'listening' && story.length > 50) {
              const formData = new FormData();
              formData.append('story', story);
              handleStorySubmit(formData);
          } else {
            setAppState('initial');
          }
        };

        recognitionRef.current = recognition;
      } else {
        console.warn('Speech recognition not supported in this browser.');
        toast({ variant: 'destructive', title: 'Unsupported Browser', description: 'Speech recognition is not supported in this browser.' });
      }
    }
    
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finalTranscript, toast, story, hasMicPermission]);


  const startListening = () => {
    if (recognitionRef.current) {
      setAppState('listening');
      recognitionRef.current.start();
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      setAppState('initial');
      recognitionRef.current.stop();
    }
  };
  
  const handleStorySubmit = (formData: FormData) => {
    stopListening();
    generateAction(formData);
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
    setStory('');
    setFinalTranscript('');
  }

  const renderContent = () => {
    switch (appState) {
      case 'loading':
        return <LoadingAnimation />;
      case 'initial':
      case 'listening':
        return (
          <form action={handleStorySubmit} className="w-full">
            <CardContent className="pt-6 flex flex-col gap-8">
              <div className="grid w-full gap-2 relative">
                <Textarea
                  id="story-output"
                  name="story-output"
                  value={story}
                  readOnly
                  className="bg-background/50 pr-12"
                  rows={4}
                  placeholder=""
                />
              </div>

              {!hasMicPermission && (
                  <Alert variant="destructive">
                    <AlertTitle>Microphone Access Required</AlertTitle>
                    <AlertDescription>
                      Please allow microphone access in your browser settings to use voice input.
                    </AlertDescription>
                  </Alert>
              )}

              <div className="flex justify-center items-center">
                <Button
                  type="button"
                  size="icon"
                  variant={appState === 'listening' ? 'destructive' : 'default'}
                  onClick={appState === 'listening' ? stopListening : startListening}
                  className="w-20 h-20 rounded-full shadow-lg transition-all duration-300 ease-in-out transform hover:scale-110"
                  aria-label={appState === 'listening' ? 'Stop recording' : 'Start recording'}
                  disabled={!hasMicPermission}
                >
                  {appState === 'listening' ? <MicOff className="h-10 w-10" /> : <Mic className="h-10 w-10" />}
                </Button>
              </div>

              <div className="grid w-full gap-2 relative">
                <Textarea
                  id="story"
                  name="story"
                  placeholder=""
                  rows={4}
                  required
                  minLength={50}
                  value={story}
                  onChange={(e) => setStory(e.target.value)}
                  className="bg-background/50"
                />
              </div>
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
