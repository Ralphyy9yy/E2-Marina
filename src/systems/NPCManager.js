import { TILE_SIZE } from '../world/mapData.js';

export class NPCManager {
  constructor(atlas) {
    this.atlas = atlas;
    this.npcs = [
      {
        id: 'fisherman',
        name: 'Old Fisherman Barnaby',
        role: 'fisherman',
        x: 10.5 * TILE_SIZE,
        y: 18.8 * TILE_SIZE,
        w: 12,
        h: 10,
        dir: 'down',
        solid: true,
      },
      {
        id: 'keeper',
        name: 'Harbor Keeper Clara',
        role: 'keeper',
        x: 18.5 * TILE_SIZE,
        y: 12.2 * TILE_SIZE,
        w: 12,
        h: 10,
        dir: 'down',
        solid: true,
      },
      {
        id: 'dockmaster',
        name: 'Captain Rook',
        role: 'dockmaster',
        x: 23.3 * TILE_SIZE,
        y: 17.1 * TILE_SIZE,
        w: 12,
        h: 10,
        dir: 'left',
        solid: true,
      },
      {
        id: 'explorer',
        name: 'Little Explorer Pip',
        role: 'explorer',
        x: 24.5 * TILE_SIZE,
        y: 26.5 * TILE_SIZE,
        w: 12,
        h: 10,
        dir: 'right',
        solid: true,
      },
      {
        id: 'islander',
        name: 'Tala the Castaway',
        role: 'islander',
        x: 56.5 * TILE_SIZE,
        y: 32.5 * TILE_SIZE,
        w: 12,
        h: 10,
        dir: 'left',
        solid: true,
      },
      {
        id: 'island_fisher',
        name: 'Mako the Net Mender',
        role: 'islandFisher',
        x: 52.5 * TILE_SIZE,
        y: 33.5 * TILE_SIZE,
        w: 12,
        h: 10,
        dir: 'right',
        solid: true,
      },
      {
        id: 'island_gardener',
        name: 'Neri the Gardener',
        role: 'gardener',
        x: 63.5 * TILE_SIZE,
        y: 31.0 * TILE_SIZE,
        w: 12,
        h: 10,
        dir: 'left',
        solid: true,
      },
    ];
    const wanderRadius = { keeper: 10, explorer: 22, islander: 18, island_gardener: 14 };
    for (const [index, npc] of this.npcs.entries()) {
      npc.homeX = npc.x;
      npc.homeY = npc.y;
      npc.wanderRadius = wanderRadius[npc.id] || 0;
      npc.moving = false;
      npc.animTimer = 0;
      npc.activityTimer = 1 + index * 0.4;
    }
  }

  update(dt, collision, player, obstacles = []) {
    for (const npc of this.npcs) {
      npc.animTimer += dt;
      npc.activityTimer -= dt;

      if (npc.activityTimer <= 0) {
        if (npc.moving) {
          npc.moving = false;
          npc.activityTimer = 1.4 + Math.random() * 2.4;
        } else if (npc.wanderRadius > 0 && Math.random() < 0.65) {
          const directions = ['down', 'left', 'right', 'up'];
          npc.dir = directions[Math.floor(Math.random() * directions.length)];
          npc.moving = true;
          npc.activityTimer = 0.35 + Math.random() * 0.65;
        } else {
          npc.moving = false;
          const glance = npc.id === 'fisherman' || npc.id === 'island_fisher'
            ? ['down', 'left', 'right']
            : ['down', 'left', 'right', 'up'];
          npc.dir = glance[Math.floor(Math.random() * glance.length)];
          npc.activityTimer = 0.8 + Math.random() * 1.5;
        }
      }

      if (!npc.moving) continue;
      const speed = 14;
      const dx = npc.dir === 'left' ? -speed * dt : npc.dir === 'right' ? speed * dt : 0;
      const dy = npc.dir === 'up' ? -speed * dt : npc.dir === 'down' ? speed * dt : 0;
      const nextX = npc.x + dx;
      const nextY = npc.y + dy;
      const nearby = [
        { x: player.x - 6, y: player.y - 10, w: player.w + 12, h: player.h + 20, solid: true },
        ...obstacles,
        ...this.npcs.filter((other) => other !== npc),
      ];
      if (
        Math.hypot(nextX - npc.homeX, nextY - npc.homeY) > npc.wanderRadius ||
        !collision.isRectWalkable(nextX, nextY, npc.w, npc.h, nearby)
      ) {
        npc.moving = false;
        npc.activityTimer = 0.7 + Math.random();
        continue;
      }
      npc.x = nextX;
      npc.y = nextY;
    }
  }

