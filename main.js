import * as THREE from 'three';
// --- Audio System ---
const soundManager = {
    // Seek and Destroy - Using a high-availability version
    bgm: new Audio('https://files.freemusicarchive.org/storage-freemusicarchive-org/music/WFMU/Broke_For_Free/Directionless_EP/Broke_For_Free_-_01_-_Night_Owl.mp3'),
    // Weapon sounds - using Pixabay links which are CORS-friendly and reliable
    gunshot: new Audio('https://cdn.pixabay.com/audio/2022/03/10/audio_c3507026df.mp3'),
    awpShot: new Audio('https://cdn.pixabay.com/audio/2022/03/10/audio_f52367d60e.mp3'),
    reload: new Audio('https://cdn.pixabay.com/audio/2022/03/10/audio_b7b958e0a1.mp3')
};
// Preload sounds with improved diagnostics
Object.entries(soundManager).forEach(([name, audio]) => {
    // Removed crossOrigin 'anonymous' as it was failing on SoundJay
    audio.load();
    audio.addEventListener('canplaythrough', () => console.log(`Audio Ready: ${name}`), { once: true });
    audio.addEventListener('error', () => {
        console.error(`Audio Failed (${name}). Trying fallback source...`);
        // Fallback for BGM if main fails
        if (name === 'bgm') audio.src = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';
    });
});
soundManager.bgm.loop = true;
soundManager.bgm.volume = 0.4;

const audioContext = new (window.AudioContext || window.webkitAudioContext)();
let audioUnlocked = false;

const playSFX = (sound) => {
    if (!sound) return;
    try {
        // Instead of cloning (which can fail if not loaded), reset and play
        sound.currentTime = 0;
        sound.play().catch(e => {
            console.warn("Audio playback delayed or failed:", e.message);
        });
    } catch (err) {
        console.error("SFX Error:", err);
    }
};

const unlockAudio = () => {
    if (audioUnlocked) return;
    audioUnlocked = true;
    console.log("Audio Unlocked");
    // Resume audio context if it was suspended
    if (audioContext.state === 'suspended') audioContext.resume();
    // Pre-play and pause all sounds to "warm them up"
    Object.values(soundManager).forEach(s => {
        s.play().then(() => {
            s.pause();
            s.currentTime = 0;
        }).catch(() => { });
    });
};
console.log("CS2 Advanced AI Loaded - V9 - Custom Scroll Sensitivity");
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// --- Weapon Skins Data (CS2 Style) ---
const weaponSkins = {
    'AK-47': {
        'Natural': { body: 0x333333, wood: 0x966F33, polymer: 0x1A1A1A, steel: 0x444444, chrome: 0xAAAAAA },
        'Neon Rider': { body: 0xFF00FF, wood: 0x00FFFF, polymer: 0x000000, steel: 0x00FFFF, chrome: 0xFF00FF, emissive: 0xFF1493, emissiveIntensity: 0.6 },
        'Empire': { body: 0xFFD700, wood: 0x000000, polymer: 0x111111, steel: 0xFFD700, chrome: 0xFFFFFF, emissive: 0xD4AF37, emissiveIntensity: 0.5 },
        'Bloodsport': { body: 0xCC0000, wood: 0x111111, polymer: 0x111111, steel: 0xCCCCCC, chrome: 0xFFFFFF, emissive: 0xAA0000, emissiveIntensity: 0.3 }
    },
    'AWP': {
        'Natural': { body: 0x3A4135, steel: 0x0F0F0F, polymer: 0x0A0A0A, olive: 0x3A4135, charcoal: 0x111111, chrome: 0xAAAAAA },
        'Dragon Lore': { body: 0xD4AF37, steel: 0x5D4037, polymer: 0x111111, olive: 0xFFD700, charcoal: 0x222222, chrome: 0xFFD700, emissive: 0xD4AF37, emissiveIntensity: 0.6 },
        'Hyperbeast': { body: 0xFF00FF, steel: 0x00FF00, polymer: 0x0000FF, olive: 0x8A2BE2, charcoal: 0x000000, chrome: 0xFFFFFF, emissive: 0xFF00FF, emissiveIntensity: 0.7 },
        'Asiimov': { body: 0xFFFFFF, steel: 0xFF8C00, polymer: 0x111111, olive: 0xCCCCCC, charcoal: 0x222222, chrome: 0xFFFFFF, emissive: 0xFF8C00, emissiveIntensity: 0.4 }
    },
    'DEAGLE': {
        'Natural': { slide: 0xDDDDDD, steel: 0xAAAAAA, polymer: 0x222222, trigger: 0x333333 },
        'Blaze': { slide: 0xFF4500, steel: 0x111111, polymer: 0x050505, trigger: 0x000000, emissive: 0xFF4500, emissiveIntensity: 0.9 },
        'Printstream': { slide: 0xFFFFFF, steel: 0xEEEEEE, polymer: 0x000000, trigger: 0xCCCCCC, emissive: 0x555555, emissiveIntensity: 0.3 },
        'Golden Koi': { slide: 0xD4AF37, steel: 0xFFD700, polymer: 0x111111, trigger: 0xD4AF37, emissive: 0xD4AF37, emissiveIntensity: 0.6 }
    },
    'GLOCK-18': {
        'Natural': { slide: 0x0F0F0F, fde: 0xAE9B7D, red: 0x111111 },
        'Fade': { slide: 0xFF00FF, fde: 0xDAA520, red: 0x00FFFF, emissive: 0xFF00FF, emissiveIntensity: 0.6 },
        'Water Elemental': { slide: 0x0000FF, fde: 0xFF0000, red: 0xFFFFFF, emissive: 0x0000FF, emissiveIntensity: 0.5 },
        'Candy Apple': { slide: 0xCC0000, fde: 0x111111, red: 0xCC0000, emissive: 0x330000, emissiveIntensity: 0.2 }
    },
    'M4A4': {
        'Natural': { body: 0x0F0F0F, fde: 0x1A1A1A, steel: 0x0C0C0C },
        'Howl': { body: 0x990000, fde: 0xFF4500, steel: 0x000000, emissive: 0xFF0000, emissiveIntensity: 0.7 },
        'Cyber': { body: 0x00FFFF, fde: 0xFF1493, steel: 0xFFFFFF, emissive: 0x00FFFF, emissiveIntensity: 0.6 },
        'Asiimov': { body: 0xFFFFFF, fde: 0xFF8C00, steel: 0x111111, emissive: 0xFF8C00, emissiveIntensity: 0.5 }
    },
    'HE-GRENADE': {
        'Natural': { olive: 0x3A4135, silver: 0x777777 },
        'Crimson Web': { olive: 0x8B0000, silver: 0x111111, emissive: 0x330000, emissiveIntensity: 0.3 },
        'Pineapple': { olive: 0xDAA520, silver: 0x8B4513, emissive: 0xDAA520, emissiveIntensity: 0.4 }
    }
};

// --- Game State ---
const state = {
    health: 100,
    armor: 100,
    money: 16000,
    kills: 0,
    currentWeapon: 'AK-47',
    playerSide: 'CT', // Default
    weapons: {
        'AK-47': { ammo: 30, reserve: 90, maxAmmo: 30, damage: 40, fireRate: 90, recoil: 0.025, spray: 0.02, scope: false, skin: 'Natural' },
        'AWP': { ammo: 10, reserve: 30, maxAmmo: 10, damage: 100, fireRate: 1200, recoil: 0.015, spray: 0.001, scope: true, skin: 'Natural' },
        'DEAGLE': { ammo: 7, reserve: 35, maxAmmo: 7, damage: 40, fireRate: 400, recoil: 0.01, spray: 0.015, scope: false, skin: 'Natural' },
        'GLOCK-18': { ammo: 20, reserve: 120, maxAmmo: 20, damage: 40, fireRate: 150, recoil: 0.005, spray: 0.03, scope: false, skin: 'Natural' },
        'M4A4': { ammo: 30, reserve: 90, maxAmmo: 30, damage: 40, fireRate: 90, recoil: 0.012, spray: 0.018, scope: false, skin: 'Natural' },
        'HE-GRENADE': { ammo: 1, reserve: 2, maxAmmo: 1, damage: 100, skin: 'Natural' }
    },
    grenades: [], // Active projectiles
    isScoped: false,
    isReloading: false,
    isCrouching: false,
    isWalking: false,
    lastFireTime: 0,
    recoilAmount: 0,
    isGrounded: true,
    sensitivity: 0.0015,
    moveSpeed: 250.0,
    playerIdleTime: 0,
    lastPlayerPos: new THREE.Vector3(),
    lastMoveTime: Date.now(),
    isFiring: false,
    inventory: ['AK-47', 'GLOCK-18', 'HE-GRENADE'],
    grenadeCharge: 0,
    isChargingGrenade: false,
    scrollAccumulator: 0
};

