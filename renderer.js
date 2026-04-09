let scene;
let camera;
let renderer;
let ball;
let batsman;
let batsmanBat;
let bowler;
let fielders = [];
let wicketKeeper;
let umpire;

let lastProcessedBallCount = 0;
let cinematicUntil = 0;
let cinematicMode = 'none';

let containerWidth = 0;
let containerHeight = 0;

let swipeStart = { x: 0, y: 0 };
let spaceHoldStart = 0;
let gamepadLatch = {
    a: false,
    x: false,
    y: false,
    b: false,
    lb: false,
    rb: false,
    start: false
};

function initScene() {
    const container = document.getElementById('gameCanvas3D');
    containerWidth = container.clientWidth || window.innerWidth;
    containerHeight = container.clientHeight || Math.max(480, window.innerHeight - 120);

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x96d7ff);
    scene.fog = new THREE.Fog(0x96d7ff, 80, 220);

    camera = new THREE.PerspectiveCamera(62, containerWidth / containerHeight, 0.1, 800);
    camera.position.set(0, 8.5, 14.5);
    camera.lookAt(0, 1.5, 0);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x446644, 0.9);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffffff, 1.05);
    sun.position.set(35, 55, 25);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    scene.add(sun);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(containerWidth, containerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x96d7ff, 1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    buildGround();
    buildActors();
    buildCrowd();

    window.addEventListener('resize', onResize);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    animate();
}

function buildGround() {
    const outfield = new THREE.Mesh(
        new THREE.CircleGeometry(85, 64),
        new THREE.MeshLambertMaterial({ color: 0x2e7026 })
    );
    outfield.rotation.x = -Math.PI / 2;
    outfield.receiveShadow = true;
    scene.add(outfield);

    const pitch = new THREE.Mesh(
        new THREE.PlaneGeometry(8, 40),
        new THREE.MeshLambertMaterial({ color: 0xc49a6c })
    );
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.z = -8;
    pitch.receiveShadow = true;
    scene.add(pitch);

    const linesMat = new THREE.LineBasicMaterial({ color: 0xffffff });
    const creasePoints = [new THREE.Vector3(-4.5, 0.03, 5), new THREE.Vector3(4.5, 0.03, 5)];
    const crease = new THREE.Line(new THREE.BufferGeometry().setFromPoints(creasePoints), linesMat);
    scene.add(crease);

    const boundaryPoints = [
        new THREE.Vector3(-28, 0.05, 32),
        new THREE.Vector3(28, 0.05, 32),
        new THREE.Vector3(28, 0.05, -48),
        new THREE.Vector3(-28, 0.05, -48),
        new THREE.Vector3(-28, 0.05, 32)
    ];
    const boundary = new THREE.Line(new THREE.BufferGeometry().setFromPoints(boundaryPoints), linesMat);
    scene.add(boundary);

    ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 18, 18),
        new THREE.MeshStandardMaterial({ color: 0xc3312f, roughness: 0.4, metalness: 0.12 })
    );
    ball.castShadow = true;
    ball.position.set(0, 2, -34);
    scene.add(ball);
}

