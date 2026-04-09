const GAME_STATE = {
    MENU: 'menu',
    LIVE: 'live',
    MATCH_END: 'matchEnd'
};

const INNING_STATE = {
    USER_BATTING: 'userBatting',
    USER_BOWLING: 'userBowling',
    P2_BATTING: 'p2Batting',
    P2_BOWLING: 'p2Bowling'
};

const DELIVERY_TYPES = {
    FAST: { name: 'Fast', speed: 154, swing: 0.08, bounce: 0.6 },
    SPIN: { name: 'Spin', speed: 118, swing: 0.6, bounce: 0.35 },
    SWING: { name: 'Swing', speed: 136, swing: 1.0, bounce: 0.45 }
};

const SHOT_TYPES = {
    DRIVE: { angle: 0.2, power: 1.05 },
    PULL: { angle: 0.85, power: 1.0 },
    CUT: { angle: -0.75, power: 0.98 },
    DEFENSE: { angle: 0.0, power: 0.35 }
};

const DIFFICULTY = {
    easy: { aiBat: 0.65, aiBowl: 0.55, wicketRisk: 0.75 },
    medium: { aiBat: 0.85, aiBowl: 0.8, wicketRisk: 1.0 },
    hard: { aiBat: 1.05, aiBowl: 1.05, wicketRisk: 1.2 }
};

const MAX_WICKETS = 2;
const BALLS_PER_INNING = 6;

class Progression {
    constructor() {
        this.key = 'superOverProgress';
        this.data = this.load();
    }

    load() {
        const raw = localStorage.getItem(this.key);
        const base = {
            xp: 0,
            coins: 0,
            totalMatches: 0,
            wins: 0,
            bestScore: 0,
            highestChase: 0,
            sixes: 0,
            loginStreak: 0,
            lastLoginDay: '',
            unlocked: {
                bats: ['Starter Willow'],
                balls: ['Classic Red'],
                stadiums: ['City Oval'],
                skins: ['Blue Kit']
            },
            achievements: {},
            dailyChallenge: {
                day: '',
                description: 'Score 18+ in one over',
                completed: false,
                reward: 150
            },
            weeklyTournament: {
                week: '',
                points: 0,
                rank: 'Rookie'
            }
        };

        if (!raw) {
            return base;
        }

        try {
            return { ...base, ...JSON.parse(raw) };
        } catch (_error) {
            return base;
        }
    }

    save() {
        localStorage.setItem(this.key, JSON.stringify(this.data));
    }

    currentDayKey() {
        const d = new Date();
        return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    }

    currentWeekKey() {
        const d = new Date();
        const firstJan = new Date(d.getFullYear(), 0, 1);
        const dayOfYear = Math.floor((d - firstJan) / 86400000);
        const week = Math.ceil((dayOfYear + firstJan.getDay() + 1) / 7);
        return `${d.getFullYear()}-W${week}`;
    }

    applyDailyLogin() {
        const today = this.currentDayKey();
        if (this.data.lastLoginDay === today) {
            return 0;
        }

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayKey = `${yesterday.getFullYear()}-${yesterday.getMonth() + 1}-${yesterday.getDate()}`;
        this.data.loginStreak = this.data.lastLoginDay === yesterdayKey ? this.data.loginStreak + 1 : 1;
        this.data.lastLoginDay = today;

        const streakBonus = Math.min(10 + this.data.loginStreak * 2, 40);
        this.data.coins += streakBonus;

        if (this.data.dailyChallenge.day !== today) {
            this.data.dailyChallenge = {
                day: today,
                description: 'Score 18+ in one over',
                completed: false,
                reward: 150
            };
        }

        this.save();
        return streakBonus;
    }

    getLevel() {
        return Math.floor(this.data.xp / 120) + 1;
    }

    unlockAtLevel(level) {
        const unlocks = [];
        const pushIfNew = (arr, item) => {
            if (!arr.includes(item)) {
                arr.push(item);
                unlocks.push(item);
            }
        };

        if (level >= 3) pushIfNew(this.data.unlocked.bats, 'Thunder Edge');
        if (level >= 4) pushIfNew(this.data.unlocked.balls, 'Swing Master');
        if (level >= 5) pushIfNew(this.data.unlocked.skins, 'Inferno Kit');
        if (level >= 6) pushIfNew(this.data.unlocked.stadiums, 'Harbor Dome');

        return unlocks;
    }

