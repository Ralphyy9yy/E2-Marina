import { createSpriteAtlas } from './art/sprites.js?v=seamless-bridge-1';
import { AudioManager } from './audio/AudioManager.js';
import { Camera } from './engine/Camera.js?v=zoom-2-5';
import { CollisionManager } from './engine/CollisionManager.js';
import { InputManager } from './engine/InputManager.js';
import { PlayerController } from './entities/PlayerController.js';
import { BoatSystem } from './systems/BoatSystem.js?v=e-shore-action-1';
import { DialogueSystem } from './systems/DialogueSystem.js';
import { FishingSystem } from './systems/FishingSystem.js?v=fishing-and-landing-1';
import { InteractionManager } from './systems/InteractionManager.js';
import { NPCManager } from './systems/NPCManager.js?v=large-palm-isle-1';
import { QuestManager } from './systems/QuestManager.js?v=mission-journal-1';
import { SaveManager } from './systems/SaveManager.js';
import { TreasureSystem } from './systems/TreasureSystem.js';
import { GameUI } from './ui/GameUI.js?v=lookout-panorama-1';
import { DiscoveryMap } from './ui/DiscoveryMap.js?v=large-palm-isle-1';
import { MobileControls } from './ui/MobileControls.js';
import { createMarinaMap, TILE_SIZE, TILE } from './world/mapData.js?v=seamless-bridge-1';
import { MapRenderer } from './world/MapRenderer.js?v=seamless-bridge-1';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const atlas = await createSpriteAtlas();
const saveManager = new SaveManager();
let state = saveManager.load();

const audio = new AudioManager(state.musicVol, state.sfxVol);
const map = createMarinaMap();
const mapRenderer = new MapRenderer(map, atlas);
const collision = new CollisionManager(map);
const camera = new Camera(map);
const input = new InputManager();
const mobileControls = new MobileControls(input, audio);

let player;
let questManager = new QuestManager(state);
let treasureSystem = new TreasureSystem(state, atlas);
const npcManager = new NPCManager(atlas);
const dialogue = new DialogueSystem(atlas, audio);
const interactionManager = new InteractionManager();
let fishing = new FishingSystem(state, audio, mapRenderer);
const boatSystem = new BoatSystem(map, atlas, collision, state, getPlayerObstacles);

function getPlayerObstacles() {
  const npcColliders = npcManager.npcs.map((npc) => ({
    x: npc.x - 6,
    y: npc.y - 10,
    w: npc.w + 12,
    h: npc.h + 20,
    solid: true,
  }));
  return [...npcColliders, ...treasureSystem.getSolidEntities()];
}

function createPlayerAtSafeSpawn() {
  const occupied = [...npcManager.npcs, ...treasureSystem.getSolidEntities()];
  const candidates = [];
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      candidates.push({
        x: x + 0.5,
        y: y + 0.5,
        distance: (x + 0.5 - map.spawn.x) ** 2 + (y + 0.5 - map.spawn.y) ** 2,
      });
    }
  }
  candidates.sort((a, b) => a.distance - b.distance);

  for (const point of candidates) {
    const candidate = new PlayerController(point.x, point.y, atlas);
    if (
      collision.isRectWalkable(
        candidate.x,
        candidate.y,
        candidate.w,
        candidate.h,
        occupied
      )
    ) {
      return candidate;
    }
  }

  // Keep the game usable if a future map edit accidentally removes all valid tiles.
  return new PlayerController(map.spawn.x, map.spawn.y, atlas);
}

player = createPlayerAtSafeSpawn();

function resetAdventure() {
  state = saveManager.reset();
  questManager = new QuestManager(state);
  treasureSystem = new TreasureSystem(state, atlas);
  fishing = new FishingSystem(state, audio, mapRenderer);
  boatSystem.setState(state);
  player = createPlayerAtSafeSpawn();
  ui.state = state;
  ui.questManager = questManager;
  ui.refreshHUD();
  camera.follow(player.centerX, player.centerY, 1, true);
  ui.showToast('NEW ADVENTURE STARTED!');
}

