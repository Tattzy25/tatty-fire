'use client';

import { useEffect, useState, useActionState, useRef, useTransition } from 'react';
import { handleGenerateTattoo, handleRefineTattoo, handleTextToSpeech, handleSpeechToText } from './actions';
import { useToast } from '@/hooks/use-toast';

import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Logo } from '@/components/icons';
import LoadingAnimation from '@/components/loading-animation';
import TattooResults from '@/components/tattoo-results';
import PulsatingOrb from '@/components/pulsating-orb';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Mic } from 'lucide-react';

type AppState = 'initial' | 'listening' | 'loading' | 'results' | 'refining' | 'transcribing';

export default function TatttyInterface() {
  const { toast } = useToast();
  const [appState, setAppState] = useState<AppState>('initial');
  const [storyInput, setStoryInput] = useState('');
  const [styleKeywords, setStyleKeywords] = useState('');
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [hasMicPermission, setHasMicPermission] = useState<boolean | null>(null);
  const [isPending, startTransition] = useTransition();


  const [generateState, generateAction, isGenerating] = useActionState(handleGenerateTattoo, { error: null, image: null, analysis: null });
  const [refineState, refineAction, isRefining] = useActionState(handleRefineTattoo, { error: null, image: null });
  const [audioState, audioAction, isAudioLoading] = useActionState(handleTextToSpeech, { error: null, audio: null });
  const [sttState, sttAction, isTranscribing] = useActionState(handleSpeechToText, { error: null, text: null });

  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [currentAudio, setCurrentAudio] = useState<HTMLAudioElement | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    const checkMicPermission = async () => {
      if (typeof navigator !== 'undefined' && navigator.permissions) {
        try {
          const permissionStatus = await navigator.permissions.query({ name: 'microphone' as PermissionName });
          setHasMicPermission(permissionStatus.state === 'granted');
          permissionStatus.onchange = () => {
            setHasMicPermission(permissionStatus.state === 'granted');
          };
        } catch (error) {
          console.error('Error checking microphone permission:', error);
          setHasMicPermission(false);
        }
      } else {
         // Fallback for older browsers
         setHasMicPermission(null);
      }
    };
    checkMicPermission();
  }, []);

  const startListening = async () => {
    if (appState === 'listening') return;
    
    if (hasMicPermission === false) {
        toast({ variant: 'destructive', title: 'Microphone Required', description: 'Please enable microphone access in your browser settings to use voice input.' });
        return;
    }

    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        setHasMicPermission(true);
        const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
        mediaRecorderRef.current = recorder;
        audioChunksRef.current = [];

        recorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
              audioChunksRef.current.push(event.data);
            }
        };

        recorder.onstop = () => {
            setAppState('transcribing');
            if (audioChunksRef.current.length === 0) {
                console.warn("No audio data recorded.");
                setAppState('initial');
                toast({ variant: 'destructive', title: 'Recording Error', description: 'No audio was captured. Please try again.' });
                return;
            }
            const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
            const reader = new FileReader();
            reader.readAsDataURL(audioBlob);
            reader.onloadend = () => {
                const base64Audio = reader.result as string;
                const formData = new FormData();
                formData.append('audio', base64Audio);
                startTransition(() => {
                    sttAction(formData);
                });
            };
            stream.getTracks().forEach(track => track.stop());
        };

        recorder.start();
        setAppState('listening');
    } catch (error) {
        console.error('Error accessing microphone:', error);
        let description = 'Could not access the microphone. Please check your browser settings.';
        if ((error as Error).name === 'NotAllowedError' || (error as Error).name === 'PermissionDeniedError') {
            description = 'Microphone access was denied. Please enable it in your browser settings to use voice input.';
        } else if ((error as Error).name === 'NotFoundError') {
            description = 'No microphone was found. Please connect a microphone and try again.';
        }
        toast({ variant: 'destructive', title: 'Microphone Error', description });
        setHasMicPermission(false);
        setAppState('initial');
    }
  };

  const stopListening = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const submitStory = (story: string) => {
    if (story.trim().length > 0) {
        setAppState('loading');

        const genFormData = new FormData();
        genFormData.append('story', story);
        if (styleKeywords) {
          genFormData.append('styleKeywords', styleKeywords);
        }
        generateAction(genFormData);
        
        const ttsFormData = new FormData();
        ttsFormData.append('text', story);
        audioAction(ttsFormData);

    } else if (story.length > 0) {
        toast({ variant: 'destructive', title: 'Story too short', description: 'Please share a bit more of your story.' });
    }
  }

  const handleMicClick = () => {
    if (isAiSpeaking && currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      setIsAiSpeaking(false);
      return;
    }

    if (appState === 'listening') {
      stopListening();
    } else if (storyInput) {
       submitStory(storyInput);
    }
    else {
      startListening();
    }
  };
    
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
    if (isTranscribing) setAppState('transcribing');
    else if (sttState.error) {
        toast({ variant: 'destructive', title: 'Transcription Error', description: sttState.error });
        setAppState('initial');
    } else if (sttState.text) {
        setStoryInput(sttState.text);
        submitStory(sttState.text);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sttState, isTranscribing, toast]);
  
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

  useEffect(() => {
    if (isAudioLoading) return;
    if (audioState.error) {
      toast({ variant: 'destructive', title: 'Audio Error', description: audioState.error });
    } else if (audioState.audio) {
      const newAudio = new Audio(audioState.audio);
      newAudio.onplay = () => setIsAiSpeaking(true);
      newAudio.onended = () => setIsAiSpeaking(false);
      newAudio.onpause = () => setIsAiSpeaking(false);
      setCurrentAudio(newAudio);
      newAudio.play();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioState, isAudioLoading]);


  const onRefine = (formData: FormData) => {
    if (!currentImage) return;
    formData.append('initialImage', currentImage);
    refineAction(formData);
  };

  const onReset = () => {
    setAppState('initial');
    setCurrentImage(null);
    setAnalysis(null);
    setStoryInput('');
    setStyleKeywords('');
  }
  
  const renderContent = () => {
    switch (appState) {
      case 'loading':
      case 'transcribing':
        return <LoadingAnimation />;
      case 'initial':
      case 'listening':
        return (
          <div className="w-full flex flex-col items-center">
            {hasMicPermission === false && (
              <div className="p-4">
                <Alert variant="destructive">
                  <Mic className="h-4 w-4" />
                  <AlertTitle>Microphone Access Denied</AlertTitle>
                  <AlertDescription>
                    This app needs microphone access for voice input. Please enable it in your browser's site settings.
                  </AlertDescription>
                </Alert>
              </div>
            )}
            <CardContent className="pt-6 flex flex-col gap-0 w-full">
              <Textarea
                name="story"
                value={storyInput}
                readOnly={appState==='listening'}
                onChange={(e) => setStoryInput(e.target.value)}
                className="bg-black/50 backdrop-blur-sm rounded-lg shadow-lg focus-visible:ring-primary shadow-primary/20 border-primary/20 min-h-[120px] text-base md:text-lg"
                placeholder=""
              />
              
              <div className="flex justify-center items-center my-[-45px] z-10">
                 <PulsatingOrb isActive={appState === 'listening' || isAiSpeaking} onClick={handleMicClick} />
              </div>

               <Textarea
                name="styleKeywords"
                value={styleKeywords}
                onChange={(e) => setStyleKeywords(e.target.value)}
                className="bg-black/50 backdrop-blur-sm rounded-lg shadow-lg focus-visible:ring-primary shadow-primary/20 border-primary/20 min-h-[120px] text-base md:text-lg"
                placeholder=""
              />
            </CardContent>
          </div>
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
    <Card className="w-full max-w-2xl shadow-2xl shadow-primary/20 overflow-hidden border-2 border-primary/20 bg-black/30 backdrop-blur-xl relative z-10">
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
