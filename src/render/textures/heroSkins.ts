import type { EquippedSkins, RewardSkinDef } from '../../types';

export function mapHeroColor(
  c: string,
  outfit: Partial<EquippedSkins> | null | undefined,
  inHat = false,
  skins: RewardSkinDef[] = (window.WildApp?.Data?.REWARD_SKINS as RewardSkinDef[] | undefined) || [],
): string {
  if (!outfit || !c) return c;
  if (inHat) {
    const hs = outfit.hat ? skins.find((s) => s.id === outfit.hat) : null;
    if (hs && hs.palette) {
      const p = hs.palette;
      if (c === '#5c2c16' || c === '#633018' || c === '#4a2210') return p.main;
      if (c === '#854222' || c === '#8c4826' || c === '#6e351a' || c === '#75391d') return p.dark;
      if (c === '#a15832' || c === '#b5663b') return p.hi;
      if (c === '#dc2626') return p.band;
      if (c === '#facc15') return p.bandHi;
    }
    return c;
  }
  if (outfit.shirt) {
    const ss = skins.find((s) => s.id === outfit.shirt);
    if (ss && ss.palette) {
      const p = ss.palette;
      if (c === '#1e3a5f' || c === '#122238' || c === '#1e3a8a') return p.coat;
      if (c === '#294d7d' || c === '#244570') return p.coatMid;
      if (c === '#3b6ea5') return p.coatHi;
      if (c === '#eab308') return p.trim;
      if (c === '#fef08a') return p.trimHi;
      if (c === '#f3ead8' || c === '#fffaf0') return p.shirt;
      if (c === '#dc2626' || c === '#b91c1c' || c === '#991b1b') return p.scarf;
      if (c === '#ef4444' || c === '#fca5a5') return p.scarfHi;
    }
  }
  if (outfit.pants) {
    const ps = skins.find((s) => s.id === outfit.pants);
    if (ps && ps.palette) {
      const p = ps.palette;
      if (c === '#25334a') return p.main;
      if (c === '#364969') return p.hi;
      if (c === '#1c2638') return p.dark;
      if (c === '#2b3b54') return p.darkHi;
    }
  }
  if (outfit.shoes) {
    const bs = skins.find((s) => s.id === outfit.shoes);
    if (bs && bs.palette) {
      const p = bs.palette;
      if (c === '#5c2c16') return p.main;
      if (c === '#7d3e20' || c === '#9a512a') return p.hi;
      if (c === '#4a2311') return p.dark;
      if (c === '#6b341a' || c === '#824122') return p.darkHi;
      if (c === '#2a140a') return p.sole;
    }
  }
  return c;
}