    registerAchievement(id, title) {
        if (!this.data.achievements[id]) {
            this.data.achievements[id] = {
                title,
                earnedAt: Date.now()
            };
            this.data.coins += 60;
            return true;
        }
        return false;
    }

    applyMatchResult(match) {
        const beforeLevel = this.getLevel();

        this.data.totalMatches += 1;
        if (match.userWon) this.data.wins += 1;
        this.data.bestScore = Math.max(this.data.bestScore, match.userRuns);
        if (match.userWon && match.chasedTarget) {
            this.data.highestChase = Math.max(this.data.highestChase, match.target);
        }

        this.data.sixes += match.userSixes;

        const xpGain = 45 + match.userRuns * 3 + (match.userWon ? 40 : 0) + (match.cleanOver ? 20 : 0);
        const coinGain = 25 + match.userRuns * 2 + (match.userWon ? 30 : 0);
        this.data.xp += xpGain;
        this.data.coins += coinGain;

        if (!this.data.dailyChallenge.completed && match.userRuns >= 18) {
            this.data.dailyChallenge.completed = true;
            this.data.coins += this.data.dailyChallenge.reward;
        }

        const week = this.currentWeekKey();
        if (this.data.weeklyTournament.week !== week) {
            this.data.weeklyTournament.week = week;
            this.data.weeklyTournament.points = 0;
            this.data.weeklyTournament.rank = 'Rookie';
        }

        this.data.weeklyTournament.points += match.userRuns + (match.userWon ? 10 : 0);
        const points = this.data.weeklyTournament.points;
        this.data.weeklyTournament.rank = points >= 140 ? 'Elite' : points >= 90 ? 'Pro' : points >= 45 ? 'Contender' : 'Rookie';

        const achievements = [];
        if (match.userWon && this.registerAchievement('first_win', 'First Victory')) achievements.push('First Victory');
        if (this.data.sixes >= 10 && this.registerAchievement('ten_sixes', '10 Sixes Club')) achievements.push('10 Sixes Club');
        if (match.userRuns >= 30 && this.registerAchievement('thirty_blast', '30+ Power Over')) achievements.push('30+ Power Over');
        if (this.data.loginStreak >= 7 && this.registerAchievement('streak_7', '7-Day Streak')) achievements.push('7-Day Streak');

        const afterLevel = this.getLevel();
        const unlocks = afterLevel > beforeLevel ? this.unlockAtLevel(afterLevel) : [];

        this.save();

        return {
            xpGain,
            coinGain,
            level: afterLevel,
            unlocks,
            achievements,
            streak: this.data.loginStreak,
            dailyCompleted: this.data.dailyChallenge.completed
        };
    }
}

class Game {
    constructor() {
        this.state = GAME_STATE.MENU;
        this.gameMode = 'ai';
        this.difficulty = 'medium';

        this.progression = new Progression();
        this.loginBonus = this.progression.applyDailyLogin();

        this.eventLog = [];
        this.matchRewards = null;
        this.lastEventMessage = '';
        this.lastEventTs = 0;

        this.resetMatch();
    }

    resetMatch() {
        this.currentInning = 1;
        this.inningState = INNING_STATE.USER_BATTING;
        this.lastInningState = this.inningState;

        this.innings = {
            user: { runs: 0, wickets: 0, balls: 0, sixes: 0 },
            opponent: { runs: 0, wickets: 0, balls: 0, sixes: 0 }
        };

        this.target = null;

        this.ballInPlay = false;
        this.ballHit = false;
        this.ballPosition = { x: 0, y: 1.9, z: -34 };
        this.ballVelocity = { x: 0, y: 0, z: 0 };
        this.ballSpin = 0;
        this.ballFlightEndsAt = 0;
        this.ballKph = 0;

        this.bowlRunupUntil = 0;
        this.batSwingUntil = 0;
        this.lastShotType = 'DRIVE';
        this.lastShotPower = 0;

        this.deliveryType = 'FAST';
        this.pendingRuns = 0;
        this.pendingOut = false;

        this.fieldingPrompt = {
            active: false,
            key: 'F',
            endsAt: 0,
            ballRunsBeforeSave: 0,
            resolved: false
        };

        this.nextBallAt = 0;

        this.powerUps = {
            user: {
                superShot: 1,
                fastBowl: 1,
                fieldBoost: 1,
                superShotArmed: false,
                fastBowlArmed: false,
                fieldBoostArmed: false
            },
            opponent: {
                superShot: 1,
                fastBowl: 1,
                fieldBoost: 1,
                superShotArmed: false,
                fastBowlArmed: false,
                fieldBoostArmed: false
            }
        };

        this.lastBall = null;
    }