const ui = new GameUI(state, questManager, audio, resetAdventure, atlas);
const discoveryMap = new DiscoveryMap(map, () => state, () => player, (save) => saveManager.save(save));
const contextAction = document.getElementById('context-action');
function isNearFishingBoat(boat) {
  if (!boat || boatSystem.fishingBoatRiding || boatSystem.riding) return false;
  const dx = player.centerX - boat.x * TILE_SIZE;
  const dy = player.centerY - boat.y * TILE_SIZE;
  const angle = boat.rotation || 0;
  const localX = dx * Math.cos(angle) + dy * Math.sin(angle);
  const localY = -dx * Math.sin(angle) + dy * Math.cos(angle);
  // Measure from the visible hull; the eastern dinghy is smaller.
  const hullScale = (boat.visualScale ?? 0.75) / 0.75;
  const boardingReach = 36 + 16 * (1 - hullScale);
  return Math.hypot(Math.max(0, Math.abs(localX) - 16 * hullScale), Math.max(0, Math.abs(localY) - 21 * hullScale)) <= boardingReach;
}
function nearbyFishingBoat() {
  return boatSystem.fishingBoats
    .filter(isNearFishingBoat)
    .sort((a, b) => Math.hypot(a.x * TILE_SIZE - player.centerX, a.y * TILE_SIZE - player.centerY) -
      Math.hypot(b.x * TILE_SIZE - player.centerX, b.y * TILE_SIZE - player.centerY))[0];
}
function boardNearbyFishingBoat(boat = nearbyFishingBoat()) {
  if (!isNearFishingBoat(boat) || !boatSystem.boardFishingBoat(player, boat)) return false;
  audio.play('ui');
  ui.showToast('Aboard! Steer with WASD / Arrows. E goes ashore near land or fishes offshore.', 4000);
  return true;
}
function startBoatFishing() {
  fishing.start(player, { dir: 'down' }, (fish, failMsg) => {
    if (fish) {
      const docksideUpdate = questManager.recordDocksideCatch();
      const journalReward = questManager.claimFishJournalReward();
      saveManager.save(state);
      ui.refreshHUD();
      ui.showToast(`${fish.rarity === 'Rare' ? 'RARE FISH CAUGHT!' : 'CAUGHT:'} ${fish.name} (+${fish.coins}c)`);
      if (docksideUpdate) ui.showToast(`DOCKSIDE FAVOR: ${docksideUpdate.count}/3 fish`);
      if (journalReward) {
        audio.play('quest_complete');
        ui.showToast('FISH JOURNAL COMPLETE! (+100c)');
      }
    } else if (failMsg) {
      ui.showToast(failMsg, 1800);
    }
  });
}
function handleBoatAction() {
  if (boatSystem.riding) {
    if (!boatSystem.dock()) {
      if (boatSystem.isNearShore(boatSystem.boatObj)) ui.showToast('Move along the shore to find a clear landing.');
      else startBoatFishing();
    }
    return true;
  }
  if (boatSystem.fishingBoatRiding) {
    if (boatSystem.dockFishingBoat()) {
      ui.showToast('Back on shore.');
    } else if (interactionManager.currentTarget?.id === 'search_shipwreck') {
      interactionManager.currentTarget.onInteract();
    } else {
      if (boatSystem.isNearShore(boatSystem.fishingBoatObj)) ui.showToast('Move along the shore to find a clear landing.');
      else startBoatFishing();
    }
    return true;
  }
  return false;
}
function trySwimAshore() {
  if (!player.swimming || !boatSystem.landSwimmer(player)) return false;
  ui.showToast('Back on shore.');
  return true;
}
contextAction.addEventListener('click', () => {
  if (fishing.isActive()) {
    fishing.handleAction();
    return;
  }
  if (handleBoatAction()) return;
  if (trySwimAshore()) return;
  if (boardNearbyFishingBoat()) return;
  if (!interactionManager.currentTarget) return;
  audio.play('ui');
  interactionManager.currentTarget.onInteract();
});
canvas.addEventListener('click', (event) => {
  if (dialogue.active || fishing.isActive() || ui.isModalOpen()) return;
  const bounds = canvas.getBoundingClientRect();
  const screenX = (event.clientX - bounds.left) * canvas.width / bounds.width;
  const screenY = (event.clientY - bounds.top) * canvas.height / bounds.height;
  const worldX = screenX / camera.scale + Math.round(camera.x);
  const worldY = screenY / camera.scale + Math.round(camera.y);
  for (const boat of boatSystem.fishingBoats) {
    if (!isNearFishingBoat(boat)) continue;
    const dx = worldX - boat.x * TILE_SIZE;
    const dy = worldY - boat.y * TILE_SIZE;
    const angle = boat.rotation || 0;
    const localX = dx * Math.cos(angle) + dy * Math.sin(angle);
    const localY = -dx * Math.sin(angle) + dy * Math.cos(angle);
    const hitScale = (boat.visualScale ?? 0.75) / 0.75;
    if (Math.abs(localX) <= 20 * hitScale && Math.abs(localY) <= 26 * hitScale) {
      boardNearbyFishingBoat(boat);
      break;
    }
  }
});