function buildActors() {
    const makePlayer = (bodyColor) => {
        const g = new THREE.Group();

        const torso = new THREE.Mesh(
            new THREE.CylinderGeometry(0.38, 0.45, 1.55, 12),
            new THREE.MeshStandardMaterial({ color: bodyColor })
        );
        torso.castShadow = true;
        g.add(torso);

        const head = new THREE.Mesh(
            new THREE.SphereGeometry(0.24, 16, 16),
            new THREE.MeshStandardMaterial({ color: 0xf4c89b })
        );
        head.position.y = 1;
        head.castShadow = true;
        g.add(head);

        const limbMat = new THREE.MeshStandardMaterial({ color: bodyColor });

        const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.75, 10), limbMat);
        leftArm.position.set(-0.42, 0.45, 0);
        leftArm.rotation.z = 0.35;
        g.add(leftArm);

        const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.75, 10), limbMat);
        rightArm.position.set(0.42, 0.45, 0);
        rightArm.rotation.z = -0.35;
        g.add(rightArm);

        const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.85, 10), limbMat);
        leftLeg.position.set(-0.17, -0.8, 0);
        g.add(leftLeg);

        const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.85, 10), limbMat);
        rightLeg.position.set(0.17, -0.8, 0);
        g.add(rightLeg);

        g.scale.set(1.45, 1.45, 1.45);

        return g;
    };

    batsman = makePlayer(0x2050d8);
    batsman.position.set(0, 0, 5);

    const bat = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 1.05, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x8f5f2d })
    );
    bat.position.set(0.36, 0.28, 0.05);
    bat.rotation.z = Math.PI / 4;
    bat.castShadow = true;
    batsmanBat = bat;
    batsman.add(bat);

    scene.add(batsman);

    bowler = makePlayer(0xc92f2f);
    bowler.position.set(0, 0, -34);
    scene.add(bowler);

    const fielderPositions = [
        { x: 8, z: -14, color: 0x38ff7a },
        { x: -10, z: -16, color: 0x38ff7a },
        { x: 16, z: -5, color: 0x38ff7a },
        { x: -18, z: 7, color: 0x38ff7a },
        { x: 22, z: 4, color: 0x38ff7a },
        { x: -23, z: 1, color: 0x38ff7a }
    ];

    fielders = [];
    fielderPositions.forEach((pos) => {
        const fielder = makePlayer(pos.color);
        fielder.position.set(pos.x, 0, pos.z);
        scene.add(fielder);
        fielders.push(fielder);
    });

    wicketKeeper = makePlayer(0xffaa33);
    wicketKeeper.position.set(0, 0, 9.4);
    scene.add(wicketKeeper);

    umpire = makePlayer(0xffffff);
    umpire.position.set(-3.4, 0, 4.2);
    umpire.rotation.y = 0.25;
    scene.add(umpire);
}

function buildCrowd() {
    const standGeo = new THREE.BoxGeometry(78, 16, 8);
    const standMat = new THREE.MeshLambertMaterial({ color: 0x697585 });

    const top = new THREE.Mesh(standGeo, standMat);
    top.position.set(0, 8, -60);
    scene.add(top);

    const bottom = new THREE.Mesh(standGeo, standMat);
    bottom.position.set(0, 8, 46);
    scene.add(bottom);

    const crowdPos = [];
    for (let i = 0; i < 350; i += 1) {
        crowdPos.push((Math.random() - 0.5) * 74, 10 + Math.random() * 7, -58 + Math.random() * 106);
    }
    const crowdGeo = new THREE.BufferGeometry();
    crowdGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(crowdPos), 3));
    const crowd = new THREE.Points(crowdGeo, new THREE.PointsMaterial({ color: 0xffcf4a, size: 0.75 }));
    scene.add(crowd);
}

function onResize() {
    if (!renderer || !camera) return;
    const el = document.getElementById('gameCanvas3D');
    containerWidth = el.clientWidth;
    containerHeight = el.clientHeight;
    camera.aspect = containerWidth / containerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(containerWidth, containerHeight);
}

function onMouseDown(event) {
    swipeStart.x = event.clientX;
    swipeStart.y = event.clientY;
}

function onMouseUp(event) {
    const hud = game.getHudData();
    if (!game.ballInPlay || !game.isUserBattingNow()) return;

    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 12) return;

    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    let shotType = 'DRIVE';

    if (angle < -50) shotType = 'PULL';
    if (angle > 45) shotType = 'CUT';

    const timing = Math.max(40, Math.min(100, 40 + dist / 3));
    game.userPlayShot(shotType, timing);
    updateHUD();

    if (hud.state === INNING_STATE.USER_BATTING) {
        flashShot(`${shotType} ${Math.round(timing)}%`);
    }
}