    startMatch(gameMode, difficulty) {
        this.gameMode = gameMode;
        this.difficulty = difficulty;
        this.state = GAME_STATE.LIVE;
        this.eventLog = [];
        this.matchRewards = null;
        this.resetMatch();
        this.nextBallAt = Date.now() + 500;

        if (this.loginBonus > 0) {
            this.addEvent(`Daily streak bonus +${this.loginBonus} coins`, 'reward');
        }

        this.addEvent(`Daily challenge: ${this.progression.data.dailyChallenge.description}`, 'reward');
    }

    addEvent(message, type = 'normal') {
        const now = Date.now();
        // Avoid flooding the event log with repeated identical messages.
        if (this.lastEventMessage === message && now - this.lastEventTs < 700) {
            return;
        }

        this.lastEventMessage = message;
        this.lastEventTs = now;
        this.eventLog.push({ message, type, ts: Date.now() });
        if (this.eventLog.length > 8) this.eventLog.shift();
    }

    getBattingSide() {
        if (this.inningState === INNING_STATE.USER_BATTING || this.inningState === INNING_STATE.P2_BATTING) return 'user';
        return 'opponent';
    }

    getBowlingSide() {
        return this.getBattingSide() === 'user' ? 'opponent' : 'user';
    }

    isUserBattingNow() {
        return this.inningState === INNING_STATE.USER_BATTING;
    }

    isUserBowlingNow() {
        return this.inningState === INNING_STATE.USER_BOWLING;
    }

    selectDelivery(type) {
        if (DELIVERY_TYPES[type]) {
            this.deliveryType = type;
        }
    }

    armPowerUp(kind) {
        const side = this.isUserBattingNow() || this.isUserBowlingNow() ? this.powerUps.user : this.powerUps.opponent;
        if (kind === 'superShot' && side.superShot > 0) {
            if (side.superShotArmed) return false;
            side.superShotArmed = true;
            this.addEvent('Super Shot armed for next shot', 'reward');
            return true;
        }
        if (kind === 'fastBowl' && side.fastBowl > 0) {
            if (side.fastBowlArmed) return false;
            side.fastBowlArmed = true;
            this.addEvent('Fast Bowl boost armed', 'reward');
            return true;
        }
        if (kind === 'fieldBoost' && side.fieldBoost > 0) {
            if (side.fieldBoostArmed) return false;
            side.fieldBoostArmed = true;
            this.addEvent('Field Boost armed', 'reward');
            return true;
        }
        return false;
    }

    canStartNextBall() {
        if (this.ballInPlay) return false;
        if (this.state !== GAME_STATE.LIVE) return false;

        const batting = this.innings[this.getBattingSide()];
        if (batting.balls >= BALLS_PER_INNING || batting.wickets >= MAX_WICKETS) return false;

        if (this.currentInning === 2 && this.target !== null && batting.runs > this.target) return false;

        return true;
    }

