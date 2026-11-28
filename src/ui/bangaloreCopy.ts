// Engineered by uncoalesced
import { GameState, SHIFT_CONFIG } from '../types/contracts';
import { isShiftWon } from '../core/gameState';

export const BANGALORE_CUSTOMER_LINES: readonly string[] = [
  'Anna, INR 2 change illa, take Eclairs',
  'Fast maadi, Silk Board traffic!',
  'Carry bag INR 5 extra na?!',
  'Filter coffee kudidhu speed up maadi!',
  'Nandini blue packet fresh ideya anna?',
  'UPI QR scan aagthilla, router nodi!',
] as const;

export const BANGALORE_DELIVERY_LINES: readonly string[] = [
  '100ft Road signal jammed, take the Indiranagar shortcut!',
  'Zepto customer asking if Maggi is still hot.',
  'Rain starting near Domlur, pack extra tight!',
  'Silk Board flyover crawling, hit the scooter horn!',
] as const;

export interface GoogleMapsReview {
  id: string;
  author: string;
  neighborhood: string;
  stars: number;
  text: string;
}

export function generateGoogleMapsReviews(state: GameState): GoogleMapsReview[] {
  const won = isShiftWon(state);
  const reviews: GoogleMapsReview[] = [];

  if (won) {
    reviews.push({
      id: 'rev-1',
      author: 'Sandeep R.',
      neighborhood: 'Indiranagar 12th Main',
      stars: 5,
      text: 'Fastest kirana in Indiranagar. Got Nandini Milk and Filter Coffee before my standup started.',
    });
  } else if (state.revenueInr < SHIFT_CONFIG.TARGET_REVENUE_INR) {
    reviews.push({
      id: 'rev-1',
      author: 'Divya K.',
      neighborhood: 'CMH Road',
      stars: 3,
      text: 'Nice store, but billing counter was slow during the 7 PM rush. Needed more speed.',
    });
  } else {
    reviews.push({
      id: 'rev-1',
      author: 'Arjun M.',
      neighborhood: 'Domlur',
      stars: 3,
      text: 'Busy shop with good stock, though a few customers walked out waiting in line.',
    });
  }

  if (state.stats.toffeeChangesGiven > 0) {
    reviews.push({
      id: 'rev-2',
      author: 'Karthik N.',
      neighborhood: 'HAL 2nd Stage',
      stars: 5,
      text: `Anna said INR 2 change illa and handed me Eclairs ${state.stats.toffeeChangesGiven} time(s). Peak Bangalore authenticity.`,
    });
  } else {
    reviews.push({
      id: 'rev-2',
      author: 'Neha S.',
      neighborhood: 'Defence Colony',
      stars: 4,
      text: 'Exact change given without a single Eclairs toffee. Rare sight in East Bangalore.',
    });
  }

  if (state.stats.deliveriesCompleted >= 3 && state.stats.scooterCollisions === 0) {
    reviews.push({
      id: 'rev-3',
      author: 'Vikram P.',
      neighborhood: 'Silk Board Corridor',
      stars: 5,
      text: `${state.stats.deliveriesCompleted} scooter deliveries completed without a scratch. Beats 10-minute apps.`,
    });
  } else if (state.stats.scooterCollisions > 0) {
    reviews.push({
      id: 'rev-3',
      author: 'Pranav B.',
      neighborhood: 'Ejipura Signal',
      stars: 2,
      text: `Scooter bumped into ${state.stats.scooterCollisions} barricade(s). My Lay's packet arrived as crumbs.`,
    });
  } else {
    reviews.push({
      id: 'rev-3',
      author: 'Shreya V.',
      neighborhood: '100ft Road',
      stars: 4,
      text: 'Good kirana essentials, waiting for more express scooter slots next Friday.',
    });
  }

  return reviews;
}

export interface ShiftRank {
  title: string;
  subtitle: string;
}

export function getShiftRank(state: GameState): ShiftRank {
  const won = isShiftWon(state);
  if (won && state.revenueInr >= SHIFT_CONFIG.TARGET_REVENUE_INR + 1500 && state.rating >= 4.5) {
    return {
      title: 'INDIRANAGAR LEGEND',
      subtitle: 'Zero panic from 12th Main to Silk Board.',
    };
  }
  if (won) {
    return {
      title: '100FT ROAD HUSTLER',
      subtitle: 'Target cleared with authentic Bangalore speed.',
    };
  }
  if (state.revenueInr >= SHIFT_CONFIG.TARGET_REVENUE_INR * 0.7) {
    return {
      title: 'SILK BOARD SURVIVOR',
      subtitle: 'Close run. One more express delivery seals it.',
    };
  }
  return {
    title: 'STUCK IN DOMLUR TRAFFIC',
    subtitle: 'Friday 7 PM rush won this round. Brew more filter coffee.',
  };
}

export function formatReceiptText(state: GameState): string {
  const verdict = isShiftWon(state) ? 'SHIFT TARGET MET' : 'TARGET MISSED';
  const rank = getShiftRank(state);
  return [
    'NAMMA MART INDIRANAGAR - SHIFT RECEIPT',
    `Result: ${verdict} | Rank: ${rank.title}`,
    `Revenue: INR ${state.revenueInr.toLocaleString('en-IN')} / ${SHIFT_CONFIG.TARGET_REVENUE_INR.toLocaleString('en-IN')}`,
    `Google Maps Rating: ${state.rating.toFixed(2)} / 5.00`,
    `Deliveries: ${state.stats.deliveriesCompleted} | Walk-ins: ${state.stats.walkInsServed} | Eclairs: ${state.stats.toffeeChangesGiven}`,
    `Chaos Resolved: ${state.stats.eventsResolved} | Expired: ${state.stats.ordersExpired}`,
  ].join('\n');
}
