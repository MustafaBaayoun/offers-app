// Web has no rewarded ads. Phones use ads.native.ts.
export type AdResult = "earned" | "closed" | "no_ad";

export const adsAvailable: boolean = false;

export async function canShowAds(): Promise<boolean> {
  return false;
}

export function bannerUnit(_testUnit: string): string | null {
  return null;
}

export async function needsAdChoices(): Promise<boolean> {
  return false;
}

export async function changeAdChoices(): Promise<void> {}

export async function watchAd(_playerId: string): Promise<AdResult> {
  return "no_ad";
}