    startBall(power = 0.72, chosenDelivery = null) {
        if (!this.canStartNextBall()) return null;

        const isUserBowling = this.isUserBowlingNow() || this.inningState === INNING_STATE.P2_BOWLING;
        const bowlingSideName = this.getBowlingSide();
        const battingSideName = this.getBattingSide();
        const bowlingPower = Math.max(0.45, Math.min(1, power));

        const deliveryPick = chosenDelivery || this.deliveryType || 'FAST';
        const chosen = DELIVERY_TYPES[deliveryPick] || DELIVERY_TYPES.FAST;
        let speed = chosen.speed * (0.74 + bowlingPower * 0.55);
        const sceneSpeed = speed * 0.18;

        const bowlingPowerUp = this.powerUps[bowlingSideName];
        if (bowlingPowerUp.fastBowlArmed) {
            speed *= 1.18;
            bowlingPowerUp.fastBowlArmed = false;
            bowlingPowerUp.fastBowl = Math.max(0, bowlingPowerUp.fastBowl - 1);
            this.addEvent('Fast Bowl activated!', 'reward');
        }

        const diff = DIFFICULTY[this.difficulty] || DIFFICULTY.medium;
        if (!isUserBowling) {
            speed *= 0.95 + diff.aiBowl * 0.07;
        }

        this.ballPosition = { x: 0, y: 2.05, z: -34 };
        this.ballVelocity = {
            x: (Math.random() - 0.5) * chosen.swing * 0.35,
            y: -0.12,
            z: sceneSpeed
        };
        this.ballSpin = chosen.swing * 0.06;
        this.ballHit = false;
        this.ballFlightEndsAt = Date.now() + 1800;
        this.ballKph = Math.round(speed);
        this.bowlRunupUntil = Date.now() + 550;

        this.ballInPlay = true;
        this.pendingRuns = 0;
        this.pendingOut = false;

        this.fieldingPrompt.active = false;
        this.fieldingPrompt.resolved = false;

        this.lastBall = {
            delivery: chosen.name,
            runs: 0,
            out: false,
            batting: battingSideName,
            speed: this.ballKph
        };

        this.addEvent(`${chosen.name} delivery at ${this.ballKph} kph`, 'normal');

        return this.lastBall;
    }

    aiChooseDelivery() {
        const r = Math.random();
        if (this.difficulty === 'hard') {
            if (r < 0.34) return 'SPIN';
            if (r < 0.66) return 'SWING';
            return 'FAST';
        }

        if (this.difficulty === 'easy') {
            if (r < 0.75) return 'FAST';
            if (r < 0.9) return 'SWING';
            return 'SPIN';
        }

        if (r < 0.5) return 'FAST';
        if (r < 0.78) return 'SWING';
        return 'SPIN';
    }

    aiChooseShot() {
        const batting = this.innings[this.getBattingSide()];
        const ballsLeft = BALLS_PER_INNING - batting.balls;
        const targetLeft = this.target !== null ? this.target + 1 - batting.runs : 0;

        const pressure = ballsLeft > 0 ? targetLeft / ballsLeft : 0;
        const diff = DIFFICULTY[this.difficulty] || DIFFICULTY.medium;

        let shot = 'DRIVE';
        if (pressure > 2.5) shot = Math.random() < 0.55 ? 'PULL' : 'DRIVE';
        if (pressure < 0.6) shot = Math.random() < 0.6 ? 'DEFENSE' : 'DRIVE';
        if (Math.random() < 0.2) shot = 'CUT';

        const timingBase = 74 + diff.aiBat * 14;
        const timing = timingBase + (Math.random() - 0.5) * 26;

        return { shot, timing };
    }

    userPlayShot(shotType, timingQuality) {
        if (!this.ballInPlay || !this.isUserBattingNow()) return null;
        return this.resolveShot(shotType, timingQuality, true);
    }

    aiPlayShotIfNeeded() {
        if (!this.ballInPlay) return null;
        if (this.isUserBattingNow()) return null;

        const inZone = this.ballPosition.z > 3.2 && this.ballPosition.z < 6.7;
        if (!inZone) return null;

        const choice = this.aiChooseShot();
        return this.resolveShot(choice.shot, choice.timing, false);
    }