function onKeyDown(event) {
    if (event.repeat) return;

    const k = event.key.toUpperCase();

    if (k === ' ') {
        event.preventDefault();
        spaceHoldStart = Date.now();
        showPowerBar(true, 8);
        return;
    }

    if (k === '1') game.selectDelivery('FAST');
    if (k === '2') game.selectDelivery('SPIN');
    if (k === '3') game.selectDelivery('SWING');

    if (k === 'Q') game.armPowerUp('superShot');
    if (k === 'E') game.armPowerUp('fastBowl');
    if (k === 'R') game.armPowerUp('fieldBoost');

    if (k === 'D' && game.isUserBattingNow() && game.ballInPlay) game.userPlayShot('DRIVE', 86 + Math.random() * 10);
    if (k === 'P' && game.isUserBattingNow() && game.ballInPlay) game.userPlayShot('PULL', 82 + Math.random() * 13);
    if (k === 'C' && game.isUserBattingNow() && game.ballInPlay) game.userPlayShot('CUT', 80 + Math.random() * 14);
    if (k === 'X' && game.isUserBattingNow() && game.ballInPlay) game.userPlayShot('DEFENSE', 72 + Math.random() * 12);

    game.tryFieldingAction(k);
    updateHUD();
}

function onKeyUp(event) {
    if (event.key !== ' ') return;
    event.preventDefault();

    if (!game.canStartNextBall()) {
        showPowerBar(false, 0);
        return;
    }

    const held = Math.max(0, Date.now() - spaceHoldStart);
    const power = Math.max(0.45, Math.min(1, held / 950));

    let delivery = null;
    if (!game.isUserBowlingNow()) {
        delivery = game.aiChooseDelivery();
    }

    game.startBall(power, delivery);
    showPowerBar(false, 0);
    updateHUD();
}

function animate() {
    requestAnimationFrame(animate);

    pollGamepad();

    if (game.ballInPlay) {
        updateBallPhysics();
        game.aiPlayShotIfNeeded();
        game.resolvePromptTimeout();
    }

    updateHighlightState();

    updatePlayerMotion();

    updatePowerBarAnimation();
    updateCamera();

    if (ball) {
        ball.position.set(game.ballPosition.x, game.ballPosition.y, game.ballPosition.z);
    }

    if (renderer && scene && camera) renderer.render(scene, camera);
}

function updateHighlightState() {
    const totalBalls = game.innings.user.balls + game.innings.opponent.balls;
    if (totalBalls <= lastProcessedBallCount) return;

    lastProcessedBallCount = totalBalls;

    if (!game.lastBall) return;

    if (game.lastBall.out) {
        cinematicMode = 'wicket';
        cinematicUntil = Date.now() + 1000;
    } else if (game.lastBall.runs >= 4) {
        cinematicMode = 'boundary';
        cinematicUntil = Date.now() + 1200;
    }
}

