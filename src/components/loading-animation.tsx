'use client';

import { Bot } from "lucide-react";
import styles from './loading-animation.module.css';

export default function LoadingAnimation() {
  const dots = Array.from({ length: 100 });

  return (
    <div className="flex flex-col items-center justify-center gap-6 p-8 min-h-[400px]">
      <div className={styles.grid}>
        {dots.map((_, i) => (
          <div
            className={styles.dot}
            key={i}
            style={{ '--delay': `${i * 0.01}s` } as React.CSSProperties}
          />
        ))}
      </div>
       <div className="z-10 text-center flex flex-col items-center gap-2">
         <Bot className="w-8 h-8 text-primary animate-pulse" />
        <p className="text-lg font-semibold text-foreground">TaTTTy is creating your design...</p>
        <p className="text-sm text-muted-foreground">Analyzing your story and crafting your unique ink.</p>
      </div>
    </div>
  );
}