    resolveShot(shotType, timingQuality, byUser) {
        const shot = SHOT_TYPES[shotType] || SHOT_TYPES.DEFENSE;
        const difficulty = DIFFICULTY[this.difficulty] || DIFFICULTY.medium;

        const timing = Math.max(0, Math.min(100, timingQuality));
        const ideal = 86;
        const timingDelta = Math.abs(timing - ideal);
        let contactScore = Math.max(0, 1 - timingDelta / 60);

        const paceFactor = Math.min(1.15, this.ballVelocity.z / 150);
        contactScore *= byUser ? 1 : difficulty.aiBat;
        contactScore *= (1.04 - paceFactor * 0.15);

        const badMissChance = Math.max(0.06, 0.42 - contactScore * 0.4) * difficulty.wicketRisk;

        const battingSide = this.getBattingSide();
        const battingPower = this.powerUps[battingSide];

        if (Math.random() < badMissChance) {
            this.pendingOut = true;
            this.pendingRuns = 0;
            this.finishBall();
            return { out: true, runs: 0 };
        }

        let power = shot.power * (0.65 + contactScore * 1.15);
        if (timing > 92) power *= 1.16;

        if (battingPower.superShotArmed) {
            power *= 1.32;
            battingPower.superShotArmed = false;
            battingPower.superShot = Math.max(0, battingPower.superShot - 1);
            this.addEvent('Super Shot activated!', 'reward');
        }

        const dir = shot.angle + (Math.random() - 0.5) * 0.18;
        const x = Math.sin(dir) * power * 18;
        const z = Math.cos(dir) * power * 28;
        const y = 2.1 + power * 3.1;

        this.ballVelocity = { x, y, z };
        this.ballHit = true;
        this.ballFlightEndsAt = Date.now() + 1300 + Math.floor(power * 500);
        this.batSwingUntil = Date.now() + 360;
        this.lastShotType = shotType;
        this.lastShotPower = power;

        const distance = Math.sqrt(x * x + z * z);
        let runs = 0;
        if (distance >= 25) runs = 6;
        else if (distance >= 18) runs = 4;
        else if (distance >= 11) runs = 2;
        else if (distance >= 6) runs = 1;

        this.pendingRuns = runs;

        const bowlingSide = this.getBowlingSide();
        const bowlingPowers = this.powerUps[bowlingSide];
        if (bowlingPowers.fieldBoostArmed && runs >= 2 && runs < 6) {
            this.pendingRuns = Math.max(1, runs - 1);
            bowlingPowers.fieldBoostArmed = false;
            bowlingPowers.fieldBoost = Math.max(0, bowlingPowers.fieldBoost - 1);
            this.addEvent('Field Boost saved a run', 'reward');
        }

        if ((this.isUserBowlingNow() || this.inningState === INNING_STATE.P2_BOWLING) && runs > 0 && runs < 6) {
            this.spawnFieldingPrompt(runs);
        }

        this.addEvent(`${byUser ? 'You' : 'AI'} timed a ${shotType} shot`, 'normal');
        return { out: false, runs };
    }

    spawnFieldingPrompt(runs) {
        const keys = ['F', 'G', 'H'];
        const key = keys[Math.floor(Math.random() * keys.length)];
        this.fieldingPrompt = {
            active: true,
            key,
            endsAt: Date.now() + 1150,
            ballRunsBeforeSave: runs,
            resolved: false
        };
        this.addEvent(`Field chance! Press ${key}`, 'normal');
    }

    tryFieldingAction(key) {
        if (!this.fieldingPrompt.active || this.fieldingPrompt.resolved) return false;
        if (Date.now() > this.fieldingPrompt.endsAt) return false;

        if (key.toUpperCase() === this.fieldingPrompt.key) {
            this.fieldingPrompt.resolved = true;
            this.fieldingPrompt.active = false;
            if (Math.random() < 0.18) {
                this.pendingOut = true;
                this.pendingRuns = 0;
                this.addEvent('Direct hit run-out!', 'wicket');
            } else {
                this.pendingRuns = Math.max(0, this.pendingRuns - 1);
                this.addEvent('Great stop! Saved 1 run', 'normal');
            }
            return true;
        }

        return false;
    }

    resolvePromptTimeout() {
        if (this.fieldingPrompt.active && Date.now() > this.fieldingPrompt.endsAt) {
            this.fieldingPrompt.active = false;
        }
    }

    finishBall() {
        const battingSideName = this.getBattingSide();
        const inning = this.innings[battingSideName];

        if (this.pendingOut) {
            inning.wickets += 1;
            this.addEvent('WICKET!', 'wicket');
        } else {
            inning.runs += this.pendingRuns;
            if (this.pendingRuns === 6) inning.sixes += 1;

            if (this.pendingRuns === 6) this.addEvent('SIX!', 'boundary');
            else if (this.pendingRuns === 4) this.addEvent('FOUR!', 'boundary');
            else if (this.pendingRuns === 0) this.addEvent('Dot ball', 'normal');
            else this.addEvent(`${this.pendingRuns} run${this.pendingRuns > 1 ? 's' : ''}`, 'normal');
        }

        inning.balls += 1;
        this.ballInPlay = false;

        if (this.state === GAME_STATE.LIVE) {
            this.nextBallAt = Date.now() + 900;
        }

        if (this.lastBall) {
            this.lastBall.runs = this.pendingRuns;
            this.lastBall.out = this.pendingOut;
        }

        this.pendingOut = false;
        this.pendingRuns = 0;

        this.evaluateInningFlow();
    }

