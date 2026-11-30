const DOCKSIDE_FISH_TARGET = 3;
const FISH_JOURNAL_REWARD = 100;

export class QuestManager {
  constructor(state) {
    this.state = state;
  }

  getDocksideStage() {
    return this.state.docksideQuestStage || 'not_started';
  }

  getStage() {
    return this.state.questStage;
  }

  startQuest() {
    if (this.state.questStage === 'not_started') {
      this.state.questStage = 'active';
      return true;
    }
    return false;
  }

  startDocksideQuest() {
    if (this.getDocksideStage() !== 'not_started') return false;
    this.state.docksideQuestStage = 'catch_fish';
    this.state.docksideFishCount = 0;
    return true;
  }

  recordDocksideCatch() {
    if (this.getDocksideStage() !== 'catch_fish') return null;

    this.state.docksideFishCount = Math.min(
      DOCKSIDE_FISH_TARGET,
      (this.state.docksideFishCount || 0) + 1
    );
    if (this.state.docksideFishCount < DOCKSIDE_FISH_TARGET) {
      return { count: this.state.docksideFishCount, stageChanged: false };
    }

    this.state.docksideQuestStage = this.state.treasures.includes('beach_shell')
      ? 'return_keeper'
      : 'find_shell';
    return { count: this.state.docksideFishCount, stageChanged: true };
  }

  recordDocksideShell(treasureId) {
    if (this.getDocksideStage() !== 'find_shell' || treasureId !== 'beach_shell') {
      return false;
    }
    this.state.docksideQuestStage = 'return_keeper';
    return true;
  }

  completeDocksideQuest() {
    if (this.getDocksideStage() !== 'return_keeper') return false;
    this.state.docksideQuestStage = 'completed';
    this.state.coins += 75;
    return true;
  }

  claimFishJournalReward() {
    if (this.state.fishJournalRewardClaimed) return false;
    const speciesFound = Object.values(this.state.fish).filter((count) => count > 0).length;
    if (speciesFound < 5) return false;

    this.state.fishJournalRewardClaimed = true;
    this.state.coins += FISH_JOURNAL_REWARD;
    return true;
  }

  syncTreasureCount() {
    if (
      this.state.treasures.length >= 5 &&
      (this.state.questStage === 'not_started' || this.state.questStage === 'active')
    ) {
      this.state.questStage = 'all_found';
      return true;
    }
    return false;
  }

  completeQuest() {
    if (this.state.treasures.length >= 5 && !this.state.lighthouseUnlocked) {
      this.state.lighthouseUnlocked = true;
      this.state.questStage = 'completed';
      this.state.coins += 100;
      return true;
    }
    return false;
  }

  getStatusText() {
    const docksideStage = this.getDocksideStage();
    if (docksideStage === 'catch_fish') {
      return `Dock Favor: Catch Fish (${this.state.docksideFishCount}/3)`;
    }
    if (docksideStage === 'find_shell') return "Dock Favor: Find Barnaby's Shell";
    if (docksideStage === 'return_keeper') return "Dock Favor: Return to Clara";

    const count = this.state.treasures.length;
    switch (this.state.questStage) {
      case 'not_started':
        return 'Talk to the Old Fisherman';
      case 'active':
        return `Find Treasures (${count}/5)`;
      case 'all_found':
        return 'Return to Fisherman or Lighthouse!';
      case 'completed':
        return 'The Lost Treasure Complete!';
      default:
        return '';
    }
  }

  getDetailedDescription() {
    const docksideStage = this.getDocksideStage();
    if (docksideStage === 'catch_fish') {
      return `Dockside Favor: Catch 3 fish for Barnaby (${this.state.docksideFishCount}/3). Fish from either marked spot on the fishing pier.`;
    }
    if (docksideStage === 'find_shell') {
      return "Dockside Favor: Find Barnaby's keepsake shell on the sandy beach, then take it to Clara at the main marina.";
    }
    if (docksideStage === 'return_keeper') {
      return "Dockside Favor: Bring Barnaby's shell to Clara at the main marina to finish the delivery.";
    }

    const count = this.state.treasures.length;
    if (this.state.questStage === 'not_started') {
      return 'Explore E2 Marina and speak to the Old Fisherman on the south-west fishing dock.';
    }
    if (this.state.questStage === 'active') {
      return `Find all 5 hidden treasures around E2 Marina (${count}/5 found). Talk to locals for clues!`;
    }
    if (this.state.questStage === 'all_found') {
      return 'You found all 5 treasures! Return to the Old Fisherman or visit the Lighthouse door to claim the secret reward.';
    }
    return 'Adventure complete! You unlocked the Lighthouse Secret Reward (Mariner\'s Golden Compass). Feel free to keep fishing!';
  }
}