// --- Three.js Setup ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 20, 100);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(20, 2, 25);
scene.add(camera); // CRITICAL: Added camera to scene so its children (weapon) render

// Dedicated ViewModel Lighting System
const vmLight = new THREE.PointLight(0xffffff, 2.0, 10);
vmLight.position.set(0.8, 0.8, 0.5); // Slightly offset for better highlights
camera.add(vmLight);

const vmAmbient = new THREE.AmbientLight(0xffffff, 0.5); // Fill light specifically for the gun
camera.add(vmAmbient);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.7; // Reduced for less washout
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('game-container').appendChild(renderer.domElement);

// --- Post Processing (CS2 Glow) ---
// --- Post Processing (CS2 Glow & SSAO) ---
const renderScene = new RenderPass(scene, camera);

const ssaoPass = new SSAOPass(scene, camera, window.innerWidth, window.innerHeight);
ssaoPass.kernelRadius = 32; // Wider radius for softer shadows
ssaoPass.minDistance = 0.001;
ssaoPass.maxDistance = 0.2; // Increase distance to see shadows further away
ssaoPass.output = SSAOPass.OUTPUT.Default;

const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.35, 0.4, 0.85);
bloomPass.threshold = 0.8;
bloomPass.strength = 0.35;
bloomPass.radius = 0.4;

const outputPass = new OutputPass();

const composer = new EffectComposer(renderer);
composer.addPass(renderScene);
composer.addPass(ssaoPass);
composer.addPass(bloomPass);
composer.addPass(outputPass);

// --- Texture Optimization (CS2 Sharpness) ---
const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
const applyAnisotropy = (tex) => {
    tex.anisotropy = maxAnisotropy;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
};

// --- High-End Environment (CS2 Style) ---
const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();
// Generate a procedural environment map for reflections
scene.environment = pmremGenerator.fromScene(new THREE.Scene()).texture;

// --- Audio Setup ---
const listener = new THREE.AudioListener();
camera.add(listener);

const fireSound = new THREE.Audio(listener);
const reloadSound = new THREE.Audio(listener);
const audioLoader = new THREE.AudioLoader();

// Using placeholder CDN sounds for immediate feedback
audioLoader.load('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/sounds/376737__re_build__gun-shot.mp3', (buffer) => {
    fireSound.setBuffer(buffer);
    fireSound.setVolume(0.5);
});
audioLoader.load('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/sounds/ping_pong.mp3', (buffer) => {
    reloadSound.setBuffer(buffer);
    reloadSound.setVolume(0.4);
});

// --- Lighting (CS2 Physically Based) ---
const hemiLight = new THREE.HemisphereLight(0xffeeb1, 0x080820, 0.5);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffffff, 1.5); // Reduced from 2.5
sunLight.position.set(200, 300, 100);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 4096; // Ultra resolution shadows
sunLight.shadow.mapSize.height = 4096;
sunLight.shadow.camera.near = 0.5;
sunLight.shadow.camera.far = 1000;
sunLight.shadow.camera.left = -100;
sunLight.shadow.camera.right = 100;
sunLight.shadow.camera.top = 100;
sunLight.shadow.camera.bottom = -100;
sunLight.shadow.bias = -0.0001;
scene.add(sunLight);

// --- Environment (Dust 2 CS2 PBR) ---
const texLoader = new THREE.TextureLoader();

const floorTex = texLoader.load('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/terrain/grasslight-big.jpg');
const floorNormal = texLoader.load('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/water/Water_1_M_Normal.jpg');
floorTex.wrapS = floorTex.wrapT = floorNormal.wrapS = floorNormal.wrapT = THREE.RepeatWrapping;
floorTex.repeat.set(240, 240);
floorNormal.repeat.set(240, 240);
applyAnisotropy(floorTex);
applyAnisotropy(floorNormal);

const wallTex = texLoader.load('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/brick_diffuse.jpg', applyAnisotropy);
const wallNormal = texLoader.load('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/brick_bump.jpg', applyAnisotropy);
wallTex.wrapS = wallTex.wrapT = wallNormal.wrapS = wallNormal.wrapT = THREE.RepeatWrapping;

const floorGeo = new THREE.PlaneGeometry(2000, 2000);
const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    normalMap: floorNormal,
    roughness: 0.9,
    metalness: 0.05,
    color: 0xdfbc85
});
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const skyGeo = new THREE.SphereGeometry(600, 32, 32);
const skyMat = new THREE.MeshBasicMaterial({ color: 0xc9e4ff, side: THREE.BackSide });
const sky = new THREE.Mesh(skyGeo, skyMat);
scene.add(sky);

// Realistic Sun Core for Bloom
const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(4, 32, 32), // Reduced size
    new THREE.MeshBasicMaterial({ color: 0xffffff })
);
sunCore.position.set(200, 300, 100);
scene.add(sunCore);

const structures = [];
const structureBounds = [];
const glitchWalls = [];

const createBox = (w, h, d, x, z, color = 0xdfbc85, isMetallic = false) => {
    const mat = new THREE.MeshStandardMaterial({
        map: wallTex,
        normalMap: wallNormal,
        color: color,
        roughness: isMetallic ? 0.2 : 0.8,
        metalness: isMetallic ? 0.9 : 0.1,
        envMap: scene.environment,
        envMapIntensity: 1.0
    });

    // Use RoundedBox for better light catching on edges
    const geo = new RoundedBoxGeometry(w, h, d, 2, 0.1); // 2 segments, 0.1 radius
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    structures.push(mesh);
    structureBounds.push(new THREE.Box3().setFromObject(mesh));
};

// --- Dust 2 Expanded Level ---
// Outer Boundaries (300x300 playable area approx)
createBox(300, 20, 5, 0, -150, 0xdfbc85); // Far Back Wall
createBox(300, 20, 5, 0, 150, 0xdfbc85);  // Far Front Wall
createBox(5, 20, 300, -150, 0, 0xdfbc85); // Far Left Wall
createBox(5, 20, 300, 150, 0, 0xdfbc85);  // Far Right Wall

// Inner "Dust 2" Core preserved as "Mid"
createBox(80, 10, 2, 0, -40, 0xdfbc85); // Original Back Wall logic (now inner divider)
createBox(80, 10, 2, 0, 40, 0xdfbc85);  // Original Front Wall logic (now inner divider)
createBox(2, 10, 80, -40, 0, 0xdfbc85); // Original Left Wall
createBox(2, 10, 80, 40, 0, 0xdfbc85);  // Original Right Wall

// Outer Area Cover (Expansion)
createBox(10, 5, 10, -80, -80, 0x8b4513); // Crate Cluster 1
createBox(10, 5, 10, 80, 80, 0x8b4513);   // Crate Cluster 2
createBox(5, 8, 20, -100, 50, 0xdfbc85);  // Ruins
createBox(20, 8, 5, 100, -50, 0xdfbc85);  // Ruins

// Site A - "Plat" Elevated
createBox(25, 2, 25, -27, 27, 0xdfbc85); // Platform
createBox(25, 3, 2, -27, 15, 0xdfbc85);  // Edge Wall

