(() => {
  'use strict';

  const welcomePage = document.getElementById('welcomePage');
  const lessonPage = document.getElementById('lessonPage');
  const getStarted = document.getElementById('getStarted');
  const lessonCards = [...document.querySelectorAll('.lesson-card')];
  const modal = document.getElementById('videoModal');
  const closeModalButton = document.getElementById('closeModal');
  const exitLessonButton = document.getElementById('exitLesson');
  const video = document.getElementById('lessonVideo');
  const videoShell = document.getElementById('videoShell');
  const fallback = document.getElementById('videoFallback');
  const centerPlay = document.getElementById('centerPlay');
  const playPause = document.getElementById('playPause');
  const seekBar = document.getElementById('seekBar');
  const timeCode = document.getElementById('timeCode');
  const volumeBar = document.getElementById('volumeBar');
  const muteButton = document.getElementById('muteButton');
  const speedButton = document.getElementById('speedButton');
  const fullscreenButton = document.getElementById('fullscreenButton');
  const modalLessonNumber = document.getElementById('modalLessonNumber');
  const videoTitle = document.getElementById('videoTitle');
  const videoFallbackTitle = document.getElementById('videoFallbackTitle');
  const videoFallbackMessage = document.getElementById('videoFallbackMessage');
  const soundToggles = [...document.querySelectorAll('.sound-toggle')];
  const canvas = document.getElementById('particleCanvas');
  const context = canvas.getContext('2d');

  let audioContext;
  let interfaceMuted = false;
  let modalOpen = false;
  let closeTimer;
  let controlsTimer;
  let lastFocusedElement;
  let lessonDuration = 1348;

  function ensureAudioContext() {
    if (!audioContext) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) audioContext = new AudioContext();
    }
    if (audioContext?.state === 'suspended') audioContext.resume();
    return audioContext;
  }

  function playTone(type = 'hover') {
    if (interfaceMuted) return;
    const ac = ensureAudioContext();
    if (!ac) return;

    const now = ac.currentTime;
    const oscillator = ac.createOscillator();
    const gain = ac.createGain();
    const settings = {
      hover: [520, 0.025, 0.018],
      click: [690, 0.055, 0.035],
      transition: [420, 0.12, 0.045],
      open: [590, 0.09, 0.04],
      close: [310, 0.10, 0.035],
      control: [760, 0.045, 0.025]
    };
    const [frequency, duration, volume] = settings[type] || settings.hover;

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.13, now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain).connect(ac.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  function setInterfaceMuted(muted) {
    interfaceMuted = muted;
    soundToggles.forEach((button) => {
      button.classList.toggle('is-muted', muted);
      button.setAttribute('aria-pressed', String(muted));
      button.setAttribute('aria-label', muted ? 'Unmute interface sounds' : 'Mute interface sounds');
    });
  }

  soundToggles.forEach((button) => {
    button.addEventListener('click', () => {
      setInterfaceMuted(!interfaceMuted);
      if (!interfaceMuted) playTone('click');
    });
  });

  document.querySelectorAll('button, [role="button"]').forEach((element) => {
    element.addEventListener('mouseenter', () => playTone('hover'));
    element.addEventListener('click', () => {
      playTone('click');
      element.classList.remove('is-pushed');
      void element.offsetWidth;
      element.classList.add('is-pushed');
      window.setTimeout(() => element.classList.remove('is-pushed'), 380);
    });
  });

  getStarted.addEventListener('click', () => {
    playTone('transition');
    welcomePage.style.opacity = '0';
    welcomePage.style.transform = 'translateY(-18px)';
    welcomePage.style.transition = 'opacity .35s ease, transform .35s ease';
    window.setTimeout(() => {
      welcomePage.hidden = true;
      lessonPage.hidden = false;
      lessonPage.classList.add('is-entering');
      window.scrollTo({ top: 0, behavior: 'instant' });
    }, 330);
  });

  function openModal(card) {
    lastFocusedElement = document.activeElement;
    lessonDuration = Number(card.dataset.duration);
    modalLessonNumber.textContent = card.dataset.number;
    videoTitle.textContent = card.dataset.title;
    videoFallbackTitle.textContent = card.dataset.title;
    videoFallbackMessage.textContent = `The ${card.dataset.title} video could not be loaded.`;
    timeCode.textContent = `00:00 / ${formatTime(lessonDuration)}`;
    fallback.hidden = true;
    centerPlay.hidden = false;
    video.dataset.fallbackSource = card.dataset.fallbackSource || '';
    video.src = card.dataset.source;
    video.load();
    modal.hidden = false;
    modal.classList.remove('is-closing');
    modal.classList.add('is-open');
    modalOpen = true;
    playTone('open');
    window.setTimeout(() => closeModalButton.focus(), 450);
  }

  function closeModal() {
    if (!modalOpen) return;
    modalOpen = false;
    playTone('close');
    video.pause();
    modal.classList.remove('is-open');
    modal.classList.add('is-closing');
    clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => {
      modal.hidden = true;
      modal.classList.remove('is-closing');
      lastFocusedElement?.focus();
    }, 340);
  }

  lessonCards.forEach((card) => {
    card.addEventListener('click', () => openModal(card));
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openModal(card);
      }
    });
  });
  closeModalButton.addEventListener('click', closeModal);
  exitLessonButton.addEventListener('click', closeModal);
  modal.querySelector('[data-close-modal]').addEventListener('click', closeModal);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modalOpen) closeModal();
  });

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return '00:00';
    const rounded = Math.floor(seconds);
    const minutes = Math.floor(rounded / 60);
    const remainder = rounded % 60;
    return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
  }

  function updateRangeFill(input) {
    const min = Number(input.min) || 0;
    const max = Number(input.max) || 100;
    const percent = ((Number(input.value) - min) / (max - min)) * 100;
    input.style.background = `linear-gradient(to right, #00e676 0%, #00e676 ${percent}%, rgba(255,255,255,.22) ${percent}%)`;
  }

  function updateTime() {
    const duration = Number.isFinite(video.duration) ? video.duration : lessonDuration;
    const progress = duration ? (video.currentTime / duration) * 100 : 0;
    seekBar.value = String(progress);
    timeCode.textContent = `${formatTime(video.currentTime)} / ${formatTime(duration)}`;
    updateRangeFill(seekBar);
  }

  function updatePlayState() {
    const playing = !video.paused && !video.ended;
    playPause.classList.toggle('is-playing', playing);
    playPause.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    centerPlay.classList.toggle('is-hidden', playing);
  }

  function togglePlayback() {
    if (video.paused || video.ended) {
      video.play().catch(() => {
        fallback.hidden = false;
      });
    } else {
      video.pause();
    }
  }

  playPause.addEventListener('click', () => {
    playTone('control');
    togglePlayback();
  });
  centerPlay.addEventListener('click', () => {
    playTone('control');
    togglePlayback();
  });
  video.addEventListener('click', togglePlayback);
  video.addEventListener('play', updatePlayState);
  video.addEventListener('pause', updatePlayState);
  video.addEventListener('ended', updatePlayState);
  video.addEventListener('timeupdate', updateTime);
  video.addEventListener('loadedmetadata', updateTime);
  video.addEventListener('loadeddata', () => {
    fallback.hidden = true;
    centerPlay.hidden = false;
  });
  video.addEventListener('error', () => {
    const fallbackSource = video.dataset.fallbackSource;
    if (fallbackSource && video.src !== fallbackSource) {
      video.src = fallbackSource;
      video.load();
      return;
    }
    fallback.hidden = false;
    centerPlay.hidden = true;
  });

  seekBar.addEventListener('input', () => {
    const duration = Number.isFinite(video.duration) ? video.duration : lessonDuration;
    video.currentTime = (Number(seekBar.value) / 100) * duration;
    updateRangeFill(seekBar);
  });
  seekBar.addEventListener('change', () => playTone('control'));

  volumeBar.addEventListener('input', () => {
    video.volume = Number(volumeBar.value);
    video.muted = video.volume === 0;
    muteButton.classList.toggle('is-muted', video.muted);
    updateRangeFill(volumeBar);
  });
  muteButton.addEventListener('click', () => {
    playTone('control');
    video.muted = !video.muted;
    muteButton.classList.toggle('is-muted', video.muted);
  });

  const speeds = [1, 1.25, 1.5, 2];
  speedButton.addEventListener('click', () => {
    playTone('control');
    const currentIndex = speeds.indexOf(video.playbackRate);
    const next = speeds[(currentIndex + 1) % speeds.length];
    video.playbackRate = next;
    speedButton.textContent = `${next}x`;
    speedButton.setAttribute('aria-label', `Playback speed: ${next}x`);
  });

  fullscreenButton.addEventListener('click', () => {
    playTone('control');
    if (!document.fullscreenElement) {
      videoShell.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  });

  videoShell.addEventListener('mousemove', () => {
    videoShell.classList.add('show-controls');
    clearTimeout(controlsTimer);
    controlsTimer = window.setTimeout(() => videoShell.classList.remove('show-controls'), 1800);
  });

  updateRangeFill(seekBar);
  updateRangeFill(volumeBar);

  function resizeCanvas() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * ratio);
    canvas.height = Math.floor(window.innerHeight * ratio);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  const particles = Array.from({ length: 42 }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    vx: (Math.random() - .5) * .16,
    vy: (Math.random() - .5) * .16,
    radius: Math.random() * 1.3 + .35
  }));

  function animateParticles() {
    context.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles.forEach((particle, index) => {
      particle.x += particle.vx;
      particle.y += particle.vy;
      if (particle.x < 0 || particle.x > window.innerWidth) particle.vx *= -1;
      if (particle.y < 0 || particle.y > window.innerHeight) particle.vy *= -1;

      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fillStyle = 'rgba(0,230,118,.32)';
      context.fill();

      for (let next = index + 1; next < particles.length; next += 1) {
        const other = particles[next];
        const dx = particle.x - other.x;
        const dy = particle.y - other.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 105) {
          context.beginPath();
          context.moveTo(particle.x, particle.y);
          context.lineTo(other.x, other.y);
          context.strokeStyle = `rgba(0,230,118,${(1 - distance / 105) * .07})`;
          context.stroke();
        }
      }
    });
    requestAnimationFrame(animateParticles);
  }

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  animateParticles();
})();
