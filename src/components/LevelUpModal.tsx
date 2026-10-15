import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

interface LevelUpModalProps {
  isOpen: boolean;
  levelName: string;
  levelNumber: number;
  icon: string;
  onClose: () => void;
}

export function LevelUpModal({ isOpen, levelName, levelNumber, icon, onClose }: LevelUpModalProps) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShow(true);
      const timer = setTimeout(() => {
        setShow(false);
        setTimeout(onClose, 300);
      }, 3000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-all duration-300 ${
        show ? 'bg-ink/40 backdrop-blur' : 'bg-ink/0 pointer-events-none'
      }`}
      onClick={onClose}
    >
      <div
        className={`relative rounded-3xl bg-gradient-to-br from-brand to-accent shadow-2xl p-8 max-w-md text-center transition-all duration-300 transform ${
          show ? 'scale-100 opacity-100' : 'scale-90 opacity-0'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute inset-0 rounded-3xl bg-white/10 backdrop-blur" />
        <div className="relative space-y-4">
          <p className="text-cream/80 font-bold uppercase tracking-widest text-xs">Level Up!</p>
          <span className="block text-8xl animate-bounce">{icon}</span>
          <h2 className="font-display text-4xl font-bold text-cream">Level {levelNumber}</h2>
          <p className="text-xl font-bold text-cream">{levelName}</p>
          <p className="text-sm text-cream/70">You've unlocked new achievements!</p>
          <Button onClick={onClose} className="mt-4 w-full bg-cream text-brand hover:bg-cream/90">
            Celebrate
          </Button>
        </div>
      </div>
    </div>
  );
}