function handleResize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  ctx.imageSmoothingEnabled = false;
  camera.resize(canvas.width, canvas.height);
}
window.addEventListener('resize', handleResize);
handleResize();
camera.follow(player.centerX, player.centerY, 1, true);

// Unlock Web Audio on first user gesture
const unlockAudio = () => audio.unlock();
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });

/** Look up the tile type the player is standing on for surface-aware footsteps. */
function getPlayerSurface() {
  const tx = Math.floor(player.centerX / TILE_SIZE);
  const ty = Math.floor(player.centerY / TILE_SIZE);
  if (ty < 0 || ty >= map.height || tx < 0 || tx >= map.width) return 'grass';
  const t = map.tiles[ty][tx];
  if (t === TILE.DOCK || t === TILE.BRIDGE) return 'wood';
  if (t === TILE.SAND) return 'sand';
  if (t === TILE.STONE || t === TILE.COBBLE) return 'stone';
  if (t === TILE.DIRT) return 'dirt';
  return 'grass';
}

function unlockLighthouseReward() {
  if (questManager.completeQuest()) {
    audio.play('quest_complete');
    mapRenderer.addSparkle(player.centerX, player.centerY - 8, '#ffe066', 18);
    saveManager.save(state);
    ui.refreshHUD();
    ui.showToast('GOLDEN COMPASS FOUND (+100c)! Climb the lighthouse to look out.');
  }
}

