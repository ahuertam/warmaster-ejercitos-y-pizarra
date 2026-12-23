# Your first game

[Español](TUTORIAL.md) · [Open the app](https://ahuertam.github.io/warmaster-ejercitos-y-pizarra/)

Choose the UK flag at the top right. Each player can use a different language. For two devices on a local network, start the room server first and prepare the game at its address. Saved lists belong to the browser and site where you created them.

## Set up the table

1. Open **Armies**, choose an army and a points limit, then add troops and commanders. Review points, warnings and the break point. Send the list to the table and choose your side.
2. Open **Tabletop → Table** to choose a scenario, size, background and terrain. To draw a river or road, place points along its path. Drag a point to adjust a bend. Lock terrain once the table is ready.
3. **Grid** toggles the grid. **Troops** centres the view on an army. Use **+**, **−** and the percentage button to zoom or fit the board. The full-screen button keeps the controls available. Measurements stay in centimetres.

## Play with another person

On a trusted home network, install Node and run these commands from the project directory on the host computer.

```sh
npm ci --prefix server
npm run lan --prefix server
```

Open the network address printed by the server. In **Tabletop → Files → Play online**, enter your name, select a side and choose **Create session**. Use **Copy link** to invite your opponent privately. They open the link and request a seat. Accept the request on the host screen. Keep the tab open to reconnect. Invitations expire after 15 minutes.

For hidden deployment, select **Secret deployment** before creating the room. Finish terrain first. Each player deploys their own units and chooses **Confirm plan**. Until both confirm, only the room server stores both plans. Once both confirm, check the combined positions and resolve overlaps manually.

GitHub Pages hosts the static app. For remote play, supply a reachable secure WebSocket room service. See the [server guide](SALAS.md) for configuration. Keep client and server versions in sync.

## Move and fight

Tap **Move** and select a unit. Tap its name to open **Profile**. Drag to move. The guide turns red beyond the suggested allowance. You can still place the unit. Use **Brigade** to select two to four friendly units, group them and preview line, ranks or column. For a charge choose **Charges**, select attacker and defender, review the approach and use **Charge**. Return to **Move** to handle exceptions.

| Shooting | Casting |
| --- | --- |
| ![Crossbowmen at 26 cm](capturas/shot-en.png) | ![A 30 cm beam and casting threshold](capturas/cast-en.png) |

- **Shoot** lets you tap an enemy or choose it from the list. Green lines indicate stands with estimated range and line of sight. Choose **Shoot** again to check dice, hit threshold and armour. Adjust for cover or special weapons and select **Roll**. Resolve armour before rolling again. Apply casualties and drive backs manually.
- **Magic** uses the selected unit as the origin. Check that the caster is eligible, choose a spell and tap a target or direction if prompted. **Back** lets you correct the template. Select **Cast**, check the modifier and roll. Resolve dispels and effects separately.
- **Dice → Combat helper** estimates attacks, saves, losses and retreat distance. Apply the result on the board. Check losses and break points in **Game** before **End turn**.

## Keep a record

Use the camera button to download the board. In **Files**, start a battle report before the first turn and download it as HTML when finished. Export the complete battle as JSON to continue on another device. Save the current game before importing a different one.
