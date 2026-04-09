# Super Over PC - Quick Start Guide

## 🚀 Get Running in 5 Minutes

### Option A: EASIEST - Double-Click to Play (Windows Only)

1. **Double-click** `play.bat` in the project folder
2. Wait 30-60 seconds for dependencies to install
3. The game launches automatically!

---

### Option B: Command Line Setup

**Step 1: Install Node.js (One-time only)**

1. Download from: https://nodejs.org/
2. Install with default settings
3. Restart your computer
4. Verify installation by opening Command Prompt and typing:
   ```
   node --version
   ```
   You should see a version number like `v18.x.x`

**Step 2: Install Game Dependencies**

1. Open Command Prompt or PowerShell
2. Navigate to the game folder:
   ```
   cd c:\Users\htcuser_1\Documents\proj\crick
   ```
3. Install dependencies (only needed once):
   ```
   npm install
   ```
   This downloads game libraries. First time takes 2-5 minutes.

**Step 3: Launch the Game**

```
npm start
```

A window opens automatically. You're ready to play!

---

## ⚡ Playing the Game

### Main Menu
- **PLAY vs AI** → Select difficulty → Start match
- **LOCAL MULTIPLAYER** → Two-player on same machine
- **STATS** → View game statistics

### Batting

| Action | Control |
|--------|---------|
| Bowl ball | SPACEBAR |
| Drive shot | Mouse drag right OR press **D** |
| Pull/Hook | Mouse drag down OR press **P** |
| Cut shot | Mouse drag left OR press **C** |

**Timing is key!** Better timing = More power. Perfect timing (80-100%) = 6 runs!

### Match Flow
1. **Inning 1**: You bat for 6 balls
2. **Inning 2**: AI bats to chase your score
3. Winner = Higher score
4. Total time: 3-5 minutes per match

---

## 🛠️ Troubleshooting

### "npm is not recognized"
- Node.js not installed or not in PATH
- Solution: Reinstall Node.js, restart computer

### Game crashes on startup
1. Close command prompt
2. Delete `node_modules` folder
3. Run `npm install` again
4. Run `npm start`

### Graphics issues (black screen)
- Update GPU drivers
- Try running in Compatibility Mode:
  - Right-click the exe → Properties → Compatibility → Run this program in compatibility mode for Windows 10

### Slow performance
- Close other applications
- Lower screen resolution while playing
- Update GPU drivers

---

## 📦 Building Standalone .EXE

Once game runs perfectly, create a standalone installer:

```
npm run dist
```

This creates `Super Over PC.exe` in the `dist` folder.
Share this with friends—no Node.js installation needed!

---

## 🎮 Game Tips

1. **Master Timing**: Watch the "Timing %" indicator
2. **Risk/Reward**: Aggressive shots = higher scoring but riskier
3. **Difficulty Modes**:
   - Easy: Slow deliveries (practice mode)
   - Medium: Balanced gameplay
   - Hard: Lightning-fast bowls, spin variations
4. **Quick Matches**: Perfect for short gaming sessions

---

## 📁 Project Files

```
play.bat ........................... One-click launcher
index.html ......................... Game interface
game.js ............................ Game logic & physics
renderer.js ........................ 3D graphics
main.js ............................ Game launcher
package.json ....................... Dependencies list
README.md .......................... Full documentation
```

---

## ✅ You're All Set!

**Next Steps:**
1. Install Node.js if needed
2. Run `npm install` 
3. Run `npm start`
4. Enjoy the game!

Questions? See README.md for detailed information.

---

**Version**: 1.0.0  
**Made with**: Electron + Three.js  
**Platform**: Windows x64