function buildInteractables() {
  const list = [];
  const wreck = map.props.find((p) => p.id === 'south_shipwreck');
  const wreckStage = questManager.getShipwreckStage();
  // Keep the landmark visible so players can recognize the destination before
  // or after accepting Mako's quest; only the quest stage enables searching it.
  if (wreck) wreck.hidden = false;

  const bottleNotes = {
    bottle_cove: { coins: 20, note: 'A sailor wrote: “The cove is calm at sunset. I left a few coins for the next explorer.”' },
    bottle_south_beach: { coins: 25, note: 'A child wrote: “The best shells are where the palms lean toward the sea. Happy exploring!”' },
    bottle_palm_isle: { coins: 30, note: 'A fisher wrote: “Follow the eastern shore home by the lantern light. The sea always leaves a way back.”' },
  };
  for (const prop of map.props.filter((p) => p.type === 'messageBottle')) {
    const found = (state.islandFinds || []).includes(prop.id);
    list.push({
      id: prop.id,
      x: (prop.x + prop.w / 2) * TILE_SIZE,
      y: (prop.y + prop.h / 2) * TILE_SIZE,
      promptY: prop.y * TILE_SIZE - 8,
      label: found ? 'Bottle found' : 'Read Bottle',
      disabled: found,
      range: 24,
      onInteract: () => {
        if (found) return;
        state.islandFinds ||= [];
        state.islandFinds.push(prop.id);
        const entry = bottleNotes[prop.id];
        state.coins += entry.coins;
        saveManager.save(state);
        ui.refreshHUD();
        audio.play('coin');
        mapRenderer.addSparkle(prop.x * TILE_SIZE + 8, prop.y * TILE_SIZE + 5, '#ffe066', 12);
        ui.showToast(`SEA NOTE FOUND! +${entry.coins}c`);
        dialogue.open('Message in a Bottle', 'washed ashore', [entry.note]);
      },
    });
  }

  // NPCs
  for (const npc of npcManager.npcs) {
    list.push({
      id: `npc_${npc.id}`,
      x: npc.x + npc.w / 2,
      y: npc.y + npc.h / 2,
      promptY: npc.y - 10,
      label: npc.name.split(' ').slice(-1)[0],
      range: 26,
      onInteract: () => {
        player.faceToward(npc.x + npc.w / 2, npc.y + npc.h / 2);
        npcManager.facePlayer(npc, player);
        audio.play('npc_greet');
        const dlg = npcManager.getDialogue(npc, state);
        dialogue.open(npc.name, npc.role, dlg.lines, () => {
          if (dlg.onFinish === 'start_quest' && questManager.startQuest()) {
            saveManager.save(state);
            ui.refreshHUD();
            ui.showToast('NEW QUEST: THE LOST TREASURE');
          } else if (
            dlg.onFinish === 'start_dockside_quest' &&
            questManager.startDocksideQuest()
          ) {
            saveManager.save(state);
            ui.refreshHUD();
            ui.showToast("NEW QUEST: BARNABY'S DOCKSIDE FAVOR");
          } else if (
            dlg.onFinish === 'start_island_quest' &&
            questManager.startIslandQuest()
          ) {
            saveManager.save(state);
            ui.refreshHUD();
            ui.showToast('NEW QUEST: LOST PALM ISLE');
          } else if (
            dlg.onFinish === 'advance_island_quest' &&
            questManager.advanceIslandQuest()
          ) {
            saveManager.save(state);
            ui.refreshHUD();
            ui.showToast('NEXT TASK: LIGHT THE ISLAND SIGNAL');
          } else if (dlg.onFinish === 'unlock_lighthouse') {
            unlockLighthouseReward();
          } else if (
            dlg.onFinish === 'complete_dockside_quest' &&
            questManager.completeDocksideQuest()
          ) {
            audio.play('quest_complete');
            saveManager.save(state);
            ui.refreshHUD();
            ui.showToast('DOCKSIDE FAVOR COMPLETE! (+75c)');
          } else if (
            dlg.onFinish === 'complete_island_quest' &&
            questManager.completeIslandQuest()
          ) {
            audio.play('quest_complete');
            mapRenderer.addSparkle(player.centerX, player.centerY - 8, '#ffe066', 18);
            saveManager.save(state);
            ui.refreshHUD();
            ui.showToast('LOST PALM QUEST COMPLETE! (+100c)');
          }
          if (dlg.onFinish === 'start_shipwreck_quest' && questManager.startShipwreckQuest()) {
            saveManager.save(state);
            ui.refreshHUD();
            ui.showToast("NEW QUEST: THE SKIPPER'S LOG");
          } else if (dlg.onFinish === 'complete_shipwreck_quest' && questManager.completeShipwreckQuest()) {
            audio.play('quest_complete');
            mapRenderer.addSparkle(player.centerX, player.centerY - 8, '#ffe066', 18);
            saveManager.save(state);
            ui.refreshHUD();
            ui.showToast("SHIPWRECK QUEST COMPLETE! (+120c)");
          }
          const newClues = (dlg.clueIds || []).filter(
            (id) => !state.treasureClues.includes(id)
          );
          if (newClues.length > 0) {
            state.treasureClues.push(...newClues);
            saveManager.save(state);
            ui.showToast(
              newClues.length === 1
                ? 'NEW TREASURE CLUE RECORDED'
                : 'NEW TREASURE CLUES RECORDED'
            );
          }
        });
      },
    });
  }

  const boatUpgrades = [
    { key: 'sail', name: 'Quick Sail', price: 60, x: 16.2 },
    { key: 'hull', name: 'Reef Hull', price: 45, x: 19.2 },
    { key: 'net', name: 'Lucky Net', price: 50, x: 22.2 },
  ];
  for (const upgrade of boatUpgrades) {
    const owned = Boolean(state.boatUpgrades?.[upgrade.key]);
    list.push({
      id: `boat_upgrade_${upgrade.key}`,
      x: upgrade.x * TILE_SIZE,
      y: 14.1 * TILE_SIZE,
      promptY: 13.4 * TILE_SIZE,
      label: owned ? `${upgrade.name} fitted` : `Buy ${upgrade.name} (${upgrade.price}c)`,
      disabled: owned,
      range: 18,
      onInteract: () => {
        if (state.coins < upgrade.price) {
          ui.showToast(`Need ${upgrade.price} coins for ${upgrade.name}.`);
          return;
        }
        state.coins -= upgrade.price;
        state.boatUpgrades ||= { sail: false, hull: false, net: false };
        state.boatUpgrades[upgrade.key] = true;
        saveManager.save(state);
        ui.refreshHUD();
        audio.play('coin');
        ui.showToast(`${upgrade.name} fitted to your sailboat!`);
      },
    });
  }

  const tideChart = map.props.find((p) => p.id === 'island_tide_chart');
  if (tideChart) {
    const stage = questManager.getIslandStage();
    const chartFound = ['report_chart', 'light_signal', 'report_signal', 'completed'].includes(stage);
    list.push({
      id: 'island_tide_chart',
      x: (tideChart.x + tideChart.w / 2) * TILE_SIZE,
      y: (tideChart.y + tideChart.h / 2) * TILE_SIZE,
      promptY: tideChart.y * TILE_SIZE - 8,
      label: chartFound ? 'Chart Found' : 'Read Chart',
      disabled: stage !== 'find_chart',
      range: 22,
      onInteract: () => {
        if (!questManager.findIslandChart()) return;
        audio.play('treasure');
        mapRenderer.addSparkle(tideChart.x * TILE_SIZE + 8, tideChart.y * TILE_SIZE + 6, '#8fd3ff', 12);
        saveManager.save(state);
        ui.refreshHUD();
        ui.showToast('TIDE CHART FOUND! Take it back to Tala.');
      },
    });
  }

  const signalLantern = map.props.find((p) => p.id === 'island_signal_lantern');
  if (signalLantern) {
    list.push({
      id: 'island_signal_lantern',
      x: (signalLantern.x + signalLantern.w / 2) * TILE_SIZE,
      y: (signalLantern.y + signalLantern.h / 2) * TILE_SIZE,
      promptY: signalLantern.y * TILE_SIZE - 8,
      label: 'Light Signal',
      disabled: questManager.getIslandStage() !== 'light_signal',
      range: 22,
      onInteract: () => {
        if (!questManager.lightIslandSignal()) return;
        audio.play('quest_complete');
        mapRenderer.addSparkle(signalLantern.x * TILE_SIZE + 8, signalLantern.y * TILE_SIZE + 8, '#ffe066', 16);
        saveManager.save(state);
        ui.refreshHUD();
        ui.showToast('ISLAND SIGNAL LIT! Report back to Tala.');
      },
    });
  }

  // 5 Treasures
  for (const t of treasureSystem.defs) {
    if (!treasureSystem.isDiscovered(t.id)) continue;
    const collected = treasureSystem.isCollected(t.id);
    list.push({
      id: `treasure_${t.id}`,
      x: t.x + t.w / 2,
      y: t.y + t.h / 2,
      promptY: t.y - 8,
      label: collected ? 'Empty' : 'Dig Up',
      disabled: collected,
      range: 22,
      onInteract: () => {
        const found = treasureSystem.collect(t.id);
        if (!found) return;
        player.playAction(0.3);
        audio.play('treasure');
        audio.play('coin');
        mapRenderer.addSparkle(t.x + 7, t.y + 4, '#ffe066', 14);
        questManager.syncTreasureCount();
        saveManager.save(state);
        ui.refreshHUD();
        const foundBarnabyKeepsake = questManager.recordDocksideShell(found.id);
        if (foundBarnabyKeepsake) {
          saveManager.save(state);
          ui.refreshHUD();
        }
        ui.showTreasureFound(found, foundBarnabyKeepsake);
      },
    });
  }

  // Fishing Spots
  for (const spot of map.fishingSpots) {
    list.push({
      id: spot.id,
      x: spot.x * TILE_SIZE,
      y: spot.y * TILE_SIZE,
      promptY: spot.y * TILE_SIZE - 14,
      label: 'Fish',
      range: 22,
      onInteract: () => {
        fishing.start(player, spot, (fish, failMsg) => {
          if (fish) {
            const docksideUpdate = questManager.recordDocksideCatch();
            const journalReward = questManager.claimFishJournalReward();
            saveManager.save(state);
            ui.refreshHUD();
            const prefix = fish.rarity === 'Rare' ? 'RARE FISH CAUGHT!' : 'CAUGHT:';
            ui.showToast(`${prefix} ${fish.name} (+${fish.coins}c)`);
            if (docksideUpdate && docksideUpdate.stageChanged) {
              const nextStep =
                questManager.getDocksideStage() === 'find_shell'
                  ? "Now find Barnaby's keepsake shell on the beach."
                  : 'Barnaby already has his shell back. Take the news to Clara.';
              ui.showToast(`DOCKSIDE FAVOR: ${nextStep}`);
            } else if (docksideUpdate) {
              ui.showToast(
                `DOCKSIDE FAVOR: ${docksideUpdate.count}/3 fish`
              );
            }
            if (journalReward) {
              audio.play('quest_complete');
              ui.showToast('FISH JOURNAL COMPLETE! (+100c)');
            }
          } else if (failMsg) {
            ui.showToast(failMsg, 1800);
          }
        });
      },
    });
  }

  // Welcome Sign
  const sign = map.props.find((p) => p.id === 'welcome_sign');
  if (sign) {
    list.push({
      id: 'welcome_sign',
      x: (sign.x + 0.5) * TILE_SIZE,
      y: (sign.y + 0.5) * TILE_SIZE,
      promptY: sign.y * TILE_SIZE - 8,
      label: 'Read Sign',
      range: 22,
      onInteract: () => {
        dialogue.open('Wooden Sign', 'keeper', [
          'WELCOME TO E2 MARINA! Follow the path south-east to the Main Marina, Fishing Dock, Sandy Beach, and Lighthouse.',
        ]);
      },
    });
  }

  // Lighthouse Door
  const lh = map.props.find((p) => p.id === 'lighthouse_door');
  if (lh) {
    list.push({
      id: 'lighthouse_door',
      x: (lh.x + lh.w / 2) * TILE_SIZE,
      y: (lh.y + lh.h - 0.3) * TILE_SIZE,
      promptY: (lh.y + lh.h - 1.2) * TILE_SIZE,
      label: state.lighthouseUnlocked ? 'Climb Lighthouse' : 'Lighthouse',
      range: 24,
      onInteract: () => {
        if (state.lighthouseUnlocked) {
          dialogue.open('Lighthouse Keeper Log', 'keeper', [
            'With the Golden Compass in your bag, you climb the spiral stairs to the lookout.',
          ], () => ui.openLookout());
        } else if (state.treasures.length >= 5) {
          dialogue.open('Lighthouse Door', 'keeper', [
            'All five treasures resonate with the Lighthouse lock! Inside sits the legendary Mariner\'s Golden Compass!',
          ], () => unlockLighthouseReward());
        } else {
          dialogue.open('Lighthouse Door', 'keeper', [
            `The Lighthouse treasure chamber is sealed. Find all 5 hidden treasures (${state.treasures.length}/5) to unlock it!`,
          ]);
        }
      },
    });
  }

  // Both small sailboats can be boarded from their own nearby shore.
  for (const fishingBoat of boatSystem.fishingBoats) {
    if (boatSystem.fishingBoatRiding) break;
    list.push({
      id: `board_${fishingBoat.id}`,
      x: fishingBoat.x * TILE_SIZE,
      y: fishingBoat.y * TILE_SIZE,
      promptY: fishingBoat.y * TILE_SIZE - 18,
      label: 'Board & Sail',
      range: 80,
      priority: 100,
      disabled: !isNearFishingBoat(fishingBoat),
      onInteract: () => {
        boardNearbyFishingBoat(fishingBoat);
      },
    });
  }

  if (boatSystem.fishingBoatRiding) {
    list.push({
      id: 'fish_from_sailboat',
      x: player.centerX,
      y: player.centerY,
      promptY: player.y - 18,
      label: boatSystem.isNearShore(boatSystem.fishingBoatObj)
        ? 'Find Clear Shore' : 'Fish from Sailboat',
      range: 36,
      onInteract: startBoatFishing,
    });

    if (wreck && wreckStage === 'find_wreck') {
      list.push({
        id: 'search_shipwreck',
        x: (wreck.x + wreck.w / 2) * TILE_SIZE,
        y: (wreck.y + wreck.h / 2) * TILE_SIZE,
        promptY: wreck.y * TILE_SIZE - 16,
        label: 'Search Wreck',
        range: 72,
        priority: 10,
        onInteract: () => {
          if (!questManager.findShipwreckLog()) return;
          audio.play('treasure');
          mapRenderer.addSparkle((wreck.x + wreck.w / 2) * TILE_SIZE, (wreck.y + 1.2) * TILE_SIZE, '#ffe066', 18);
          saveManager.save(state);
          ui.refreshHUD();
          ui.showToast("CAPTAIN'S LOG FOUND! Return to Mako on Lost Palm Isle.");
        },
      });
    }
  }

  if (boatSystem.boatObj && !boatSystem.riding) {
    const boardingPoint = boatSystem.getBoardingPoint();
    list.push({
      id: 'boat_ride',
      x: boardingPoint.x,
      y: boardingPoint.y,
      promptY: boardingPoint.y - 14,
      label: 'Board Boat',
      range: 26,
      onInteract: () => {
        if (boatSystem.startRide(player, (stop) => {
          audio.play('splash');
          ui.showToast(`Arrived at ${stop.name}.`, 2000);
        })) {
          audio.play('boat_horn');
          ui.showToast('Steer with WASD / Arrows. E goes ashore near land or fishes offshore.', 3600);
        }
      },
    });
  }

  return player.swimming ? list.filter((item) => item.id.startsWith('board_boat_')) : list;
}