// Double Doors (Mid/Long)
createBox(5, 8, 0.4, -2.8, -39.5, 0x3d5a80, true);
createBox(5, 8, 0.4, 2.8, -39.5, 0x3d5a80, true);

// Sandstone Arch (Mid to B Shortcut vibe)
createBox(2, 10, 8, 15, 0, 0xdfbc85);
createBox(2, 10, 8, 25, 0, 0xdfbc85);
createBox(12, 3, 8, 20, 8.5, 0xdfbc85);

// Long A / Ramp
createBox(2, 6, 40, -38, -20, 0xdfbc85); // Long Wall
createBox(15, 2, 2, -20, -40, 0xdfbc85); // Pit edge

// Mid / Catwalk
createBox(2, 6, 30, 0, 0, 0xdfbc85);
createBox(20, 6, 2, 10, 15, 0xdfbc85);

// Crates & Props
const createProp = (x, z, h = 4, color = 0x8b4513, metal = false) => {
    createBox(4, h, 4, x, z, color, metal);
};
createProp(20, 20, 5); // A-Site Crate
createProp(20, 16, 4);
createProp(-15, -15, 3, 0x444444, true); // Oil Drum
createProp(-15, -18, 3, 0x444444, true);
createProp(30, -30, 6, 0xdfbc85); // Pillar

// --- NPC Models (CS2 Factions) ---
const npcs = [];
const tShirtMat = new THREE.MeshStandardMaterial({ color: 0xc4a484 }); // Khaki/Beige
const tPantsMat = new THREE.MeshStandardMaterial({ color: 0x4b3621 }); // Dark Brown
const ctVestMat = new THREE.MeshStandardMaterial({ color: 0x1c2130 });  // Navy Blue
const ctPantsMat = new THREE.MeshStandardMaterial({ color: 0x242d42 }); // Darker Navy
const headMat = new THREE.MeshStandardMaterial({ color: 0xffdbac });
const gearMat = new THREE.MeshStandardMaterial({ color: 0x111111 }); // Black gear/masks

const createNPC = (x, z, side = 'T') => {
    const group = new THREE.Group();
    const pantsMat = side === 'T' ? tPantsMat : ctPantsMat;
    const torsoMat = side === 'T' ? tShirtMat : ctVestMat;

    // Legs (Rounded for smoother look)
    const legs = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.6, 4, 8), pantsMat);
    legs.position.set(0, 0.4, 0);

    // Torso (Rounded)
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.7, 4, 8), torsoMat);
    torso.position.set(0, 1.15, 0);

    // Arms Group for Aiming Animation
    const armsGroup = new THREE.Group();
    armsGroup.position.set(0, 1.25, 0); // Position at shoulder level

    const lArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.4, 4, 8), torsoMat);
    lArm.position.set(-0.3, 0, 0.1);
    lArm.rotation.x = -Math.PI / 4;

    const rArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.4, 4, 8), torsoMat);
    rArm.position.set(0.3, 0, 0.1);
    rArm.rotation.x = -Math.PI / 4;

    // NPC Weapon Model (More detailed & Glowing for visibility)
    const weapon = new THREE.Group();
    const wBody = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.6), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.8 }));
    const wBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5), new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 1 }));
    wBarrel.rotation.x = Math.PI / 2;
    wBarrel.position.z = -0.4;
    const wStock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.3), gearMat);
    wStock.position.z = 0.35;
    const wMag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.25, 0.15), gearMat);
    wMag.position.set(0, -0.15, -0.1);
    wMag.rotation.x = 0.2;

    // Laser/Sight Glow to show they are "Advanced"
    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
    sight.position.set(0, 0.1, -0.2);

    weapon.add(wBody, wBarrel, wStock, wMag, sight);
    weapon.position.set(0.25, -0.05, -0.2);
    armsGroup.add(lArm, rArm, weapon);

    // Head with CS2 Spec Details
    const headGroup = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), headMat);
    head.name = "head"; // Important for headshot detection
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2), gearMat);
    helmet.position.y = 0.05;

    if (side === 'CT') {
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.05), new THREE.MeshStandardMaterial({ color: 0x111111, transparent: true, opacity: 0.8 }));
        visor.position.set(0, 0.05, 0.12);
        headGroup.add(visor);
    } else {
        const mask = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 16), gearMat); // Balaclava
        headGroup.add(mask);
    }

    headGroup.add(head, helmet);
    headGroup.position.set(0, 1.6, 0);

    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.15), gearMat);
    backpack.position.set(0, 1.2, -0.2);

    // Tactical Vest Detail (CS2 Style)
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.6, 0.38), gearMat);
    vest.position.set(0, 1.15, 0);

    group.add(legs, torso, armsGroup, headGroup, backpack, vest);
    group.position.set(x, 0, z);
    scene.add(group);

    const npcData = {
        mesh: group,
        headGroup: headGroup,
        armsGroup: armsGroup,
        isDead: false,
        side: side,
        lastAttackTime: 0,
        health: 100,
        aimLerp: 0
    };

    npcs.push(npcData);
    // Add hits boxes to structures for raycasting
    const hittableParts = [legs, torso, lArm, rArm, head, helmet];
    hittableParts.forEach(p => {
        p.npcParent = npcData; // Link part to NPC data
        structures.push(p);
    });
};

// Spawn initial NPCs (Team Selection will logic this)
const spawnInitialNPCs = () => {
    npcs.forEach(n => scene.remove(n.mesh));
    npcs.length = 0;

    const enemySide = state.playerSide === 'CT' ? 'T' : 'CT';
    const allySide = state.playerSide;

    // 3 Enemies
    createNPC(-15, -15, enemySide);
    createNPC(15, -15, enemySide);
    createNPC(0, -20, enemySide);

    // 2 Teammates
    createNPC(-5, 10, allySide);
    createNPC(5, 10, allySide);
};

// --- Weapon (Realistic Detail) ---
const weaponGroup = new THREE.Group();
camera.add(weaponGroup);