    evaluateInningFlow() {
        const battingSideName = this.getBattingSide();
        const inning = this.innings[battingSideName];

        const chaseDone = this.currentInning === 2 && this.target !== null && inning.runs > this.target;
        const inningDone = inning.balls >= BALLS_PER_INNING || inning.wickets >= MAX_WICKETS || chaseDone;

        if (!inningDone) return;

        if (this.currentInning === 1) {
            this.target = this.innings.user.runs;
            this.currentInning = 2;

            if (this.gameMode === 'multiplayer') {
                this.inningState = INNING_STATE.P2_BATTING;
            } else {
                this.inningState = INNING_STATE.USER_BOWLING;
            }

            this.addEvent(`Innings break: Target is ${this.target + 1}`, 'reward');
            return;
        }

        this.endMatch();
    }

    tick() {
        // Manual pace control: user starts each delivery with SPACE hold/release.
        if (this.state !== GAME_STATE.LIVE) return;
    }

    endMatch() {
        this.state = GAME_STATE.MATCH_END;

        const userRuns = this.innings.user.runs;
        const opponentRuns = this.innings.opponent.runs;
        const userWon = userRuns > opponentRuns;
        const chasedTarget = this.currentInning === 2 && this.innings.user.runs > this.target;
        const cleanOver = this.innings.opponent.wickets >= 1;

        this.matchRewards = this.progression.applyMatchResult({
            userRuns,
            opponentRuns,
            target: this.target || 0,
            userWon,
            chasedTarget,
            userSixes: this.innings.user.sixes,
            cleanOver
        });
    }

    getSummary() {
        const userRuns = this.innings.user.runs;
        const opponentRuns = this.innings.opponent.runs;
        const draw = userRuns === opponentRuns;

        let winnerText = 'Match Tied';
        if (!draw) {
            if (userRuns > opponentRuns) {
                winnerText = this.gameMode === 'multiplayer' ? 'Player 1 Wins' : 'You Win';
            } else {
                winnerText = this.gameMode === 'multiplayer' ? 'Player 2 Wins' : 'AI Wins';
            }
        }

        return {
            winnerText,
            margin: Math.abs(userRuns - opponentRuns),
            user: this.innings.user,
            opponent: this.innings.opponent,
            target: this.target,
            rewards: this.matchRewards,
            progression: this.progression.data
        };
    }

    getHudData() {
        const battingSideName = this.getBattingSide();
        const bowlingSideName = this.getBowlingSide();

        const batting = this.innings[battingSideName];
        const bowling = this.innings[bowlingSideName];

        const battingLabel =
            this.inningState === INNING_STATE.USER_BATTING ? 'YOU' :
            this.inningState === INNING_STATE.USER_BOWLING ? 'AI' :
            this.inningState === INNING_STATE.P2_BATTING ? 'PLAYER 2' : 'PLAYER 1';

        const bowlingLabel =
            battingLabel === 'YOU' ? 'AI' :
            battingLabel === 'AI' ? 'YOU' :
            battingLabel === 'PLAYER 2' ? 'PLAYER 1' : 'PLAYER 2';

        const ballsLeft = BALLS_PER_INNING - batting.balls;
        const needed = this.currentInning === 2 && this.target !== null ? Math.max(0, this.target + 1 - batting.runs) : null;

        return {
            battingLabel,
            bowlingLabel,
            batting,
            bowling,
            inning: this.currentInning,
            ballsLeft,
            needed,
            state: this.inningState,
            deliveryType: this.deliveryType,
            powerUps: {
                batting: this.powerUps[battingSideName],
                bowling: this.powerUps[bowlingSideName]
            }
        };
    }

    getStatsSnapshot() {
        const p = this.progression.data;
        return {
            level: this.progression.getLevel(),
            xp: p.xp,
            coins: p.coins,
            matches: p.totalMatches,
            wins: p.wins,
            bestScore: p.bestScore,
            streak: p.loginStreak,
            challenge: p.dailyChallenge,
            tournament: p.weeklyTournament,
            unlocked: p.unlocked,
            achievements: Object.values(p.achievements).map((a) => a.title)
        };
    }
}

const game = new Game();