function updatePlayerMotion() {
    const t = Date.now() * 0.003;
    const now = Date.now();

    if (batsman) {
        batsman.position.y = 0.05 + Math.sin(t) * 0.05;
        batsman.rotation.y = Math.sin(t * 0.8) * 0.06;
        batsman.rotation.z = game.ballHit ? Math.sin(t * 8) * 0.12 : 0;

        if (batsmanBat) {
            if (game.batSwingUntil && now < game.batSwingUntil) {
                const phase = 1 - (game.batSwingUntil - now) / 360;
                const shot = game.lastShotType || 'drive';

                if (shot === 'pull') {
                    batsmanBat.rotation.y = -1.5 * Math.sin(phase * Math.PI);
                    batsmanBat.rotation.z = Math.PI / 4 - 0.28 * Math.sin(phase * Math.PI);
                } else if (shot === 'cut') {
                    batsmanBat.rotation.y = -0.65 * Math.sin(phase * Math.PI);
                    batsmanBat.rotation.z = Math.PI / 4 - 0.75 * Math.sin(phase * Math.PI);
                } else if (shot === 'defense') {
                    batsmanBat.rotation.y = -0.35 * Math.sin(phase * Math.PI);
                    batsmanBat.rotation.z = Math.PI / 4 - 0.18 * Math.sin(phase * Math.PI);
                } else {
                    batsmanBat.rotation.y = -1.15 * Math.sin(phase * Math.PI);
                    batsmanBat.rotation.z = Math.PI / 4 - 0.48 * Math.sin(phase * Math.PI);
                }
            } else {
                batsmanBat.rotation.y = 0;
                batsmanBat.rotation.z = Math.PI / 4;
            }
        }
    }

    if (bowler) {
        bowler.position.y = 0.03 + Math.sin(t + 1.2) * 0.03;
        bowler.rotation.y = Math.sin(t * 0.9 + 0.7) * 0.05;
        bowler.position.z = -34 + Math.sin(t * 0.7) * 0.25;

        if (game.bowlRunupUntil && now < game.bowlRunupUntil) {
            const p = 1 - (game.bowlRunupUntil - now) / 550;
            bowler.position.z = -34 + p * 6.5;
            bowler.rotation.x = -0.18 + 0.36 * p;
        } else {
            bowler.rotation.x = 0;
        }
    }

    if (ball && !game.ballInPlay) {
        ball.position.y = 2 + Math.sin(t * 1.6) * 0.05;
    }

    if (fielders.length) {
        fielders.forEach((fielder, index) => {
            const wiggle = Math.sin(t + index) * 0.08;
            if (game.ballInPlay && game.ballHit) {
                const targetX = game.ballPosition.x;
                const targetZ = game.ballPosition.z;
                fielder.position.x += (targetX - fielder.position.x) * 0.02;
                fielder.position.z += (targetZ - fielder.position.z) * 0.015;
                fielder.rotation.x = Math.sin(t * 10 + index) * 0.12;
            } else {
                fielder.position.y = wiggle * 0.12;
                fielder.rotation.x = 0;
            }
            fielder.rotation.y = wiggle * 0.8;
        });
    }

    if (wicketKeeper) {
        wicketKeeper.position.y = 0.06 + Math.sin(t * 1.5 + 1) * 0.03;
        wicketKeeper.rotation.y = Math.sin(t * 1.2) * 0.08;
        wicketKeeper.rotation.x = game.ballInPlay ? 0.05 : 0;
    }

    if (umpire) {
        umpire.position.y = 0.05 + Math.sin(t * 0.75 + 2) * 0.02;
        umpire.rotation.y = Math.sin(t * 0.4) * 0.05;
    }
}

function updateBallPhysics() {
    const dt = 0.016;

    game.ballVelocity.x += Math.sin(Date.now() * 0.002) * game.ballSpin * dt;
    game.ballVelocity.y -= 9.8 * 0.12 * dt;

    game.ballPosition.x += game.ballVelocity.x * dt;
    game.ballPosition.y += game.ballVelocity.y * dt;
    game.ballPosition.z += game.ballVelocity.z * dt;

    if (game.ballPosition.y <= 0.32 && game.ballVelocity.y < 0) {
        game.ballPosition.y = 0.32;
        game.ballVelocity.y *= -0.48;
        game.ballVelocity.x *= 0.9;
    }

    if (game.isUserBattingNow() && game.ballPosition.z > 2.9 && game.ballPosition.z < 7.1) {
        const zone = document.getElementById('shotIndicator');
        const normalized = 100 - Math.min(100, Math.abs(game.ballPosition.z - 5) * 40);
        zone.innerHTML = `<div style="font-size:19px;color:#7dffd9;text-shadow:0 0 10px #00ff88;">Timing Window ${Math.floor(normalized)}%</div>`;
    }

    const ballExpired = game.ballFlightEndsAt && Date.now() > game.ballFlightEndsAt;
    if (ballExpired || game.ballPosition.z > 36 || game.ballPosition.z < -50 || Math.abs(game.ballPosition.x) > 45 || game.ballPosition.y < -2) {
        if (game.ballInPlay) {
            game.finishBall();
        }
        game.ballInPlay = false;
    }
}

