'use client';
import { cn } from '@/lib/utils';
import styles from './pulsating-orb.module.css';
import Image from 'next/image';

interface PulsatingOrbProps {
  isActive: boolean;
  onClick?: () => void;
  isStatic?: boolean;
}

export default function PulsatingOrb({ isActive, onClick, isStatic = false }: PulsatingOrbProps) {
  return (
    <div
      className={cn(
        styles.orbContainer,
        isStatic && styles.static,
        isActive && styles.active,
      )}
      onClick={onClick}
    >
      <Image 
        src="https://i.imgur.com/f9DZekV.png"
        alt="Pulsating Orb"
        fill
        className={styles.orbImage}
        priority
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
      />
    </div>
  );
}