const createWeaponModel = () => {
    weaponGroup.clear();
    const wConfig = state.weapons[state.currentWeapon];
    const id = state.currentWeapon;
    const skinName = wConfig.skin || 'Natural';
    const skinData = weaponSkins[id] ? (weaponSkins[id][skinName] || weaponSkins[id]['Natural']) : {};

    // --- Dynamic Skin Materials ---
    const charcoalMat = new THREE.MeshStandardMaterial({
        color: skinData.charcoal || skinData.body || 0x222222,
        metalness: 0.7, roughness: 0.3,
        emissive: skinData.emissive || 0x0A0A0A,
        emissiveIntensity: skinData.emissiveIntensity || 0.05,
        polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
    });
    const woodMat = new THREE.MeshStandardMaterial({ color: skinData.wood || 0x8B4513, roughness: 0.8, envMap: scene.environment, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const polymerMat = new THREE.MeshStandardMaterial({ color: skinData.polymer || 0x111111, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 1 });
    const oliveMat = new THREE.MeshStandardMaterial({
        color: skinData.olive || skinData.body || 0x4B5320,
        roughness: 0.5, metalness: 0.2,
        emissive: skinData.emissive || 0x050505,
        emissiveIntensity: skinData.emissiveIntensity || 0.05,
        polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
    });
    const chromeMat = new THREE.MeshStandardMaterial({ color: skinData.chrome || 0xDDDDDD, metalness: 1.0, roughness: 0.05, envMap: scene.environment, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: 1 });
    const steelMat = new THREE.MeshStandardMaterial({ color: skinData.steel || 0x333333, metalness: 0.9, roughness: 0.2, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: 1 });
    const silverMat = new THREE.MeshStandardMaterial({ color: skinData.slide || 0xCCCCCC, metalness: 1.0, roughness: 0.1, envMap: scene.environment, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const fdeMat = new THREE.MeshStandardMaterial({ color: skinData.fde || 0xC2B280, roughness: 0.7, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const redMat = new THREE.MeshBasicMaterial({ color: skinData.red || 0xFF0000 });
    const triggerMat = new THREE.MeshStandardMaterial({ color: skinData.trigger || 0x555555, metalness: 1.0, roughness: 0.1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: 1 });

    const setupPart = (mesh) => {
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        return mesh;
    };

    if (id === 'AK-47') {
        const body = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.2, 0.6, 2, 0.01), charcoalMat));
        body.position.set(0.25, -0.25, -0.4);

        const barrel = setupPart(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5), steelMat));
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0.25, -0.2, -0.9);
        barrel.name = "barrel";

        const stock = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.18, 0.4, 2, 0.02), woodMat));
        stock.position.set(0.25, -0.25, -0.1);

        const handguard = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.12, 0.3, 2, 0.02), woodMat));
        handguard.position.set(0.25, -0.3, -0.6);

        const mag = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.35, 0.18, 2, 0.01), polymerMat));
        mag.position.set(0.25, -0.45, -0.55);
        mag.rotation.x = 0.35;

        weaponGroup.add(body, barrel, stock, handguard, mag);
    } else if (id === 'AWP') {
        const body = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.24, 0.8, 2, 0.02), oliveMat));
        body.position.set(0.25, -0.3, -0.4);

        const barrel = setupPart(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 1.2), steelMat));
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0.25, -0.22, -1.3);
        barrel.name = "barrel";

        const scope = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.08, 0.6, 2, 0.01), charcoalMat));
        scope.position.set(0.25, -0.1, -0.5);

        const scopeLens = setupPart(new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.3 })));
        scopeLens.position.set(0.25, -0.1, -0.81);

        const stockPad = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.135, 0.2, 0.05, 2, 0.01), polymerMat));
        stockPad.position.set(0.25, -0.3, 0.25);

        const stock = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.28, 0.5, 2, 0.03), oliveMat));
        stock.position.set(0.25, -0.3, 0.0);

        weaponGroup.add(body, barrel, scope, scopeLens, stockPad, stock);
    } else if (id === 'DEAGLE') {
        const slide = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.122, 0.15, 0.45, 2, 0.01), silverMat));
        slide.position.set(0.25, -0.25, -0.4);
        slide.name = "barrel";

        const barrelCore = setupPart(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.44), steelMat));
        barrelCore.rotation.x = Math.PI / 2;
        barrelCore.position.set(0.25, -0.25, -0.4);

        const grip = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.38, 0.2, 2, 0.02), polymerMat));
        grip.position.set(0.25, -0.5, -0.25);
        grip.rotation.x = 0.15;

        const trigger = setupPart(new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.01, 8, 16, Math.PI), triggerMat));
        trigger.position.set(0.25, -0.38, -0.43);
        trigger.rotation.y = Math.PI / 2;

        weaponGroup.add(slide, barrelCore, grip, trigger);
    } else if (id === 'GLOCK-18') {
        const slide = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.1, 0.35, 2, 0.005), charcoalMat));
        slide.position.set(0.25, -0.3, -0.4);
        slide.name = "barrel";

        const sight = setupPart(new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.02, 0.02), redMat));
        sight.position.set(0.25, -0.24, -0.55);

        const frame = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.082, 0.22, 0.32, 2, 0.01), fdeMat));
        frame.position.set(0.25, -0.38, -0.35);

        const grip = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.3, 0.15, 2, 0.01), fdeMat));
        grip.position.set(0.25, -0.52, -0.3);
        grip.rotation.x = 0.1;

        weaponGroup.add(slide, sight, frame, grip);
    } else if (id === 'M4A4') {
        const receiver = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.18, 0.5, 2, 0.01), charcoalMat));
        receiver.position.set(0.25, -0.25, -0.4);

        const barrel = setupPart(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3), charcoalMat));
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0.25, -0.21, -0.75);
        barrel.name = "barrel";

        // M4A4 Suppressor (Silencer) to match image 0
        const silencer = setupPart(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6), charcoalMat));
        silencer.rotation.x = Math.PI / 2;
        silencer.position.set(0.25, -0.21, -1.1);

        const handguard = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.15, 0.3), 2, 0.01), charcoalMat);
        handguard.position.set(0.25, -0.25, -0.6);

        const stock = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.22, 0.35, 2, 0.02), fdeMat));
        stock.position.set(0.25, -0.25, -0.1);

        const mag = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.3, 0.15, 2, 0.01), fdeMat));
        mag.position.set(0.25, -0.45, -0.5);

        const grip = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.25, 0.12, 2, 0.01), fdeMat));
        grip.position.set(0.25, -0.45, -0.3);
        grip.rotation.x = 0.2;

        weaponGroup.add(receiver, barrel, silencer, handguard, stock, mag, grip);
    } else if (id === 'HE-GRENADE') {
        const body = setupPart(new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), oliveMat));
        body.position.set(0.2, -0.3, -0.4);

        const pin = setupPart(new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.005, 8, 16), skinData.silver || 0xDDDDDD));
        pin.position.set(0.2, -0.18, -0.4);
        pin.rotation.y = Math.PI / 2;

        weaponGroup.add(body, pin);
    }

    // --- High-Detail Hands ---
    const sleeveMat = new THREE.MeshStandardMaterial({
        color: state.playerSide === 'CT' ? 0x242d42 : 0x4b3621,
        roughness: 0.8, envMap: scene.environment
    });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4, metalness: 0.1 });

    let rPos = new THREE.Vector3(0.25, -0.5, -0.2);
    let lPos = new THREE.Vector3(0.05, -0.35, -0.6);

    // Hide left hand for all weapons as it currently looks like a 'brick' to the user
    lPos.set(-1, -1, -1);

    const rHand = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.18, 0.25, 2, 0.03), gloveMat));
    rHand.position.copy(rPos);
    rHand.rotation.x = -0.2;

    const rSleeve = setupPart(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.6, 12), sleeveMat));
    rSleeve.rotation.x = Math.PI / 2;
    rSleeve.position.set(rPos.x + 0.02, rPos.y - 0.1, rPos.z + 0.4);

    const lHand = setupPart(new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.18, 0.22, 2, 0.03), gloveMat));
    lHand.position.copy(lPos);
    lHand.rotation.z = 0.5;

    const lSleeve = setupPart(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.7, 12), sleeveMat));
    lSleeve.rotation.x = Math.PI / 2;
    lSleeve.rotation.y = -0.3;
    lSleeve.position.set(lPos.x - 0.15, lPos.y - 0.2, lPos.z + 0.5);

    weaponGroup.add(rHand, rSleeve, lHand, lSleeve);
};

createWeaponModel();

// --- Advanced Firing Visuals ---
const flashLight = new THREE.PointLight(0xffcc00, 0, 8); // Added flashLight back
scene.add(flashLight);
const flashGroup = new THREE.Group();
const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffaa00,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
});
// Create a cross-shape flash
const flashPlane1 = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), flashMat);
const flashPlane2 = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), flashMat);
flashPlane2.rotation.y = Math.PI / 2;
flashGroup.add(flashPlane1, flashPlane2);
scene.add(flashGroup);

const tracers = [];
const createTracer = (start, end) => {
    const points = [start, end];
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({ color: 0xffdd88, transparent: true, opacity: 0.8 });
    const line = new THREE.Line(geo, mat);
    scene.add(line);
    tracers.push({ mesh: line, time: Date.now() });
};

// --- Controls ---
const controls = new PointerLockControls(camera, document.body);
// Override PointerLockControls mouse rotation to implement sensitivity
const _onMouseMove = (event) => {
    if (!controls.isLocked) return;

    // Glitch Filter: Ignore massive jumps often caused by lock/unlock transitions
    const movementX = event.movementX || 0;
    const movementY = event.movementY || 0;
    if (Math.abs(movementX) > 300 || Math.abs(movementY) > 300) return;

    const sens = state.isScoped ? state.sensitivity * 0.4 : state.sensitivity;

    camera.rotation.y -= movementX * sens;
    camera.rotation.x -= movementY * sens;
    camera.rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, camera.rotation.x));

    // Store for weapon sway
    state.mouseDeltaX = (state.mouseDeltaX || 0) + movementX;
    state.mouseDeltaY = (state.mouseDeltaY || 0) + movementY;
};
document.addEventListener('mousemove', _onMouseMove);

