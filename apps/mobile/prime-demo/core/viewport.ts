import { Dimensions } from 'react-native';

// The composed video shows only the phone's top part (presets/prime-393x852):
// canvas 400 high, the screen starts at y 56 (phone y 48 + bezel 8) and is
// 272 wide for 393 pt, so (400 - 56) / (272 / 393) ≈ 497 pt of it are seen.
export const PRIME_DEMO_VISIBLE_HEIGHT = 497;

// The demo lays everything out in a 393 × 517 pt window instead of the full
// 852 pt screen, with no bottom safe area. iOS 26 floats the confirm sheet
// 8 pt above the window's bottom, so its edge lands 12 pt under the visible
// frame and its footer buttons (20 pt above that edge) stay 8 pt inside it.
// The camera then never has to move.
export const PRIME_DEMO_VIEWPORT_HEIGHT = 517;

let isApplied = false;

// Window-sized layout (useWindowDimensions, Tamagui media, the confirm
// sheet's 85 % cap) reads this; the screen size stays the device's.
export function applyPrimeDemoViewport() {
  if (isApplied) {
    return;
  }
  isApplied = true;
  const narrow = () => {
    const window = Dimensions.get('window');
    if (window.height === PRIME_DEMO_VIEWPORT_HEIGHT) {
      return;
    }
    Dimensions.set({
      window: { ...window, height: PRIME_DEMO_VIEWPORT_HEIGHT },
      screen: Dimensions.get('screen'),
    });
  };
  narrow();
  // Native sends the real size again on some app state changes.
  Dimensions.addEventListener('change', narrow);
}
