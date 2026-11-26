import { motion } from 'framer-motion';
import { useEscape } from '../lib/useEscape';
import { notify } from '../lib/notify';
import type { ReactNode } from 'react';
import { useStore } from '../store';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { BuildingIcon, CloseIcon, FlameIcon, GemIcon, GraphIcon, SparkIcon } from './ui/Icons';
import { playSuccess, playFailure } from '../lib/audio';

type ShopModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

type ShopItem = {
  id: string;
  title: string;
  desc: string;
  price: number;
  icon: ReactNode;
};

const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'streak_freeze',
    title: 'Streak Freeze',
    desc: 'Keeps your daily streak active even if you skip a day of practice.',
    price: 100,
    icon: <FlameIcon size={24} className="text-warn" />,
  },
  {
    id: 'holo_frame',
    title: 'Holographic Frame',
    desc: 'Equips a glowing futuristic neon border around your persona avatars.',
    price: 250,
    icon: <SparkIcon size={24} className="text-info" />,
  },
  {
    id: 'double_nothing',
    title: 'Double or Nothing',
    desc: 'Bet 50 Gems to earn 100 Gems back if you log in and practice tomorrow.',
    price: 50,
    icon: <GraphIcon size={24} className="text-primary" />,
  },
  {
    id: 'ping_celebration',
    title: 'Ping Celebration Pack',
    desc: 'Unlocks bigger celebration reactions when you complete a practice mission.',
    price: 140,
    icon: <SparkIcon size={24} className="text-mastery" />,
  },
  {
    id: 'builders_kit',
    title: "Builder's Toolkit",
    desc: 'Gives Ping a special construction animation whenever your tower rises.',
    price: 180,
    icon: <BuildingIcon size={24} className="text-warn" />,
  },
];

export function ShopModal({ isOpen, onClose }: ShopModalProps) {
  useEscape(onClose, isOpen);
  const gems = useStore((s) => s.gems);
  const inventory = useStore((s) => s.inventory);
  const buyItem = useStore((s) => s.buyItem);

  if (!isOpen) return null;

  const handlePurchase = (item: ShopItem) => {
    if (inventory.includes(item.id)) return;
    
    if (gems >= item.price) {
      const ok = buyItem(item.id, item.price);
      if (ok) {
        playSuccess();
        notify.success(`${item.title} unlocked`, { description: `${item.price} gems spent. It's in your inventory.` });
      } else {
        playFailure();
        notify.error('That item isn’t available any more.');
      }
    } else {
      playFailure();
      notify.warning(`You need ${item.price - gems} more gems`, { description: 'Correct answers in drills and speaking practice earn gems.' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="glass-scrim absolute inset-0"
      />

      {/* Modal Box */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shop-title"
        className="glass-modal relative w-full max-w-md overflow-hidden rounded-panel"
      >
        <Card padded={false} className="border-0">
          <div className="flex items-center justify-between p-5 border-b border-line">
            <h3 id="shop-title" className="text-title font-semibold flex items-center gap-2">
              <GemIcon size={18} className="text-info" />
              Gems Shop
            </h3>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 bg-elevated border border-line px-3 py-1 rounded-pill text-label font-bold text-fg">
                <GemIcon size={15} className="text-info" />
                <span className="tnum">{gems}</span>
              </div>
              <button
                onClick={onClose}
                aria-label="Close shop"
                autoFocus
                className="-mr-1.5 grid h-11 w-11 cursor-pointer place-items-center rounded-full text-fg-muted hover:bg-elevated hover:text-fg transition-colors"
              >
                <CloseIcon size={16} />
              </button>
            </div>
          </div>

          <div className="p-5 flex flex-col gap-4 max-h-[380px] overflow-y-auto">
            {SHOP_ITEMS.map((item) => {
              const bought = inventory.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 p-4 rounded-card bg-elevated hairline hover:border-line-strong transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-bg">{item.icon}</span>
                    <div className="min-w-0">
                      <p className="font-display text-body font-semibold truncate">{item.title}</p>
                      <p className="text-micro text-fg-muted mt-0.5 leading-normal">{item.desc}</p>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <Button
                      size="sm"
                      variant={bought ? 'secondary' : 'primary'}
                      disabled={bought}
                      onClick={() => handlePurchase(item)}
                      className={bought ? '' : 'glow-primary'}
                      icon={!bought ? <GemIcon size={15} /> : undefined}
                    >
                      {bought ? 'Owned' : item.price.toString()}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-line bg-elevated/40 p-5 text-center">
            <p className="text-micro text-fg-subtle">
              Every correct answer in drills and speech practice awards gems.
            </p>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