  getDialogue(npc, state) {
    const count = state.treasures.length;
    const docksideStage = state.docksideQuestStage || 'not_started';
    if (npc.id === 'dockmaster') {
      return {
        lines: [
          'Welcome to the E2 Island docks! I am Captain Rook. Barnaby at the fishing pier has your first treasure mission.',
          'The large launch at this pier takes you to Lost Palm Isle. Walk to its boarding point and press E or Space to travel.',
          'For a boat you can steer yourself, stand beside either small sailboat and press E or Space. Use WASD or arrows to move in any direction.',
          'Press E or Space while aboard to fish. Press Q to enter the water, then swim to shore or climb back aboard.',
          'On land, hold Shift to run. Press M for your discovery map and I for your bag.',
        ],
      };
    }
    if (npc.id === 'fisherman') {
      if (state.questStage === 'not_started') {
        return {
          lines: [
            'Ahoy, traveler! Welcome to our little E2 Marina.',
            'They say five old treasures were hidden somewhere around these shores.',
            "I've spent years looking for them, but perhaps you'll have better luck!",
            'Find all five treasures and return to me—or visit the Lighthouse—for a special reward. Feel free to cast a line at the end of this dock too!',
            'Press E or Space beside a small sailboat to board. Steer with WASD or the arrows, then press E or Space to fish while aboard.',
            'Press Q to swim from the boat. The large launch at the main dock can take you to Lost Palm Isle.',
            'The old fishing spur has a secret, if you can read the tide marks.',
            "Come talk to me again after you start the hunt; I could use help preparing a fish supper.",
          ],
          onFinish: 'start_quest',
          clueIds: ['fisherman_secret'],
        };
      }
      if (docksideStage === 'catch_fish') {
        return {
          lines: [
            `You're making progress! Bring me ${Math.max(0, 3 - state.docksideFishCount)} more fish for the dockside supper.`,
            'Fish from either marked spot at the end of this pier. Once we have enough, I will tell you about my lost keepsake.',
          ],
        };
      }
      if (docksideStage === 'find_shell') {
        return {
          lines: [
            'That is a fine catch! I left my little keepsake shell on the sandy beach, near the palms.',
            'Find the shell and bring it to Clara at the main marina; she knows where it belongs.',
          ],
          clueIds: ['beach_shell'],
        };
      }
      if (docksideStage === 'return_keeper') {
        return {
          lines: [
            "You found my shell! Clara is waiting for it at the main marina. Thank you for helping an old sailor.",
          ],
        };
      }
      if (docksideStage === 'completed') {
        return {
          lines: [
            "Clara says the keepsake looks perfect in the harbor museum. Thanks again for bringing us together.",
            `The old treasure hunt is still on, too—you've found ${count} of 5 so far.`,
          ],
        };
      }
      if (docksideStage === 'not_started') {
        return {
          lines: [
            `The treasure hunt is coming along (${count}/5). Could you catch 3 fish for our dockside supper?`,
            'After that, I will ask you to deliver a keepsake to Clara. It is a small favor, but it means a lot to me.',
          ],
          onFinish: 'start_dockside_quest',
        };
      }
      if (count < 5) {
        return {
          lines: [
            `You've found ${count} of the 5 hidden treasures so far!`,
            'Listen for the gulls at the short western spur; its last board holds a secret. The beach and beacon each hide a riddle too.',
            'And if you want to relax, step up to the edge of the fishing dock and press Interact to fish!',
          ],
          clueIds: ['fisherman_secret'],
        };
      }
      if (!state.lighthouseUnlocked) {
        return {
          lines: [
            'By the sea! You actually found all five treasures!',
            'Here is the Lighthouse Master Key. Head to the Lighthouse door on the northeast peninsula—or take your reward right now!',
          ],
          onFinish: 'unlock_lighthouse',
        };
      }
      return {
        lines: [
          'The Mariner\'s Golden Compass suits you well, young adventurer!',
          'The waters are calm today—feel free to catch a few more rare fish whenever you like.',
        ],
      };
    }

    if (npc.id === 'keeper') {
      if (docksideStage === 'return_keeper') {
        return {
          lines: [
            "Barnaby's shell! He has been looking for it all week. Please thank him for me—and take these coins for the help.",
          ],
          onFinish: 'complete_dockside_quest',
        };
      }
      if (docksideStage === 'catch_fish' || docksideStage === 'find_shell') {
        return {
          lines: [
            "Barnaby mentioned a dockside favor. He will tell you what he needs when you speak with him.",
          ],
        };
      }
      if (count < 5) {
        return {
          lines: [
            'Welcome to the Main Marina! Everything here is shipshape.',
            "At the southern pier, count three posts from the bend; the tide laps beneath the last one. The beacon's shadow hides another secret at its landward foot.",
            'You can also take our moored boat for a quick harbor loop!',
          ],
          clueIds: ['dock_chest', 'lighthouse_treasure'],
        };
      }
      return {
        lines: [
          'Word travels fast around the harbor—congratulations on finding all five treasures!',
          'The lighthouse beacon shines brighter than ever today.',
        ],
      };
    }

    if (npc.id === 'islander') {
      const stage = state.islandQuestStage || 'not_started';
      if (stage === 'not_started') {
        return {
          lines: [
            'Welcome to Lost Palm Isle! I am Tala, keeper of this little shore.',
            'A storm scattered my tide chart. Please find it beside the landing path; I need it to guide boats through the reef.',
          ],
          onFinish: 'start_island_quest',
        };
      }
      if (stage === 'find_chart') {
        return {
          lines: ['The tide chart should be close to the path just beyond the western pier.'],
        };
      }
      if (stage === 'report_chart') {
        return {
          lines: [
            'You found it! Now we can guide boats safely past the reef.',
            'Would you light the signal lantern on the eastern shore? It has gone dark since the storm.',
          ],
          onFinish: 'advance_island_quest',
        };
      }
      if (stage === 'light_signal') {
        return {
          lines: ['The signal lantern is on the eastern shore. Light it and the boats will see us again.'],
        };
      }
      if (stage === 'report_signal') {
        return {
          lines: [
            'The beacon is shining! Thanks to you, Lost Palm Isle is safe for every boat again.',
            'Please take these coins for your help.',
          ],
          onFinish: 'complete_island_quest',
        };
      }
      return {
        lines: ['The tide chart is safe and our island signal shines brightly. You are always welcome here!'],
      };
    }

    if (npc.id === 'island_fisher') {
      const wreckStage = state.shipwreckQuestStage || 'not_started';
      if (wreckStage === 'not_started') {
        return {
          lines: [
            'A storm pushed an old trading ship onto the reefs south of the main beach.',
            'Take the sailboat into the open water and search its half-sunken hull. Bring back the captain’s log if you find it.',
          ],
          onFinish: 'start_shipwreck_quest',
        };
      }
      if (wreckStage === 'find_wreck') {
        return {
          lines: ['Sail south past the main beach. The broken mast sticks out of the water near the old wreck.'],
        };
      }
      if (wreckStage === 'return_mako') {
        return {
          lines: [
            'This log belonged to the skipper who first mapped the reefs! You found it.',
            'Take these coins. You have earned them, sailor.',
          ],
          onFinish: 'complete_shipwreck_quest',
        };
      }
      return {
        lines: [
          'The captain’s log is safe with us now. The old skipper would be glad it was found.',
          'I mend nets here while the village gets ready for the evening catch.',
        ],
      };
    }

    if (npc.id === 'island_gardener') {
      return {
        lines: [
          'Welcome to our island village! I look after the palms and the flower patch by the well.',
          'Follow the sandy loop around the homes and you will find a quiet beach on the far side.',
        ],
      };
    }

    // Little Explorer
    if (!state.treasures.includes('hidden_cove')) {
      return {
        lines: [
          'Hi! I love collecting seashells along the beach!',
          'I found a strange narrow path behind those rocks to the east! I wonder where it leads?',
        ],
        clueIds: ['hidden_cove'],
      };
    }
    return {
      lines: [
        'Whoa, you actually explored the Hidden Cove behind the rocks!',
        'You\'re a real treasure hunter!',
      ],
    };
  }

