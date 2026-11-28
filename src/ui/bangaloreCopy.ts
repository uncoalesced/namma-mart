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
