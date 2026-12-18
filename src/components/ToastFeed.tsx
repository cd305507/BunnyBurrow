import { Award, Compass, Fish, Flag, Gift, Heart, Sparkles } from 'lucide-react';
import { HudToast } from '../game/types';
import {
  AppleIcon,
  BerryIcon,
  CarrotIcon,
  CloverIcon,
  GoldenCarrotIcon,
  MushroomIcon,
} from './CollectibleIcons';

interface ToastFeedProps {
  toast: HudToast | null;
}

export function ToastFeed({ toast }: ToastFeedProps) {
  if (!toast) return null;

  const isMilestone =
    toast.kind === 'level' ||
    toast.kind === 'discovery' ||
    toast.kind === 'quest' ||
    toast.kind === 'trial' ||
    toast.kind === 'rescue' ||
    toast.kind === 'costume';

  if (isMilestone) {
    const accentBorder =
      toast.kind === 'rescue' || toast.kind === 'costume'
        ? 'border-[#f39ab6] border-l-[#ec4880] bg-[#fff9fb]'
        : toast.kind === 'level'
          ? 'border-[#f6cf78] border-l-[#f59e0b] bg-[#fffdf5]'
          : toast.kind === 'quest'
            ? 'border-[#c4b5fd] border-l-[#7c4dff] bg-[#faf8ff]'
            : toast.kind === 'trial'
              ? 'border-[#fdba74] border-l-[#ff8c24] bg-[#fffaf5]'
              : 'border-[#7fd1a0] border-l-[#22a055] bg-[#f8fffb]';

    return (
      <div className="pointer-events-none flex w-full justify-end">
        <div
          className={`animate-banner-in flex w-full max-w-[272px] items-start gap-2.5 overflow-hidden rounded-xl border border-l-4 px-3 py-2 shadow-lg ${accentBorder}`}
        >
          <div className="mt-0.5 shrink-0">
            {toast.kind === 'rescue' ? (
              <Heart className="h-4 w-4 fill-[#ec4880] text-[#ec4880]" />
            ) : toast.kind === 'costume' ? (
              <Gift className="h-4 w-4 text-[#ec4880]" />
            ) : toast.kind === 'level' ? (
              <Award className="h-4 w-4 text-[#f59e0b]" />
            ) : toast.kind === 'quest' ? (
              <Sparkles className="h-4 w-4 text-[#7c4dff]" />
            ) : toast.kind === 'trial' ? (
              <Flag className="h-4 w-4 text-[#ff8c24]" />
            ) : (
              <Compass className="h-4 w-4 text-[#2da0e8]" />
            )}
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="font-display text-xs font-extrabold text-[#1d3526] break-words">
              {toast.title}
            </p>
            {toast.subtitle && (
              <p className="mt-0.5 line-clamp-2 text-[11px] font-semibold text-[#476855] break-words">
                {toast.subtitle}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  const renderToastIcon = () => {
    switch (toast.kind) {
      case 'carrot':
        return <CarrotIcon className="h-3.5 w-3.5 shrink-0" />;
      case 'golden':
        return <GoldenCarrotIcon className="h-3.5 w-3.5 shrink-0" />;
      case 'berry':
        return <BerryIcon className="h-3.5 w-3.5 shrink-0" />;
      case 'mushroom':
        return <MushroomIcon className="h-3.5 w-3.5 shrink-0" />;
      case 'clover':
        return <CloverIcon className="h-3.5 w-3.5 shrink-0" />;
      case 'apple':
        return <AppleIcon className="h-3.5 w-3.5 shrink-0" />;
      case 'fish':
        return <Fish className="h-3.5 w-3.5 shrink-0 text-[#0284c7]" />;
      default:
        return <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#2da0e8]" />;
    }
  };

  return (
    <div className="pointer-events-none flex w-full justify-end">
      <div className="animate-toast-in flex w-fit max-w-[272px] items-center gap-2 overflow-hidden rounded-xl border border-[#8cd4a1] border-l-4 border-l-[#28a85a] bg-white/95 px-2.5 py-1.5 shadow-md">
        {renderToastIcon()}
        <div className="min-w-0 leading-tight">
          <span className="block truncate text-[11.5px] font-extrabold text-[#1d3526]">
            {toast.title}
          </span>
          {toast.subtitle && (
            <span className="block truncate font-mono text-[10px] font-bold text-[#22964f]">
              {toast.subtitle}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