function updateCamera() {
    if (!camera) return;

    const now = Date.now();

    if (cinematicMode && now < cinematicUntil) {
        if (cinematicMode === 'wicket') {
            camera.position.x += ((game.ballPosition.x * 0.22 + 1.6) - camera.position.x) * 0.1;
            camera.position.y += (6.6 - camera.position.y) * 0.08;
            camera.position.z += ((game.ballPosition.z * 0.2 + 8.5) - camera.position.z) * 0.1;
        } else {
            camera.position.x += ((game.ballPosition.x * 0.5) - camera.position.x) * 0.08;
            camera.position.y += (5.5 - camera.position.y) * 0.08;
            camera.position.z += ((game.ballPosition.z * 0.3 + 10.5) - camera.position.z) * 0.08;
        }
        camera.lookAt(game.ballPosition.x * 0.3, 1.8, game.ballPosition.z * 0.24);
        return;
    }

    if (cinematicMode && now >= cinematicUntil) {
        cinematicMode = null;
    }

    if (game.ballInPlay) {
        camera.position.x += (game.ballPosition.x * 0.2 - camera.position.x) * 0.06;
        camera.position.z += (Math.max(13, game.ballPosition.z * 0.34 + 12) - camera.position.z) * 0.06;
    } else {
        camera.position.x += (0 - camera.position.x) * 0.05;
        camera.position.z += (18 - camera.position.z) * 0.05;
    }

    camera.lookAt(0, 2, 0);
}

function flashShot(text) {
    const el = document.getElementById('shotIndicator');
    el.innerHTML = `<div style="font-size:20px;color:#ffdd66;text-shadow:0 0 8px #ffaa00;">${text}</div>`;
    setTimeout(() => {
        el.innerHTML = '';
    }, 700);
}

let powerBarLive = false;
function showPowerBar(show, pct) {
    const wrap = document.getElementById('powerBarContainer');
    const bar = document.getElementById('powerBar');
    powerBarLive = show;
    wrap.style.display = show ? 'block' : 'none';
    bar.style.width = `${pct}%`;
}

function updatePowerBarAnimation() {
    if (!powerBarLive) return;
    const held = Math.max(0, Date.now() - spaceHoldStart);
    const pct = Math.max(8, Math.min(100, (held / 950) * 100));
    const bar = document.getElementById('powerBar');
    bar.style.width = `${pct}%`;
}

function pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && pads[0];
    if (!pad) return;

    const press = (index, latchKey, callback) => {
        const down = !!(pad.buttons[index] && pad.buttons[index].pressed);
        if (down && !gamepadLatch[latchKey]) callback();
        gamepadLatch[latchKey] = down;
    };

    press(0, 'a', () => {
        if (game.canStartNextBall()) {
            const delivery = game.isUserBowlingNow() ? null : game.aiChooseDelivery();
            game.startBall(0.78, delivery);
            updateHUD();
        }
    });

    press(2, 'x', () => {
        if (game.isUserBattingNow() && game.ballInPlay) {
            game.userPlayShot('CUT', 87);
            updateHUD();
        }
    });

    press(3, 'y', () => {
        if (game.isUserBattingNow() && game.ballInPlay) {
            game.userPlayShot('DRIVE', 90);
            updateHUD();
        }
    });

    press(1, 'b', () => {
        if (game.isUserBattingNow() && game.ballInPlay) {
            game.userPlayShot('PULL', 84);
            updateHUD();
        }
    });

    press(4, 'lb', () => {
        game.armPowerUp('superShot');
        updateHUD();
    });

    press(5, 'rb', () => {
        game.armPowerUp('fastBowl');
        updateHUD();
    });

    press(9, 'start', () => {
        if (game.state === GAME_STATE.MATCH_END) {
            const mode = game.gameMode;
            const diff = game.difficulty;
            game.startMatch(mode, diff);
            showGame();
        }
    });
}

