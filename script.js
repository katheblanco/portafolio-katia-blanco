const footerTemplate = document.querySelector('#section-footer-template');
if (footerTemplate) {
  document.querySelectorAll('.page-view').forEach((view) => {
    view.append(footerTemplate.content.cloneNode(true));
  });
}

const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.main-nav');

menuButton.addEventListener('click', () => {
  const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Abrir menú' : 'Cerrar menú');
  navigation.classList.toggle('is-open', !isOpen);
});

navigation.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Abrir menú');
    navigation.classList.remove('is-open');
  });
});

const progressBar = document.querySelector('.scroll-progress span');
let ticking = false;
function updateProgress() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  progressBar.style.width = `${scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0}%`;
  ticking = false;
}
window.addEventListener('scroll', () => {
  if (!ticking) {
    window.requestAnimationFrame(updateProgress);
    ticking = true;
  }
}, { passive: true });
updateProgress();

document.querySelectorAll('.section-shell > *, .project-card, .pull-quote').forEach((element) => {
  if (!element.classList.contains('section-top')) element.classList.add('reveal');
});

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));
} else {
  document.querySelectorAll('.reveal').forEach((element) => element.classList.add('is-visible'));
}

document.querySelectorAll('.year').forEach((year) => { year.textContent = new Date().getFullYear(); });

const characterVideo = document.querySelector('.character-video');
const videoToggle = document.querySelector('.video-toggle');
if (characterVideo && videoToggle) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const syncVideoToggle = () => {
    const playing = !characterVideo.paused;
    videoToggle.innerHTML = playing ? 'Ⅱ <span>Pausar</span>' : '▶ <span>Reproducir</span>';
    videoToggle.setAttribute('aria-label', playing ? 'Pausar animación' : 'Reproducir animación');
  };
  characterVideo.addEventListener('play', syncVideoToggle);
  characterVideo.addEventListener('pause', syncVideoToggle);
  videoToggle.addEventListener('click', () => {
    if (characterVideo.paused) characterVideo.play().catch(syncVideoToggle);
    else characterVideo.pause();
  });
  if (!reducedMotion) characterVideo.play().catch(syncVideoToggle);
}

const projectDialog = document.querySelector('#project-dialog');
if (projectDialog) {
  const projectDialogTitle = projectDialog.querySelector('#project-dialog-title');
  const projectPdf = projectDialog.querySelector('.project-pdf');
  document.querySelectorAll('[data-open-project]').forEach((button) => {
    button.addEventListener('click', () => {
      const title = button.dataset.projectTitle || 'Proyecto completo';
      const pdf = button.dataset.projectPdf;
      projectDialogTitle.textContent = title;
      projectPdf.title = `Documento completo: ${title}`;
      if (pdf) projectPdf.src = `${pdf}#view=FitH`;
      projectDialog.showModal();
    });
  });
  projectDialog.querySelector('[data-close-project]').addEventListener('click', () => projectDialog.close());
  projectDialog.addEventListener('click', (event) => {
    if (event.target === projectDialog) projectDialog.close();
  });
  projectDialog.addEventListener('close', () => {
    projectPdf.src = 'about:blank';
  });
}

