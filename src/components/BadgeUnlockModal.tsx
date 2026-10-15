import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

interface BadgeUnlockModalProps {
  isOpen: boolean;
  badgeName: string;
  badgeIcon: string;
  badgeDescription: string;
  onClose: () => void;
}

export function BadgeUnlockModal({
  isOpen,
  badgeName,
  badgeIcon,
  badgeDescription,
  onClose,
}: BadgeUnlockModalProps) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShow(true);
      const timer = setTimeout(() => {
        setShow(false);
        setTimeout(onClose, 300);
      }, 2500);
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
        className={`relative rounded-3xl bg-gradient-to-br from-accent to-mint shadow-2xl p-8 max-w-md text-center transition-all duration-300 transform ${
          show ? 'scale-100 opacity-100' : 'scale-90 opacity-0'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative space-y-4">
          <p className="text-ink font-bold uppercase tracking-widest text-xs">Badge Unlocked!</p>
          <span className="block text-7xl animate-spin" style={{ animationDuration: '2s' }}>
            {badgeIcon}
          </span>
          <h2 className="font-display text-3xl font-bold text-ink">{badgeName}</h2>
          <p className="text-sm text-ink/70">{badgeDescription}</p>
          <Button onClick={onClose} className="mt-4 w-full bg-ink text-cream hover:bg-ink/90">
            Nice!
          </Button>
        </div>
      </div>
    </div>
  );
}
