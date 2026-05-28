// ==========================================
// AUDIO SYSTEM (Web Audio API Synth + HTML5)
// ==========================================
const AudioSys = {
    ctx: null,
    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
    },
    playTone(freq, type, duration, vol=0.1) {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        gain.gain.setValueAtTime(vol, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    },
    playTypeSound() {
        // High pitched short beep
        this.playTone(800 + Math.random()*200, 'square', 0.05, 0.05);
    },
    playSelectSound() {
        this.playTone(600, 'sine', 0.1, 0.2);
        setTimeout(() => this.playTone(800, 'sine', 0.2, 0.2), 100);
    },
    playDangerSound() {
        this.playTone(100, 'sawtooth', 1.0, 0.3);
    },
    playMagicSound() {
        for(let i=0; i<10; i++) {
            setTimeout(() => this.playTone(400 + i*100, 'sine', 0.1, 0.1), i*50);
        }
    }
};

// ==========================================
// PARTICLE SYSTEM (Canvas)
// ==========================================
const canvas = document.getElementById('particle-canvas');
const ctx = canvas.getContext('2d');
let particles = [];
let particleType = 'light'; // 'light', 'rain'

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class Particle {
    constructor() {
        this.reset();
    }
    reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2 + 1;
        this.speedX = Math.random() * 1 - 0.5;
        this.speedY = Math.random() * -1 - 0.5;
        this.opacity = Math.random() * 0.5 + 0.1;
    }
    update() {
        if (particleType === 'light') {
            this.x += this.speedX;
            this.y += this.speedY;
            if (this.y < 0) this.y = canvas.height;
            if (this.x < 0) this.x = canvas.width;
            if (this.x > canvas.width) this.x = 0;
        } else if (particleType === 'rain') {
            this.x += 1; // wind
            this.y += 10; // fast fall
            if (this.y > canvas.height) {
                this.y = -10;
                this.x = Math.random() * canvas.width;
            }
        }
    }
    draw() {
        ctx.fillStyle = particleType === 'light' ? `rgba(0, 210, 255, ${this.opacity})` : `rgba(200, 200, 255, 0.6)`;
        ctx.beginPath();
        if(particleType === 'light') {
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        } else {
            ctx.rect(this.x, this.y, 1, 15);
        }
        ctx.fill();
    }
}

for (let i = 0; i < 100; i++) {
    particles.push(new Particle());
}

function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
        p.update();
        p.draw();
    });
    requestAnimationFrame(animateParticles);
}
animateParticles();

// ==========================================
// GAME LOGIC & STATE
// ==========================================

// Screens
const screens = {
    tap: document.getElementById('screen-tap'),
    home: document.getElementById('screen-home'),
    gadget: document.getElementById('screen-gadget'),
    transition: document.getElementById('screen-transition'),
    story: document.getElementById('screen-story')
};

function switchScreen(screenName) {
    Object.values(screens).forEach(s => s.classList.remove('active'));
    screens[screenName].classList.add('active');
}

