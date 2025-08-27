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
        width={180}
        height={180}
        className={styles.orbImage}
        priority
      />
    </div>
  );
}