  facePlayer(npc, player) {
    npc.moving = false;
    npc.activityTimer = 2;
    const dx = player.centerX - (npc.x + npc.w / 2);
    const dy = player.centerY - (npc.y + npc.h / 2);
    if (Math.abs(dx) > Math.abs(dy)) {
      npc.dir = dx >= 0 ? 'right' : 'left';
    } else {
      npc.dir = dy >= 0 ? 'down' : 'up';
    }
  }

  getRenderables(time, state) {
    return this.npcs.map((npc) => {
      const step = npc.moving ? [0, 1, 0, 2][Math.floor(npc.animTimer * 8) % 4] : 0;
      const sprite = this.atlas.characters[npc.role][npc.dir][step];
      const bob = npc.moving && step !== 0 ? -1 : 0;
      return {
        sortY: npc.y + npc.h,
        draw: (ctx) => {
          const dx = Math.round(npc.x + npc.w / 2 - sprite.width / 2);
          const dy = Math.round(npc.y + npc.h - sprite.height + 2 + bob);
          ctx.drawImage(sprite, dx, dy);
          if (npc.id === 'fisherman' && state?.questStage === 'not_started') {
            ctx.save();
            const mx = Math.round(npc.x + npc.w / 2);
            const my = dy - 8;
            ctx.fillStyle = '#2d241c';
            ctx.fillRect(mx - 5, my - 4, 10, 11);
            ctx.fillStyle = '#ffd354';
            ctx.fillRect(mx - 4, my - 3, 8, 9);
            ctx.fillStyle = '#3b2a1d';
            ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('!', mx, my + 4);
            ctx.restore();
          }
        },
      };
    });
  }
}