// Story Data
const chapter1 = [
    { speaker: "시스템", text: "목적지: 베트남 호이안...", action: "none", bgImage: "vn_hoian.png" },
    { speaker: "노진구", text: "와! 여기 경치가 정말 예쁘다, 도라에몽!", action: "talk", bgImage: "vn_hoian.png" },
    { speaker: "이슬이", text: "저기 밝은 등불들이 너무 아름다워!", action: "talk", bgImage: "vn_hoian.png" },
    { speaker: "이슬이", text: "베트남 전통 의상인 '아오자이'를 입어봤어. 어때?", action: "talk", bgImage: "vn_aodai.jpg" },
    { speaker: "도라미", text: "와! 너무 예쁘다, 이슬아!", action: "talk", bgImage: "vn_aodai.jpg" },
    { speaker: "도라에몽", text: "우리 다같이 베트남 전통 모자인 '논라'를 써보자!", action: "talk", bgImage: "vn_nonla.png" },
    { speaker: "퉁퉁이", text: "와하하! 이 모자 진짜 마음에 드는데?", action: "shake_talk", bgImage: "vn_nonla.png" },
    { speaker: "비실이", text: "이제 배고프다. 쌀국수 먹으러 가자!", action: "talk", bgImage: "vn_pho.png" },
    { speaker: "퉁퉁이", text: "난 쌀국수 10그릇 먹을 거야!", action: "shake_talk", bgImage: "vn_pho.png" },
    { speaker: "노진구", text: "와, 이거 진짜 맛있다! 국물이 진하고 면도 쫄깃쫄깃해!", action: "talk", bgImage: "vn_pho.png" },
    { speaker: "도라에몽", text: "다음 목적지는 닌빈! 아름다운 산과 강으로 유명한 곳이야!", action: "talk", bgImage: "vn_ninhbinh.png" },
    { speaker: "이슬이", text: "와... 진짜 환상적인 경치다! 이렇게 아름다운 곳이 있다니!", action: "talk", bgImage: "vn_ninhbinh.png" },
    { speaker: "노진구", text: "저 작은 나루배를 타고 동굴을 지나갈 수 있어?", action: "talk", bgImage: "vn_ninhbinh.png" },
    { speaker: "도라에몽", text: "물론이죠! 베트남 여행의 마지막 모험, 시작!", action: "talk", bgImage: "vn_ninhbinh.png" },
    { speaker: "", text: "모두 보트를 타며 아름다운 닌빈의 황혼을 바라보며, 다음에 베트남을 다시 방문하자고 맹세합니다.", action: "light", bgImage: "vn_ninhbinh.png" }
];
let currentLine = 0;
let isTyping = false;
let typeInterval;

const dialogueBox = document.querySelector('.dialogue-box');
const textEl = document.getElementById('dialogue-text');
const speakerEl = document.getElementById('speaker-name');
const charPortrait = document.getElementById('char-dora');
const clickIndicator = document.querySelector('.click-indicator');
const cursor = document.querySelector('.type-cursor');

// Flow
screens.tap.addEventListener('click', () => {
    AudioSys.init();
    AudioSys.playSelectSound();
    switchScreen('home');
});

document.getElementById('btn-start').addEventListener('click', () => {
    AudioSys.playSelectSound();
    switchScreen('gadget');
});

document.querySelector('.gadget-card').addEventListener('click', () => {
    AudioSys.playMagicSound();
    switchScreen('transition');
    
    // After transition animation (3s)
    setTimeout(() => {
        switchScreen('story');
        startStory();
    }, 3000);
});

// Story Engine
function startStory() {
    currentLine = 0;
    setTimeout(() => {
        document.querySelector('.character-area').classList.add('show');
        nextLine();
    }, 1000);
}

function nextLine() {
    if (isTyping) {
        // Skip typing
        clearInterval(typeInterval);
        textEl.innerHTML = chapter1[currentLine].text;
        isTyping = false;
        finishLine();
        return;
    }

    currentLine++;
    if (currentLine > chapter1.length) return; // End for now

    const line = chapter1[currentLine - 1];
    speakerEl.innerText = line.speaker;
    speakerEl.style.display = line.speaker ? 'block' : 'none';
    textEl.innerHTML = '';
    clickIndicator.classList.remove('show');
    cursor.style.display = 'inline-block';
    
    // Change background image dynamically
    if (line.bgImage) {
        document.getElementById('scene-bg').style.backgroundImage = `url('${line.bgImage}')`;
    }
    
    // Actions
    if(line.action.includes('talk')) charPortrait.classList.add('talking');
    else charPortrait.classList.remove('talking');
    
    if(line.action.includes('shake')) {
        screens.story.classList.add('shake');
        AudioSys.playDangerSound();
        setTimeout(() => screens.story.classList.remove('shake'), 500);
    }
    
    if(line.action === 'rain') {
        particleType = 'rain';
    }

    // Typewriter
    isTyping = true;
    let charIndex = 0;
    typeInterval = setInterval(() => {
        textEl.innerHTML += line.text.charAt(charIndex);
        if (charIndex % 3 === 0) AudioSys.playTypeSound();
        charIndex++;
        if (charIndex >= line.text.length) {
            clearInterval(typeInterval);
            isTyping = false;
            finishLine();
        }
    }, 40);
}

function finishLine() {
    charPortrait.classList.remove('talking');
    clickIndicator.classList.add('show');
    cursor.style.display = 'none';
}

dialogueBox.addEventListener('click', nextLine);