function updateHUD() {
    const hud = game.getHudData();

    document.getElementById('battingTeam').textContent = hud.battingLabel;
    document.getElementById('battingScore').textContent = `${hud.batting.runs}/${hud.batting.wickets}`;

    document.getElementById('bowlingTeam').textContent = hud.bowlingLabel;
    document.getElementById('bowlingScore').textContent = `${hud.bowling.runs}/${hud.bowling.wickets}`;

    document.getElementById('ballInfo').textContent = `Ball: ${hud.batting.balls}/${BALLS_PER_INNING}`;

    const phaseText = hud.state === INNING_STATE.USER_BATTING ? 'YOU BATTING'
        : hud.state === INNING_STATE.USER_BOWLING ? 'YOU BOWLING'
        : hud.state === INNING_STATE.P2_BATTING ? 'P2 BATTING' : 'P1 BOWLING';

    const needed = hud.needed !== null ? ` | Need ${hud.needed} from ${hud.ballsLeft}` : '';
    document.getElementById('phaseInfo').textContent = `${phaseText}${needed}`;

    document.getElementById('controlText').textContent = hud.state === INNING_STATE.USER_BATTING
        ? 'Hold SPACE and release to set bowling speed | Swipe or D/P/C/X to hit | Q super shot | 1/2/3 ball type'
        : 'Hold SPACE and release to bowl faster/slower | 1 Fast 2 Spin 3 Swing | F/G/H field prompt | E/R bowling boosts';

    document.getElementById('eventLog').innerHTML = game.eventLog.map((e) => `<div class="event-item ${e.type}">${e.message}</div>`).join('');

    const fieldPrompt = document.getElementById('fieldPrompt');
    if (game.fieldingPrompt.active) {
        fieldPrompt.textContent = `DIVE NOW: ${game.fieldingPrompt.key}`;
        fieldPrompt.style.display = 'block';
    } else {
        fieldPrompt.style.display = 'none';
    }

    const meta = document.getElementById('metaPanel');
    const stats = game.getStatsSnapshot();
    meta.innerHTML = `
        <div>Level ${stats.level}</div>
        <div>XP ${stats.xp}</div>
        <div>Coins ${stats.coins}</div>
        <div>Streak ${stats.streak}d</div>
    `;

    const power = document.getElementById('powerupsPanel');
    power.innerHTML = `
        <div>Bat PU: Q Super(${hud.powerUps.batting.superShot})</div>
        <div>Bowl PU: E Fast(${hud.powerUps.bowling.fastBowl}) R Field(${hud.powerUps.bowling.fieldBoost})</div>
        <div>Delivery: ${hud.deliveryType}</div>
        <div>Challenge: ${stats.challenge.completed ? 'Done' : 'Open'}</div>
    `;
}

function showMenu(menuId) {
    document.querySelectorAll('.menu').forEach((m) => m.classList.add('hidden'));
    document.getElementById(menuId).classList.remove('hidden');
    document.getElementById('gameContainer').classList.add('hidden');
}

function showGame() {
    document.querySelectorAll('.menu').forEach((m) => m.classList.add('hidden'));
    document.getElementById('gameContainer').classList.remove('hidden');

    if (!renderer) {
        setTimeout(() => {
            initScene();
            onResize();
            updateHUD();
        }, 50);
        return;
    }

    onResize();
    updateHUD();
}

function showMatchEnd() {
    const summary = game.getSummary();
    const rewards = summary.rewards || { xpGain: 0, coinGain: 0, unlocks: [], achievements: [] };

    document.getElementById('matchResult').innerHTML = `
        <h2>${summary.winnerText}</h2>
        <p>Margin: ${summary.margin}</p>
    `;

    document.getElementById('matchStats').innerHTML = `
        <div class="stat-row"><span class="stat-label">Your Score</span><span class="stat-value">${summary.user.runs}/${summary.user.wickets}</span></div>
        <div class="stat-row"><span class="stat-label">Opponent</span><span class="stat-value">${summary.opponent.runs}/${summary.opponent.wickets}</span></div>
        <div class="stat-row"><span class="stat-label">XP Gained</span><span class="stat-value">+${rewards.xpGain}</span></div>
        <div class="stat-row"><span class="stat-label">Coins Gained</span><span class="stat-value">+${rewards.coinGain}</span></div>
        <div class="stat-row"><span class="stat-label">Weekly Rank</span><span class="stat-value">${summary.progression.weeklyTournament.rank}</span></div>
        <div class="stat-row"><span class="stat-label">Unlocks</span><span class="stat-value">${rewards.unlocks.length ? rewards.unlocks.join(', ') : 'None'}</span></div>
        <div class="stat-row"><span class="stat-label">Achievements</span><span class="stat-value">${rewards.achievements.length ? rewards.achievements.join(', ') : 'None'}</span></div>
    `;

    document.querySelectorAll('.menu').forEach((m) => m.classList.add('hidden'));
    document.getElementById('matchEndScreen').classList.remove('hidden');
}

