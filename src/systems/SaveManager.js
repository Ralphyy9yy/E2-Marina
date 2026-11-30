const SAVE_KEY = 'e2_marina_lost_treasure_v1';

export function createDefaultSave() {
  return {
    coins: 0,
    treasures: [],
    discoveredTreasures: [],
    treasureClues: [],
    fish: {
      blue: 0,
      silver: 0,
      orange: 0,
      gold: 0,
      crystal: 0,
    },
    questStage: 'not_started', // 'not_started' | 'active' | 'all_found' | 'completed'
    docksideQuestStage: 'not_started',
    docksideFishCount: 0,
    islandQuestStage: 'not_started',
    shipwreckQuestStage: 'not_started',
    islandFinds: [],
    chartDiscoveries: [],
    boatUpgrades: { sail: false, hull: false, net: false },
    fishJournalRewardClaimed: false,
    lighthouseUnlocked: false,
    musicVol: 45,
    sfxVol: 70,
  };
}

export class SaveManager {
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw);
      const def = createDefaultSave();
      return {
        ...def,
        ...parsed,
        treasures: Array.isArray(parsed.treasures) ? parsed.treasures : [],
        discoveredTreasures: Array.isArray(parsed.discoveredTreasures)
          ? parsed.discoveredTreasures
          : [],
        treasureClues: Array.isArray(parsed.treasureClues)
          ? parsed.treasureClues
          : [],
        islandFinds: Array.isArray(parsed.islandFinds) ? parsed.islandFinds : [],
        chartDiscoveries: Array.isArray(parsed.chartDiscoveries) ? parsed.chartDiscoveries : [],
        fish: { ...def.fish, ...(parsed.fish || {}) },
        boatUpgrades: { ...def.boatUpgrades, ...(parsed.boatUpgrades || {}) },
        docksideFishCount: Number.isFinite(parsed.docksideFishCount)
          ? Math.max(0, parsed.docksideFishCount)
          : def.docksideFishCount,
      };
    } catch {
      return createDefaultSave();
    }
  }

  save(state) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota/private-mode errors gracefully
    }
  }

  reset() {
    const fresh = createDefaultSave();
    this.save(fresh);
    return fresh;
  }
}