document.querySelectorAll('[data-carousel]').forEach((carousel) => {
  const track = carousel.querySelector('[data-carousel-track]');
  const slides = [...track.querySelectorAll('.campaign-slide, [data-carousel-slide]')];
  const counter = carousel.querySelector('[data-carousel-counter]');
  const toggle = carousel.querySelector('[data-carousel-toggle]');
  carousel.querySelectorAll('.original-art img').forEach((image) => {
    const fitFrame = () => {
      if (image.naturalWidth && image.naturalHeight) {
        image.parentElement.style.setProperty('--art-ratio', `${image.naturalWidth} / ${image.naturalHeight}`);
      }
    };
    image.addEventListener('load', fitFrame);
    if (image.complete) fitFrame();
  });
  let currentSlide = 0;
  let playbackRequested = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pointerInside = false;
  let focusInside = false;

  const renderCarousel = () => {
    track.style.transform = `translateX(-${currentSlide * 100}%)`;
    counter.textContent = `${String(currentSlide + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    slides.forEach((slide, index) => {
      const isCurrent = index === currentSlide;
      slide.setAttribute('aria-hidden', String(!isCurrent));
      slide.inert = !isCurrent;
    });
  };
  const updateCarouselToggle = () => {
    toggle.textContent = playbackRequested ? 'Pausar movimiento' : 'Reproducir';
    toggle.setAttribute('aria-pressed', String(playbackRequested));
  };
  const showSlide = (index) => {
    currentSlide = (index + slides.length) % slides.length;
    renderCarousel();
  };

  carousel.querySelector('[data-carousel-prev]').addEventListener('click', () => showSlide(currentSlide - 1));
  carousel.querySelector('[data-carousel-next]').addEventListener('click', () => showSlide(currentSlide + 1));
  toggle.addEventListener('click', () => {
    playbackRequested = !playbackRequested;
    updateCarouselToggle();
  });
  carousel.addEventListener('pointerenter', () => { pointerInside = true; });
  carousel.addEventListener('pointerleave', () => { pointerInside = false; });
  carousel.addEventListener('focusin', () => { focusInside = true; });
  carousel.addEventListener('focusout', (event) => {
    focusInside = carousel.contains(event.relatedTarget);
  });
  carousel.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showSlide(currentSlide - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      showSlide(currentSlide + 1);
    }
  });

  window.setInterval(() => {
    const sectionIsActive = carousel.closest('.page-view')?.classList.contains('is-active');
    if (sectionIsActive && playbackRequested && !pointerInside && !focusInside && document.visibilityState === 'visible') {
      showSlide(currentSlide + 1);
    }
  }, 5200);
  renderCarousel();
  updateCarouselToggle();
});

document.querySelectorAll('[data-card-deck]').forEach((deck) => {
  const cards = [...deck.querySelectorAll('[data-deck-card]')];
  const counter = deck.querySelector('[data-deck-counter]');
  let currentCard = 0;
  const positionClasses = ['deck-card-front', 'deck-card-back-one', 'deck-card-back-two'];

  const renderDeck = () => {
    cards.forEach((card) => {
      card.classList.remove(...positionClasses);
      card.setAttribute('aria-hidden', 'true');
      card.inert = true;
    });

    [0, 1, 2].forEach((offset) => {
      if (offset > 0 && offset >= cards.length) return;
      const card = cards[(currentCard + offset) % cards.length];
      card.classList.add(positionClasses[offset]);
      card.setAttribute('aria-hidden', String(offset !== 0));
      card.inert = offset !== 0;
    });

    counter.textContent = `${String(currentCard + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
    deck.classList.add('is-ready');
  };
  const showCard = (offset) => {
    currentCard = (currentCard + offset + cards.length) % cards.length;
    renderDeck();
  };

  deck.querySelectorAll('[data-deck-prev]').forEach((button) => button.addEventListener('click', () => showCard(-1)));
  deck.querySelectorAll('[data-deck-next]').forEach((button) => button.addEventListener('click', () => showCard(1)));
  deck.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showCard(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      showCard(1);
    }
  });
  renderDeck();
});

const characterLinks = [...document.querySelectorAll('.character-link')];
const pageViews = [...document.querySelectorAll('.page-view')];
const reducedMotionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

function activateView(id, updateAddress = true) {
  const selectedView = pageViews.find((view) => view.id === id) || pageViews[0];
  if (!selectedView) return;

  pageViews.forEach((view) => {
    const isActive = view === selectedView;
    view.classList.toggle('is-active', isActive);
    view.setAttribute('aria-hidden', String(!isActive));
    view.inert = !isActive;
    if (!isActive) view.querySelectorAll('video').forEach((video) => video.pause());
  });

  characterLinks.forEach((link) => {
    const isCurrent = link.hash === `#${selectedView.id}`;
    link.classList.toggle('is-current', isCurrent);
    if (isCurrent) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });

  if (updateAddress && window.location.hash !== `#${selectedView.id}`) {
    window.history.pushState(null, '', `#${selectedView.id}`);
  }

  document.documentElement.style.scrollBehavior = 'auto';
  window.scrollTo(0, 0);
  window.requestAnimationFrame(() => document.documentElement.style.removeProperty('scroll-behavior'));

  if (characterVideo) {
    if (selectedView.id === 'inicio' && !reducedMotionPreference.matches) characterVideo.play().catch(() => {});
    else characterVideo.pause();
  }
  updateProgress();
}

const topicMenu = document.querySelector('[data-topic-menu]');
const topicToggle = topicMenu.querySelector(':scope > summary');
const topicPanel = topicMenu.querySelector('.topic-panel');
const topicLinks = [...topicPanel.querySelectorAll('a')];
const topicGroups = [...topicPanel.querySelectorAll('.topic-group')];
const topicIds = new Set(topicLinks.map((link) => link.hash.slice(1)));
const radioVideos = [...document.querySelectorAll('.radio-piece video')];
radioVideos.forEach((video) => {
  video.addEventListener('play', () => {
    radioVideos.forEach((other) => { if (other !== video) other.pause(); });
  });
});

