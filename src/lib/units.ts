export const STEAM_CATEGORIES = ['Mobil', 'Motor']

export function isSteamCategory(name: string) {
  return STEAM_CATEGORIES.includes(name)
}

export function isCafeCategory(name: string) {
  return !isSteamCategory(name)
}
