import { Award, Compass, Fish, Flag, Gift, Heart, Sparkles } from 'lucide-react';
import { HudToast } from '../game/types';
import { ViewportLayout } from '../hooks/useViewportLayout';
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
  viewport?: ViewportLayout;
  onDismiss?: () => void;
}

export function ToastFeed({ toast, viewport, onDismiss }: ToastFeedProps) {
  if (!toast) return null;

  const isLandscape = Boolean(viewport?.isCompactLandscape);
  const isDesktop = viewport ? viewport.isDesktop : true;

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

    const iconSize = isLandscape ? 'h-4 w-4' : isDesktop ? 'h-6 w-6' : 'h-4.5 w-4.5';

    return (
      <div className="pointer-events-none flex w-full justify-center">
        <div
          className={`animate-banner-in flex w-fit max-w-full items-center border-2 border-l-[5px] shadow-xl ${accentBorder} ${
            isLandscape
              ? 'gap-2 rounded-xl px-3 py-1.5'
              : isDesktop
                ? 'min-w-[320px] max-w-[480px] gap-3.5 rounded-2xl px-5 py-3.5'
                : 'min-w-[230px] max-w-[350px] gap-2.5 rounded-2xl px-3.5 py-2.5'
          }`}
        >
          <div className="shrink-0">
            {toast.kind === 'rescue' ? (
              <Heart className={`${iconSize} fill-[#ec4880] text-[#ec4880]`} />
            ) : toast.kind === 'costume' ? (
              <Gift className={`${iconSize} text-[#ec4880]`} />
            ) : toast.kind === 'level' ? (
              <Award className={`${iconSize} text-[#f59e0b]`} />
            ) : toast.kind === 'quest' ? (
              <Sparkles className={`${iconSize} text-[#7c4dff]`} />
            ) : toast.kind === 'trial' ? (
              <Flag className={`${iconSize} text-[#ff8c24]`} />
            ) : (
              <Compass className={`${iconSize} text-[#2da0e8]`} />
            )}
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <p
              className={`font-display font-extrabold text-[#1d3526] break-words ${
                isLandscape ? 'text-[11px]' : isDesktop ? 'text-[16px]' : 'text-[13px]'
              }`}
            >
              {toast.title}
            </p>
            {toast.subtitle && (
              <p
                className={`mt-0.5 font-semibold text-[#476855] break-words ${
                  isLandscape
                    ? 'line-clamp-1 text-[10px]'
                    : isDesktop
                      ? 'line-clamp-2 text-[13px]'
                      : 'line-clamp-2 text-[11px]'
                }`}
              >
                {toast.subtitle}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  const iconClass = isLandscape ? 'h-3.5 w-3.5 shrink-0' : isDesktop ? 'h-5 w-5 shrink-0' : 'h-4 w-4 shrink-0';

  const renderToastIcon = () => {
    switch (toast.kind) {
      case 'carrot':
        return <CarrotIcon className={iconClass} />;
      case 'golden':
        return <GoldenCarrotIcon className={iconClass} />;
      case 'berry':
        return <BerryIcon className={iconClass} />;
      case 'mushroom':
        return <MushroomIcon className={iconClass} />;
      case 'clover':
        return <CloverIcon className={iconClass} />;
      case 'apple':
        return <AppleIcon className={iconClass} />;
      case 'fish':
        return <Fish className={`${iconClass} text-[#0284c7]`} />;
      default:
        return <Sparkles className={`${iconClass} text-[#2da0e8]`} />;
    }
  };

  if (toast.lines && toast.lines.length > 0) {
    return (
      <div className="pointer-events-none flex w-full justify-center">
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss hints"
          className={`animate-toast-in pointer-events-auto flex w-fit max-w-full cursor-pointer items-start border-2 border-[#f3cd72] border-l-[5px] border-l-[#d97706] bg-[#fffdf5]/98 text-left shadow-xl transition-transform active:scale-[0.99] ${
            isLandscape
              ? 'max-w-[460px] gap-2 rounded-xl px-3 py-1.5'
              : isDesktop
                ? 'min-w-[320px] max-w-[520px] gap-3 rounded-2xl px-4 py-3'
                : 'max-w-[355px] gap-2.5 rounded-2xl px-3.5 py-2.5'
          }`}
        >
          <GoldenCarrotIcon className={`${iconClass} mt-0.5`} />
          <div className="min-w-0 flex-1 leading-snug">
            <div className="flex items-baseline justify-between gap-2">
              <p
                className={`font-display font-extrabold text-[#1d3526] ${
                  isLandscape ? 'text-[11px]' : isDesktop ? 'text-[14.5px]' : 'text-[12.5px]'
                }`}
              >
                {toast.title}
              </p>
              <span
                className={`shrink-0 font-semibold text-[#8a6a2f] ${
                  isLandscape ? 'text-[9px]' : isDesktop ? 'text-[11px]' : 'text-[10px]'
                }`}
              >
                Tap to close
              </span>
            </div>
            <ul
              className={`mt-1 space-y-0.5 font-semibold text-[#476855] ${
                isLandscape ? 'text-[10px]' : isDesktop ? 'text-[12.5px]' : 'text-[11px]'
              }`}
            >
              {toast.lines.map((line, idx) => (
                <li key={idx} className="break-words">
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </button>
      </div>
    );
  }

  return (
    <div className="pointer-events-none flex w-full justify-center">
      <div
        className={`animate-toast-in flex w-fit max-w-full items-center overflow-hidden border-2 border-[#8cd4a1] border-l-[5px] border-l-[#28a85a] bg-white/96 shadow-lg ${
          isLandscape
            ? 'gap-2 rounded-xl px-3 py-1'
            : isDesktop
              ? 'min-w-[260px] max-w-[450px] gap-3 rounded-2xl px-4 py-2.5'
              : 'max-w-[330px] gap-2.5 rounded-xl px-3.5 py-2'
        }`}
      >
        {renderToastIcon()}
        <div className="min-w-0 leading-tight">
          <span
            className={`block truncate font-extrabold text-[#1d3526] ${
              isLandscape ? 'text-[11px]' : isDesktop ? 'text-[14.5px]' : 'text-[12.5px]'
            }`}
          >
            {toast.title}
          </span>
          {toast.subtitle && (
            <span
              className={`block truncate font-mono font-bold text-[#22964f] ${
                isLandscape ? 'text-[9.5px]' : isDesktop ? 'text-[12px]' : 'text-[10.5px]'
              }`}
            >
              {toast.subtitle}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