// Enhanced Input Handling for Spray
document.addEventListener('mousedown', (e) => {
    if (!controls.isLocked) return;
    if (e.button === 0) {
        if (state.currentWeapon === 'HE-GRENADE') {
            const gConfig = state.weapons['HE-GRENADE'];
            if (gConfig.reserve > 0 && !state.isChargingGrenade) {
                state.isChargingGrenade = true;
                state.grenadeCharge = 0;
            }
        } else {
            state.isFiring = true;
        }
    }
    if (e.button === 2) { // Right Click
        if (state.weapons[state.currentWeapon].scope) {
            state.isScoped = !state.isScoped;
            updateScope();
        }
    }
});
document.addEventListener('mouseup', (e) => {
    if (e.button === 0) {
        if (state.isChargingGrenade) {
            const isClick = state.grenadeCharge < 0.2;
            throwGrenade(isClick);
            state.isChargingGrenade = false;
            state.grenadeCharge = 0;
        }
        state.isFiring = false;
    }
});
controls.disconnect(); // Disable internal rotation logic
// Manually handle lock state since we disconnected
document.addEventListener('pointerlockchange', () => {
    controls.isLocked = document.pointerLockElement === document.body;
    if (!controls.isLocked) {
        if (buyMenu.style.display !== 'flex') {
            overlay.style.display = 'flex';
        }
    } else {
        overlay.style.display = 'none';
        buyMenu.style.display = 'none';
    }
});
camera.rotation.order = 'YXZ'; // Essential for FPS

// --- Mouse Wheel Weapon Switching (Lower Sensitivity) ---
window.addEventListener('wheel', (e) => {
    if (!controls.isLocked) return;

    // Accumulate scroll direction
    if (e.deltaY > 0) state.scrollAccumulator++;
    else if (e.deltaY < 0) state.scrollAccumulator--;

    // Only switch every 5 "scrolls"
    if (Math.abs(state.scrollAccumulator) >= 5) {
        const currentIndex = state.inventory.indexOf(state.currentWeapon);
        let nextIndex = currentIndex;

        if (state.scrollAccumulator >= 5) {
            nextIndex = (currentIndex + 1) % state.inventory.length;
        } else {
            nextIndex = (currentIndex - 1 + state.inventory.length) % state.inventory.length;
        }

        state.scrollAccumulator = 0; // Reset
        switchWeapon(state.inventory[nextIndex]);
    }
});

const startBtn = document.getElementById('start-button');
const overlay = document.getElementById('overlay');
const buyMenu = document.getElementById('buy-menu');

window.startGame = (side) => {
    unlockAudio();
    state.playerSide = side;
    spawnInitialNPCs();
    createWeaponModel(); // Refresh hands color
    camera.position.set(20, 3, 25); // Spawn in air in a clear area
    state.health = 100;
    state.isGrounded = false;
    velocity.set(0, 0, 0);
    controls.lock();
    // Play immediately to respect user gesture
    soundManager.bgm.play().catch(e => {
        console.error("BGM Start Failed:", e.message);
        // Fallback: Try playing on next mouse down if it failed
        document.addEventListener('mousedown', () => soundManager.bgm.play(), { once: true });
    });
};

window.testSound = () => {
    unlockAudio();
    playSFX(soundManager.gunshot);
    alert("Triggered gunshot test!");
};

// Redundant listeners removed (handled by manual pointerlockchange above)

const keys = {};
document.onkeydown = (e) => {
    keys[e.code] = true;
    if (e.code === 'KeyB') toggleBuyMenu();
    if (e.code === 'KeyR') reload();
    if (e.code === 'Digit1') switchWeapon(state.inventory[0]);
    if (e.code === 'Digit2') switchWeapon(state.inventory[1]);
    if (e.code === 'Digit3') switchWeapon(state.inventory[2]);
    if (e.code === 'Digit4') switchWeapon(state.inventory[3]);
    if (e.code === 'Digit5') switchWeapon(state.inventory[4]);
};
document.onkeyup = (e) => {
    keys[e.code] = false;
};

// --- Gameplay Logic ---
const switchWeapon = (id) => {
    if (!state.inventory.includes(id)) return; // Only switch if owned
    state.currentWeapon = id;
    state.isScoped = false;
    updateScope();
    createWeaponModel();
    updateHUD();
    const skinName = state.weapons[id].skin && state.weapons[id].skin !== 'Natural' ? ` | ${state.weapons[id].skin}` : '';
    document.getElementById('weapon-name').innerText = id + skinName;
};

const updateScope = () => {
    const scopeOverlay = document.getElementById('scope-overlay');
    if (state.isScoped) {
        camera.fov = 20;
        scopeOverlay.style.display = 'flex';
        weaponGroup.visible = false;
    } else {
        camera.fov = 75;
        scopeOverlay.style.display = 'none';
        weaponGroup.visible = true;
    }
    camera.updateProjectionMatrix();
};

const toggleBuyMenu = () => {
    const isVisible = buyMenu.style.display === 'flex';
    if (isVisible) {
        buyMenu.style.display = 'none';
        controls.lock();
    } else {
        buyMenu.style.display = 'flex';
        document.querySelector('.buy-money').innerText = '$' + state.money;
        controls.unlock();
    }
};

window.showCategory = (catId, element) => {
    document.querySelectorAll('.buy-category-grid').forEach(g => g.style.display = 'none');
    document.querySelectorAll('.category-item').forEach(i => i.classList.remove('active'));

    const targetGrid = document.getElementById('cat-' + catId);
    if (targetGrid) targetGrid.style.display = 'grid';

    if (element) element.classList.add('active');

    if (catId === 'skins') {
        const skinsGrid = document.getElementById('cat-skins');
        skinsGrid.innerHTML = '';
        skinsGrid.style.display = 'block';
        skinsGrid.style.overflowY = 'auto';
        skinsGrid.style.maxHeight = '400px';

        Object.keys(weaponSkins).forEach(weaponId => {
            const section = document.createElement('div');
            section.style.marginBottom = '20px';
            section.innerHTML = `<h3 style="color: #ff9900; border-bottom: 1px solid #444; padding-bottom: 5px; margin-bottom: 10px;">${weaponId}</h3>
                                 <div class="skin-grid-inner" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;"></div>`;
            const innerGrid = section.querySelector('.skin-grid-inner');

            const availableSkins = weaponSkins[weaponId] || {};
            const skinNames = Object.keys(availableSkins);

            skinNames.forEach(skinName => {
                const card = document.createElement('div');
                card.className = 'buy-item-card';
                if (state.weapons[weaponId] && state.weapons[weaponId].skin === skinName) card.style.borderColor = '#00ffff';
                card.onclick = () => window.applySkin(weaponId, skinName);
                card.innerHTML = `
                    <div class="item-name">${skinName}</div>
                    <div class="item-price" style="color: #88ff88">EQUIP ${weaponId === state.currentWeapon ? '(HOLDING)' : ''}</div>
                `;
                innerGrid.appendChild(card);
            });
            skinsGrid.appendChild(section);
        });
    }
};

window.applySkin = (weaponId, skinName) => {
    if (state.weapons[weaponId]) {
        state.weapons[weaponId].skin = skinName;
        if (state.currentWeapon === weaponId) createWeaponModel();
        // Refresh grid highlight
        window.showCategory('skins', document.querySelector('.category-item[onclick*="skins"]'));
    }
};