/* Mapa orbital de Estación 8/9 */
const orbitSection = document.querySelector('.radio-section');
if (orbitSection && radioVideos.length) {
  const scene = orbitSection.querySelector('.orbit-scene');
  const map = scene.querySelector('.orbit-planets');
  const motionButton = scene.querySelector('.orbit-motion');
  const viewButton = scene.querySelector('.orbit-view');
  const closeButton = orbitSection.querySelector('.orbit-close');
  const gallery = orbitSection.querySelector('.radio-gallery');
  const pieces = [...gallery.querySelectorAll('.radio-piece')];
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let moving = !motionPreference.matches;
  let phase = -Math.PI / 2;
  let targetPhase = null;
  let selected = -1;
  let listView = false;
  let inView = true;
  let previousTime = 0;
  let frame = 0;

  const starNames = ['Vega', 'Antares', 'Rigel', 'Sirius', 'Polaris'];
  const planets = pieces.map((piece, index) => {
    const title = piece.querySelector('strong').textContent;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'orbit-planet';
    button.dataset.planet = String(index);
    const starName = starNames[index] || ('Estrella ' + (index + 1));
    button.setAttribute('aria-label', starName + ' — Ver video: ' + title);
    button.title = title;
    button.setAttribute('aria-pressed', 'false');
    const sphere = document.createElement('span');
    sphere.className = 'planet-sphere';
    sphere.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = 'planet-label';
    label.textContent = starName;
    button.append(sphere, label);
    map.append(button);
    return button;
  });

  const positionPlanets = () => {
    planets.forEach((button, index) => {
      const angle = phase + index * Math.PI * 2 / planets.length;
      button.style.left = (50 + 36 * Math.cos(angle)) + '%';
      button.style.top = (47 + 32 * Math.sin(angle)) + '%';
    });
  };
  const updateMotionButton = () => {
    motionButton.textContent = moving ? 'Pausar órbita' : 'Activar órbita';
    motionButton.setAttribute('aria-pressed', String(!moving));
  };
  const animate = (time) => {
    frame = 0;
    const delta = previousTime ? Math.min(time - previousTime, 40) : 0;
    previousTime = time;
    if (!inView || document.hidden || listView) return;
    const interacting = !!map.querySelector(':hover, :focus-visible');
    if (targetPhase !== null) {
      const distance = targetPhase - phase;
      if (Math.abs(distance) < .005 || motionPreference.matches) {
        phase = targetPhase;
        targetPhase = null;
      } else {
        phase += distance * (1 - Math.exp(-delta / 180));
      }
    } else if (moving && !interacting && !radioVideos.some((video) => !video.paused)) {
      phase += delta * .000075;
    }
    positionPlanets();
    frame = window.requestAnimationFrame(animate);
  };
  const startAnimation = () => {
    if (!frame && inView && !document.hidden) {
      previousTime = 0;
      frame = window.requestAnimationFrame(animate);
    }
  };
  const selectPlanet = (index) => {
    selected = index;
    const desired = -Math.PI / 2 - index * Math.PI * 2 / planets.length;
    targetPhase = phase + Math.atan2(Math.sin(desired - phase), Math.cos(desired - phase));
    if (motionPreference.matches) {
      phase = targetPhase;
      targetPhase = null;
      positionPlanets();
    }
    planets.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    pieces.forEach((piece, i) => {
      piece.hidden = i !== index;
      if (i !== index) piece.querySelector('video').pause();
    });
    gallery.hidden = false;
    closeButton.hidden = false;
    const video = pieces[index].querySelector('video');
    video.play().catch(() => {});
    gallery.scrollIntoView({ behavior: motionPreference.matches ? 'instant' : 'smooth', block: 'nearest' });
  };
  planets.forEach((button, index) => button.addEventListener('click', () => selectPlanet(index)));
  motionButton.addEventListener('click', () => {
    moving = !moving;
    updateMotionButton();
    startAnimation();
  });
  viewButton.addEventListener('click', () => {
    listView = !listView;
    radioVideos.forEach((video) => video.pause());
    orbitSection.classList.toggle('is-list-view', listView);
    viewButton.textContent = listView ? 'Ver órbitas' : 'Ver galería';
    viewButton.setAttribute('aria-pressed', String(listView));
    motionButton.hidden = listView;
    closeButton.hidden = true;
    gallery.hidden = !listView;
    pieces.forEach((piece) => { piece.hidden = !listView; });
    if (!listView) startAnimation();
  });
  closeButton.addEventListener('click', () => {
    radioVideos.forEach((video) => video.pause());
    gallery.hidden = true;
    closeButton.hidden = true;
    if (selected >= 0) planets[selected].focus({ preventScroll: true });
    scene.scrollIntoView({ behavior: motionPreference.matches ? 'instant' : 'smooth', block: 'center' });
  });
  motionPreference.addEventListener('change', () => {
    moving = !motionPreference.matches;
    updateMotionButton();
    startAnimation();
  });
  scene.hidden = false;
  gallery.hidden = true;
  pieces.forEach((piece) => { piece.hidden = true; });
  orbitSection.classList.add('is-orbit-ready');
  positionPlanets();
  updateMotionButton();
  if ('IntersectionObserver' in window) {
    const orbitObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) startAnimation();
    });
    orbitObserver.observe(scene);
  }
  document.addEventListener('visibilitychange', startAnimation);
  startAnimation();
}

