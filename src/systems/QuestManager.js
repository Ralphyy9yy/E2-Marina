const DOCKSIDE_FISH_TARGET = 3;
const FISH_JOURNAL_REWARD = 100;

export class QuestManager {
  constructor(state) {
    this.state = state;
  }

  getDocksideStage() {
    return this.state.docksideQuestStage || 'not_started';
  }

  getIslandStage() {
    return this.state.islandQuestStage || 'not_started';
  }

  getShipwreckStage() {
    return this.state.shipwreckQuestStage || 'not_started';
  }

  startShipwreckQuest() {
    if (this.getShipwreckStage() !== 'not_started') return false;
    this.state.shipwreckQuestStage = 'find_wreck';
    return true;
  }

  findShipwreckLog() {
    if (this.getShipwreckStage() !== 'find_wreck') return false;
    this.state.shipwreckQuestStage = 'return_mako';
    return true;
  }

  completeShipwreckQuest() {
    if (this.getShipwreckStage() !== 'return_mako') return false;
    this.state.shipwreckQuestStage = 'completed';
    this.state.coins += 120;
    return true;
  }

  startIslandQuest() {
    if (this.getIslandStage() !== 'not_started') return false;
    this.state.islandQuestStage = 'find_chart';
    return true;
  }

  findIslandChart() {
    if (this.getIslandStage() !== 'find_chart') return false;
    this.state.islandQuestStage = 'report_chart';
    return true;
  }

  lightIslandSignal() {
    if (this.getIslandStage() !== 'light_signal') return false;
    this.state.islandQuestStage = 'report_signal';
    return true;
  }

  advanceIslandQuest() {
    if (this.getIslandStage() !== 'report_chart') return false;
    this.state.islandQuestStage = 'light_signal';
    return true;
  }

  completeIslandQuest() {
    if (this.getIslandStage() !== 'report_signal') return false;
    this.state.islandQuestStage = 'completed';
    this.state.coins += 100;
    return true;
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
    const islandStage = this.getIslandStage();
    if (islandStage === 'find_chart') return 'Lost Palm: Find the Tide Chart';
    if (islandStage === 'report_chart') return 'Lost Palm: Return the Tide Chart';
    if (islandStage === 'light_signal') return 'Lost Palm: Light the Signal';
    if (islandStage === 'report_signal') return 'Lost Palm: Report to Tala';

    const wreckStage = this.getShipwreckStage();
    if (wreckStage === 'find_wreck') return 'Shipwreck: Search the south waters';
    if (wreckStage === 'return_mako') return 'Shipwreck: Return the log to Mako';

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

  getActiveMissions() {
    const missions = [];
    const islandObjectives = {
      find_chart: 'Find the Tide Chart beside the landing path on Lost Palm Isle.',
      report_chart: 'Take the recovered Tide Chart back to Tala.',
      light_signal: 'Light the signal lantern on the east side of Lost Palm Isle.',
      report_signal: 'Return to Tala now that the island signal is lit.',
    };
    const islandObjective = islandObjectives[this.getIslandStage()];
    if (islandObjective) missions.push({ title: 'Tala · Lost Palm Isle', objective: islandObjective });

    const wreckObjectives = {
      find_wreck: 'Sail south of the main beach and search the half-sunken wreck for the captain’s log.',
      return_mako: 'Bring the captain’s log back to Mako on Lost Palm Isle.',
    };
    const wreckObjective = wreckObjectives[this.getShipwreckStage()];
    if (wreckObjective) missions.push({ title: 'Mako · Shipwreck', objective: wreckObjective });

    const docksideObjectives = {
      catch_fish: `Catch fish from the fishing pier for Barnaby (${this.state.docksideFishCount || 0}/3).`,
      find_shell: 'Find Barnaby’s keepsake shell on the sandy beach.',
      return_keeper: 'Bring Barnaby’s shell to Clara at the main marina.',
    };
    const docksideObjective = docksideObjectives[this.getDocksideStage()];
    if (docksideObjective) missions.push({ title: 'Barnaby · Dockside Favor', objective: docksideObjective });

    if (this.state.questStage === 'not_started') {
      missions.push({ title: 'The Lost Treasure', objective: 'Talk to the Old Fisherman on the south-west fishing dock.' });
    } else if (this.state.questStage === 'active') {
      missions.push({ title: 'The Lost Treasure', objective: `Find all five treasures (${this.state.treasures.length}/5 found).` });
    } else if (this.state.questStage === 'all_found' && !this.state.lighthouseUnlocked) {
      missions.push({ title: 'The Lost Treasure', objective: 'Visit the lighthouse or Old Fisherman to claim the Golden Compass.' });
    }
    return missions;
  }

  getDetailedDescription() {
    const islandStage = this.getIslandStage();
    if (islandStage === 'find_chart') {
      return 'Lost Palm Isle: Find the tide chart beside the landing path and take it back to Tala.';
    }
    if (islandStage === 'report_chart') {
      return 'Lost Palm Isle: Bring the recovered tide chart to Tala. She will tell you how to relight the island signal.';
    }
    if (islandStage === 'light_signal') {
      return 'Lost Palm Isle: Light the signal lantern on the eastern side of the island, then report back to Tala.';
    }
    if (islandStage === 'report_signal') {
      return 'Lost Palm Isle: The signal is shining again. Return to Tala for your reward.';
    }

    const wreckStage = this.getShipwreckStage();
    if (wreckStage === 'find_wreck') {
      return 'Take the sailboat south of the main beach and search the half-sunken wreck for its captain’s log.';
    }
    if (wreckStage === 'return_mako') {
      return 'You recovered the captain’s log. Take it back to Mako on Lost Palm Isle.';
    }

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
