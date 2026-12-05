
(() => {
  "use strict";

  // =========================================
  // NAIC BUDDY - CONFIGURATION
  // =========================================

  const buddy = document.getElementById("naic-buddy");

  if (!buddy || buddy.dataset.initialized === "true") return;
  buddy.dataset.initialized = "true";

  const character = buddy.querySelector("#buddy-character");
  const bubble = buddy.querySelector("#buddy-bubble");
  const message = buddy.querySelector("#buddy-message");

  if (!character || !bubble || !message) {
    console.error("Naic Buddy: Missing required HTML elements.");
    return;
  }

  // =========================================
  // ADD VOICE CONTROLS
  // =========================================

  let controls = buddy.querySelector(".buddy-controls");

  if (!controls) {
    controls = document.createElement("div");
    controls.className = "buddy-controls";

    controls.innerHTML = `
      <button type="button" class="buddy-control"
        id="buddy-voice" title="Mute voice"
        aria-label="Mute voice">🔊</button>

      <button type="button" class="buddy-control"
        id="buddy-repeat" title="Repeat message"
        aria-label="Repeat message">↻</button>
    `;

    buddy.appendChild(controls);
  }

  const voiceButton = buddy.querySelector("#buddy-voice");
  const repeatButton = buddy.querySelector("#buddy-repeat");

  // =========================================
  // STATE
  // =========================================

  let voiceEnabled = true;
  let voiceUnlocked = false;
  let currentMessage = "";

  let typingTimer = null;
  let idleTimer = null;
  let scrollTimer = null;
  let springTimer = null;
  let hoverTimer = null;

  let isTyping = false;
  let isDragging = false;
  let wasDragged = false;

  let hoveredCard = null;

  let startX = 0;
  let startY = 0;
  let initialX = 0;
  let initialY = 0;

  let currentX = 0;
  let currentY = 0;

  let lastSection = "";
  let introStarted = false;

  // =========================================
  // SECTION MESSAGES
  // =========================================

  const messages = {
    welcome: [
      "Hellooo! Welcome to Naic! I'm your little travel buddy!",
      "Yay! You're here! Let's discover beautiful Naic!",
      "Hiii, traveler! Ready for an adventure?"
    ],

    click: [
      "Hehehe! You found me!",
      "Boop! Did you miss me?",
      "Hiii! Let's explore together!",
      "Yay! I'm happy you're here!",
      "Don't forget me while exploring!",
      "Can I come with you? Pretty please?"
    ],

    home: [
      "Welcome to Naic! Our adventure starts here!",
      "Look around! There's so much to discover!",
      "Your next adventure begins here!"
    ],

    about: [
      "Ooh! Let's learn about Naic!",
      "Naic has a beautiful history!",
      "Let me tell you more about this lovely town!"
    ],

    attractions: [
      "Wow! Look at these beautiful places!",
      "Which attraction would you like to visit?",
      "Don't forget to take pictures!"
    ],

    experiences: [
      "Yay! Time for an adventure!",
      "Let's make unforgettable memories!",
      "Every trip has a story to tell!"
    ],

    gallery: [
      "Awww! Look at those lovely views!",
      "Which picture is your favorite?",
      "I wish I could visit all these places!"
    ],

    food: [
      "Yummm! Are you hungry?",
      "Food trip! Count me in!",
      "Let's find something delicious to eat!"
    ],

    stay: [
      "Tired? Let's find a cozy place to stay!",
      "Imagine waking up beside the beach!",
      "A little vacation sounds nice!"
    ],

    guide: [
      "Don't worry! I'll help you explore!",
      "Let's plan your trip together!",
      "Here's your guide to Naic!"
    ],

    activities: [
      "Yay! Let's do something exciting!",
      "Ready for some fun activities?",
      "Adventure time! Woohoo!"
    ],

    contact: [
      "Need some help? Check this section!",
      "Thank you for visiting our website!",
      "I hope you enjoyed exploring Naic!"
    ],

    idle: [
      "Psst! I'm still here!",
      "Take your time! I'll wait for you!",
      "Where should we go next?",
      "Hehe! I'm having fun with you!",
      "Naic is waiting for you!"
    ]
  };

  function randomMessage(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  // =========================================
  // EXPRESSIONS
  // =========================================

  function setExpression(expression) {
    const expressions = [
      "is-happy",
      "is-surprised",
      "is-sad",
      "is-love",
      "is-sleepy"
    ];

    buddy.classList.remove(...expressions);

    if (expression) {
      buddy.classList.add(expression);
    }
  }

  // =========================================
  // VOICE
  // =========================================

  function getCuteVoice() {
    if (!("speechSynthesis" in window)) return null;

    const voices = window.speechSynthesis.getVoices();

    const preferredNames = [
      /aria/i,
      /jenny/i,
      /zira/i,
      /samantha/i,
      /female/i
    ];

    for (const pattern of preferredNames) {
      const found = voices.find(voice =>
        pattern.test(voice.name) &&
        /^en/i.test(voice.lang)
      );

      if (found) return found;
    }

    return (
      voices.find(voice => voice.lang === "en-US") ||
      voices.find(voice => /^en/i.test(voice.lang)) ||
      null
    );
  }

  function speak(text) {
    if (!voiceEnabled || !voiceUnlocked || !text) return;
    if (!("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);
    const voice = getCuteVoice();

    if (voice) {
      speech.voice = voice;
      speech.lang = voice.lang;
    } else {
      speech.lang = "en-US";
    }

    speech.rate = 0.88;
    speech.pitch = 1.55;
    speech.volume = 1;

    speech.onstart = () => {
      buddy.classList.add("is-talking");
    };

    speech.onend = () => {
      buddy.classList.remove("is-talking");
    };

    speech.onerror = () => {
      buddy.classList.remove("is-talking");
    };

    window.speechSynthesis.speak(speech);
  }

  function unlockVoice() {
    if (voiceUnlocked) return;

    voiceUnlocked = true;

    if (currentMessage && voiceEnabled) {
      speak(currentMessage);
    }
  }

  function handleFirstInteraction(event) {
    if (voiceUnlocked) return;

    if (event.target?.closest?.("#buddy-voice")) return;

    unlockVoice();

    document.removeEventListener(
      "pointerdown",
      handleFirstInteraction,
      true
    );

    document.removeEventListener(
      "keydown",
      handleFirstInteraction,
      true
    );
  }

  document.addEventListener(
    "pointerdown",
    handleFirstInteraction,
    true
  );

  document.addEventListener(
    "keydown",
    handleFirstInteraction,
    true
  );

  if ("speechSynthesis" in window) {
    window.speechSynthesis.onvoiceschanged = getCuteVoice;
  }

  // =========================================
  // SHOW MESSAGE
  // =========================================

  function showMessage(text, expression = "is-happy", shouldSpeak = true) {
    if (!text) return;

    currentMessage = text;

    clearInterval(typingTimer);

    isTyping = true;

    bubble.classList.remove("is-hidden");
    bubble.setAttribute("aria-live", "polite");

    setExpression(expression);

    message.textContent = "";

    let index = 0;

    typingTimer = setInterval(() => {
      message.textContent += text.charAt(index);
      index++;

      if (index >= text.length) {
        clearInterval(typingTimer);
        isTyping = false;
      }
    }, 15);

    if (shouldSpeak) {
      speak(text);
    }
  }

  function react(text, expression = "is-happy") {
    showMessage(text, expression, true);

    character.style.animation = "none";
    void character.offsetWidth;
    character.style.animation = "";
  }

  // =========================================
  // HOVER TO READ
  // TOURIST ATTRACTIONS + TRAVEL EXPERIENCES
  // =========================================

  function getCardInformation(card) {
    const title = card.querySelector("h3, h2, h4");
    const paragraphs = card.querySelectorAll("p, small");

    const titleText = title?.innerText.trim() || "";

    const descriptions = [...paragraphs]
      .map(element => element.innerText.trim())
      .filter(Boolean);

    return [titleText, ...descriptions]
      .filter(Boolean)
      .join(". ");
  }

  function startCardReading(card) {
    clearTimeout(hoverTimer);

    hoveredCard = card;

    hoverTimer = setTimeout(() => {
      if (hoveredCard !== card) return;

      const information = getCardInformation(card);

      if (!information) return;

      showMessage(
        information,
        "is-happy",
        true
      );

    }, 2000);
  }

  function stopCardReading(card) {
    if (hoveredCard !== card) return;

    clearTimeout(hoverTimer);
    hoveredCard = null;
  }

  function enableHoverReading() {
    const attractionCards = document.querySelectorAll(
      "#attractions .card"
    );

    const experienceCards = document.querySelectorAll(
      "#experiences .note"
    );

    const readableCards = [
      ...attractionCards,
      ...experienceCards
    ];

    readableCards.forEach(card => {
      card.addEventListener("pointerenter", event => {
        if (event.pointerType === "touch") return;

        startCardReading(card);
      });

      card.addEventListener("pointerleave", () => {
        stopCardReading(card);
      });
    });
  }

  enableHoverReading();

  // =========================================
  // DETECT WEBSITE SECTIONS
  // =========================================

  const sectionIds = [
    "home",
    "about",
    "attractions",
    "experiences",
    "gallery",
    "food",
    "stay",
    "guide",
    "activities",
    "contact"
  ];

  function getSections() {
    return sectionIds
      .map(id => document.getElementById(id))
      .filter(Boolean);
  }

  function getCurrentSection() {
    const sections = getSections();

    if (!sections.length) return "";

    const marker = window.innerHeight * 0.40;

    let current = sections[0];

    for (const section of sections) {
      const rect = section.getBoundingClientRect();

      if (rect.top <= marker && rect.bottom > marker) {
        return section.id;
      }

      if (rect.top <= marker) {
        current = section;
      }
    }

    return current.id;
  }

  function handleScroll() {
    if (!buddy.classList.contains("is-ready")) return;

    const section = getCurrentSection();

    if (!section || section === lastSection) return;

    lastSection = section;

    if (messages[section]) {
      react(randomMessage(messages[section]));
    }
  }

  window.addEventListener("scroll", () => {
    clearTimeout(scrollTimer);

    scrollTimer = setTimeout(handleScroll, 150);
  }, { passive: true });

  // =========================================
  // INTRO ANIMATION
  // =========================================

  function startIntro() {
    if (introStarted) return;

    introStarted = true;

    buddy.classList.remove("buddy-hidden");
    buddy.classList.add("buddy-intro");

    showMessage(
      randomMessage(messages.welcome),
      "is-happy",
      false
    );

    setTimeout(() => {
      buddy.classList.remove("buddy-intro");
      buddy.classList.add("buddy-exit");

      setTimeout(() => {
        buddy.classList.remove("buddy-exit");
        buddy.classList.add("is-ready");

        showMessage(
          "Let's explore Naic together!",
          "is-happy",
          false
        );

        lastSection = getCurrentSection();

        startIdleMessages();
      }, 1000);

    }, 3500);
  }

  // =========================================
  // WAIT FOR LOADER
  // =========================================

  function loaderIsGone() {
    const loader = document.getElementById("loader");

    if (!loader) return true;

    const style = getComputedStyle(loader);

    return (
      loader.hidden ||
      loader.classList.contains("hidden") ||
      loader.classList.contains("loaded") ||
      style.display === "none" ||
      style.visibility === "hidden" ||
      Number(style.opacity) === 0
    );
  }

  function waitForLoader() {
    const loader = document.getElementById("loader");

    if (!loader || loaderIsGone()) {
      setTimeout(startIntro, 400);
      return;
    }

    let checkTimer;

    const observer = new MutationObserver(() => {
      if (loaderIsGone()) {
        observer.disconnect();
        clearInterval(checkTimer);
        setTimeout(startIntro, 300);
      }
    });

    observer.observe(loader, {
      attributes: true,
      attributeFilter: ["class", "style", "hidden"]
    });

    checkTimer = setInterval(() => {
      if (loaderIsGone()) {
        observer.disconnect();
        clearInterval(checkTimer);
        setTimeout(startIntro, 300);
      }
    }, 250);

    setTimeout(() => {
      if (!introStarted) {
        observer.disconnect();
        clearInterval(checkTimer);
        startIntro();
      }
    }, 15000);
  }

  // =========================================
  // CHARACTER CLICK
  // =========================================

  character.addEventListener("click", () => {
    if (wasDragged) {
      wasDragged = false;
      return;
    }

    unlockVoice();

    const expression = randomMessage([
      "is-happy",
      "is-surprised",
      "is-love"
    ]);

    react(randomMessage(messages.click), expression);
  });

  // =========================================
  // VOICE BUTTON
  // =========================================

  voiceButton.addEventListener("click", event => {
    event.stopPropagation();

    voiceEnabled = !voiceEnabled;

    voiceButton.textContent = voiceEnabled ? "🔊" : "🔇";
    voiceButton.title = voiceEnabled ? "Mute voice" : "Enable voice";

    if (!voiceEnabled) {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }

      buddy.classList.remove("is-talking");
      return;
    }

    unlockVoice();
    speak(currentMessage);
  });

  // =========================================
  // REPEAT BUTTON
  // =========================================

  repeatButton.addEventListener("click", event => {
    event.stopPropagation();

    unlockVoice();
    speak(currentMessage);
  });

  // =========================================
  // DRAG AND STRETCH
  // =========================================

  character.addEventListener("pointerdown", event => {
    if (buddy.classList.contains("buddy-intro")) return;
    if (event.button !== undefined && event.button !== 0) return;

    isDragging = true;
    wasDragged = false;

    startX = event.clientX;
    startY = event.clientY;

    initialX = currentX;
    initialY = currentY;

    buddy.classList.add("is-dragging");

    try {
      character.setPointerCapture(event.pointerId);
    } catch (_) {}
  });

  character.addEventListener("pointermove", event => {
    if (!isDragging) return;

    const dx = event.clientX - startX;
    const dy = event.clientY - startY;

    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      wasDragged = true;
    }

    const rect = buddy.getBoundingClientRect();

    const newLeft = Math.max(
      0,
      Math.min(
        rect.left + dx,
        window.innerWidth - rect.width
      )
    );

    const newTop = Math.max(
      0,
      Math.min(
        rect.top + dy,
        window.innerHeight - rect.height
      )
    );

    currentX = initialX + (newLeft - rect.left);
    currentY = initialY + (newTop - rect.top);

    buddy.style.setProperty("--buddy-x", `${currentX}px`);
    buddy.style.setProperty("--buddy-y", `${currentY}px`);

    const stretch = Math.min(Math.abs(dx) * 0.002, 0.20);
    const squash = Math.min(Math.abs(dy) * 0.002, 0.20);

    buddy.style.setProperty("--stretch-x", 1 + stretch);
    buddy.style.setProperty("--stretch-y", 1 - squash);

    buddy.style.setProperty(
      "--buddy-tilt",
      `${Math.max(-15, Math.min(15, dx * 0.12))}deg`
    );
  });

  function stopDragging() {
    if (!isDragging) return;

    isDragging = false;

    buddy.classList.remove("is-dragging");
    buddy.classList.add("is-springing");

    buddy.style.setProperty("--stretch-x", "1");
    buddy.style.setProperty("--stretch-y", "1");
    buddy.style.setProperty("--buddy-tilt", "0deg");

    clearTimeout(springTimer);

    springTimer = setTimeout(() => {
      buddy.classList.remove("is-springing");
    }, 600);
  }

  character.addEventListener("pointerup", stopDragging);
  character.addEventListener("pointercancel", stopDragging);
  character.addEventListener("lostpointercapture", stopDragging);

  // =========================================
  // IDLE MESSAGES
  // =========================================

  function startIdleMessages() {
    clearInterval(idleTimer);

    idleTimer = setInterval(() => {
      if (
        !buddy.classList.contains("is-ready") ||
        isDragging ||
        isTyping ||
        document.hidden ||
        hoveredCard
      ) {
        return;
      }

      showMessage(
        randomMessage(messages.idle),
        "is-sleepy",
        true
      );
    }, 35000);
  }

  // =========================================
  // TAB VISIBILITY
  // =========================================

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      buddy.classList.remove("is-talking");
    }
  });

  // =========================================
  // WINDOW RESIZE
  // =========================================

  window.addEventListener("resize", () => {
    const rect = buddy.getBoundingClientRect();

    const left = Math.max(
      0,
      Math.min(rect.left, window.innerWidth - rect.width)
    );

    const top = Math.max(
      0,
      Math.min(rect.top, window.innerHeight - rect.height)
    );

    const dx = left - rect.left;
    const dy = top - rect.top;

    currentX += dx;
    currentY += dy;

    buddy.style.setProperty("--buddy-x", `${currentX}px`);
    buddy.style.setProperty("--buddy-y", `${currentY}px`);
  });

  // =========================================
  // START
  // =========================================

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", waitForLoader);
  } else {
    waitForLoader();
  }

})();