function setTopicMenuOpen(isOpen) {
  topicMenu.open = isOpen;
  topicGroups.forEach((group) => {
    group.open = isOpen && Boolean(group.querySelector('[aria-current]'));
  });
}

function navigateToTopic(id, updateAddress = true) {
  const target = document.getElementById(id);
  if (!target) return;
  activateView('destacados', false);
  if (updateAddress && window.location.hash !== `#${id}`) window.history.pushState(null, '', `#${id}`);
  topicLinks.forEach((link) => {
    if (link.hash === `#${id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  setTopicMenuOpen(false);
  window.requestAnimationFrame(() => {
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: reducedMotionPreference.matches ? 'auto' : 'smooth', block: 'start' });
  });
}

function navigateToAddress() {
  const id = window.location.hash.slice(1) || 'inicio';
  if (topicIds.has(id)) navigateToTopic(id, false);
  else {
    setTopicMenuOpen(false);
    activateView(id, false);
  }
}

topicGroups.forEach((group) => group.addEventListener('toggle', () => {
  if (group.open) topicGroups.forEach((other) => { if (other !== group) other.open = false; });
}));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && topicMenu.open) {
    setTopicMenuOpen(false);
    topicToggle.focus();
  }
});
document.addEventListener('click', (event) => {
  if (!topicMenu.contains(event.target)) setTopicMenuOpen(false);
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  const id = link.getAttribute('href').slice(1);
  if (topicIds.has(id)) {
    event.preventDefault();
    navigateToTopic(id);
  } else if (pageViews.some((view) => view.id === id)) {
    event.preventDefault();
    setTopicMenuOpen(false);
    activateView(id);
  }
});

window.addEventListener('popstate', navigateToAddress);
navigateToAddress();

const chatPanel = document.querySelector('.chat-panel');
const chatToggle = document.querySelector('.chat-widget .topic-toggle');
const chatBody = chatPanel.querySelector('.chat-body');
const chatInitialContent = chatBody.innerHTML;
let chatTrigger = chatToggle;

function setChatOpen(isOpen, trigger = chatToggle) {
  if (isOpen) {
    chatTrigger = trigger;
    setTopicMenuOpen(false);
    chatBody.innerHTML = chatInitialContent;
  }
  chatPanel.hidden = !isOpen;
  chatToggle.setAttribute('aria-expanded', String(isOpen));
  document.querySelectorAll('[data-open-chat]').forEach((button) => button.setAttribute('aria-expanded', String(isOpen)));
  if (isOpen) chatPanel.querySelector('.chat-close').focus();
  else if (chatTrigger.isConnected && chatTrigger.getClientRects().length) chatTrigger.focus();
  else chatToggle.focus();
}

chatToggle.addEventListener('click', () => setChatOpen(chatPanel.hidden, chatToggle));
document.querySelectorAll('[data-open-chat]').forEach((button) => {
  button.addEventListener('click', () => {
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Abrir menú');
    navigation.classList.remove('is-open');
    setChatOpen(true, button);
  });
});
chatPanel.querySelector('.chat-close').addEventListener('click', () => setChatOpen(false));
chatBody.addEventListener('click', (event) => {
  const channel = event.target.closest('[data-chat-channel]')?.dataset.chatChannel;
  if (channel) {
    const whatsapp = channel === 'whatsapp';
    chatBody.innerHTML = `<p class="chat-message">${whatsapp ? '¡Perfecto! Puedes abrir el chat de WhatsApp de Katia aquí.' : '¡Perfecto! Puedes escribirle a Katia por correo aquí.'}</p>
      <div class="chat-options"><a href="${whatsapp ? 'https://wa.me/573227407651' : 'mailto:katherineblancoh2003@gmail.com'}" ${whatsapp ? 'target="_blank" rel="noopener noreferrer"' : ''}> ${whatsapp ? 'Abrir WhatsApp' : 'Escribir correo'} ↗</a><button type="button" data-chat-back>Volver</button></div>`;
    chatBody.querySelector('a').focus();
  } else if (event.target.closest('[data-chat-back]')) {
    chatBody.innerHTML = chatInitialContent;
    chatBody.querySelector('button').focus();
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !chatPanel.hidden) setChatOpen(false);
});

if ('IntersectionObserver' in window) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      characterLinks.forEach((link) => {
        const isCurrent = link.hash === `#${entry.target.id}`;
        link.classList.toggle('is-current', isCurrent);
        if (isCurrent) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-25% 0px -55% 0px' });
  document.querySelectorAll('#sobre-mi, #destacados, #contacto').forEach((section) => sectionObserver.observe(section));
}