window.closeBuyMenu = toggleBuyMenu;
window.buyWeapon = (id) => {
    const prices = { 'AK-47': 2700, 'AWP': 4750, 'DEAGLE': 700, 'GLOCK-18': 200, 'M4A4': 3100 };
    if (state.money >= prices[id]) {
        state.money -= prices[id];

        // Add to inventory if not already there
        if (!state.inventory.includes(id)) {
            state.inventory.push(id);
        }

        switchWeapon(id);
        state.weapons[id].ammo = state.weapons[id].maxAmmo;
        state.weapons[id].reserve = 90;
        document.querySelector('.buy-money').innerText = '$' + state.money;
        updateHUD();
        toggleBuyMenu();
    }
};

window.buyGear = (id) => {
    if (id === 'ARMOR' && state.money >= 1000) {
        state.money -= 1000;
        state.armor = 100;
        document.querySelector('.buy-money').innerText = '$' + state.money;
        updateHUD();
        toggleBuyMenu();
    }
};

window.buyGrenade = (id) => {
    const prices = { 'HE-GRENADE': 300 };
    if (state.money >= prices[id]) {
        state.money -= prices[id];
        state.weapons[id].reserve++;
        // Ensure in inventory
        if (!state.inventory.includes(id)) {
            state.inventory.push(id);
        }
        document.querySelector('.buy-money').innerText = '$' + state.money;
        updateHUD();
        toggleBuyMenu();
    }
};

const shoot = (isAuto = false) => {
    const w = state.weapons[state.currentWeapon];
    const now = Date.now();
    // Use weapon fireRate for everything (faster spray)
    const rate = w.fireRate;
    if (state.isReloading || w.ammo <= 0 || now - state.lastFireTime < rate) return;

    w.ammo--;
    state.lastFireTime = now;
    state.recoilAmount += 0.05; // Visual gun kick
    updateHUD();

    if (state.currentWeapon === 'AWP') playSFX(soundManager.awpShot);
    else playSFX(soundManager.gunshot);

    const barrel = weaponGroup.getObjectByName("barrel") || weaponGroup;
    const barrelPos = new THREE.Vector3().setFromMatrixPosition(barrel.matrixWorld);

    // Better Muzzle Flash Logic
    flashLight.intensity = 15;
    flashMat.opacity = 1;
    flashGroup.position.copy(barrelPos);
    flashGroup.lookAt(camera.position);
    flashLight.position.copy(barrelPos);

    // Better Recoil: Actual Upward Kick + Screen Shake
    const recoilKick = w.recoil || 0.01;
    camera.rotation.x += recoilKick + (Math.random() * 0.01);
    camera.rotation.y += (Math.random() - 0.5) * 0.01;
    state.recoilAmount += recoilKick; // Added to gun bobbing state too

    setTimeout(() => {
        flashLight.intensity = 0;
        flashMat.opacity = 0;
    }, 30);

    const rc = new THREE.Raycaster();
    const sprayX = (Math.random() - 0.5) * w.spray * (state.isScoped ? 0.1 : 1.0);
    const sprayY = (Math.random() - 0.5) * w.spray * (state.isScoped ? 0.1 : 1.0);
    rc.setFromCamera({ x: sprayX, y: sprayY }, camera);
    const intersects = rc.intersectObjects(structures);

    if (intersects.length > 0) {
        const hit = intersects[0];
        handleHit(hit);
        createTracer(barrelPos, hit.point);
    } else {
        const endPos = barrelPos.clone().add(rc.ray.direction.clone().multiplyScalar(100));
        createTracer(barrelPos, endPos);
    }
};

