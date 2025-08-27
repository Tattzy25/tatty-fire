import TatttyInterface from './tattty-interface';

export default function Home() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-black p-4">
      <div className="absolute inset-0 bg-background/50 backdrop-blur-xl" />
      <TatttyInterface />
    </main>
  );
}
