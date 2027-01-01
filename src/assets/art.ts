import kitchen from './art/kitchen.webp';
import chef from './art/chef.webp';
import raw from './art/raw.webp';
import cooked from './art/cooked.webp';
import burnt from './art/burnt.webp';
import classic from './art/classic.webp';
import cheese from './art/cheese.webp';
import deluxe from './art/deluxe.webp';

/** Game-specific artwork. Vite resolves these paths and caches them offline. */
export const artwork = { kitchen, chef, raw, cooked, burnt, classic, cheese, deluxe } as const;
