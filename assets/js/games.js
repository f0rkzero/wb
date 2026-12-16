(function () {
  var GAMES = [
    {
      slug: 'universal-hub',
      name: 'Universal Hub',
      category: 'universal',
      badge: 'ANY GAME',
      featured: true,
      isLogo: true,
      img: '/media/logo.png',
      summary: 'Loads automatically inside any other Roblox game with 11 full tabs of aiming, ESP, movement, trolling, and player tools.',
      tabs: [
        { name: 'Home', items: ['Rejoin Server', 'Server Hop Smallest', 'Random Server Hop', 'Find Open Servers', 'Anti AFK', 'Auto Rejoin', 'Hide 3D Game AFK Mode', 'Mute Game Sound', 'FPS Boost', 'Fast Respawn', 'TP to Spawn'] },
        { name: 'Pick Someone', items: ['TP to Target', 'Spectate Target', 'Follow / Chase Target', 'Copy Target Movement', 'Backpack Target', 'Orbit Target', 'Headsit', 'Jojo Stand', 'Fly Swarm', 'Fling Target', 'Loop Fling Target', 'Void Target', 'Rocket Target'] },
        { name: 'Aimbot & Cam Lock', items: ['Cam Lock', 'Always Lock', 'Aim Part', 'FOV Circle & Size', 'Smoothness', 'Lead Moving Targets', 'Anti Lock Fix', 'Mouse Aim', 'Target Strafe', 'Team Check', 'Skip Friends', 'Skip ForceField'] },
        { name: 'Speed & Jump', items: ['WalkSpeed', 'JumpPower', 'HipHeight', 'Infinite Jump', 'Bunny Hop', 'Smooth Speed Boost', 'Super Bounce Jump', 'Double Jump', 'Auto Jump', 'Edge Jump', 'TP Walk', 'No Fall Damage', 'Wall Walk', 'Wall Climb Spider', 'Wall Hop', 'Fly & Noclip'] },
        { name: 'Outfit & Copier', items: ['Copy Target Outfit', 'Wear Accessory ID', 'Headless', 'Korblox Leg', 'Spawn Self Clone', 'Catalog Search', 'Walk & Run Packs', 'Copy Target Animations & Dances', 'Emote Player & Loop', 'Freeze Pose'] },
        { name: 'Spawn Bots', items: ['Bot Look', 'Spawn Multiple Bots', 'Bring Bots to Me', 'Jump All Bots', 'Bot Commands', 'Orbit Circle'] },
        { name: 'Funny Trolls', items: ['Invisible Fling', 'Carpet Mode', 'Zero G Float', 'Spin Head', 'Sit Walk', 'Fling Everyone', 'Pull Players', 'Part Magnet', 'Black Hole Part Vortex', 'Chat Spammer', 'Telekinesis Tool', 'Disco & Strobe World'] },
        { name: 'ESP', items: ['Player Chams', '3D Boxes', 'Names & @Usernames', 'Distance', 'Side Health Bar', 'Skeleton Bones', 'Visible Color Check', 'Held Tool Names', 'Look Lines', 'Offscreen Arrows', '2D Mini Radar', 'NPC & Item ESP', 'Freecam', 'XRay', 'Fullbright', 'No Fog', 'Custom FOV', 'Time of Day'] },
        { name: 'Anti Troll & Defense', items: ['Anti Bang', 'Anti Fling', 'Snap Back Anti Fling', 'Anti Sit', 'Anti Ragdoll', 'Anti Kick', 'Anti Teleport', 'Staff & Admin Watch', 'God Mode Loop', 'Disable Killbricks', 'Bypass Adonis', 'Real & Ghost Invisibility', 'Unlock Camera Zoom'] },
        { name: 'Saved Spots', items: ['Save & TP to Saved Spots', 'Save Death Spots', 'Ctrl + Click TP', 'Click TP Tool', 'Undo Last TP', 'TP Behind Nearest Player', 'Bookmark Servers'] },
        { name: 'Map & Tools', items: ['Classic Btools', 'F3X Tools', 'Auto Grab Dropped Tools', 'Instant Hold Buttons', 'Auto Click Nearby Clickers', 'Chat Spy', 'Live Chat & Join Feed', 'Dark Dex V3', 'SimpleSpy V3', 'Clean Memory', 'Black Screen AFK Saver'] }
      ]
    },
    {
      slug: 'blox-fruits',
      name: 'Blox Fruits',
      category: 'combat',
      badge: 'AUTO',
      featured: true,
      img: '/media/games/blox-fruits.webp',
      summary: 'Auto level farm, bosses, mastery, fighting styles, CDK and Soul Guitar quests, sea events, Race V4 trials, raids, fruit sniper, PvP aim, and full ESP.',
      tabs: [
        { name: 'Auto Farm', items: ['Auto Farm Level', 'Auto Farm Level Keybind (G)', 'Auto Farm Nearest', 'Select Mob & Refresh Mobs', 'Auto Farm Selected Mob', 'Stop Everything', 'Auto Farm All Island', 'Fast Lv 10 to 75 Farm', 'Auto Factory Raid', 'Auto Castle Pirate Raid', 'Auto Farm Ectoplasm', 'Auto Farm Chest', 'Instant Chest Teleport', 'Auto Farm Berry', 'Berry ESP', 'Select Weapon (Melee / Sword / Gun / Blox Fruit)', 'Bring Mobs', 'Tween Speed Near & Far', 'Attack & Bring Range', 'Max Mobs & Height Above Mob', 'Safe Mode Health %', 'Stop When Chalice', 'Spin Around Mob'] },
        { name: 'Bosses', items: ['Select Boss', 'Auto Farm Selected Boss', 'Auto Farm All Bosses', 'Auto Accept Boss Quest', 'Auto Elite Hunter', 'Auto Elite Hunter & Hop', 'Auto Rip Indra', 'Auto Press Haki Plates', 'Press Rip Indra Haki Pads', 'Auto Farm Cake Prince', 'Auto Summon Cake Prince', 'Check Cake Prince Kills', 'Auto Dough King', 'Auto Farm Dough King', 'Summon Dough King', 'Auto Farm Tyrant Skies', 'Auto Summon Tyrant', 'Auto Farm Bones', 'Auto Soul Reaper', 'Auto Random Bones', 'Auto Try Luck Gravestone', 'Auto Pray Gravestone'] },
        { name: 'Mastery', items: ['Auto Melee Mastery', 'Auto Mastery All Sword', 'Auto Mastery Fruits', 'Auto Mastery Gun', 'Switch Health %', 'Auto Train Observation'] },
        { name: 'Styles', items: ['Auto Superhuman (Sea 2)', 'Auto Death Step (Sea 2)', 'Auto Sharkman Karate (Sea 2)', 'Auto Electric Claw (Sea 3)', 'Auto Dragon Talon (Sea 3)', 'Auto Godhuman (Sea 3)', 'Auto Sanguine Art (Sea 3)', 'Select Material', 'Auto Farm Materials'] },
        { name: 'Swords', items: ['Auto Saber Sword', 'Auto Pole V1 & V2', 'Auto Shark Saw (The Saw)', 'Auto Bisento V2 (Greybeard)', 'Auto Warden Boss', 'Auto Rengoku Sword', 'Farm Rengoku Key', 'Auto Dragon Trident (Tide Keeper)', 'Auto Dark Blade V3', 'Auto Midnight Blade (Cursed Captain)', 'Auto Dark Coat (Darkbeard)', 'Auto Buddy Sword (Cake Queen)', 'Auto Canvander (Beautiful Pirate)', 'Auto Twin Hooks (Captain Elephant)', 'Auto Soul Guitar & Quest', 'Farm Soul Guitar Materials', 'Auto Cursed Dual Katana', 'CDK Yama & Tushita Trials', 'Auto Tushita & Yama Sword', 'Instant Light 5 Torches', 'Auto Bartilo Quest', 'Auto Citizen Quest', 'Auto Rainbow Colors Haki', 'Auto Observation V2'] },
        { name: 'Sea Events', items: ['Select & Buy Boat (8 Boats)', 'Select Danger Level (Lv 1 to Infinite)', 'Auto Sail Boat', 'Boat Speed Boost & Ship Speed', 'No Clip Ship', 'Levitate Boat', 'Rock Noclip', 'Auto Press W', 'Auto Repair Boat', 'Submarine Travel', 'Bright Sea Day', 'Attack Sea Events (Sea Beast / Terror Shark / Leviathan & more)', 'Dodge Sea Beast Attacks', 'Auto Find Kitsune Island', 'Auto Collect & Trade Azure Ember', 'Auto Kitsune Shrine Pray', 'Kitsune Ember Goal', 'Auto Teleport Frozen Dimension', 'Auto Harpoon Leviathan', 'Open Leviathan Gate', 'Bribe Spy', 'Auto Farm Wood', 'Craft Monster Magnet'] },
        { name: 'Race', items: ['Auto Find Mirage Island', 'Auto Tween Highest Point', 'Auto Collect Blue Gear', 'Clear Mirage Fog', 'Auto Look At Moon', 'Auto Moon V3 Ability', 'Auto Advanced Fruit Dealer', 'Auto Upgrade Mink / Human / Angel / Fishman V2 & V3', 'Auto Race V2 (Alchemist)', 'Auto Race V3 (Arowe)', 'Auto Unlock Cyborg', 'Auto Unlock Ghoul', 'Auto Pull Lever', 'Auto Train V4', 'Auto Teleport Race Doors', 'Auto Complete Trial Race', 'Auto Kill Player After Trial', 'Check Temple Door & Enter Temple of Time', 'Spend Clock Point (Alpha / Omega)', 'Disable Infinite Stairs', 'Buy Next Gear', 'Teleport V4 Spots'] },
        { name: 'Raids', items: ['Select Raid Chip', 'Auto Buy Raid Chip (Beli / Fruit)', 'Buy Selected Chip', 'Auto Start Raid', 'Auto Next Raid Island', 'Auto Awakening', 'Max Unstore Fruit Price', 'Auto Unstore Cheap Fruit', 'Teleport to Raid Lab', 'Auto Buy Microchip Law', 'Auto Start Law Raids', 'Auto Kill Law', 'Auto Farm Dungeon'] },
        { name: 'Fishing', items: ['Auto Fishing', 'Select Rod (Fishing / Gold / Shark / Shell / Treasure)', 'Sell All Fish', 'Sell Corrupted Fish', 'Use Fishing Rod Skill', 'Select & Buy Bait (7 Baits)', 'Auto Buy Bait', 'Auto Angler Quest'] },
        { name: 'Volcano', items: ['Clear Island Lava', 'Quench Volcano Rocks', 'Auto Dino Bones', 'Auto Dragon Eggs', 'Craft Volcanic Magnet', 'Auto Draco Trial', 'Teleport Dragon Dojo', 'Upgrade Dragon Quest', 'Auto Blaze Ember Quest', 'Auto Collect Blaze Ember', 'Teleport to Dragon Hunter'] },
        { name: 'Fruit', items: ['Auto Random Fruit (Gacha)', 'Buy Zioles Gacha', 'Auto Store & Drop Fruit', 'Keep Fruit Rarity Filter', 'Auto Tween To Fruit', 'Auto Collect Fruit (Bypass)', 'Fruit Spawn Alert', 'Instant Store Fruit', 'Drop All Fruit', 'Store My Fruits Now', 'Load Fruit Stock List', 'Fruits To Buy From Stock', 'Auto Buy From Stock'] },
        { name: 'Shop', items: ['Buy Buso Haki ($25k)', 'Buy Geppo ($10k)', 'Buy Soru ($100k)', 'Buy Observation Haki ($750k)', 'Select & Buy Fighting Style (11 Styles)', 'Open Fruit Shop / Aura Colors / Titles / Inventory / Fruit Bag', 'Buy True Triple Katana ($2M)', 'Auto Buy Legendary Swords', 'Tween Legendary Sword Dealer', 'Auto Buy Aura Colors', 'Select & Buy Weapon or Accessory', 'Select & Craft Item', 'Reset Stats (2500 Frags)', 'Reroll Race (3000 Frags)', 'Death King Roll Option', 'Auto Roll Bones (Death King)', 'Gift Code & Redeem All Codes'] },
        { name: 'Combat', items: ['Fast Attack', 'Attack Speed (Fast / Normal / Super Fast / Packet)', 'Gun Fast Attack', 'Fruit M1 Aim', 'Silent Aim', 'Kill Aura', 'Auto Buso Haki', 'Auto Ken Haki', 'Auto Race V3', 'Auto Race V4', 'Auto Safe Mode', 'Camera Shake Disabler'] },
        { name: 'Stats', items: ['Auto Melee', 'Auto Defense', 'Auto Sword', 'Auto Gun', 'Auto Demon Fruit', 'Points Per Click'] },
        { name: 'Teleports', items: ['Select Island', 'Teleport & Auto Teleport', 'Stop Teleport', 'Travel Sea 1 / Sea 2 / Sea 3', 'Auto Unlock Second & Third Sea', 'Teleport to Great Tree Entrance', 'Teleport to Temple of Time', 'Submarine Travel', 'Select & Teleport to NPC', 'Refresh NPCs', 'Auto Save Spawn Point', 'Server Hop', 'Hop Smallest Server'] },
        { name: 'PvP', items: ['Select & Refresh Players', 'Auto Player Hunter', 'Teleport to Player', 'Safe Zone Escape', 'Spectate Player', 'Player ESP', 'Keep PvP On', 'Auto Accept Ally', 'Player Lock Aimbot', 'Camera Aim Lock', 'Aim Lock Mode & Keybind (Q)', 'Aim Lock Radius & Smoothness', 'Ignore My Team', 'Skill Aim Players & Target', 'Auto Race V4'] },
        { name: 'Visuals', items: ['Player / Fruit / Chest / Sea Event ESP', 'Flower / Island / Mirage / Blue Gear ESP', 'Mobs / Special Dealers / Berry ESP', 'ESP Max Distance', 'Visible Check', 'Hide My Team & Use Team Color', 'Highlight Friends', 'ESP Box & Box Styles (3D Corner / Corner / 2D / 3D)', 'ESP Color (7 Presets + Rainbow)', 'ESP Chams & White Glow Chams', 'Health Bar & Health Text', 'Names & Username', 'Distance & Held Tool', 'Skeleton & Head Dot', 'Look Laser & Tracers', 'Offscreen Arrows', 'GPU Saver', 'Remove Hit & Death VFX', 'Hide Damage Numbers & Popups', 'Full Bright & Remove Fog', 'Black Screen', 'FPS Cap', 'Hide Monsters & Remove Lava', 'Hide Chat & Leaderboard'] },
        { name: 'Player', items: ['WalkSpeed & Keybind (V)', 'JumpPower', 'Infinite Jump & Keybind (J)', 'Noclip', 'Fly, Fly Speed & Keybind (F)', 'Walk on Water', 'Dash Length', 'Speed Boost', 'Infinite Energy', 'Dodge No Cooldown', 'Infinite Geppo', 'Infinite Soru', 'Infinite Mink Ability', 'Anti AFK', 'Mute Audio'] }
      ]
    },
    {
      slug: 'grow-a-garden',
      name: 'Grow a Garden',
      category: 'farming',
      badge: 'AUTO',
      featured: true,
      img: '/media/games/grow-a-garden.webp',
      summary: 'Auto harvest, mutation filters, seed auto buy, and pet hatching.',
      tabs: [
        { name: 'Main', items: ['Auto Harvest Selected Fruits', 'Mutations Filter', 'Auto Plant', 'Auto Buy Selected Seeds', 'Auto Buy Selected Gear', 'Auto Buy Eggs', 'Auto Buy Traveling Merchant'] },
        { name: 'Shop', items: ['Seed Shop', 'Gear Shop', 'Daily Quest', 'Event Shop UI', 'Cosmetic Shop UI', 'Pet Egg Shop UI'] },
        { name: 'Misc', items: ['Auto Craft Seeds & Event Items', 'Auto Sell Selected Pet', 'Auto Boost Pet', 'Reclaim & Move Plants', 'Favorite / Unfavorite Fruits', 'Water Selected Plant', 'Hide Notifications'] },
        { name: 'Steal', items: ['Teleport to Best Fruit', 'Steal Best Fruit'] },
        { name: 'Event', items: ['Teleport Event Up & Down', 'Auto Grow Beanstalk'] },
        { name: 'Extras', items: ['Auto Feed Pets', 'Auto Hatch & Place Eggs', 'Auto Open & Place Crates'] }
      ]
    },
    {
      slug: 'grow-a-garden-2',
      name: 'Grow a Garden 2',
      category: 'farming',
      badge: 'AUTO',
      img: '/media/games/grow-a-garden-2.webp',
      summary: 'Full AFK farming with alt mailing, smart replanting, pet finder server hop, and Discord webhooks.',
      tabs: [
        { name: 'AFK Auto Farm', items: ['Fully AFK Auto Farm', 'Low Power Mode', 'Fast Farm Mode', 'Farm Stats UI', 'Auto Mail to Main Account', 'Auto Claim Mail', 'Auto Tame Wild Pets', 'Equip Farm Pets', 'Auto Water & Sprinklers', 'Auto Collect Rainbow / Gold Seeds'] },
        { name: 'Main', items: ['Auto Harvest V2', 'Harvest Value Order', 'Seed Filter', 'Auto Sell All', 'Auto Plant & Smart Replant', 'Auto Steal with Min Weight', 'Auto Grab Seed Packs'] },
        { name: 'Steal', items: ['Auto Steal', 'Insta Harvest at Night', 'Auto Shovel Player', 'Anti Fling', 'Anti Shovel'] },
        { name: 'Shop & Gear', items: ['Auto Buy Seeds, Crates & Gear', 'Auto Water Priority', 'Auto Shovel Below kg', 'Auto Expand Plot'] },
        { name: 'Pets & Visuals', items: ['Auto Equip Pets', 'Auto Tame Wild Animals', 'Pet Finder Server Hop', 'Fruit & Mutated Crop ESP', 'Player ESP', 'Remove Textures & VFX'] },
        { name: 'Teleports & Player', items: ['Seed / Gear / Sell / Props / Garden Teleports', 'WalkSpeed', 'JumpPower', 'Fly', 'Noclip', 'Click Teleport', 'Discord Webhook Alerts'] }
      ]
    },
    {
      slug: 'murder-mystery-2',
      name: 'Murder Mystery 2',
      category: 'combat',
      badge: 'AUTO',
      featured: true,
      img: '/media/games/murder-mystery-2.webp',
      summary: 'Complete coin & crate farm, Murderer and Sheriff combat tools, silent aim, role ESP, and skin changer.',
      tabs: [
        { name: 'Farm', items: ['Auto Farm & Auto Farm V2', 'Auto Reset / Win / Safezone on Bag Full', 'Underground Farm', 'Auto Avoid Murderer & Sheriff', 'Pre Round Spawn Safety', 'Fling Sheriff on Start', 'Prioritize Coin Clusters', 'Auto Claim Rewards', 'Smart Server Hop', 'Disable 3D Rendering AFK'] },
        { name: 'Aimbot', items: ['Aimbot with Trigger Mode & Key', 'FOV Circle', 'Target Role', 'Lock Camera', 'Wall Check', '180 Flick Turnaround', 'Silent Aim for Gun & Knife', 'Prediction & Jump Check'] },
        { name: 'Murderer', items: ['Aimbot Lock Sheriff', 'Bring & Freeze Sheriff', 'Knife Behind Walls', 'Throw Knife', 'Kill Selected / Sheriff / Innocents / All', 'Dual Wield Knives', 'Knife Kill Aura with Range Ring', 'Auto Throw Knife'] },
        { name: 'Sheriff', items: ['Dual Wield Guns', 'Auto Shoot Murderer', 'Visible Only Shoot', 'Wall Bang Shoot', 'Gun Aimbot on Click', 'Insta Win', 'Auto Shoot Zombies'] },
        { name: 'Innocent', items: ['Survive on Safezone', 'Fake Dead Pose', 'Auto Avoid Killer', 'Bullet & Knife Dodge', 'Anti Stab Repel', 'Anti Trap', 'Insta Win', 'Insta Auto Get Gun', 'Notify Gun Drop'] },
        { name: 'ESP', items: ['3D Corner Boxes', 'Offscreen Arrows', 'Health Bar', 'Role Tags & Names', 'Distance', 'Weapon ESP', 'Tracers', 'Hitbox Expander', 'Rainbow Chams'] },
        { name: 'Main & Crates', items: ['Boombox Song Player', 'Auto Open Crates', 'Auto Salvage Duplicates', 'Auto Craft Recipes', 'Auto Claim Battle Pass & Event Rewards', 'Invisibility'] },
        { name: 'Player & Teleport', items: ['Anti Fling', 'Wall Hop & Wall Glitch', 'Silent Footsteps', 'WalkSpeed', 'Air Speed Boost', 'JumpPower', 'Fly', 'Noclip', 'Teleport to Murderer / Sheriff / Gun / Safezone / Lobby'] },
        { name: 'Visuals & Animations', items: ['Unlock All Weapons', 'Skin Changer', 'Custom Spinning Crosshair', 'Stretch Resolution', 'Cinematic Shaders', 'Emote & Toy Equipper'] }
      ]
    },
    {
      slug: 'dead-rails',
      name: 'Dead Rails',
      category: 'survival',
      badge: 'AUTO',
      featured: true,
      img: '/media/games/dead-rails.webp',
      summary: 'Fast Auto Bonds and Auto Win, weapon & melee auras, full item/train ESP, and town teleports.',
      tabs: [
        { name: 'Main', items: ['Auto Bonds', 'Auto Win', 'Godmode', 'Fly & Fly Speed'] },
        { name: 'Combat', items: ['Gun Aura', 'Turret Aura', 'Fast Fire', 'Auto Reload', 'No Recoil & No Spread', 'Silent Aim', 'Melee Aura Multi Target', 'Aimbot with Aim Circle & Smoothness'] },
        { name: 'Visuals', items: ['Player ESP & Chams', 'Enemy ESP & Chams', 'Health Bars', 'Item ESP & Chams', 'Train ESP', 'Structure ESP', 'Ore ESP', 'Horse & Unicorn ESP', 'Distance'] },
        { name: 'Extras', items: ['Auto Heal', 'Low Health Auto Heal', 'Toggle Dupe', 'Fullbright', 'Noclip', 'Instant Interact', 'Auto Revive', 'No Slowdown', 'Auto Crank', 'Auto Eat Corpses'] },
        { name: 'Bring & Teleports', items: ['Bring Items', 'Auto Pick Up', 'Auto Store in Sack', 'Auto Open Crates', 'Teleport to Train', 'Kilometer Teleports', 'Structure & Town Teleports'] },
        { name: 'Auto Gifts (Premium)', items: ['Gift Selected or All Trains & Classes to Any Player'] }
      ]
    },
    {
      slug: '99-nights-in-the-forest',
      name: '99 Nights in the Forest',
      category: 'survival',
      badge: 'AUTO',
      featured: true,
      img: '/media/games/99-nights-in-the-forest.webp',
      summary: 'Kill, Chop, and Ore Auras alongside base building, smart campfire fueling, stronghold raiding, and item bringing.',
      tabs: [
        { name: 'Home & Main', items: ['Auto Day Farm', 'Collect Coins', 'Pick Up Flowers', 'No Prompt Cooldown', 'Auto Dupe Saplings', 'Custom Plant Mode', 'Auto Escape Mobs', 'Anti AFK', 'FPS Boost'] },
        { name: 'Combat', items: ['Entity Godmode', 'Kill Aura', 'Chop Aura', 'Ore Aura', 'Ice Aura', 'Mob & Tree Hitbox Expander', 'Auto TP to Target'] },
        { name: 'Auto Farm', items: ['Auto Collect Coins & Chests', 'Open All Chests No TP', 'Auto Plant Base', 'Auto Upgrade Campfire', 'Smart Campfire Fueling', 'Auto Scrap', 'Auto Cook & Auto Eat', 'Auto Child', 'Auto Raid Stronghold', 'Auto Build Anvil', '100% Instant Fishing & Taming', 'Auto Feed Animals', 'Auto Bandage & Medkit', 'Build Circular Log Wall'] },
        { name: 'Bring & Teleport', items: ['Bring All Items / Fuel / Scrap / Food / Medical / Gear / Mobs', 'Scan Map', 'TP to Campfire / Crafting Bench / Stronghold / Fairy / Pelt Trader / Child / Chest'] },
        { name: 'Visuals & World', items: ['Fuel / Junk / Food / Gear / Mob ESP', 'Health ESP', 'No Fog', 'Fullbright', 'Remove Big Trees & Stones'] },
        { name: 'Player, Troll & Event', items: ['WalkSpeed', 'JumpPower', 'Fly', 'Noclip', 'Click TP', 'Fling Selected or All', 'WalkFling', 'Gravity Aura', 'Halloween Candy & Pumpkin Farm', 'Auto Finish Happy Quest'] }
      ]
    },
    {
      slug: 'forsaken',
      name: 'Forsaken',
      category: 'survival',
      badge: 'AUTO',
      img: '/media/games/forsaken.webp',
      summary: 'Generator repair, infinite stamina, killer & item ESP, auto block, and custom character skill locks.',
      tabs: [
        { name: 'Combat', items: ['Auto Block', 'Shield Radius', 'Hitbox Expander & Reach', 'Auto Punch', 'Punch Aimbot with Lock Prediction', 'Kill All'] },
        { name: 'ESP', items: ['Killer ESP', 'Survivor ESP', 'Generator ESP', 'Items ESP', 'NPC ESP'] },
        { name: 'Auto', items: ['Auto Repair Generators', 'Puzzle Solver with Custom Speed', 'Auto Collect', 'Warp to Objective', 'Warp to Exit'] },
        { name: 'Characters', items: ['Skate Trick Farm & Board Override', 'Fist Lock On & Prediction', 'Auto Blade & Blade Aim', 'Gaze Lock', 'Beam Lock', 'Auto Slash', 'Infinite Rush'] },
        { name: 'Misc', items: ['Inf Stamina', 'Fast Sprint', 'Speed Hack', 'Fullbright', 'Camera FOV', 'No Fog & No Effects', 'Delete Doors', 'Anti Slowness', 'Anti Hallucination', 'Anti Blindness', 'Anti Hazard', 'Ghosting', 'Fake Lag', 'Fly', 'Noclip'] }
      ]
    },
    {
      slug: 'evade',
      name: 'Evade',
      category: 'survival',
      badge: 'AUTO',
      img: '/media/games/evade.webp',
      summary: 'Wisp & win farm, infinite slide, bhop & trimp tech, instant self/team revives, Nextbot ESP, and cosmetic unlockers.',
      tabs: [
        { name: 'Home', items: ['Auto Win & Money Farm', 'Auto Win Farm', 'Auto Money Farm', 'Auto Farm Wisps', 'Wisp & Ticket ESP', 'Revive Yourself Once', 'Anti Nextbot Shield'] },
        { name: 'Movement & Main', items: ['Speed Boost & WalkSpeed', 'Strafe Acceleration', 'CFrame WalkSpeed', 'Sprint Emote Speed', 'Infinite Slide', 'Bhop & Floating Bhop Button', 'Fly', 'Freeze / Lag Switch', 'Auto Trimp', 'Remove Map Barriers'] },
        { name: 'Revive', items: ['Auto Revive Yourself', 'Auto Revive Others Direct / SafeZone / Aura', 'Troll Downed Player', 'Insta Carry'] },
        { name: 'ESP', items: ['Player ESP', 'Downed Player ESP', 'Nextbot ESP', 'Chams Highlight', 'Health & Distance', 'Nextbot & Collectible Tracers'] },
        { name: 'Visuals & Unlocks', items: ['Headless & Korblox', 'Unlock Everything', 'Unlock Accessories / Emotes / Nametags / Carry Animations / Weapon Skins', 'Copy Player Avatar', 'Emote Player'] },
        { name: 'Teleport & Misc', items: ['TP to Spawn / Safe Sky Pad / Map Center / Nearest Safe Room / Landmarks / Downed Players', 'Auto Vote Map & Mode', 'Upgrade GrappleHook & Breacher', 'Stretched Resolution', 'Fullbright', 'Anti Lag'] }
      ]
    },
    {
      slug: 'rivals',
      name: 'Rivals',
      category: 'combat',
      badge: 'AUTO',
      featured: true,
      img: '/media/games/rivals.webp',
      summary: 'Legit Aim, Silent Aim, Ragebot with Anti Aim, full XRay & skeleton visuals, and stat/cosmetic tools.',
      tabs: [
        { name: 'Rage', items: ['Ragebot with Prediction', 'Void Spam Attack & Hide', 'AutoKill', 'Anti Aim Yaw / Pitch / Spin', 'Underground'] },
        { name: 'Legit Aim', items: ['Silent Aim with Hit Chance & FOV', 'Aimbot with Curve & Smoothness', 'Team & Wall Check', 'Auto Shoot', 'Anti Katana', 'Anti Riot', 'Rapid Fire', 'No Spread'] },
        { name: 'Movement', items: ['WalkSpeed Boost', 'Fly', 'Noclip', 'Slide Boost', 'Infinite Double Jump', 'Bunny Hop', 'Click Teleport'] },
        { name: 'Visuals', items: ['3D Box ESP', 'Chams', 'Health Bar', 'Names & Held Gun', 'Skeleton', 'Offscreen Arrows', 'Tracers', 'XRay', 'No Flashbang', 'No Smoke', 'No Scope Overlay', 'No Camera Shake', 'Tripmine ESP', 'Sound Visualizer'] },
        { name: 'Match & Teleports', items: ['Auto Pickup Drops', 'Auto Respawn', 'Auto Trigger Tripmines', 'Auto Pick Loadout', 'Teleport Behind Selected Player'] },
        { name: 'Spoof & Unlocks', items: ['Spoof Device / Level / Win Streak / ELO / Verified Badge', 'Copy Any Player Profile', 'Unlock All Cosmetics'] }
      ]
    },
    {
      slug: 'the-strongest-battlegrounds',
      name: 'The Strongest Battlegrounds',
      category: 'combat',
      badge: 'AUTO',
      img: '/media/games/the-strongest-battlegrounds.webp',
      summary: 'Auto Counter/Parry, combo techs (Kyoto, Supa V2, Kiba, Loop Dash), trashcan farm, and bypassed movement.',
      tabs: [
        { name: 'Farming', items: ['Auto Farm', 'Trashcan Auto Farm', 'Kill Aura', 'Auto Grab Frozen Soul', 'Candy Magnet & Sweeper', 'Awakening Void Wipe', 'Move Lock', 'Low HP Kill Steal', 'Dummy Fallback'] },
        { name: 'Combat', items: ['Auto Counter', 'Auto Parry', 'Auto Block', 'No Endlag Downslam Cancel', 'Instant Lethal Whirlwind', 'Lethal Dash', 'Instant Twisted Reversal', 'Auto Whirlwind Dunk', 'Supa V2', 'Auto Kyoto', 'Auto Hunter Surf', 'Loop Dash', 'Kitty Tech', 'Kiba Tech', 'Curve Dash', 'Emote Dash', 'True & Fake Downslam'] },
        { name: 'Movement', items: ['WalkSpeed', 'High Jump', 'HipHeight', 'Bypassed Fly', 'Click TP', 'TP Walk', 'Noclip', 'Dash Through Players', 'Anti Void', 'Revenge TP on Respawn', 'Spin Bot'] },
        { name: 'Player & Home', items: ['Auto SafeZone', 'Anti Trashcan', 'Anti Fling', 'Become Invisible', 'Anti Staff', 'Unlock 8 Emote Slots & All Pages', 'KJ Tag', 'Fling Selected or All', 'Aimlock Cam & Character', 'Stick to Target', 'Quick Switch Characters', 'ESP'] }
      ]
    },
    {
      slug: 'jujutsu-shenanigans',
      name: 'Jujutsu Shenanigans',
      category: 'combat',
      badge: 'AUTO',
      img: '/media/games/jujutsu-shenanigans.webp',
      summary: 'Auto Black Flash, Kill Aura, smart skill aiming, rewind movement, and moveset/ult% ESP.',
      tabs: [
        { name: 'Farming', items: ['Auto Farm', 'Auto M1 Attack', 'Auto Use Skills 1 to 4 & Special R', 'Auto Awakening G', 'Clear Stun', 'Auto Chase Knockback', 'Break Enemy Block', 'Smart Aim for Skills', 'Widen Target Hitbox', 'Low HP Kill Steal', 'Skip Counters & Spawn Shields'] },
        { name: 'Combat', items: ['Kill Aura', 'M1 Catch & Magnetic Charge', 'Auto Black Flash Itadori', 'Hitbox Turn Bypass Block', 'Silent Aim for Skills', 'Anti Ragdoll', 'Remove Stun', 'Auto Ragdoll Burst', 'Hide When Hit Blink', 'Desync', 'Anti Lock', 'Auto Block & Auto Parry'] },
        { name: 'Movement', items: ['WalkSpeed', 'Jump Boost', 'Infinite Air Jump', 'Bunny Hop', 'Wall Climb Spider', 'TP Walk', 'Fly', 'Click TP', 'Noclip', 'Rewind Back in Time', 'No Dash Cooldown', 'Dash Distance Boost', 'Dash Through Players'] },
        { name: 'Visuals', items: ['3D Box ESP', 'White Fill Chams', 'Moveset & Ult% Info', 'Counter & Shield Badges', 'Killstreak Threat Colors', 'Skeletons', 'Look Laser', 'World Item & Throwable ESP'] },
        { name: 'Player & Home', items: ['Auto SafeZone', 'Anti Void & Anti Fling', 'Anti Staff', 'Unlock 8 Emote Slots', 'Bring / Void / Fling Players', 'Waypoints & Death Spot TP'] }
      ]
    },
    {
      slug: 'plant-vs-brainrot',
      name: 'Plant vs Brainrot',
      category: 'farming',
      badge: 'AUTO',
      img: '/media/games/plant-vs-brainrot.webp',
      summary: 'Auto farm, auto favorite rare Brainrots, extractor XP loop, invasion starter, and instant selling.',
      tabs: [
        { name: 'Main', items: ['Auto Farm', 'Auto Equip Best Brainrot', 'Auto Collect Money', 'Auto Favorite by Rarity / Mutation / Worth'] },
        { name: 'Plant', items: ['Auto Plant Selected Seed & Row', 'Auto Move Plant to Target Rarity Row', 'Auto Use Gear', 'Send Plants to Extractor & Claim XP', 'Auto Start Brainrot Invasion', 'Auto Claim Rewards'] },
        { name: 'Buy & Sell', items: ['Sell All Brainrots & Plants', 'Auto Buy All Seeds, Gear & Platforms'] },
        { name: 'Player', items: ['Auto Gift Equipped Item', 'WalkSpeed', 'Infinite Jump', 'Fly', 'Noclip', 'Anti Ragdoll', 'Anti AFK', 'FPS Boost'] }
      ]
    },
    {
      slug: 'throw-a-seed',
      name: 'Throw a Seed',
      category: 'farming',
      badge: 'AUTO',
      img: '/media/games/throw-a-seed.webp',
      summary: 'Instant Perfect +20 throws, Moonbeam & Star Crystal sniping, Auto Train, Big Tom boss automation, and plant fusion.',
      tabs: [
        { name: 'Auto Farm (Free & Premium)', items: ['Auto Throw', 'Instant Perfect +20', 'Throw Power', 'Snipe Moonbeam Zone', 'Snipe Star Crystals', 'Auto Use Luck Throws & Potions', 'Auto Train', 'Auto Claim 2x XP', 'Auto Cycle Throw + Train', 'Throw + Place Best'] },
        { name: 'Garden & Shop', items: ['Auto Place Best Plants', 'Auto Collect Offline Cash', 'Auto Upgrade Bar', 'Auto Buy Plot Slots & Best Seed', 'Auto Sell Weak Rarities with Keep Mutated / Giant / Secret Filters', 'Auto Fuse Best 3'] },
        { name: 'Events', items: ['Auto Collect Basket', 'Auto Harvest & Starfall Stand', 'Auto Cosmic Road', 'Auto Big Tom Boss Fight & Chest', 'Aim 3x Windup Key', 'Auto Grab Event Drops & Steal Crown', 'Auto Claim Playtime & Daily Gifts', 'Code Redeemer'] },
        { name: 'Visuals & Teleports', items: ['3D Box & Chams ESP', 'Harvest Moonbeams', 'Star Crystals', 'Event Drops', 'Big Tom ESP', 'Hide Plants', 'Teleport to Launch Strip / Zones / Players', 'WalkSpeed', 'Fly', 'Noclip'] }
      ]
    },
    {
      slug: 'steal-an-egg',
      name: 'Steal an Egg',
      category: 'farming',
      badge: 'AUTO',
      img: '/media/games/steal-an-egg.webp',
      summary: 'Smart Auto Steal with income & weight filters, Lab recipe automation, Mech Boss portal farming, and guard deflector.',
      tabs: [
        { name: 'Steal', items: ['Auto Steal', 'Priority Sorting & Egg Whitelist', 'Income & Weight Floors', 'Pickup Dropped Eggs', 'Drop Egg for Friend', 'Guard Strike Deflector', 'Godmode', 'Steal From Players'] },
        { name: 'Pets', items: ['Equip Best Pets', 'Claim Away Earnings', 'Auto Sell Pets & Eggs by Rarity', 'Keep Mutated Pets', 'Auto Favorite Mutated & High Rarity', 'Auto Fuse Machine'] },
        { name: 'Events', items: ['Auto Complete Lab Recipe & Reroll', 'Auto Join Mech Boss Portal', 'Auto Farm Event Drones', 'Auto Steal Halloween', 'Auto Buy Spooky Eggs', 'Auto Hunt Mobs', 'Ghost Lake Fishing', 'Auto Phantom Express', 'Wisp Quest & Butterfly Catcher'] },
        { name: 'Misc & Movement', items: ['Auto Place Eggs', 'Instant Auto Hatch', 'Auto Treadmill & Upgrade', 'Auto Buy Trails', 'Guard Hit Aura', 'Anti Trap', 'Velocity Speed Boost', 'Instant Fast Grab', 'Aerial Hover', 'Fly', 'Noclip', 'Egg & Guard Predictor ESP'] }
      ]
    },
    {
      slug: 'adopt-me',
      name: 'Adopt Me',
      category: 'roleplay',
      badge: 'AUTO',
      img: '/media/games/adopt-me.webp',
      summary: 'Full quest & pet aging farm, Neon/Mega Neon fusion, house lure automation, obbies, and trade quiz solver.',
      tabs: [
        { name: 'Auto Farm', items: ['Auto Farm with Priority', 'Player Quests', 'Play As Baby', 'Auto Buy Food & Water', 'Auto Paycheck', 'Auto Claim Daily Tasks / Drops / Achievements / Star Rewards', 'Auto Fast Hatch'] },
        { name: 'Pets', items: ['Auto Age Up Pets', 'Auto Use Age Potions', 'Auto Make Neon & Mega Neon Pets', 'Auto Pet Pen & Claim Rewards', 'Auto Claim Recycler Tickets', 'Auto Buy Crystal & Basic Eggs', 'Visual Pet Spawner with Neon / Fly / Ride'] },
        { name: 'House & Shop', items: ['Auto Build Farm House & Furniture', 'Lock / Unlock Doors', 'Auto Claim & Refill Lures', 'Collect Money Tree', 'Auto Buy & Hatch Eggs', 'Auto Buy & Open Gifts'] },
        { name: 'Trade, Teleports & Player', items: ['Auto Trade License Quiz', 'Auto Accept / Decline Trades', 'Auto Complete All Obbies', 'Teleport to Players', 'WalkSpeed', 'JumpPower', 'Fly', 'Noclip', 'Anti AFK', 'Black Screen AFK'] }
      ]
    },
    {
      slug: 'brookhaven',
      name: 'Brookhaven',
      category: 'roleplay',
      badge: 'AUTO',
      img: '/media/games/brookhaven.webp',
      summary: 'Free/Premium vehicle spawner, flying cars, custom RP & outfit copier, house trolling, and Music Pass unlocker.',
      tabs: [
        { name: 'Player', items: ['WalkSpeed', 'JumpPower', 'Gravity', 'Infinite Jump', 'Noclip', 'Fly', 'Anti-Seat', 'Give Hidden Tools', 'Open Job Menu', 'Equip All Tools'] },
        { name: 'Vehicles', items: ['Spawn Free & Premium Cars', 'Spawn Boats', 'Custom Car Music ID', 'Custom Car Speed', 'Fly Car Up'] },
        { name: 'House', items: ['Lock / Unlock Doors', 'Open Curtains & Garage', 'Set House on Fire', 'Delete House', 'Ban / Unban Players', 'House Music ID'] },
        { name: 'Avatar', items: ['Custom & Rainbow RP Name / Bio', 'Rainbow Body Color', 'Wear Accessory ID', 'Equip Dominus & Valkyrie', 'Copy Any Player Avatar'] },
        { name: 'Combat & Visuals', items: ['Orbit / Piggyback / Spectate Target', 'Player ESP & Chams', 'Fullbright', 'Space Sky', 'Shaders', 'Fake Rain & Thunder', 'Map Teleports to Bank / Hospital / Police / Pool / School / Club', 'Unlock Music Pass'] }
      ]
    },
    {
      slug: '100-miles-down-the-river',
      name: '100 Miles Down the River',
      category: 'survival',
      badge: 'AUTO',
      img: '/media/games/100-miles-down-the-river.webp',
      summary: 'AFK Mile 100 raft runner with boat motor repair, Kill Aura, crew revive, baby pet rescue, and item ESP.',
      tabs: [
        { name: 'Auto Farm', items: ['AFK Auto Farm', 'Stay On Raft', 'Auto Build Raft', 'Auto Paddle & Steer', 'Auto Drink Brew', 'Auto Finish Mile 100', 'Auto Fish', 'Auto Claim Embers', 'Auto Grab Supply Chests', 'Auto Chop Trees', 'Auto Eat & Auto Heal'] },
        { name: 'Raft & World', items: ['Auto Start Boat Motor', 'Auto Add Oil', 'Auto Repair Raft', 'Auto Put Out Fires', 'Attach Held Part', 'Teleport to Raft / Campfire / Trader Boat / Mile 100 Beacon'] },
        { name: 'Combat & Rescue', items: ['Kill Aura', 'Auto Escape Grab', 'Auto Repel Stormwalker', 'Auto Open Bear Chests', 'Auto Rescue Baby Pets', 'Auto Revive Crew'] },
        { name: 'Shop & Lobby', items: ['Buy from Nearest Trader', 'Auto Cook Meals', 'Auto Stoke Campfire', 'Auto Create Lobby Party & Start Match', 'Buy & Equip Classes', 'Claim Pet Levels & Equip Best Pet'] },
        { name: 'Visuals & Player', items: ['3D Box & Chams ESP for Players / Enemies / Embers / Chests / Baby Pets / Raft', 'Fullbright', 'Clear Frost & Storm Screen', 'WalkSpeed', 'JumpPower', 'Fly', 'Noclip'] }
      ]
    },
    {
      slug: 'dont-splash',
      name: 'Dont Splash',
      category: 'survival',
      badge: 'AUTO',
      img: '/media/games/dont-splash.webp',
      summary: 'No Splash water walk, Auto Farm Win, Room 9 photo solver, teammate rescue, and shop upgrades.',
      tabs: [
        { name: 'Auto Farm', items: ['Auto Farm Win', 'Auto Play Again', 'Safe Mode', 'Auto Collect Pebbles', 'Auto Solve Room 9 Photos', 'Escape Win Zone', 'Skip Tutorial'] },
        { name: 'Survival', items: ['No Splash Water Walk', 'Anti Water Fall', 'Anti Ragdoll', 'Auto Distract Monster'] },
        { name: 'Team & Rescue', items: ['Auto Rescue Teammates', 'Teleport to Downed Player', 'Auto Self Rescue', 'Auto Push Players'] },
        { name: 'Shop & Upgrades', items: ['Claim Group Reward', 'Auto Refill Pebbles / Bottles / Toys / Flares', 'Upgrade Throw Range / Skipping / Battery / Flare / Rope / Rescue Speed'] },
        { name: 'Visuals', items: ['Monster ESP', 'Player & Downed ESP', 'Pebble ESP', 'Room 9 Code ESP', 'Fullbright'] }
      ]
    },
    {
      slug: 'feed-a-mosquito',
      name: 'Feed A Mosquito',
      category: 'farming',
      badge: 'AUTO',
      img: '/media/games/feed-a-mosquito.webp',
      summary: 'Coin & transfusion farm, safe fly boss killer, egg collector, and automated mosquito hatches.',
      tabs: [
        { name: 'Farm', items: ['Auto Collect Coins', 'Auto Transfuse Blood', 'Claim Offline Rewards', 'Auto Upgrade Base / Transfusion / Damage / Speed', 'Auto Feed Mosquitoes', 'Auto Hatch & Place Best Mosquitoes', 'Auto Free Wheel Spin'] },
        { name: 'Combat', items: ['Target Boss Area', 'Auto Kill Boss', 'Safe Fly Combat', 'Auto Equip & Buy Best Weapons'] },
        { name: 'Eggs', items: ['Auto Collect Wild Eggs', 'Remove Egg Hold Delay', 'Auto Place Collected Eggs by Rarity', 'Auto Sell Dropped Eggs & Weak Mosquitoes'] },
        { name: 'Misc', items: ['WalkSpeed', 'JumpPower', 'Noclip', 'Infinite Jump', 'Anti Knockback', 'Base & Boss Teleports', 'Spectate Players', 'Wild Egg & Boss ESP'] }
      ]
    },
    {
      slug: 'throw-food-for-animals',
      name: 'Throw Food For Animals',
      category: 'farming',
      badge: 'AUTO',
      img: '/media/games/throw-food-for-animals.webp',
      summary: 'Perfect score throws, strength cycle automation, pet equipper & seller, and plot teleports.',
      tabs: [
        { name: 'Farm', items: ['Auto Throw Food', 'Perfect Score', 'Fast Catch', 'Super Throws', 'Equip Best After Throw', 'Auto Train Strength', 'Auto Double Bonus', 'Auto Cycle Throw + Train'] },
        { name: 'Shop & Pets', items: ['Auto Upgrade Bar & Fence', 'Auto Buy & Equip Best Food', 'Auto Equip Best Pets', 'Auto Hatch Eggs', 'Auto Sell Weak Pets with Keep Mutated Filter'] },
        { name: 'Events, Teleports & Visuals', items: ['Auto Claim Free Gifts & Offline Cash', 'Auto Vote in Admin Events', 'Skip Reveal Popups', 'Teleport to Throw Line / Plot / Pull Up Bar / Sell Stand / Lobby', 'Plot Owner & Player ESP', 'Fullbright', 'Speed, Jump & Noclip'] }
      ]
    },
    {
      slug: 'drain-the-lake',
      name: 'Drain The Lake',
      category: 'survival',
      badge: 'AUTO',
      img: '/media/games/drain-the-lake.webp',
      summary: 'Insta diamond & win farming, server hopper, shark attack escape, Godmode Anti Drown, and checkpoint teleports.',
      tabs: [
        { name: 'Farm & Main', items: ['Insta Farm Diamonds + Win', 'Auto Hop Server', 'Auto Farm Chests', 'Insta Win', 'Auto Pickup Phone', 'Auto Fill & Pour Water Bucket', 'Auto Collect Token', 'Toggle Upgrade Computer UI', 'Anti Lag'] },
        { name: 'Teleports', items: ['Spawn', 'Phone', 'Checkpoints', 'Chests', 'Nearest Chest', 'Save & Load Position'] },
        { name: 'Misc & Player', items: ['No Bite Knockback', 'Auto TP on Shark Attack', 'Chest / Phone / Player ESP', 'Auto Skip Cutscenes', 'Godmode Anti Drown', 'WalkSpeed', 'JumpPower', 'Fly', 'Noclip', 'Whole Map Prompt Interact'] }
      ]
    },
    {
      slug: 'tower-of-hell',
      name: 'Tower of Hell',
      category: 'roleplay',
      badge: 'AUTO',
      img: '/media/games/tower-of-hell.webp',
      summary: 'Instant AutoWin, Delete KillParts, tool grabber, Infinite Jump, Fly, and platform teleports.',
      tabs: [
        { name: 'Main', items: ['AutoWin with Custom Touch Time', 'Get Selected or All Tools', 'Delete All KillParts', 'Infinite Jump', 'Teleport to Any Platform or Top'] },
        { name: 'Player', items: ['Fly & Flight Speed', 'HipHeight', 'WalkSpeed', 'JumpPower'] }
      ]
    },
    {
      slug: '100-days-at-sea',
      name: '100 Days At Sea',
      category: 'survival',
      badge: 'AUTO',
      liveListPending: true,
      img: '/media/games/100-days-at-sea.webp',
      summary: 'Loads right away inside Roblox with dedicated survival tools.',
      tabs: [
        { name: 'Loader & Hub', items: ['Auto detected by Loader', 'Keyless & Free', '10 Built in Themes & Custom Accent', 'Save, Load & Share Configs', 'Dynamic Island & Watermark HUD', 'Active Keybinds Overlay', 'Auto Reload on Server Hop'] }
      ]
    },
    {
      slug: 'ability-arena',
      name: 'Ability Arena',
      category: 'combat',
      badge: 'AUTO',
      liveListPending: true,
      img: '/media/games/ability-arena.webp',
      summary: 'Loads right away inside Roblox with dedicated arena tools.',
      tabs: [
        { name: 'Loader & Hub', items: ['Auto detected by Loader', 'Keyless & Free', '10 Built in Themes & Custom Accent', 'Save, Load & Share Configs', 'Dynamic Island & Watermark HUD', 'Active Keybinds Overlay', 'Auto Reload on Server Hop'] }
      ]
    },
    {
      slug: 'bloxstrike',
      name: 'Bloxstrike',
      category: 'combat',
      badge: 'AUTO',
      liveListPending: true,
      img: '/media/games/bloxstrike.webp',
      summary: 'Loads right away inside Roblox with dedicated shooter tools.',
      tabs: [
        { name: 'Loader & Hub', items: ['Auto detected by Loader', 'Keyless & Free', '10 Built in Themes & Custom Accent', 'Save, Load & Share Configs', 'Dynamic Island & Watermark HUD', 'Active Keybinds Overlay', 'Auto Reload on Server Hop'] }
      ]
    },
    {
      slug: 'doors',
      name: 'Doors',
      category: 'survival',
      badge: 'AUTO',
      liveListPending: true,
      img: '/media/games/doors.webp',
      summary: 'Loads right away inside Roblox with dedicated Doors script tools.',
      tabs: [
        { name: 'Loader & Hub', items: ['Auto detected by Loader', 'Keyless & Free', '10 Built in Themes & Custom Accent', 'Save, Load & Share Configs', 'Dynamic Island & Watermark HUD', 'Active Keybinds Overlay', 'Auto Reload on Server Hop'] }
      ]
    },
    {
      slug: 'escape-tsunami-for-brainrots',
      name: 'Escape Tsunami for Brainrots',
      category: 'survival',
      badge: 'AUTO',
      liveListPending: true,
      img: '/media/games/escape-tsunami-for-brainrots.webp',
      summary: 'Loads right away inside Roblox with dedicated survival tools.',
      tabs: [
        { name: 'Loader & Hub', items: ['Auto detected by Loader', 'Keyless & Free', '10 Built in Themes & Custom Accent', 'Save, Load & Share Configs', 'Dynamic Island & Watermark HUD', 'Active Keybinds Overlay', 'Auto Reload on Server Hop'] }
      ]
    },
    {
      slug: 'fling-things-and-people',
      name: 'Fling Things and People',
      category: 'roleplay',
      badge: 'AUTO',
      liveListPending: true,
      img: '/media/games/fling-things-and-people.webp',
      summary: 'Loads right away inside Roblox with dedicated grab and fling defense tools.',
      tabs: [
        { name: 'Loader & Hub', items: ['Auto detected by Loader', 'Keyless & Free', '10 Built in Themes & Custom Accent', 'Save, Load & Share Configs', 'Dynamic Island & Watermark HUD', 'Active Keybinds Overlay', 'Auto Reload on Server Hop'] }
      ]
    },
    {
      slug: 'kit-pvp-ffa',
      name: 'KIT PVP FFA',
      category: 'combat',
      badge: 'AUTO',
      liveListPending: true,
      img: '/media/games/kit-pvp-ffa.webp',
      summary: 'Loads right away inside Roblox with dedicated PvP tools.',
      tabs: [
        { name: 'Loader & Hub', items: ['Auto detected by Loader', 'Keyless & Free', '10 Built in Themes & Custom Accent', 'Save, Load & Share Configs', 'Dynamic Island & Watermark HUD', 'Active Keybinds Overlay', 'Auto Reload on Server Hop'] }
      ]
    },
    {
      slug: 'land-or-die',
      name: 'Land or Die!',
      category: 'survival',
      badge: 'AUTO',
      liveListPending: true,
      img: '/media/games/land-or-die.webp',
      summary: 'Loads right away inside Roblox with dedicated round survival tools.',
      tabs: [
        { name: 'Loader & Hub', items: ['Auto detected by Loader', 'Keyless & Free', '10 Built in Themes & Custom Accent', 'Save, Load & Share Configs', 'Dynamic Island & Watermark HUD', 'Active Keybinds Overlay', 'Auto Reload on Server Hop'] }
      ]
    },
    {
      slug: 'sniper-arena',
      name: 'Sniper Arena',
      category: 'combat',
      badge: 'AUTO',
      liveListPending: true,
      img: '/media/games/sniper-arena.webp',
      summary: 'Loads right away inside Roblox with dedicated sniper combat tools.',
      tabs: [
        { name: 'Loader & Hub', items: ['Auto detected by Loader', 'Keyless & Free', '10 Built in Themes & Custom Accent', 'Save, Load & Share Configs', 'Dynamic Island & Watermark HUD', 'Active Keybinds Overlay', 'Auto Reload on Server Hop'] }
      ]
    },
    {
      slug: 'unstable-smp-ffa',
      name: 'Unstable SMP FFA',
      category: 'combat',
      badge: 'AUTO',
      liveListPending: true,
      img: '/media/games/unstable-smp-ffa.webp',
      summary: 'Loads right away inside Roblox with dedicated PvP combat tools.',
      tabs: [
        { name: 'Loader & Hub', items: ['Auto detected by Loader', 'Keyless & Free', '10 Built in Themes & Custom Accent', 'Save, Load & Share Configs', 'Dynamic Island & Watermark HUD', 'Active Keybinds Overlay', 'Auto Reload on Server Hop'] }
      ]
    },
    {
      slug: 'voxel-wars',
      name: 'Voxel Wars',
      category: 'combat',
      badge: 'AUTO',
      liveListPending: true,
      img: '/media/games/voxel-wars.webp',
      summary: 'Loads right away inside Roblox with dedicated arena tools.',
      tabs: [
        { name: 'Loader & Hub', items: ['Auto detected by Loader', 'Keyless & Free', '10 Built in Themes & Custom Accent', 'Save, Load & Share Configs', 'Dynamic Island & Watermark HUD', 'Active Keybinds Overlay', 'Auto Reload on Server Hop'] }
      ]
    },
    {
      slug: 'fisch',
      name: 'Fisch',
      category: 'farming',
      badge: 'AUTO',
      featured: true,
      img: '/media/games/fisch.webp',
      summary: 'Full auto fishing with cast, shake, and reel tuning, auto sell, totems, crab cages, island travel, and Discord webhooks.',
      tabs: [
        { name: 'Fishing', items: ['Full Auto Fishing', 'Auto Equip Rod', 'Auto Cast & Cast Power', 'Auto Shake & Shake Interval', 'Auto Reel, Reel Mode & Reaction', 'Stall Recovery & Timeout'] },
        { name: 'Economy', items: ['Auto Sell', 'Sell Every N Catches or Minutes', 'Go To Merchant & Sell Anywhere Pass', 'Sell Now', 'Auto Claim Daily & Advent Rewards', 'Shop Item Buyer'] },
        { name: 'Items', items: ['Auto Use Totems & Interval', 'Auto Claim Crab Cages', 'Auto Bait & Bait Priority', 'Auto Favorite by Rarity or Mutation', 'Auto Fish Appraiser'] },
        { name: 'Travel', items: ['Glide Travel to Islands, NPCs & Zones', 'Scan NPCs', 'Save & Warp to Bookmarks', 'Auto Event & Event Alerts', 'Island Hop'] },
        { name: 'Extras', items: ['WalkSpeed & Fly', 'Anti Idle & Rejoin Server', 'FPS Cap & Disable 3D Rendering', 'Discord Catch & Event Webhooks'] }
      ]
    },
    {
      slug: 'murderers-vs-sheriffs-duels',
      name: 'Murderers VS Sheriffs Duels',
      category: 'combat',
      badge: 'AUTO',
      featured: true,
      img: '/media/games/murderers-vs-sheriffs-duels.webp',
      summary: 'Gun and knife silent aim, mouse aimlock, camera aimbot, triggerbot, hitbox expander, and full ESP.',
      tabs: [
        { name: 'Main', items: ['Teleport Behind Enemy', 'Teleport to Lobby', 'Move During Countdown', 'Auto Dodge Knives', 'Auto Hold Gun & Knife', 'Big Hitboxes (Enemies Only)'] },
        { name: 'Gun', items: ['Silent Aim with Prediction & Wall Check', 'Shoot Through Walls', 'Mouse AimLock & Camera Aimbot', 'FOV Circle & Smoothness', 'Trigger Bot & Auto Shoot', 'No Gun Cooldown', 'Auto Gun Kill All', 'Custom Bullet Beam & Skin'] },
        { name: 'Knife', items: ['Knife Silent Aim', 'TP Knife to Target', 'Fast Throw & No Cooldown', 'Throw Knife at Closest', 'Knife Kill Aura', 'Auto Knife Kill All'] },
        { name: 'Visuals', items: ['Player & Teammate ESP', '3D Boxes & Chams', 'Health Bar & Distance'] }
      ]
    },
    {
      slug: 'anime-pixel-legends',
      name: 'Anime Pixel Legends',
      category: 'farming',
      badge: 'AUTO',
      img: '/media/games/anime-pixel-legends.webp',
      summary: 'Smart mode queue for story, raids, boss rush, elemental rush, world bosses, pets, camp ramen, and guild rewards.',
      tabs: [
        { name: 'Modes', items: ['Priority Mode Queue (1 to 8)', 'Auto Story & Auto Difficulty', 'Auto Specials & Gear Abilities', 'Battle Speed & Wave Reset Farm', 'Auto Retry & Revive Tokens', 'Fix Stuck Fights & Rare Alerts'] },
        { name: 'Bosses', items: ['Auto Solo Raid', 'Auto Boss Rush & Elemental Rush', 'Smart Element Teams', 'Auto World, Guild & Secret Bosses', 'Auto Arena & Solo Dungeon'] },
        { name: 'Pets', items: ['Auto Hatch Eggs & Beast Eggs', 'Auto Equip Best Pet', 'Auto Fuse Spare Copies', 'Auto Sell Extra Pets with Shiny Keep'] },
        { name: 'Camp', items: ['Auto Cook & Eat Ramen', 'Auto Tavern Quests'] },
        { name: 'Guild & Rewards', items: ['Auto Join Guild & Guild Tasks', 'Auto Guild & Arena Shop', 'Auto Claim Rewards & Open Loot Bags'] }
      ]
    },
    {
      slug: 'snipe-for-animals',
      name: 'Snipe For Animals',
      category: 'farming',
      badge: 'AUTO',
      img: '/media/games/snipe-for-animals.webp',
      summary: 'Auto snipe best targets by rarity, auto sell with mutated/tier keep filters, gun upgrades, bounty quests, and frost events.',
      tabs: [
        { name: 'Snipe', items: ['Auto Snipe', 'Best Targets Priority', 'Rarity Filter'] },
        { name: 'Farm', items: ['Auto Sell & Sell All', 'Keep Tier & Keep Mutated', 'Equip Best', 'Claim Offline & Free Chest', 'Upgrade Plot & AFK Range', 'AFK x2 Boost'] },
        { name: 'Shop', items: ['Auto Buy Gun & Equip Best', 'Auto Upgrade & Boost Range'] },
        { name: 'Quests', items: ['Auto Claim Bounty', 'Auto Reroll Bounty'] },
        { name: 'Events', items: ['Auto Frost Ores & Claim Track', 'Auto Yetis & Snow Globe Golem'] }
      ]
    },
    {
      slug: 'throw-an-egg-into-space',
      name: 'Throw An Egg Into Space',
      category: 'farming',
      badge: 'AUTO',
      img: '/media/games/throw-an-egg-into-space.webp',
      summary: 'Auto toss with Perfect Toss, auto lift, auto bench/pet/trail upgrades, rarity equip, and smart pet auto sell.',
      tabs: [
        { name: 'Main', items: ['Auto Toss Egg & Perfect Toss', 'Toss Meter Picker', 'Auto Click Luck Boost', 'Auto Skip Hatching', 'Auto Lift & Lift Boost', 'Claim All Rewards'] },
        { name: 'Auto', items: ['Auto Upgrade Bench & Trail', 'Auto Unlock +1 Pets', 'Auto Equip Best & Rarity', 'Auto Sell Pets by Rarity', 'Auto Favorite by Rarity'] }
      ]
    },
    {
      slug: 'spts',
      name: 'Super Power Training Simulator',
      category: 'combat',
      badge: 'AUTO',
      img: '/media/games/spts.webp',
      summary: 'Fist, body, psychic, and speed auto farm, auto weight equip, punch/R-stacking/soul auto kill, zone teleports, and webhooks.',
      tabs: [
        { name: 'Main', items: ['Anti Lag & Disable 3D Rendering', 'Auto Reconnect & Safe Respawn', 'Anti AFK & Anti Snipe'] },
        { name: 'Farming', items: ['Auto Farm Fist Strength', 'Auto Farm Body Toughness & Death Grind', 'Auto Farm Psychic Power', 'Auto Farm Speed & Jump Force', 'Auto Equip Weights (100 LB to 100 TON)'] },
        { name: 'Auto Kill', items: ['Punch Auto Kill', 'Kill Selected R Stacking', 'Auto Soul Attack'] },
        { name: 'Misc', items: ['Auto Claim Quests & Sath Quests', 'Name & Status ESP'] },
        { name: 'Locations', items: ['Training Zone Teleports (Ice Pool to 1QA Island)'] },
        { name: 'Webhook', items: ['Discord Webhook Alerts'] }
      ]
    },
    {
      slug: 'road-to-area-51',
      name: 'Road To Area 51',
      category: 'survival',
      badge: 'AUTO',
      img: '/media/games/road-to-area-51.webp',
      summary: 'Auto drive truck with boost, auto repair and refuel, grab/loot reach, enemy and loot ESP, and quick truck teleport.',
      tabs: [
        { name: 'Truck', items: ['Auto Drive & Use Boost', 'Auto Repair & Refuel', 'Auto Buy Gas & Upgrade'] },
        { name: 'Loot', items: ['Auto Grab & Stow After Pickup', 'Auto Loot with Custom Reach', 'Auto Sell'] },
        { name: 'Visuals', items: ['Enemies, Loot & Shops ESP', 'Show Names & Max Distance', 'Fullbright'] },
        { name: 'Player', items: ['Fly & Fly Speed', 'Noclip & WalkSpeed', 'Infinite Jump', 'Instant Interact', 'Teleport to Truck'] }
      ]
    },
    {
      slug: 'find-the-anomality',
      name: 'Find The Anomality',
      category: 'survival',
      badge: 'AUTO',
      img: '/media/games/find-the-anomality.webp',
      summary: 'Auto shoot anomaly passengers, anomaly detection and ping alerts, passenger/anomaly ESP, party queue, and code redeemer.',
      tabs: [
        { name: 'Lobby', items: ['Create Party & Member Picker', 'Auto Queue', 'Difficulty & Friends Only'] },
        { name: 'Anomaly', items: ['Shoot & Auto Shoot Anomaly', 'Detect Anomaly', 'Ping Anomaly Alerts'] },
        { name: 'Visual', items: ['Passenger ESP & Size', 'Anomaly ESP & Size'] },
        { name: 'Code', items: ['Redeem All Codes', 'Claim Group Reward'] }
      ]
    },
    {
      slug: 'ink-game',
      name: 'Ink Game',
      category: 'survival',
      badge: 'AUTO',
      liveListPending: true,
      img: '/media/games/ink-game.webp',
      summary: 'Loads right away inside Roblox with dedicated Ink Game tools.',
      tabs: [
        { name: 'Loader & Hub', items: ['Auto detected by Loader', 'Keyless & Free', '10 Built in Themes & Custom Accent', 'Save, Load & Share Configs', 'Dynamic Island & Watermark HUD', 'Active Keybinds Overlay', 'Auto Reload on Server Hop'] }
      ]
    },
    {
      slug: 'steal-a-brainrot',
      name: 'Steal A Brainrot',
      category: 'farming',
      badge: 'AUTO',
      liveListPending: true,
      img: '/media/games/steal-a-brainrot.webp',
      summary: 'Loads right away inside Roblox with dedicated Steal A Brainrot tools.',
      tabs: [
        { name: 'Loader & Hub', items: ['Auto detected by Loader', 'Keyless & Free', '10 Built in Themes & Custom Accent', 'Save, Load & Share Configs', 'Dynamic Island & Watermark HUD', 'Active Keybinds Overlay', 'Auto Reload on Server Hop'] }
      ]
    }
  ];

  window.MOONDIETY_GAMES = GAMES;

  var listEl = document.getElementById('games-list');
  var detailEl = document.getElementById('game-detail');
  if (!listEl || !detailEl) return;

  var searchInput = document.getElementById('games-search-input');
  var countEl = document.getElementById('games-match-count');
  var catBtns = Array.prototype.slice.call(document.querySelectorAll('[data-game-cat]'));

  var CAT_LABELS = {
    all: 'All',
    popular: 'Popular',
    combat: 'Combat & PvP',
    farming: 'Farming & Sim',
    survival: 'Survival & Horror',
    roleplay: 'Roleplay & Misc',
    universal: 'Universal'
  };

  function countFeatures(g) {
    var total = 0;
    for (var i = 0; i < g.tabs.length; i++) total += g.tabs[i].items.length;
    return total;
  }

  function findInitialGame() {
    var params = new URLSearchParams(window.location.search);
    var slug = (params.get('game') || '').trim().toLowerCase();
    for (var i = 0; i < GAMES.length; i++) {
      if (GAMES[i].slug === slug) return GAMES[i].slug;
    }
    return 'grow-a-garden';
  }

  var state = {
    cat: 'all',
    query: '',
    selectedSlug: findInitialGame(),
    activeTab: 'ALL'
  };

  function matchesFilter(g) {
    if (state.cat === 'popular' && !g.featured) return false;
    if (state.cat !== 'all' && state.cat !== 'popular' && g.category !== state.cat) return false;
    var q = state.query.trim().toLowerCase();
    if (!q) return true;
    if (g.name.toLowerCase().indexOf(q) !== -1) return true;
    if (g.summary.toLowerCase().indexOf(q) !== -1) return true;
    for (var i = 0; i < g.tabs.length; i++) {
      if (g.tabs[i].name.toLowerCase().indexOf(q) !== -1) return true;
      for (var j = 0; j < g.tabs[i].items.length; j++) {
        if (g.tabs[i].items[j].toLowerCase().indexOf(q) !== -1) return true;
      }
    }
    return false;
  }

  function clearChildren(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function createEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function getSelectedGame(visibleList) {
    for (var i = 0; i < GAMES.length; i++) {
      if (GAMES[i].slug === state.selectedSlug) return GAMES[i];
    }
    return visibleList[0] || GAMES[0];
  }

  function updateQueryParam(slug) {
    try {
      var url = new URL(window.location.href);
      url.searchParams.set('game', slug);
      window.history.replaceState({}, '', url.pathname + url.search);
    } catch (e) {}
  }

  function renderList(visible) {
    clearChildren(listEl);
    if (countEl) {
      countEl.textContent = state.query || state.cat !== 'all'
        ? visible.length + ' of ' + GAMES.length + ' shown'
        : '45+ games + Universal';
    }

    if (!visible.length) {
      var empty = createEl('div', 'games-rail-empty');
      empty.textContent = 'No matching game or feature. Universal Hub still loads in any Roblox game.';
      listEl.appendChild(empty);
      return;
    }

    visible.forEach(function (g) {
      var btn = createEl('button', 'games-rail-item' + (g.slug === state.selectedSlug ? ' active' : ''));
      btn.type = 'button';
      btn.setAttribute('data-select-game', g.slug);

      var left = createEl('div', 'games-rail-left');
      var iconBox = createEl('span', 'games-rail-icon' + (g.isLogo ? ' is-logo' : ''));
      var iconImg = document.createElement('img');
      iconImg.src = g.img || '/media/logo.png';
      iconImg.alt = '';
      iconImg.loading = 'lazy';
      iconBox.appendChild(iconImg);
      var nameWrap = createEl('div', 'games-rail-meta');
      var title = createEl('span', 'games-rail-name', g.name);
      var sub = createEl('span', 'games-rail-sub', g.liveListPending ? 'Loads automatically' : countFeatures(g) + ' live features');
      nameWrap.appendChild(title);
      nameWrap.appendChild(sub);
      left.appendChild(iconBox);
      left.appendChild(nameWrap);

      var badge = createEl('span', 'game-dir-tag', g.badge);
      btn.appendChild(left);
      btn.appendChild(badge);

      btn.addEventListener('click', function () {
        state.selectedSlug = g.slug;
        state.activeTab = 'ALL';
        updateQueryParam(g.slug);
        render();
        if (window.innerWidth <= 920) {
          detailEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });

      listEl.appendChild(btn);
    });
  }

  function renderDetail(visible) {
    var g = getSelectedGame(visible);
    clearChildren(detailEl);

    var head = createEl('div', 'gd-head');
    var headLeft = createEl('div', 'gd-head-left');

    var thumbWrap = createEl('div', 'gd-thumb' + (g.img ? '' : ' is-monogram'));
    if (g.img) {
      var img = document.createElement('img');
      img.src = g.img;
      img.alt = g.name;
      if (g.isLogo) img.className = 'gd-thumb-logo';
      thumbWrap.appendChild(img);
    } else {
      thumbWrap.textContent = g.name.slice(0, 2).toUpperCase();
    }

    var titleWrap = createEl('div', 'gd-title-wrap');
    var titleRow = createEl('div', 'gd-title-row');
    titleRow.appendChild(createEl('h2', 'gd-title', g.name));
    titleRow.appendChild(createEl('span', 'gd-cat-pill', CAT_LABELS[g.category] || 'Game'));
    titleWrap.appendChild(titleRow);
    titleWrap.appendChild(createEl('p', 'gd-summary', g.summary));

    headLeft.appendChild(thumbWrap);
    headLeft.appendChild(titleWrap);

    var headActs = createEl('div', 'gd-head-acts');
    var copyBtn = createEl('button', 'btn-glass-pill');
    copyBtn.type = 'button';
    var copyLbl = createEl('span', '', 'Copy script');
    var chev = createEl('i', 'fas fa-chevron-right pill-chev');
    copyBtn.appendChild(copyLbl);
    copyBtn.appendChild(chev);
    copyBtn.addEventListener('click', function () {
      if (window.copyLoaderScript) window.copyLoaderScript(copyBtn);
    });
    headActs.appendChild(copyBtn);

    head.appendChild(headLeft);
    head.appendChild(headActs);
    detailEl.appendChild(head);

    var metaStrip = createEl('div', 'gd-meta-strip');
    metaStrip.appendChild(createEl('span', 'gd-meta-badge good', 'Keyless & Free'));
    metaStrip.appendChild(createEl('span', 'gd-meta-badge', g.isLogo ? 'Loads Anywhere' : 'Auto detected'));
    metaStrip.appendChild(createEl('span', 'gd-meta-badge', g.tabs.length + (g.tabs.length === 1 ? ' tab' : ' tabs')));
    if (!g.liveListPending) {
      metaStrip.appendChild(createEl('span', 'gd-meta-badge', countFeatures(g) + ' live toggles & tools'));
    }
    detailEl.appendChild(metaStrip);

    if (g.liveListPending) {
      var pending = createEl('div', 'gd-pending-box');
      var pTitle = createEl('div', 'gd-pending-title', 'Dedicated game script loads live in Roblox');
      var pText = createEl('div', 'gd-pending-desc', 'Active in our loader right now. We are still adding the full list of features to the site, so run it in game to see every live tab.');
      pending.appendChild(pTitle);
      pending.appendChild(pText);
      detailEl.appendChild(pending);
    }

    var tabBar = createEl('div', 'gd-tabs');
    tabBar.setAttribute('role', 'tablist');
    var allBtn = createEl('button', 'gd-tab-btn' + (state.activeTab === 'ALL' ? ' active' : ''), 'All Tabs (' + g.tabs.length + ')');
    allBtn.type = 'button';
    allBtn.addEventListener('click', function () {
      state.activeTab = 'ALL';
      renderDetail(visible);
    });
    tabBar.appendChild(allBtn);

    g.tabs.forEach(function (t) {
      var tb = createEl('button', 'gd-tab-btn' + (state.activeTab === t.name ? ' active' : ''), t.name + ' (' + t.items.length + ')');
      tb.type = 'button';
      tb.addEventListener('click', function () {
        state.activeTab = t.name;
        renderDetail(visible);
      });
      tabBar.appendChild(tb);
    });
    detailEl.appendChild(tabBar);

    var q = state.query.trim().toLowerCase();
    var groupsWrap = createEl('div', 'gd-groups');

    g.tabs.forEach(function (t) {
      if (state.activeTab !== 'ALL' && state.activeTab !== t.name) return;
      var group = createEl('div', 'gd-group');
      var gHead = createEl('div', 'gd-group-head');
      gHead.appendChild(createEl('h3', 'gd-group-title', t.name));
      gHead.appendChild(createEl('span', 'gd-group-count', t.items.length + ' items'));
      group.appendChild(gHead);

      var chips = createEl('div', 'gd-chips');
      t.items.forEach(function (item) {
        var isHit = q && item.toLowerCase().indexOf(q) !== -1;
        var chip = createEl('span', 'gd-chip' + (isHit ? ' match' : ''), item);
        chips.appendChild(chip);
      });
      group.appendChild(chips);
      groupsWrap.appendChild(group);
    });

    detailEl.appendChild(groupsWrap);

    var foot = createEl('div', 'gd-foot');
    var footNote = createEl('span', 'gd-foot-note', 'Plus saved configs, 10 built in themes, custom accent, Dynamic Island, and Keybinds HUD in every game.');
    var footLink = createEl('a', 'hero-text-link gd-preview-link');
    footLink.href = '/#studio';
    footLink.appendChild(createEl('span', '', 'Try Live UI Preview'));
    footLink.appendChild(createEl('i', 'fas fa-chevron-right'));
    foot.appendChild(footNote);
    foot.appendChild(footLink);
    detailEl.appendChild(foot);
  }

  function render() {
    var visible = GAMES.filter(matchesFilter);
    if (visible.length && !visible.some(function (g) { return g.slug === state.selectedSlug; })) {
      state.selectedSlug = visible[0].slug;
      state.activeTab = 'ALL';
    }
    renderList(visible);
    renderDetail(visible);
  }

  catBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.cat = btn.getAttribute('data-game-cat') || 'all';
      catBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
      render();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      state.query = searchInput.value || '';
      render();
    });
  }

  render();
})();
