'use client';
import { cn } from '@/lib/utils';
import styles from './pulsating-orb.module.css';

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
      )}
      onClick={onClick}
    >
      <div className={cn(styles.orb, isActive && styles.active)}>
        <div className={styles.innerOrb}></div>
      </div>
    </div>
  );
}