const handleHit = (hit) => {
    // Determine if we hit an NPC for blood effect
    let hitNPC = hit.object.npcParent || null;

    const isBlood = hitNPC !== null;
    const decalColor = isBlood ? 0x8b0000 : 0x333333; // Dark Red for blood, Dark Grey for walls
    const decalSize = isBlood ? 0.12 : 0.05;

    const decal = new THREE.Mesh(
        new THREE.CircleGeometry(decalSize, 8),
        new THREE.MeshBasicMaterial({ color: decalColor, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    decal.position.copy(hit.point).add(hit.face.normal.multiplyScalar(0.011));
    decal.lookAt(hit.point.clone().add(hit.face.normal));
    scene.add(decal);
    setTimeout(() => scene.remove(decal), 5000);

    if (hitNPC) {
        const isHead = hit.object.name === "head" || hit.object.geometry.type === 'SphereGeometry';

        let damage = isHead ? 100 : 40;
        // Apply armor reduction (NPCs currently have invisible armor if side matches state.armor logic)
        // For now, let's assume NPCs have armor if they are CTs (for balancing/gameplay) or just give them a "hasArmor" prop
        if (hitNPC.hasArmor) {
            damage = Math.max(0, damage - 20);
        }

        hitNPC.health -= damage;
        if (hitNPC.health <= 0) {
            killNPC(hitNPC, isHead);
        } else {
            // Flash red on hit
            hitNPC.mesh.traverse(child => {
                if (child.isMesh && child.material && child.material.emissive) {
                    child.material.emissive.setHex(0xff0000);
                    setTimeout(() => {
                        if (child.material && child.material.emissive) child.material.emissive.setHex(0x000000);
                    }, 100);
                }
            });
        }
    }
};

const killNPC = (npc, headshot) => {
    npc.isDead = true;
    npc.health = 0;
    if (npc.side !== state.playerSide) {
        state.kills++;
        state.money += headshot ? 600 : 300;
        const msg = document.createElement('div');
        msg.className = 'kill-msg';
        msg.innerHTML = `<span class="player">YOU</span> ${headshot ? '🎯' : '🔫'} <span class="enemy">${npc.side}-SOLDIER</span>`;
        document.getElementById('kill-feed').prepend(msg);
        setTimeout(() => msg.remove(), 3000);
    }

    npc.mesh.rotation.x = -Math.PI / 2;
    setTimeout(() => {
        npc.isDead = false;
        npc.mesh.rotation.x = 0;
        const range = 20;
        const angle = Math.random() * Math.PI * 2;
        npc.mesh.position.set(Math.cos(angle) * range, 0, Math.sin(angle) * range);
        npc.health = 100;
    }, 3000);
    updateHUD();
};

const reload = () => {
    const w = state.weapons[state.currentWeapon];
    if (state.isReloading || w.ammo === w.maxAmmo) return;
    state.isReloading = true;
    document.getElementById('weapon-name').innerText = 'RELOADING...';
    playSFX(soundManager.reload);

    setTimeout(() => {
        const fill = Math.min(w.maxAmmo - w.ammo, w.reserve);
        w.ammo += fill;
        w.reserve -= fill;
        state.isReloading = false;
        document.getElementById('weapon-name').innerText = state.currentWeapon;
        updateHUD();
    }, 2000);
};

const updateHUD = () => {
    const w = state.weapons[state.currentWeapon];

    // Update Inventory List
    const invList = document.getElementById('inventory-list');
    invList.innerHTML = '';
    state.inventory.forEach(id => {
        const item = document.createElement('div');
        item.className = `inventory-item ${id === state.currentWeapon ? 'active' : ''} ${id.includes('GRENADE') ? 'grenade' : ''}`;

        let label = id;
        if (id === 'HE-GRENADE') {
            label = `GRENADE [${state.weapons[id].reserve}]`;
        }

        item.innerHTML = label;
        invList.appendChild(item);
    });

    if (state.currentWeapon === 'HE-GRENADE') {
        document.getElementById('ammo-clip').innerText = '-';
        document.getElementById('ammo-reserve').innerText = w.reserve;
    } else {
        document.getElementById('ammo-clip').innerText = w.ammo;
        document.getElementById('ammo-reserve').innerText = w.reserve;
    }

    const skinName = w.skin && w.skin !== 'Natural' ? ` | ${w.skin}` : '';
    document.getElementById('weapon-name').innerText = state.currentWeapon + skinName;

    document.getElementById('health-value').innerText = Math.max(0, Math.round(state.health));
    document.getElementById('money-value').innerText = '$' + state.money;
    document.getElementById('kill-count').innerText = state.kills;

    const g = state.weapons['HE-GRENADE'];
    let prompt = `GRENADES: ${g.reserve} | HOLD [G] TO CHARGE`;
    if (state.isChargingGrenade) {
        const pct = Math.min(100, Math.round(state.grenadeCharge * 100));
        prompt = `CHARGING THROW: ${pct}%`;
    }
    if (buyMenu.style.display !== 'flex') {
        document.getElementById('interaction-prompt').innerText = prompt;
    }
};

const throwGrenade = (isImpact = false) => {
    const gConfig = state.weapons['HE-GRENADE'];
    if (gConfig.reserve <= 0) return;
    gConfig.reserve--;
    updateHUD();

    const geo = new THREE.SphereGeometry(0.12, 12, 12);
    const mat = new THREE.MeshStandardMaterial({
        color: isImpact ? 0xff0000 : 0x224422,
        emissive: isImpact ? 0x330000 : 0x000000,
        metalness: 0.8
    });
    const mesh = new THREE.Mesh(geo, mat);

    mesh.position.copy(camera.position).add(new THREE.Vector3(0, -0.1, 0));
    scene.add(mesh);

    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);

    // Logic: 
    // Impact Throw (Click): Fast, flat trajectory, explodes on hit.
    // Charged Throw (Hold): Force builds up, bounce logic, timer fuse.
    const force = isImpact ? 25 : (10 + state.grenadeCharge * 25);
    const velocity = dir.multiplyScalar(force).add(new THREE.Vector3(0, 2, 0));

    state.grenades.push({
        mesh: mesh,
        velocity: velocity,
        life: 0,
        fuse: isImpact ? 10 : 3.0, // Impact has long fuse just in case, but usually hits something
        isImpact: isImpact,
        exploded: false
    });
};

const explode = (pos) => {
    // Visual Effect
    const expGeo = new THREE.SphereGeometry(1, 16, 16);
    const expMat = new THREE.MeshBasicMaterial({ color: 0xff4400, transparent: true, opacity: 0.8 });
    const explosion = new THREE.Mesh(expGeo, expMat);
    explosion.position.copy(pos);
    scene.add(explosion);

    const light = new THREE.PointLight(0xffaa00, 20, 15);
    light.position.copy(pos);
    scene.add(light);

    // Damage Logic
    npcs.forEach(npc => {
        if (npc.isDead) return;
        const dist = npc.mesh.position.distanceTo(pos);
        if (dist < 8) {
            const dmg = (1 - (dist / 8)) * 150;
            npc.health -= dmg;
            if (npc.health <= 0) killNPC(npc, false);
        }
    });

    // Animate Explosion
    let scale = 1;
    const interval = setInterval(() => {
        scale += 0.5;
        explosion.scale.set(scale, scale, scale);
        explosion.material.opacity -= 0.05;
        if (explosion.material.opacity <= 0) {
            clearInterval(interval);
            scene.remove(explosion);
            scene.remove(light);
        }
    }, 20);
};

// --- Loop ---
const clock = new THREE.Clock();
const velocity = new THREE.Vector3();
const direction = new THREE.Vector3();

function animate() {
    requestAnimationFrame(animate);
    if (controls.isLocked) {
        const delta = Math.min(clock.getDelta(), 0.1);

        // --- Physics Constants ---
        const GRAVITY = 30.0;
        const JUMP_FORCE = 12.0;
        const FRICTION = 6.0;
        const ACCEL = 60.0;

        state.isCrouching = keys['ControlLeft'];
        state.isWalking = keys['ShiftLeft'];

        // --- World Space Movement ---
        // Get camera direction but flatten to horizontal plane for movement
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        forward.y = 0; forward.normalize();

        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
        right.y = 0; right.normalize();

        const inputVector = new THREE.Vector3();
        if (keys['KeyW']) inputVector.add(forward);
        if (keys['KeyS']) inputVector.sub(forward);
        if (keys['KeyD']) inputVector.add(right);
        if (keys['KeyA']) inputVector.sub(right);

        if (inputVector.lengthSq() > 0) inputVector.normalize();

        // Acceleration
        if (inputVector.lengthSq() > 0) {
            const speedCap = state.isCrouching ? 0.3 : (state.isWalking ? 0.5 : 1.0);
            velocity.x += inputVector.x * ACCEL * speedCap * delta;
            velocity.z += inputVector.z * ACCEL * speedCap * delta;
        }

        // Friction
        velocity.x -= velocity.x * FRICTION * delta;
        velocity.z -= velocity.z * FRICTION * delta;

        // Gravity
        velocity.y -= GRAVITY * delta;

        // Jump
        if (keys['Space'] && state.isGrounded) {
            velocity.y = JUMP_FORCE;
            state.isGrounded = false;
        }

        // Apply Move X
        camera.position.x += velocity.x * delta;
        if (checkCollisions(camera.position)) {
            camera.position.x -= velocity.x * delta;
            velocity.x = 0;
        }

        // Apply Move Z
        camera.position.z += velocity.z * delta;
        if (checkCollisions(camera.position)) {
            camera.position.z -= velocity.z * delta;
            velocity.z = 0;
        }

        // Apply Move Y
        state.isGrounded = false;
        const dy = velocity.y * delta;
        camera.position.y += dy;

        if (checkCollisions(camera.position)) {
            if (velocity.y < 0) {
                state.isGrounded = true;
            }
            camera.position.y -= dy;
            velocity.y = 0;
        }

        // Fall Reset
        if (camera.position.y < -50) {
            camera.position.set(0, 10, 0);
            velocity.set(0, 0, 0);
        }

        // --- Handle Spray (Continuous Fire) ---
        if (state.isFiring) {
            shoot(true); // pass true to indicate auto-spray
        }

        if (document.onmousedown === null) {
            // Removed internal listener to avoid conflict with global one added above
            document.onmousedown = () => { };
        }

        // Update direction for bobbing
        direction.set(velocity.x, 0, velocity.z);

        // Weapon Bobbing & Recoil (CS2 Style)
        const time = performance.now() * 0.001;
        state.recoilAmount *= 0.85;

        // Weapon Sway (Mouse Movement) - Significantly reduced
        const swayAmount = 0.002;
        const targetSwayX = -state.mouseDeltaX * swayAmount;
        const targetSwayY = state.mouseDeltaY * swayAmount;

        state.weaponSwayX = state.weaponSwayX || 0;
        state.weaponSwayY = state.weaponSwayY || 0;
        state.weaponSwayX += (targetSwayX - state.weaponSwayX) * 0.1;
        state.weaponSwayY += (targetSwayY - state.weaponSwayY) * 0.1;

        let bobX = 0;
        let bobY = 0;
        if (direction.lengthSq() > 0.1 && !state.isCrouching) {
            const speed = state.isWalking ? 4 : 8;
            const amount = state.isWalking ? 0.001 : 0.003;
            bobX = Math.sin(time * speed) * amount;
            bobY = Math.cos(time * speed * 2) * amount;
        }

        // Reset mouse deltas after applying sway
        state.mouseDeltaX = 0;
        state.mouseDeltaY = 0;

        weaponGroup.position.set(bobX + state.weaponSwayX, -state.recoilAmount + bobY + state.weaponSwayY, 0);
        weaponGroup.rotation.z = bobX * 2 + state.weaponSwayX;
        weaponGroup.rotation.y = state.weaponSwayX * 0.5;

        // --- NPC AI Logic ---
        const now = Date.now();

        // Track Player Idle State (More sensitive)
        const distMoved = camera.position.distanceTo(state.lastPlayerPos);
        if (distMoved < 0.01) { // Tightened threshold
            state.playerIdleTime += delta;
        } else {
            state.playerIdleTime = 0;
            state.lastPlayerPos.copy(camera.position);
        }

        npcs.forEach(npc => {
            if (npc.isDead) return;

            let targetPos = null;
            let targetNPC = null;
            const isEnemy = npc.side !== state.playerSide;

            if (isEnemy) {
                targetPos = camera.position.clone();
                // Teammate check
                npcs.forEach(other => {
                    if (other.side === state.playerSide && !other.isDead) {
                        const dToP = npc.mesh.position.distanceTo(camera.position);
                        const dToT = npc.mesh.position.distanceTo(other.mesh.position);
                        if (dToT < dToP) {
                            targetPos = other.mesh.position.clone();
                            targetNPC = other;
                        }
                    }
                });
            } else {
                let closestDist = 1000;
                npcs.forEach(other => {
                    if (other.side !== state.playerSide && !other.isDead) {
                        const d = npc.mesh.position.distanceTo(other.mesh.position);
                        if (d < closestDist) {
                            closestDist = d;
                            targetPos = other.mesh.position.clone();
                            targetNPC = other;
                        }
                    }
                });
            }

            if (targetPos) {
                const headPos = targetPos.clone();
                if (!targetNPC) headPos.y -= 0.2; // Aim at player head

                const flatTarget = targetPos.clone();
                flatTarget.y = npc.mesh.position.y;
                npc.mesh.lookAt(flatTarget);

                const dist = npc.mesh.position.distanceTo(targetPos);

                // AI Movement with Collision
                if (dist > 10.0) {
                    const dir = new THREE.Vector3().subVectors(flatTarget, npc.mesh.position).normalize();
                    const walkStep = dir.multiplyScalar(0.05);
                    const nextPos = npc.mesh.position.clone().add(walkStep);

                    // Robust Collision Check Function
                    const isBlocked = (pos) => {
                        const box = new THREE.Box3().setFromCenterAndSize(
                            pos.clone().add(new THREE.Vector3(0, 1, 0)),
                            new THREE.Vector3(0.8, 2, 0.8)
                        );
                        if (structureBounds.some(b => box.intersectsBox(b))) return true;
                        // Check other NPCs (approximate box)
                        if (npcs.some(n => n !== npc && !n.isDead && new THREE.Box3().setFromObject(n.mesh).intersectsBox(box))) return true;
                        // Check Player
                        if (getPlayerBoundingBox(camera.position).intersectsBox(box)) return true;
                        return false;
                    };

                    if (!isBlocked(nextPos)) {
                        npc.mesh.position.copy(nextPos);
                    } else {
                        // Slide along walls logic (Try X then Z)
                        const slideX = npc.mesh.position.clone().add(new THREE.Vector3(walkStep.x, 0, 0));
                        if (!isBlocked(slideX)) {
                            npc.mesh.position.x = slideX.x;
                        } else {
                            const slideZ = npc.mesh.position.clone().add(new THREE.Vector3(0, 0, walkStep.z));
                            if (!isBlocked(slideZ)) {
                                npc.mesh.position.z = slideZ.z;
                            }
                        }
                    }
                    npc.aimLerp = Math.max(0, npc.aimLerp - 0.05);
                } else {
                    // Aiming & Shooting Logic
                    npc.aimLerp = Math.min(1, npc.aimLerp + 0.05);

                    // Aim parts at target
                    npc.headGroup.lookAt(headPos);
                    npc.armsGroup.lookAt(headPos);

                    // Visual "Bring to eye level" animation
                    npc.armsGroup.position.y = 1.25 + (npc.aimLerp * 0.15);
                    npc.armsGroup.rotation.x = -Math.PI / 8 * npc.aimLerp;

                    // Condition to shoot: Target is stationary or enough time passed
                    const isTargetStill = targetNPC ? false : (state.playerIdleTime > 0.8);
                    const readyToFire = now - npc.lastAttackTime > (targetNPC ? 1500 : 1000);

                    if (isTargetStill && readyToFire) {
                        // Muzzle flash for NPC
                        const flash = new THREE.PointLight(0xffaa00, 3, 5);
                        flash.position.copy(npc.mesh.position).add(new THREE.Vector3(0, 1.4, 0));
                        scene.add(flash);
                        setTimeout(() => scene.remove(flash), 50);

                        if (targetNPC) {
                            let dmg = 40;
                            if (targetNPC.hasArmor) dmg -= 20;
                            targetNPC.health -= dmg;
                            if (targetNPC.health <= 0) killNPC(targetNPC, false);
                        } else {
                            // Player Hit
                            let dmg = 40; // Base body damage
                            // NPCs can occasionally "headshot" player if they are aiming high
                            const isPlayerHeadshot = Math.random() < 0.2;
                            if (isPlayerHeadshot) dmg = 100;

                            if (state.armor > 0) {
                                dmg -= 20;
                                state.armor = Math.max(0, state.armor - 5); // Reduce armor durability
                            }

                            state.health -= Math.max(0, dmg);
                            updateHUD();

                            // Visual red vignette/hit effect
                            document.body.style.backgroundColor = 'rgba(255, 0, 0, 0.3)';
                            setTimeout(() => document.body.style.backgroundColor = '', 50);

                            if (state.health <= 0) {
                                alert("YOU WERE ELIMINATED");
                                location.reload();
                            }
                        }
                        npc.lastAttackTime = now;
                    }
                }
            }
        });
        if (state.isChargingGrenade) {
            state.grenadeCharge = Math.min(1.0, state.grenadeCharge + delta);
            updateHUD();
        }

        // --- Handle Projectiles ---
        for (let i = state.grenades.length - 1; i >= 0; i--) {
            const g = state.grenades[i];
            g.life += delta;
            g.velocity.y -= 18 * delta; // Projectile Gravity

            const nextPos = g.mesh.position.clone().add(g.velocity.clone().multiplyScalar(delta));

            // Collision Detection for Impact Grenades
            let hitAnything = false;
            // Check Ground
            if (nextPos.y < 0.1) hitAnything = true;
            // Check Structures
            const gBox = new THREE.Box3().setFromCenterAndSize(nextPos, new THREE.Vector3(0.3, 0.3, 0.3));
            if (structureBounds.some(b => gBox.intersectsBox(b))) hitAnything = true;

            if (g.isImpact && hitAnything) {
                explode(g.mesh.position);
                scene.remove(g.mesh);
                state.grenades.splice(i, 1);
                continue;
            }

            // Normal Bounce Logic
            if (nextPos.y < 0.1) {
                g.mesh.position.y = 0.1;
                g.velocity.y *= -0.5; // Bounce
                g.velocity.x *= 0.8;
                g.velocity.z *= 0.8;
            } else {
                g.mesh.position.copy(nextPos);
            }

            if (g.life > g.fuse) {
                explode(g.mesh.position);
                scene.remove(g.mesh);
                state.grenades.splice(i, 1);
            }
        }

        // --- Cleanup Tracers ---
        const nowMs = Date.now();
        for (let i = tracers.length - 1; i >= 0; i--) {
            if (nowMs - tracers[i].time > 50) {
                scene.remove(tracers[i].mesh);
                tracers.splice(i, 1);
            }
        }

        composer.render();
    }
}

const getPlayerBoundingBox = (pos) => {
    // Player is roughly 2m tall, 0.6m wide
    const min = new THREE.Vector3(pos.x - 0.3, pos.y - 1.6, pos.z - 0.3); // Feet are 1.6m below eyes
    const max = new THREE.Vector3(pos.x + 0.3, pos.y + 0.4, pos.z + 0.3); // Head is 0.4m above eyes
    return new THREE.Box3(min, max);
};

const checkCollisions = (newPos) => {
    const pBox = getPlayerBoundingBox(newPos);

    // Check Floor
    if (pBox.min.y < 0) return true;

    // Check Walls
    if (structureBounds.some(b => pBox.intersectsBox(b))) return true;

    // Check NPCs (Solid bodies)
    for (const npc of npcs) {
        if (!npc.isDead) { // Only collide with living NPCs
            const npcBox = new THREE.Box3().setFromObject(npc.mesh);
            // Shrink NPC box slightly to allow getting close but not passing
            const size = new THREE.Vector3();
            npcBox.getSize(size);
            npcBox.expandByScalar(-0.2);
            if (pBox.intersectsBox(npcBox)) return true;
        }
    }
    return false;
};

window.onresize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
};

animate();
updateHUD();