let lastTime = null;
let elapsed = 0;

function tick(now) {
  const dt =
    lastTime === null ? 0 : Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  elapsed += dt;

  // Handle global menu / bag / dialogue actions
  if (input.consumeAction('pause')) {
    if (dialogue.active) dialogue.close();
    else if (discoveryMap.isOpen) discoveryMap.close();
    else if (ui.isModalOpen()) ui.closeModals();
    else ui.togglePause();
  }

  if (input.consumeAction('map')) {
    if (!dialogue.active && !fishing.isActive() && !ui.isModalOpen()) discoveryMap.toggle();
  }

  if (input.consumeAction('bag')) {
    if (dialogue.active) dialogue.close();
    else if (discoveryMap.isOpen) discoveryMap.close();
    else if (!fishing.isActive() && !boatSystem.riding && !boatSystem.fishingBoatRiding) ui.toggleInventory();
  }

  const paused = ui.isModalOpen() || discoveryMap.isOpen;

  if ((ui.isTreasureFoundOpen() || ui.isLookoutOpen()) && input.consumeAction('interact')) ui.closeModals();

  if (!paused) {
    if (dialogue.active) {
      dialogue.update(dt);
      if (input.consumeAction('interact')) {
        dialogue.advance();
      }
    } else if (fishing.isActive()) {
      fishing.update(dt);
      if (input.consumeAction('interact')) {
        fishing.handleAction();
      }
    } else if (boatSystem.riding) {
      boatSystem.update(dt, input);
      if (input.consumeAction('interact')) handleBoatAction();
    } else if (boatSystem.fishingBoatRiding) {
      boatSystem.updateFishingBoat(dt, input, elapsed);
      const interactables = buildInteractables();
      interactionManager.update(player, interactables);
      if (input.consumeAction('interact')) handleBoatAction();
      if (input.consumeAction('disembark')) {
        if (boatSystem.leaveFishingBoat()) ui.showToast('In the water! Swim with WASD / Arrows. Press E near the boat to climb back aboard.');
        else ui.showToast('There is no clear water beside the boat.');
      }
    } else {
      npcManager.update(dt, collision, player, treasureSystem.getSolidEntities());
      player.update(dt, input, collision, getPlayerObstacles(), () =>
        audio.playStep(getPlayerSurface())
      );
      const newDiscoveries = player.swimming ? [] : treasureSystem.discoverNear(player);
      if (newDiscoveries.length > 0) {
        saveManager.save(state);
        ui.showToast('The ground looks disturbed nearby. Search with E.');
      }
      const interactables = buildInteractables();
      interactionManager.update(player, interactables);
      if (input.consumeAction('interact')) {
        if (!trySwimAshore() && interactionManager.currentTarget) {
          interactionManager.currentTarget.onInteract();
        }
      }
    }

    mapRenderer.update(dt);
    camera.follow(player.centerX, player.centerY, dt);
    discoveryMap.discover(player);
  }

  const actionTarget = interactionManager.currentTarget;
  const nearFishingBoat = Boolean(nearbyFishingBoat());
  const nearbyLanding = boatSystem.getNearbyStop();
  const nearbyFishingLanding = boatSystem.getNearbyFishingLanding();
  const nearShoreWithoutLanding = (boatSystem.riding && boatSystem.isNearShore(boatSystem.boatObj)) ||
    (boatSystem.fishingBoatRiding && boatSystem.isNearShore(boatSystem.fishingBoatObj));
  const swimmingLanding = boatSystem.getSwimmingLanding(player);
  const targetInRange = Boolean(!boatSystem.riding && actionTarget &&
    Math.hypot(actionTarget.x - player.centerX, actionTarget.y - player.centerY) <= (actionTarget.range ?? 24));
  const actionVisible = Boolean(
    (fishing.isActive() || boatSystem.riding || nearFishingBoat || targetInRange || nearbyLanding || nearbyFishingLanding || swimmingLanding) &&
    !dialogue.active && !paused
  );
  contextAction.classList.toggle('hidden', !actionVisible);
  contextAction.disabled = fishing.phase === 'waiting';
  if (actionVisible) {
    contextAction.textContent = fishing.phase === 'waiting' ? 'WAIT FOR A BITE…' :
      fishing.phase === 'bite' ? 'BITE! REEL IN  [E / A]' :
      swimmingLanding ? 'GO ASHORE  [E / A]' :
      nearbyFishingLanding ? 'GO ASHORE  [E / A]' :
      nearbyLanding ? `DOCK AT ${nearbyLanding.name.toUpperCase()}  [E / A]` :
      boatSystem.fishingBoatRiding && actionTarget?.id === 'search_shipwreck' ? 'SEARCH WRECK  [E / A]' :
      nearShoreWithoutLanding ? 'FIND CLEAR SHORE  [E / A]' :
      boatSystem.riding ? 'FISH FROM BOAT  [E / A]' :
      boatSystem.fishingBoatRiding ? 'FISH FROM SAILBOAT  [E / A]' :
      nearFishingBoat ? 'BOARD & SAIL  [E / A]' : `${actionTarget.label}  [E / A]`;
  }

  // Render
  ctx.fillStyle = '#0c263d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.imageSmoothingEnabled = false;  // force crisp pixels every frame
  ctx.scale(camera.scale, camera.scale);
  ctx.translate(-Math.round(camera.x), -Math.round(camera.y));
  ctx.imageSmoothingEnabled = false;  // reset again after transform (browser quirk)

  mapRenderer.renderGround(ctx, camera, elapsed);

  const extra = [
    ...npcManager.getRenderables(elapsed, state),
    ...treasureSystem.getRenderables(elapsed),
  ];
  const playerRenderable = player.getRenderable();
  if (playerRenderable) {
    extra.push({
      sortY: playerRenderable.sortY,
      draw: () => playerRenderable.draw(ctx),
    });
  }

  mapRenderer.renderSortedEntities(ctx, elapsed, extra);
  boatSystem.render(ctx, elapsed);
  fishing.render(ctx, elapsed);
  mapRenderer.renderOverlay(ctx, elapsed);

  if (!dialogue.active && !fishing.isActive() && !paused && (!boatSystem.riding || nearbyLanding)) {
    const previousTarget = interactionManager.currentTarget;
    if (boatSystem.riding && nearbyLanding) {
      interactionManager.currentTarget = {
        x: nearbyLanding.center.x,
        y: nearbyLanding.center.y,
        promptY: nearbyLanding.center.y - 16,
        label: `Dock at ${nearbyLanding.name}`,
      };
    } else if (boatSystem.fishingBoatRiding && nearbyFishingLanding) {
      interactionManager.currentTarget = {
        x: boatSystem.fishingBoatObj.x * TILE_SIZE,
        y: boatSystem.fishingBoatObj.y * TILE_SIZE,
        promptY: boatSystem.fishingBoatObj.y * TILE_SIZE - 18,
        label: 'Go Ashore',
      };
    }
    interactionManager.renderPrompt(ctx, mobileControls.isTouchDevice);
    interactionManager.currentTarget = previousTarget;
  }

  ctx.restore();

  requestAnimationFrame(tick);
}

requestAnimationFrame(tick);
