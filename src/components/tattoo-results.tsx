'use client';

import Image from 'next/image';
import { useActionState, useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Download, Edit, RefreshCw, Sparkles, BookOpen, Volume2, Loader } from 'lucide-react';
import { handleTextToSpeech } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';

interface TattooResultsProps {
  image: string;
  analysis: string;
  onRefine: (formData: FormData) => void;
  isRefining: boolean;
  onReset: () => void;
  onAiSpeakingChange: (isSpeaking: boolean) => void;
  isAiSpeaking: boolean;
}

const customizationOptions = {
  style: ['Minimalist', 'Tribal', 'Watercolor', 'Geometric', 'Realism', 'Neo-Traditional'],
  placement: ['Arm', 'Back', 'Chest', 'Leg', 'Shoulder', 'Wrist', 'Ankle'],
  color: ['Black & White', 'Full Color', 'Muted Tones', 'Single Accent Color'],
  size: ['Small', 'Medium', 'Large', 'Full Sleeve'],
};

export default function TattooResults({ image, analysis, onRefine, isRefining, onReset, onAiSpeakingChange, isAiSpeaking }: TattooResultsProps) {
  const { toast } = useToast();
  const [audioState, audioAction, isAudioLoading] = useActionState(handleTextToSpeech, { error: null, audio: null });
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (audioState.error) {
      toast({ variant: 'destructive', title: 'Audio Error', description: audioState.error });
    } else if (audioState.audio) {
      const newAudio = new Audio(audioState.audio);
      newAudio.onplay = () => onAiSpeakingChange(true);
      newAudio.onended = () => onAiSpeakingChange(false);
      newAudio.onpause = () => onAiSpeakingChange(false);
      setAudio(newAudio);
      newAudio.play();
    }
  }, [audioState, toast, onAiSpeakingChange]);

  const handleListen = () => {
    if (audio) {
      if (isAiSpeaking) {
        audio.pause();
        audio.currentTime = 0;
      } else {
        audio.play();
      }
    } else {
      const formData = new FormData();
      formData.append('text', analysis);
      audioAction(formData);
    }
  };
  
  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = image;
    link.download = 'tattty-design.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  return (
    <div className="w-full">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
        <div className="relative aspect-square w-full rounded-lg overflow-hidden border-2 border-primary/20 shadow-lg">
          <Image src={image} alt="Generated tattoo design" layout="fill" objectFit="cover" data-ai-hint="tattoo design" />
          {isRefining && (
            <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
              <RefreshCw className="h-10 w-10 text-primary animate-spin" />
            </div>
          )}
        </div>
        
        <div className="flex flex-col gap-4">
          <div>
            <CardHeader className="p-0 mb-2">
              <CardTitle className="flex items-center gap-2 text-2xl">
                <Sparkles className="text-primary" /> Your Ink Story
              </CardTitle>
            </CardHeader>
            <Card className="bg-card/50">
              <CardHeader className="flex-row gap-3 space-y-0 items-center justify-between">
                 <div className="flex items-center gap-3">
                    <BookOpen className="w-6 h-6 text-accent"/>
                    <CardTitle className="text-lg">Design Analysis</CardTitle>
                 </div>
                 <Button onClick={handleListen} variant="ghost" size="icon" disabled={isAudioLoading}>
                    {isAudioLoading ? <Loader className="h-5 w-5 animate-spin" /> : <Volume2 className="h-5 w-5" />}
                    <span className="sr-only">Listen to analysis</span>
                 </Button>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">{analysis}</p>
              </CardContent>
            </Card>
          </div>
          
          <Separator />
          
          <form action={onRefine} className="space-y-4">
            <h3 className="font-semibold text-lg flex items-center gap-2"><Edit className="w-5 h-5 text-primary" /> Refine Your Design</h3>
            <div className="grid grid-cols-2 gap-4">
              {Object.entries(customizationOptions).map(([key, values]) => (
                <div key={key} className="space-y-1.5">
                  <Label htmlFor={key} className="capitalize">{key}</Label>
                  <Select name={key} defaultValue={values[0]} required>
                    <SelectTrigger id={key} className="w-full">
                      <SelectValue placeholder={`Select ${key}`} />
                    </SelectTrigger>
                    <SelectContent>
                      {values.map(value => (
                        <SelectItem key={value} value={value}>{value}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
            <Button type="submit" disabled={isRefining} className="w-full">
              {isRefining ? <><RefreshCw className="mr-2 h-4 w-4 animate-spin" /> Refining...</> : <><Sparkles className="mr-2 h-4 w-4" /> Refine</>}
            </Button>
          </form>

          <Separator />

          <div className="flex flex-col sm:flex-row gap-2">
            <Button onClick={handleDownload} variant="outline" className="flex-1">
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
            <Button onClick={onReset} variant="ghost" className="flex-1">
              <RefreshCw className="mr-2 h-4 w-4" /> Start Over
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
