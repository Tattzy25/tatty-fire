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

type AppState = 'initial' | 'listening' | 'loading' | 'results' | 'refining';

export default function TatttyInterface() {
  const { toast } = useToast();
  const [appState, setAppState] = useState<AppState>('initial');
  const [transcribedStory, setTranscribedStory] = useState('');
  const [manualStoryInput, setManualStoryInput] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  
  const [generateState, generateAction, isGenerating] = useActionState(handleGenerateTattoo, { error: null, image: null, analysis: null });
  const [refineState, refineAction, isRefining] = useActionState(handleRefineTattoo, { error: null, image: null });

  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn('Speech recognition not supported in this browser.');
      toast({ variant: 'destructive', title: 'Unsupported Browser', description: 'Speech recognition is not supported in this browser.' });
      return;
    }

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
        console.error('Speech recognition error', event.error);
        if (event.error !== 'no-speech' && event.error !== 'aborted') {
          if (event.error === 'not-allowed') {
            toast({ variant: 'destructive', title: 'Permission Denied', description: 'Microphone access was denied. Please enable it in your browser settings.' });
          } else {
            toast({ variant: 'destructive', title: 'Speech Error', description: `An error occurred: ${event.error}` });
          }
        }
        setAppState('initial');
    };
    
    recognition.onend = () => {
        setAppState('initial');
    };

    recognitionRef.current = recognition;
    
    return () => {
      if (recognitionRef.current && appState === 'listening') {
        recognitionRef.current.stop();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finalTranscript, toast]);


  const startListening = async () => {
    try {
      // Request mic permission every time. The browser will only prompt the first time.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // We got permission, we can now stop the track as we don't need it.
      // The SpeechRecognition API will handle the microphone stream itself.
      stream.getTracks().forEach(track => track.stop());

      if (recognitionRef.current) {
        setTranscribedStory('');
        setFinalTranscript('');
        setAppState('listening');
        recognitionRef.current.start();
      }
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
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setAppState('initial');
    }
  };
  
  const handleStorySubmit = (formData: FormData) => {
    // When submitting manually, we use the content of the manual input field
    formData.set('story', manualStoryInput);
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
          <form action={handleStorySubmit} className="w-full">
            <CardContent className="pt-6 flex flex-col gap-2">
              <div className="grid w-full gap-2 relative">
                <Textarea
                  id="story-output"
                  name="story-output"
                  value={transcribedStory}
                  readOnly
                  className="bg-black/50 text-center backdrop-blur-sm rounded-lg shadow-lg shadow-primary/30 border-primary/20 focus-visible:ring-primary"
                  rows={4}
                  placeholder=""
                />
              </div>

              <div className="flex justify-center items-center">
                <Button
                  type="button"
                  size="icon"
                  variant={appState === 'listening' ? 'destructive' : 'default'}
                  onClick={appState === 'listening' ? stopListening : startListening}
                  className="w-20 h-20 rounded-full shadow-lg transition-all duration-300 ease-in-out transform hover:scale-110"
                  aria-label={appState === 'listening' ? 'Stop recording' : 'Start recording'}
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
                  value={manualStoryInput}
                  onChange={(e) => setManualStoryInput(e.target.value)}
                  className="bg-black/50 backdrop-blur-sm rounded-lg shadow-lg shadow-primary/30 border-primary/20 focus-visible:ring-primary"
                />
              </div>
               <Button type="submit" disabled={isGenerating}>
                  {isGenerating ? 'Generating...' : 'Generate Tattoo'}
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
