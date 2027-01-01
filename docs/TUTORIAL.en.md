# Your first game

[Español](TUTORIAL.md) · [Open the app](https://ahuertam.github.io/warmaster-ejercitos-y-pizarra/)

The app starts in the first supported language in your browser’s list. It supports English, Spanish and European Portuguese and falls back to Spanish. Open the flag at the top right to save a choice or select **Use browser language** to follow your device again. Each player can use a different language. For two devices on a local network, start the room server first and prepare the game at its address. Saved lists belong to the browser and site where you created them.

## Optional game assistant

In **Options**, switch on **Game assistant**. It starts off. Each browser remembers its own choice. Open the flag on the board to review pending saves and drive backs. **Resolved manually** closes every pending roll for that target in this phase and leaves a note. You can still move freely. In charge options, select a stand to highlight its path. In the Solo log, expand **Why this action?** for an order or charge.

**Recover previous table** in the archive previews the most recent local backup. Board and Solo have separate backups. In scenarios, **At all costs** counts two objectives on handover from round three. Review and correct each flag in the game panel. [Spectator instructions in Spanish](SALAS.md#invitar-a-mirar).

## Training missions

Open **Help → Training missions**. The same eight missions are available in the scenario picker and the Solo setup window. They run on a separate table with fixed example rolls. Your current game and battle log stay intact.

Choose a letter on the map or the matching answer. **Show hint** helps if you get stuck. After a correct answer, use **Practise on the board** to try the starting position yourself. **Back to mission** closes the temporary table. In four exercises you can drag a slider or use the arrow keys to try a different command distance, charge angle, spell direction or support gap. **Back to the solution** restores the example. Your browser remembers completed missions.

In the support exercise, a cross marks the lost halberdier stand. Count all three supports before removing it. The orcs suffer two hits and retreat 2 cm.

For free practice, choose **Starting position · JSON**, save your current game and import the downloaded file from the board’s archive. The file contains the starting table and troops. The guided steps remain in the mission picker.

## Watch the tutorial

Open **Help → Watch video** and choose a chapter. Chapter 14, **Invite an opponent**, starts at 6:33. Select **Step-by-step guide** to see a screenshot and instructions for the same chapter. Select **Watch this chapter** to go back to the video. The video, screenshots and downloads follow the flag menu.

[English video](../assets/tutorial/warmaster-en.mp4) · [English subtitles](../assets/tutorial/warmaster-en.srt)

## Choose a layout

Go to **⚙ Options → Tabletop interface**. **Tactical · edge controls** is the default. Choose **Classic · original toolbars** to switch back at any time, including in full screen. Each browser remembers its own choice. Switching keeps your selection and target.

- On a [phone in portrait orientation](capturas/hud-movil.png), tap a unit to see its stats below the board. Tap its name for the full profile or **⌃** for more actions. On [desktop](capturas/hud-pc.png), choose tools on the left and review actions on the right. The screenshots use Spanish labels.
- Open **Units** to search by name, colour or brigade, such as `B1`. The target icon centres the camera without selecting the unit.
- While drawing a road or river, choosing a unit centres the camera and keeps the path. With **Measure** active, choose two units from the list to measure between their centres.
- Drag to move freely or use **Place**. Enter offsets in centimetres or choose **Pick destination on the table**. Negative values move left or up on your screen. Check the distance, then confirm with **Move**. A brigade moves together.
- In a room, **Share** briefly shows others your measurement or spell template. This control is hidden during secret planning.

## Set up the table

1. Open **Armies**, choose an army and a points limit, then add troops and commanders. Review points, warnings and the break point. Send the list to the table and choose your side.
2. Open **Tabletop → Table** to choose a scenario, size, background and terrain. To draw a river or road, place points along its path. Drag a point to adjust a bend. Lock terrain once the table is ready.
3. **Grid** toggles the grid. **Troops** centres the view on an army. Use **+**, **−** and the percentage button to zoom or fit the board. The full-screen button keeps the controls available. Measurements stay in centimetres.

Choose **Table → Piece appearance → Miniatures** or **Named miniatures**. Look for a standard on generals and an aura on spellcasters. Riders keep their individual appearance. Open **Table → Gallery** to switch between the two sets. [Compare six armies and three different griffon riders](capturas/comparativa.png).

Turn on **Table → Top-down terrain in my view** for illustrated scenery. [View all 28 terrain types and six paths](capturas/escenografia.png). Each player can switch independently. The illustrations fit the existing boundaries and leave measurements unchanged.

Use the mouse wheel over the table or pinch with two fingers to zoom from 100% to 600%. Drag with two fingers to pan. Tap the percentage to fit the board. Distances and the other player's view stay unchanged.

### Manual sieges

Open **Armies → Prepare siege**, choose the scenario and role, then load one of the four 2,000-point examples or buy supplies. Select a purchase to assign it. In The Watchtower, place troops inside at triple cost or within 20 cm. Apply and save the list. Keep the list file private as it includes secret sally ports.

Choose **Board → Table → Scenarios → Sieges** and apply the matching map. Deploy each army, move troops into position and add sections manually. The map contains public terrain only. Purchases stay in the list. Resolve occupation, relief, damage and victory manually. For a field battle, keep troops only, switch maps and redeploy both armies.

### Terrain agreements

Unlock scenery and select a piece. Under **Piece → Terrain rules**, choose **Match artwork** or apply another terrain type. The scenario and battle retain that choice. **Marsh** follows the FAQ. **Marsh (table)** also admits cavalry and monsters. Place a **Ford** over the river so it covers the full crossing. Check oblique crossings by hand.

## First orders

Enable **Table → Battle Plans** to use this [optional command rule](https://warmaster.info/en/revolution/rules/command). It is off by default. You can also select it when setting up a Solo game. In a room, the host proposes changes.

In round one, each character on both sides gets +1 Command for their first order, up to 10 before penalties. For example, a Command 8 hero ordering a brigade 25 cm away needs 8 or less on 2D6 (+1 for Battle Plans and −1 for distance). The bonus appears in the preview and dice history. Rolling spends it even on a failure. Closing the preview keeps it available.

## Deploy in Solo

Manual deployment is selected by default. Move your troops before turn one, even when the computer goes first. Choose **Create brigade**, tap two to four units of your colour and group them. Open the formation preview to arrange them in a line, ranks or column. Apply the formation and press **Start battle**. Choose guided deployment for scouting and reserves or automatic deployment to skip setup.

On mobile the view starts over your troops. Computer players form brigades of two to four compatible units in contact when possible.

[Mobile deployment](capturas/solo-despliegue.png) · [Column preview](capturas/solo-columna.png)

## Play with another person

On a trusted home network, install Node and run these commands from the project directory on the host computer.

```sh
npm ci --prefix server
npm run lan --prefix server
```

Open the network address printed by the server. In **Tabletop → Files → Play online**, enter your name, select a side and choose **Create session**. Use **Copy link** to invite your opponent privately. They open the link and request a seat. Accept the request on the host screen. Keep the tab open to reconnect. Invitations expire after 15 minutes.

For hidden deployment, select **Secret deployment** before creating the room. Finish terrain first. Each player deploys their own units and chooses **Confirm plan**. Until all players confirm, each player sees only their own plan. The server stores every plan. After reveal, check the combined positions and resolve overlaps manually.

For three or four players, set the player count before creating the room. Send each person the private link for their colour and approve each request. Allies share a turn and can take turns issuing orders. If shared command is enabled, a general can order allied troops. Their owner still moves them.

GitHub Pages hosts the static app. For remote play, supply a reachable secure WebSocket room service. See the [server guide](SALAS.md) for configuration. Keep client and server versions in sync.

## Move and fight

The phase selector offers **Initiative → Home back → Orders → Move characters**. Going back keeps previous rolls and orders. **Move** remains available. When you select Orders or give your first order, the game records the positions used to check brigades. Resolve charges individually and keep the remaining units of the brigade in contact. Track character attachments manually.

Select a flying unit and open **Piece → Home back**. Roll once and close the animation. Choose a friendly character, check the proposed move and remaining gap, then confirm or stay put. The general [homing rule](https://warmaster.info/en/revolution/rules/flying-units) requires more than 20 cm from every friendly character at the start of command. Carrion have a distance exception. Fell Bats follow the usual distance rule. Confused flyers can home back but cannot receive orders that command phase. Check spell restrictions and alternative landing formations manually.

When evading, open **Charges → Options** to choose tied stands (own stand first), rotation and final formation. Check the travel of each stand and the final 5 cm clearance from enemies and combats before confirming.

Tap **Move** and select a unit. Tap its name to open **Profile**. Drag to move. The guide turns red beyond the suggested allowance. You can still place the unit. Use **Brigade** to select two to four friendly units, group them and preview line, ranks or column. For a charge choose **Charges**, select attacker and defender, review the approach and use **Charge**. Return to **Move** to handle exceptions.

| Shooting | Casting |
| --- | --- |
| ![Crossbowmen at 26 cm](capturas/shot-en.png) | ![A 30 cm beam and casting threshold](capturas/cast-en.png) |

- **Shoot** lets you tap an enemy or choose it from the list. Green lines indicate stands with estimated range and line of sight. Choose **Shoot** again to check dice, hit threshold and armour. Adjust for cover or special weapons and select **Roll**. Resolve armour before rolling again. Apply casualties and drive backs manually.
- **Magic** uses the selected unit as the origin. Check that the caster is eligible, choose a spell and tap a target or direction if prompted. **Back** lets you correct the template. Select **Cast**, check the modifier and roll. Resolve dispels and effects separately.
- **Dice → Combat helper** estimates attacks, saves, losses and retreat distance. Apply the result on the board. Check losses and break points in **Game** before **End turn**.

## Check a ruling

Open **Profile** to see frontage × depth in centimetres. War Mammoths, Stegadons, Screaming Bells and Bretonnian Trebuchets use 4 × 6 cm. Giants use 2 × 4 cm. Existing saves preserve the original footprint. Use **Piece → Stand size** to correct it, then check neighbouring stands.

Under **Length, break point and concession**, lock break points after deployment, including reserves. Set rounds to 0 for an unlimited game. A withdrawing side with more points draws. Conceding sets that side’s points to zero. You can still move pieces manually.

Choose **Optional rules** on the table or when starting Solo. For light cavalry evasion, enter a heading clockwise from north. Heavy cavalry with 4+ armour receives the extra penalty from the second order. March straight down a road in column for the road movement and command bonuses. Check bends and fords manually.

Select the affected troop when resolving a hero or wizard blunder. A roll of 1 penalises that troop for the rest of the battle. Confusion can coexist with combat and clears at the end of the unit’s own Command phase. Count supports before removing casualties. On a draw roll 3D6 once per side for the maximum fall back. Pursuit against the same enemy adds one attack plus one for each full 3 cm of retreat.

## Keep a record

Use the camera button to download the board. In **Files**, start a battle report before the first turn and download it as HTML when finished. Export the complete battle as JSON to continue on another device. Save the current game before importing a different one.