function showStats() {
    const s = game.getStatsSnapshot();
    document.getElementById('statsContent').innerHTML = `
        <div class="stat-row"><span class="stat-label">Level</span><span class="stat-value">${s.level}</span></div>
        <div class="stat-row"><span class="stat-label">Total Matches</span><span class="stat-value">${s.matches}</span></div>
        <div class="stat-row"><span class="stat-label">Wins</span><span class="stat-value">${s.wins}</span></div>
        <div class="stat-row"><span class="stat-label">Best Score</span><span class="stat-value">${s.bestScore}</span></div>
        <div class="stat-row"><span class="stat-label">Coins</span><span class="stat-value">${s.coins}</span></div>
        <div class="stat-row"><span class="stat-label">Daily Challenge</span><span class="stat-value">${s.challenge.completed ? 'Completed' : s.challenge.description}</span></div>
        <div class="stat-row"><span class="stat-label">Weekly Tournament</span><span class="stat-value">${s.tournament.rank} (${s.tournament.points} pts)</span></div>
        <div class="stat-row"><span class="stat-label">Bats</span><span class="stat-value">${s.unlocked.bats.join(', ')}</span></div>
        <div class="stat-row"><span class="stat-label">Balls</span><span class="stat-value">${s.unlocked.balls.join(', ')}</span></div>
        <div class="stat-row"><span class="stat-label">Stadiums</span><span class="stat-value">${s.unlocked.stadiums.join(', ')}</span></div>
        <div class="stat-row"><span class="stat-label">Skins</span><span class="stat-value">${s.unlocked.skins.join(', ')}</span></div>
        <div class="stat-row"><span class="stat-label">Achievements</span><span class="stat-value">${s.achievements.length ? s.achievements.join(', ') : 'None yet'}</span></div>
    `;
    showMenu('statsScreen');
}

function bindUI() {
    document.getElementById('playBtn').addEventListener('click', () => showMenu('difficultyMenu'));

    document.getElementById('multiplayerBtn').addEventListener('click', () => {
        game.startMatch('multiplayer', 'medium');
        showGame();
    });

    document.getElementById('statsBtn').addEventListener('click', () => showStats());
    document.getElementById('backBtn').addEventListener('click', () => showMenu('mainMenu'));
    document.getElementById('backFromStatsBtn').addEventListener('click', () => showMenu('mainMenu'));

    document.querySelectorAll('.difficulty-btn').forEach((btn) => {
        btn.addEventListener('click', (ev) => {
            const difficulty = ev.currentTarget.dataset.difficulty;
            game.startMatch('ai', difficulty);
            showGame();
        });
    });

    document.getElementById('playAgainBtn').addEventListener('click', () => {
        game.startMatch(game.gameMode, game.difficulty);
        showGame();
    });

    document.getElementById('mainMenuBtn').addEventListener('click', () => {
        showMenu('mainMenu');
    });
}

setInterval(() => {
    if (game.state === GAME_STATE.MATCH_END) {
        showMatchEnd();
        game.state = GAME_STATE.MENU;
    }
    updateHUD();
}, 120);

window.addEventListener('load', () => {
    bindUI();
    showMenu('mainMenu');
    updateHUD();
});
