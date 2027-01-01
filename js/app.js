const App = {
    data: window.PortfolioData || { caseStudies: [], projects: [], testimonials: [] },

    projectImages: {
        'graphy': 'img/graphy.png',
        'unacademy': 'img/unacademy.png',
        'clay-time': 'img/clay-time.png',
        'create-share': 'img/create-share.png',
        'youtube-coach': 'img/youtube-coach.png',
        'jagat-jamini': 'img/jagat-jamini.jpg',
        'bonfire': 'img/bonfire.png',
        'exalt-body': 'img/exalt-body.jpg',
        'photo': 'img/photo.jpg',
        'newzera': 'img/newzera.jpg',
        'univinks': 'img/univinks/univinks (1).jpg'
    },

    init() {
        this.renderCaseStudies();
        this.renderProjects();
        this.renderTestimonials();
        this.setupJourney();

        this.setupScrollListener();
        this.setupNavLinks();
        this.setupNavSpy();
        this.setupScrollObserver();
        this.setupInteractiveCanvas();
        this.setupMobileCorners();
        this.setupGyroscopeTracker();
        this.setupAbstractShapes();
        this.setupScrollToTop();
        this.setupResumeNotes();

        console.log("App Initialized. Running completely on Vanilla JS and CSS.");

        setTimeout(() => {
            if (window.location.hash) {
                const targetEl = document.querySelector(window.location.hash);
                const wrapper = document.getElementById('scroll-wrapper');
                if (targetEl && wrapper) {
                    if (targetEl.id === 'talk-to-me') {
                        wrapper.scrollTo({ top: targetEl.offsetTop, behavior: 'instant' });
                        return;
                    }
                    const clayChapter = targetEl.id === 'journey'
                        && new URLSearchParams(location.search).get('chapter') === 'clay-time';
                    const stage = clayChapter ? targetEl.querySelector('.journey-stage') : null;
                    const chapterOffset = stage ? (targetEl.offsetHeight - stage.offsetHeight) * 1.12 / 3 : 0;
                    wrapper.scrollTo({
                        top: targetEl.offsetTop + chapterOffset - (clayChapter ? 0 : 60)
                    });
                }
            }
        }, 100);
    },

    setupScrollListener() {
        const wrapper = document.getElementById('scroll-wrapper');
        if (!wrapper) return;
        wrapper.addEventListener('scroll', () => {
            if (wrapper.scrollTop > 50) {
                document.body.classList.add('scrolled');
            } else {
                document.body.classList.remove('scrolled');
            }
        });
        if (wrapper.scrollTop > 50) document.body.classList.add('scrolled');
    },

    setupScrollToTop() {
        const topHeading = document.querySelector('.top-heading');
        const wrapper = document.getElementById('scroll-wrapper');
        if (!topHeading || !wrapper) return;

        topHeading.addEventListener('click', () => {
            // Only scroll to top if the site is in "scrolled" state (shows 'Scroll to top')
            if (document.body.classList.contains('scrolled')) {
                wrapper.scrollTo({
                    top: 0
                });
            }
        });
    },

    setTopNote(note) {
        const message = document.getElementById('resume-message');
        if (!message) return;
        message.textContent = note;
        document.body.classList.add('has-resume-message');
    },

    clearTopNote() {
        document.body.classList.remove('has-resume-message');
        const message = document.getElementById('resume-message');
        if (message) message.textContent = '';
    },

    setupResumeNotes() {
        const corner = document.getElementById('header-resume');
        const trigger = corner?.querySelector('.resume-trigger');
        const message = document.getElementById('resume-message');
        if (!trigger || !message) return;

        const notes = [
            'PDF with personality.',
            'One page, many tabs.',
            'Yes, I do the research.',
            'Pixels, meet people.',
            'Ctrl+Z is my cardio.',
            'Built for curious eyes.',
            'Still iterating, always.',
            'Design is a team sport.',
            'Ask me about the frames.',
            'Plot twist: I love data.'
        ];
        let next = 0;
        const reset = () => this.clearTopNote();

        trigger.addEventListener('click', () => {
            this.setTopNote(notes[next]);
            next = (next + 1) % notes.length;
        });
        corner.addEventListener('mouseleave', reset);
        document.addEventListener('click', event => {
            if (!event.isTrusted) return;
            if (!corner.contains(event.target) && !document.getElementById('hero-face-anim')?.contains(event.target)) reset();
        });
        document.getElementById('scroll-wrapper')?.addEventListener('scroll', reset, { passive: true });
    },

    setupJourney() {
        const section = document.getElementById('journey');
        const wrapper = document.getElementById('scroll-wrapper');
        if (!section || !wrapper) return;
        const stage = section.querySelector('.journey-stage');
        const panels = [...section.querySelectorAll('.journey-panel')];
        const steps = [...section.querySelectorAll('.journey-step[data-step]')];
        const badge = section.querySelector('.journey-badge');
        const now = section.querySelector('.journey-now');
        const reduced = matchMedia('(prefers-reduced-motion: reduce)');
        const state = { active: 0, progress: 0, x: 0, y: 0, converged: false };
        window.journeyState = state;
        const photoPositions = [
            [12, 16, -7], [51, 29, 6], [34, 10, -3],
            [25, 41, 8], [31, 7, 9], [19, 36, 2]
        ];
        const compactPhotoPositions = [
            [8, 7, -8], [50, 7, 7], [8, 48, -3],
            [50, 48, -7], [32, 3, 9], [19, 29, 2]
        ];
        const photos = [...section.querySelectorAll('[data-photo]')];
        // Four prints on the table and six in reserve, shared across all slots.
        const reserve = [
            ['Varanasi 1', 'On the river', 'A woman seated on a blue boat'],
            ['Jhargram 1', 'At the doorway', 'Children beside a blue wall'],
            ['Kolkata 3', 'After dark', 'Portrait in a dark shawl'],
            ['Lepchajagat 4', 'Into the green', 'A white dress in a green landscape'],
            ['Varanasi 3', 'River wind', 'A woman holding orange fabric on a boat'],
            ['Lepchajagat 2', 'Under the veil', 'Portrait beneath an embroidered red veil']
        ].map(([file, title, alt]) => ({ src: 'img/photo/' + file + '.jpg', title, alt }));
        const positionPhoto = (photo, index) => {
            const positions = matchMedia('(max-width: 600px) and (max-height: 620px)').matches ?
                compactPhotoPositions : photoPositions;
            const [left, top, rotation] = positions[index % positions.length];
            photo.style.left = `${left}%`;
            photo.style.right = 'auto';
            photo.style.top = `${top}%`;
            photo.style.setProperty('--base-rotation', `${rotation}deg`);
        };
        photos.forEach((photo, index) => {
            positionPhoto(photo, index);
            photo.style.zIndex = index + 1;
            let image = photo.querySelector('img');
            const caption = photo.querySelector('figcaption');
            const label = () => photo.setAttribute('aria-label', caption.textContent + '. Drag or press Enter for another photo');
            label();
            async function advance() {
                if (photo.hasAttribute('data-changing')) return;
                photo.setAttribute('data-changing', '');
                const next = reserve.shift();
                const incoming = new Image();
                incoming.draggable = false;
                incoming.alt = next.alt;
                incoming.src = next.src;
                try {
                    await incoming.decode();
                } catch {
                    reserve.push(next);
                    photo.removeAttribute('data-changing');
                    return;
                }
                const fade = async (from, to, duration) => {
                    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
                    const anim = photo.animate([{opacity: from}, {opacity: to}],
                        { duration, easing: 'ease-in-out', fill: 'forwards' });
                    await anim.finished;
                    anim.cancel();
                };
                await fade(1, 0, 160);
                reserve.push({ src: image.src, title: caption.textContent, alt: image.alt });
                image.replaceWith(incoming);
                image = incoming;
                caption.textContent = next.title;
                label();
                sizePhoto();
                photo.dispatchEvent(new Event('photochange'));
                await fade(0, 1, 320);
                photo.removeAttribute('data-changing');
            }
            const sizePhoto = () => {
                if (!image.naturalWidth) return;
                const ratio = image.naturalWidth / image.naturalHeight;
                photo.style.setProperty('--photo-ratio', ratio);
                photo.classList.toggle('is-portrait', ratio < 1);
                photo.classList.toggle('is-landscape', ratio >= 1);
            };
            if (image.complete) sizePhoto();
            else image.addEventListener('load', sizePhoto, { once: true });
            const bringForward = () => {
                const top = Math.max(...photos.map(item => Number(item.style.zIndex) || 0));
                photo.style.zIndex = top + 1;
            };
            let press;
            photo.addEventListener('pointerup', event => {
                if (press?.pointerId !== event.pointerId) return;
                if (Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) >= 7) advance();
                press = null;
            });
            photo.addEventListener('pointercancel', () => { press = null; });
            photo.addEventListener('pointerdown', event => {
                if (event.isPrimary && event.button === 0) {
                    press = event;
                    photo.setPointerCapture(event.pointerId);
                }
                if (event.isPrimary && (event.pointerType !== 'mouse' || event.button === 0)) bringForward();
            });
            photo.addEventListener('click', bringForward);
            photo.addEventListener('keydown', event => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                bringForward();
                advance();
            });
        });
        let wasVisible = false;
        let lastPhase = -1;
        let loaderTimer;
        let vennTimers = [];
        const resetVenn = () => {
            vennTimers.forEach(clearTimeout);
            vennTimers = [];
            now.classList.remove('is-lit', 'is-venn', 'is-revealed');
            state.converged = false;
        };
        const startVenn = () => {
            resetVenn();
            if (reduced.matches) {
                now.classList.add('is-lit', 'is-venn', 'is-revealed');
                state.converged = true;
                return;
            }
            vennTimers.push(setTimeout(() => now.classList.add('is-lit'), 100));
            vennTimers.push(setTimeout(() => now.classList.add('is-venn'), 680));
            vennTimers.push(setTimeout(() => {
                now.classList.add('is-revealed');
                state.converged = true;
            }, 1650));
        };
        const measureHeader = () => section.style.setProperty('--journey-header-height', `${section.previousElementSibling.offsetHeight}px`);
        measureHeader();
        section.classList.add('is-enhanced');

        const update = () => {
            const span = Math.max(1, section.offsetHeight - stage.offsetHeight);
            const progress = Math.max(0, Math.min(1, (wrapper.scrollTop - section.offsetTop) / span));
            const active = Math.min(2, Math.floor(progress * 3));
            state.progress = progress;
            state.active = active;
            section.style.setProperty('--journey-progress', progress);
            const bounds = stage.getBoundingClientRect();
            const clip = wrapper.getBoundingClientRect();
            const visible = bounds.bottom > clip.top && bounds.top < clip.bottom;
            if (visible && !wasVisible) {
                section.classList.add('is-loading');
                clearTimeout(loaderTimer);
                loaderTimer = setTimeout(() => section.classList.remove('is-loading'), 700);
            } else if (!visible && wasVisible) {
                clearTimeout(loaderTimer);
                section.classList.remove('is-loading');
            }
            if (active !== lastPhase || visible !== wasVisible) {
                if (active === 2 && visible) startVenn();
                else resetVenn();
            }
            wasVisible = visible;
            lastPhase = active;
            panels.forEach((panel, index) => {
                const selected = index === active;
                panel.classList.toggle('active', selected);
                panel.inert = !selected;
                panel.setAttribute('aria-hidden', String(!selected));
            });
            steps.forEach((step, index) => {
                step.classList.toggle('active', index === active);
                if (index === active) step.setAttribute('aria-current', 'step');
                else step.removeAttribute('aria-current');
            });
        };

        steps.forEach((step, index) => step.addEventListener('click', () => {
            const span = Math.max(1, section.offsetHeight - stage.offsetHeight);
            wrapper.scrollTo({ top: section.offsetTop + span * (index + .12) / 3,
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        }));
        badge?.addEventListener('click', () => {
            const revealed = badge.getAttribute('aria-expanded') === 'true';
            badge.setAttribute('aria-expanded', String(!revealed));
            badge.innerHTML = revealed ? '<span>2020</span><strong>?</strong>' :
                '<span>CEED 2020</span><strong>AIR 5</strong>';
            badge.setAttribute('aria-label', revealed ? 'Reveal my CEED 2020 rank' : 'CEED 2020, All India Rank 5');
        });
        stage.addEventListener('pointermove', event => {
            if (event.pointerType === 'touch') return;
            const rect = stage.getBoundingClientRect();
            state.x = (event.clientX - rect.left) / rect.width * 2 - 1;
            state.y = (event.clientY - rect.top) / rect.height * 2 - 1;
        });
        stage.addEventListener('pointerleave', () => { state.x = state.y = 0; });
        wrapper.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', () => {
            photos.forEach(positionPhoto);
            measureHeader();
            update();
        });
        document.fonts?.ready.then(() => { measureHeader(); update(); });
        update();
    },

    setupNavLinks() {
        const links = document.querySelectorAll('.nav-links a');
        links.forEach(link => {
            link.addEventListener('click', (e) => {
                const targetId = link.getAttribute('href');
                if (targetId.startsWith('#')) {
                    e.preventDefault();
                    const targetEl = document.querySelector(targetId);
                    const wrapper = document.getElementById('scroll-wrapper');
                    if (targetEl && wrapper) {
                        wrapper.scrollTo({
                            top: targetEl.offsetTop
                        });
                    }
                }
            });
        });
    },

    setupNavSpy() {
        const sections = document.querySelectorAll('section');
        const navLinks = document.querySelectorAll('.nav-links a');
        const wrapper = document.getElementById('scroll-wrapper');

        if (!wrapper) return;

        wrapper.addEventListener('scroll', () => {
            let current = '';

            sections.forEach(section => {
                const sectionTop = section.offsetTop;
                // Add an offset so it triggers organically slightly before exact alignment
                if (wrapper.scrollTop >= (sectionTop - 200)) {
                    current = section.getAttribute('id');
                }
            });

            if (wrapper.scrollHeight - wrapper.clientHeight - wrapper.scrollTop <= 24) {
                current = 'talk-to-me';
            }
            navLinks.forEach(a => {
                a.classList.remove('active');
                if (a.getAttribute('href') === `#${current}`) {
                    a.classList.add('active');
                }
            });
        });

        const contact = document.getElementById('talk-to-me');
        if (contact && !CSS.supports('animation-timeline: view()')) {
            const content = contact.querySelector('.contact-content');
            const holdContact = () => {
                const remaining = wrapper.scrollHeight - wrapper.clientHeight - wrapper.scrollTop;
                const offset = Math.min(content.offsetHeight, Math.max(0, remaining));
                content.style.transform = 'translateY(-' + offset + 'px)';
            };
            wrapper.addEventListener('scroll', holdContact, { passive: true });
            const resize = new ResizeObserver(holdContact);
            resize.observe(wrapper);
            resize.observe(contact);
        }

        // Trigger initially
        setTimeout(() => wrapper.dispatchEvent(new Event('scroll')));
    },

    setupAbstractShapes() {
        const logoShape = document.getElementById('corner-shape');
        const tlCorner = document.querySelector('.corner.tl');
        if (!logoShape || !tlCorner) return;

        let interval = null;
        let currentIdx = 1;

        tlCorner.addEventListener('mouseenter', () => {
            if (window.innerWidth <= 1024) return;
            interval = setInterval(() => {
                logoShape.className = 'logo-square'; // Reset
                currentIdx = (currentIdx % 10) + 1;
                logoShape.classList.add(`shape-${currentIdx}`);
            }, 100);
        });

        tlCorner.addEventListener('mouseleave', () => {
            clearInterval(interval);
            logoShape.className = 'logo-square';
        });
    },

    setupScrollObserver() {
        if (window.innerWidth > 1024) return;

        const wrapper = document.getElementById('scroll-wrapper');
        if (!wrapper) return;

        const activate = () => {
            const cards = document.querySelectorAll('.project-card, .case-card');
            if (!cards.length) return;

            const wrapperRect = wrapper.getBoundingClientRect();
            const wrapperMid = wrapperRect.top + wrapperRect.height / 2;

            let closest = null;
            let closestDist = Infinity;

            cards.forEach(card => {
                const rect = card.getBoundingClientRect();
                // Skip cards that are completely outside the wrapper's visible bounds
                if (rect.bottom < wrapperRect.top || rect.top > wrapperRect.bottom) return;

                const cardMid = rect.top + rect.height / 2;
                const dist = Math.abs(cardMid - wrapperMid);
                if (dist < closestDist) {
                    closestDist = dist;
                    closest = card;
                }
            });

            cards.forEach(card => card.classList.remove('active'));
            if (closest) closest.classList.add('active');
        };

        // Throttle: only run once per ~16ms frame
        let ticking = false;
        wrapper.addEventListener('scroll', () => {
            if (!ticking) {
                requestAnimationFrame(() => {
                    activate();
                    ticking = false;
                });
                ticking = true;
            }
        });

        // Initial activation after cards are rendered
        setTimeout(activate, 600);

        window.addEventListener('resize', () => {
            if (window.innerWidth > 1024) {
                document.querySelectorAll('.project-card, .case-card').forEach(c => c.classList.remove('active'));
            } else {
                activate();
            }
        });
    },

    setupFaceAnimation() {
        const element = document.getElementById('hero-face-anim');
        const caption = document.getElementById('face-caption');
        const status = document.getElementById('face-status');
        if (!element) return;
        const frames = [...element.querySelectorAll('.face-glass')];
        const webMessages = [
            'Nice, I will wear this from now on!',
            "Just kidding, you can't stop me.",
            'Better! This must be the one.',
            'Consistent designs, inconsistent frame.',
            'Looked at my portfolio yet?',
            'Doom-hovering stopped, desinger hired.',
            'Frame_Final_v2_FINAL_v3.eye',
            '404: Static personality not found.',
            'Frame follows function.',
            'Function follows the chaos.',
            'This one feels... Senior.',
            'But CEO requested one more change.',
            'This is me after Coffee.',
            'Before coffee. Shhhhh...'
        ];
        const mwebMessages = [
            'Scroll to change my frame.',
            'Is this better than the last one?',
            'Will the HR like this frame?',
            'Looked at my portfolio yet?',
            'Frame follows function.',
            'Frame_Final_v3_REAL.eye',
            'Optimized for Impact.',
            'Does this frame make me look senior?',
            'Warning: High-fidelity interaction.',
            'Looking at portfolio right? Right?',
            '404: Frame not found (just kidding).',
            'Still here? Let’s talk about design.',
            'I’m not just a pretty frame.'
        ];
        const clickMessages = [
            'Curious? Good instinct.',
            'Eyes on the details.',
            'That frame chose you.',
            'Clicked the human layer.',
            'Behold: one more PDF.',
            'Another angle, same me.',
            'Design starts with why.',
            'Found the secret résumé.',
            'Keep looking closer.',
            'Plot twist: still me.'
        ];
        const state = { element, caption, frames, selected: 0, x: 0, y: 0, hovered: false, gazeX: 0, gazeY: 0 };
        let gazePointer;
        const updateGaze = () => {
            if (!gazePointer) return;
            const rect = element.getBoundingClientRect();
            state.gazeX = Math.tanh((gazePointer.x - rect.left - rect.width / 2) / Math.max(rect.width, innerWidth * .3));
            state.gazeY = Math.tanh((gazePointer.y - rect.top - rect.height / 2) / Math.max(rect.height, innerHeight * .3));
        };
        window.addEventListener('pointermove', event => {
            if (event.pointerType !== 'mouse') return;
            gazePointer = { x: event.clientX, y: event.clientY };
            updateGaze();
        }, { passive: true });
        document.getElementById('scroll-wrapper')?.addEventListener('scroll', updateGaze, { passive: true });
        window.addEventListener('resize', updateGaze);
        const resetGaze = () => { gazePointer = null; state.gazeX = state.gazeY = 0; };
        document.documentElement.addEventListener('pointerleave', resetGaze);
        window.addEventListener('blur', resetGaze);
        const ready = new Set();
        let webIdx = 0;
        let mwebIdx = 0;
        let clickIdx = 0;
        let isHovered = false;
        let lastScrollTime = 0;
        let scrollStopTimeout;

        frames.forEach((image, index) => {
            if (image.dataset.src) {
                image.fetchPriority = 'low';
                image.src = image.dataset.src;
            }
            image.decode().then(() => {
                ready.add(index);
            }, () => {});
        });

        function select(index) {
            if (!ready.has(index) || state.selected === index) return;
            frames[state.selected].classList.remove('active');
            state.selected = index;
            frames[index].classList.add('active');
        }

        function pickRandomGlass() {
            const available = [...ready].filter(index => index !== state.selected);
            if (available.length) select(available[Math.floor(Math.random() * available.length)]);
        }

        function advanceCaption(messages, index) {
            caption.textContent = messages[index];
            status.textContent = caption.textContent;
        }

        if (window.innerWidth <= 1024) caption.textContent = 'Scroll to change my frame';
        element.addEventListener('mouseenter', () => {
            isHovered = true;
            state.hovered = true;
            if (window.innerWidth > 1024) {
                advanceCaption(webMessages, webIdx);
                webIdx = (webIdx + 1) % webMessages.length;
            }
        });
        element.addEventListener('mouseleave', () => {
            isHovered = false;
            state.hovered = false;
            state.x = state.y = 0;
            this.clearTopNote();
            if (window.innerWidth > 1024) {
                advanceCaption(webMessages, webIdx);
                webIdx = (webIdx + 1) % webMessages.length;
            }
        });
        element.addEventListener('pointermove', event => {
            if (event.pointerType !== 'mouse') return;
            const rect = element.getBoundingClientRect();
            state.x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
            state.y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
            element.style.setProperty('--glow-x', `${(state.x + 1) * 50}%`);
            element.style.setProperty('--glow-y', `${(state.y + 1) * 50}%`);
        });
        element.addEventListener('pointercancel', () => {
            state.hovered = false;
            state.x = state.y = 0;
        });
        element.addEventListener('click', () => {
            pickRandomGlass();
            this.setTopNote(clickMessages[clickIdx]);
            clickIdx = (clickIdx + 1) % clickMessages.length;
        });
        setInterval(() => {
            if (window.innerWidth > 1024 && !isHovered) pickRandomGlass();
        }, 100);

        document.getElementById('scroll-wrapper')?.addEventListener('scroll', () => {
            if (window.innerWidth > 1024) return;
            const now = Date.now();
            if (now - lastScrollTime > 30) {
                pickRandomGlass();
                lastScrollTime = now;
            }
            clearTimeout(scrollStopTimeout);
            scrollStopTimeout = setTimeout(() => {
                advanceCaption(mwebMessages, mwebIdx);
                mwebIdx++;
                if (mwebIdx >= mwebMessages.length) mwebIdx = 1;
            }, 500);
        }, { passive: true });

        element.addEventListener('keydown', event => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            const ordered = [...ready].sort((a, b) => a - b);
            if (!ordered.length) return;
            const current = ordered.indexOf(state.selected);
            select(ordered[(current + (event.key === 'ArrowLeft' ? -1 : 1) + ordered.length) % ordered.length]);
            status.textContent = `Frame ${state.selected + 1} of ${frames.length}. ${caption.textContent}`;
        });
        return state;
    },

    setupMobileCorners() {
        const corners = document.querySelectorAll('.corner');
        const scrollWrapper = document.getElementById('scroll-wrapper');

        corners.forEach(corner => {
            if (corner.classList.contains('tl')) return;

            corner.addEventListener('click', (e) => {
                if (window.innerWidth > 1024) return;
                if (e.target.closest('a:not(.resume-trigger)') && !e.target.classList.contains('corner')) return;

                const wasExpanded = corner.classList.contains('expanded');
                corners.forEach(c => c.classList.remove('expanded'));

                if (!wasExpanded) {
                    corner.classList.add('expanded');
                    e.stopPropagation();
                }
            });
        });

        scrollWrapper.addEventListener('scroll', () => {
            if (window.innerWidth <= 1024) {
                corners.forEach(c => c.classList.remove('expanded'));
            }
        });

        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 1024 && !e.target.closest('.corner')) {
                corners.forEach(c => c.classList.remove('expanded'));
            }
        });
    },

    setupGyroscopeTracker() {
        window.globalGyro = { beta: 0, gamma: 0, active: false };

        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        const sheet = document.getElementById('motion-permission-sheet');
        const btn = document.getElementById('mps-btn-grant');

        if (window.innerWidth <= 1024) {
            if (isIOS && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
                if (!localStorage.getItem('motion_prompted')) {
                    setTimeout(() => sheet.classList.add('open'), 1500);
                }

                btn.addEventListener('click', () => {
                    DeviceOrientationEvent.requestPermission().then(response => {
                        if (response === 'granted') {
                            window.addEventListener('deviceorientation', handleOrientation);
                            window.globalGyro.active = true;
                        }
                        closeSheet();
                    }).catch(console.error);
                });
            } else {
                window.addEventListener('deviceorientation', handleOrientation);
                window.globalGyro.active = true;
            }
        }

        function handleOrientation(e) {
            window.globalGyro.beta = e.beta || 0;
            window.globalGyro.gamma = e.gamma || 0;
        }

        function closeSheet() {
            sheet.classList.remove('open');
            localStorage.setItem('motion_prompted', 'true');
        }

        if (sheet) {
            sheet.addEventListener('click', (e) => {
                if (e.target === sheet) closeSheet();
            });
            let startY = 0;
            const content = sheet.querySelector('.mps-content');
            if (content) {
                content.addEventListener('touchstart', e => startY = e.touches[0].clientY);
                content.addEventListener('touchmove', e => {
                    if (e.touches[0].clientY - startY > 50) closeSheet();
                });
            }
        }
    },

    renderCaseStudies() {
        const container = document.getElementById('cases-container');
        if (!container || !this.data.caseStudies) return;

        this.data.caseStudies.forEach(study => {
            const el = document.createElement('a');
            el.className = 'case-card';
            el.id = study.class;
            el.href = study.link || `detail.html?id=${study.class}`;

            el.innerHTML = `
                <div class="case-card-content dotted-bg">
                    <div class="case-text-wrap">
                        <div class="case-title">${study.title}</div>
                        <div class="case-desc">${study.description}</div>
                    </div>
                    <div class="view-btn">View Work &rarr;</div>
                </div>
                <div class="case-image-wrapper">
                    <img src="${study.image}" alt="${study.title}" class="case-image" loading="lazy" fetchpriority="low">
                </div>
            `;
            container.appendChild(el);
        });
        import('./case-previews.js?v=16').then(({ mountCasePreviews }) => mountCasePreviews(container))
            .catch(error => console.warn('Case previews are using their still images.', error));
    },

    renderProjects() {
        const container = document.getElementById('projects-container');
        if (!container || !this.data.projects) return;

        this.data.projects.forEach(project => {
            const imgSrc = this.projectImages[project.class] || `img/${project.class}.png`;

            const el = document.createElement('a');
            el.className = 'project-card';
            el.id = project.class;
            el.href = `detail.html?id=${project.class}`;

            const tags = [project.tag1, project.tag2, project.tag3].filter(Boolean);
            const tagsHtml = tags.map(t => `<span>${t}</span>`).join('');

            el.innerHTML = `
                <img class="project-bg" src="${imgSrc}" alt="" loading="lazy" decoding="async" fetchpriority="low">
                <div class="project-gradient"></div>
                <div class="project-dots dotted-bg"></div>
                <div class="project-overlay">
                    <div class="project-tags">
                        ${tagsHtml}
                    </div>
                    <div class="project-info">
                        <div class="project-info-inner">
                            <h4>${project.title}</h4>
                        </div>
                    </div>
                </div>
            `;
            container.appendChild(el);
        });
    },

    renderTestimonials() {
        const container = document.getElementById('testim-container');
        const controls = document.getElementById('testim-controls');
        if (!container || !controls || !this.data.testimonials || this.data.testimonials.length === 0) return;

        let currentIndex = 0;
        const total = this.data.testimonials.length;

        // Render DOM
        const authorContainer = document.createElement('div');
        authorContainer.id = 'author-container';
        container.parentNode.insertBefore(authorContainer, controls.parentNode);

        this.data.testimonials.forEach((testim, i) => {
            const card = document.createElement('div');
            card.className = `testim-card ${i === 0 ? 'active' : ''}`;
            card.id = `testim-${i}`;

            // Dynamic font size logic for long quotes
            const charCount = testim.quote.length;
            const isMobile = window.innerWidth <= 1024;
            let fontSize;

            if (isMobile) {
                if (charCount < 300) fontSize = "1.5rem";        // Short (Aditya)
                else if (charCount < 600) fontSize = "1.2rem";   // Medium-Short
                else if (charCount < 800) fontSize = "1rem";  // Medium-Long (Sankalp/Vikram)
                else fontSize = "0.9rem";                       // Long (Hardik)
            } else {
                if (charCount < 300) fontSize = "1.8vw";        // Short
                else if (charCount < 600) fontSize = "1.5vw";   // Medium
                else if (charCount < 800) fontSize = "1.3vw";   // Medium-Long
                else fontSize = "1.1vw";                        // Long
            }

            card.innerHTML = `
                <div class="quote-wrap">
                    <div class="quote-mark">“</div>
                    <div class="quote-text" style="--dynamic-fs: ${fontSize}">${testim.quote}</div>
                </div>
            `;
            container.appendChild(card);

            // Create author card
            const authCard = document.createElement('div');
            authCard.className = `author-info ${i === 0 ? 'active' : ''}`;
            authCard.innerHTML = `
                <div class="author-name">${testim.name}</div>
                <div class="author-role">${testim.title}</div>
            `;
            authorContainer.appendChild(authCard);

            const dot = document.createElement('button');
            dot.type = 'button';
            dot.setAttribute('aria-label', 'Show testimonial ' + (i + 1));
            dot.className = i === 0 ? 'active' : '';
            dot.addEventListener('click', () => {
                currentIndex = i;
                updateView();
                resetTimer();
            });
            controls.appendChild(dot);
        });

        const cards = document.querySelectorAll('.testim-card');
        const authors = document.querySelectorAll('.author-info');
        const dots = document.querySelectorAll('.testim-controls button');

        function updateView() {
            cards.forEach((c, i) => c.classList.toggle('active', i === currentIndex));
            authors.forEach((a, i) => a.classList.toggle('active', i === currentIndex));
            dots.forEach((d, i) => d.classList.toggle('active', i === currentIndex));
        }

        const testimSection = document.getElementById('testimonials');
        const touch = window.matchMedia('(hover: none), (pointer: coarse)');
        const wrapper = document.getElementById('scroll-wrapper');
        let hovering = false;
        let visible = false;
        let centered = false;

        function syncPlayback() {
            const pause = document.hidden || !visible || hovering || (touch.matches && centered);
            controls.classList.toggle('playing', !pause && total > 1);
        }

        function resetTimer() {
            const fill = dots[currentIndex].getAnimations()[0];
            if (fill) fill.currentTime = 0;
        }

        controls.addEventListener('animationend', event => {
            if (event.animationName !== 'testimonial-fill' || event.target !== dots[currentIndex]) return;
            currentIndex = (currentIndex + 1) % total;
            updateView();
        });
        testimSection.addEventListener('pointerenter', event => {
            hovering = event.pointerType === 'mouse';
            syncPlayback();
        });
        testimSection.addEventListener('pointerleave', () => {
            hovering = false;
            syncPlayback();
        });
        document.addEventListener('visibilitychange', syncPlayback);
        touch.addEventListener('change', syncPlayback);
        let centerObserver;
        function observeCenter() {
            centerObserver?.disconnect();
            const inset = Math.max(0, Math.floor(wrapper.clientHeight / 2) - 1);
            const observer = new IntersectionObserver(([entry]) => {
                centered = entry.isIntersecting;
                syncPlayback();
            }, { root: wrapper, rootMargin: '-' + inset + 'px 0px' });
            observer.observe(testimSection);
            centerObserver = observer;
        }
        observeCenter();
        window.addEventListener('resize', observeCenter);

        const prevBtn = document.getElementById('t-prev');
        const nextBtn = document.getElementById('t-next');

        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                currentIndex = (currentIndex - 1 + total) % total;
                updateView();
                resetTimer();
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                currentIndex = (currentIndex + 1) % total;
                updateView();
                resetTimer();
            });
        }

        const observer = new IntersectionObserver((entries) => {
            visible = entries[0].intersectionRatio >= 0.1;
            syncPlayback();
        }, { threshold: 0.1 });
        if (testimSection) observer.observe(testimSection);
    },

    setupInteractiveCanvas() {
        // Dot canvas grids replaced with continuous Three.js 3D universe
    }
};

class InteractiveGrid {
    constructor(element) {
        this.el = element;
        this.triggerEl = element.closest('a') || element.closest('.case-card') || element;

        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d', { alpha: true });

        this.canvas.style.position = "absolute";
        this.canvas.style.top = "0";
        this.canvas.style.left = "0";
        this.canvas.style.width = "100%";
        this.canvas.style.height = "100%";
        this.canvas.style.pointerEvents = "none";
        this.canvas.style.zIndex = "0";

        // Upgrade container bounds natively bypassing CSS constraints
        this.el.style.backgroundImage = "none";
        if (getComputedStyle(this.el).position === 'static') {
            this.el.style.position = "relative";
        }
        this.el.style.overflow = "hidden";

        // Ensure child contents naturally layer over the canvas natively without absolute
        Array.from(this.el.children).forEach(child => {
            if (getComputedStyle(child).position === 'static') {
                child.style.position = 'relative';
                child.style.zIndex = '1';
            }
        });

        this.el.insertBefore(this.canvas, this.el.firstChild);

        this.isMobile = window.innerWidth <= 1024;
        this.spacing = this.isMobile ? 14 : 20;
        this.mouseRadius = 250;
        this.tension = this.isMobile ? 0.015 : 0.03;
        this.dampening = this.isMobile ? 0.85 : 0.92;

        this.mouse = { x: -1000, y: -1000, active: false };
        this.scroll = { y: 0, vel: 0 };
        this.gyro = { bx: 0, gy: 0, vbx: 0, vgy: 0 };
        this.ripples = [];
        this.points = [];
        this.isAnimating = false;
        this.inView = false;
        this.isMobile = window.innerWidth <= 1024;

        // Binds strictly
        this.animate = this.animate.bind(this);
        this.resize = this.resize.bind(this);

        this.observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting) {
                this.inView = true;
                if (!this.isAnimating) this.startLoop();
            } else {
                this.inView = false;
            }
        }, { rootMargin: '100px' });
        this.observer.observe(this.el);

        this.resize();
        this.bindEvents();
    }

    resize() {
        const rect = this.el.getBoundingClientRect();
        this.width = rect.width;
        this.height = rect.height;
        this.canvas.width = this.width;
        this.canvas.height = this.height;

        this.points = [];
        // Overscan logic securing corners
        for (let x = 0; x <= this.width + this.spacing; x += this.spacing) {
            for (let y = 0; y <= this.height + this.spacing; y += this.spacing) {
                this.points.push({ ox: x, oy: y, x: x, y: y, vx: 0, vy: 0 });
            }
        }
        if (!this.isAnimating) this.startLoop();
    }

    bindEvents() {
        window.addEventListener('resize', () => {
            this.isMobile = window.innerWidth <= 1024;
            this.resize();
        });

        // Desktop and tablet mouse tracking
        this.triggerEl.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
            this.mouse.active = true;
            this.startLoop();
        });

        this.triggerEl.addEventListener('mouseleave', () => {
            this.mouse.active = false;
        });

        // Touch & tap tracking on mobile
        this.triggerEl.addEventListener('touchmove', (e) => {
            if (e.touches && e.touches[0]) {
                const rect = this.canvas.getBoundingClientRect();
                this.mouse.x = e.touches[0].clientX - rect.left;
                this.mouse.y = e.touches[0].clientY - rect.top;
                this.mouse.active = true;
                this.startLoop();
            }
        }, { passive: true });

        this.triggerEl.addEventListener('touchend', () => {
            this.mouse.active = false;
        }, { passive: true });

        // Scroll velocity & displacement tracking for both desktop and mobile slosh
        const wrapper = document.getElementById('scroll-wrapper');
        const scrollTarget = wrapper || window;
        let lastScrollY = wrapper ? wrapper.scrollTop : window.scrollY;

        scrollTarget.addEventListener('scroll', () => {
            const currentY = wrapper ? wrapper.scrollTop : window.scrollY;
            const delta = currentY - lastScrollY;
            this.scroll.vel = Math.max(-25, Math.min(25, delta * 0.08));
            lastScrollY = currentY;
            this.startLoop();
        }, { passive: true });

        this.triggerEl.addEventListener('click', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.ripples.push({
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
                radius: 0,
                life: 1
            });
            this.startLoop();
        });
    }

    startLoop() {
        if (!this.isAnimating) {
            this.isAnimating = true;
            this.animate();
        }
    }

    animate() {
        if (!document.body.contains(this.el) || !this.inView) {
            this.isAnimating = false;
            return;
        }

        let needsUpdate = false;
        this.ctx.clearRect(0, 0, this.width, this.height);

        for (let i = this.ripples.length - 1; i >= 0; i--) {
            let r = this.ripples[i];
            r.radius += 10;
            r.life -= 0.03;
            if (r.life <= 0) this.ripples.splice(i, 1);
            else needsUpdate = true;
        }

        let gx = 0, gy = 0, forceX_global = 0, forceY_global = 0;
        let requiresGyroRedraw = false;

        if (this.isMobile && window.globalGyro && window.globalGyro.active) {
            const nextGx = Math.max(-45, Math.min(45, window.globalGyro.gamma));
            const nextGy = Math.max(-45, Math.min(45, window.globalGyro.beta));

            // Track gyro change rate (velocity) for slosh
            this.gyro.vbx = (nextGy - this.gyro.bx) * 0.85;
            this.gyro.vgy = (nextGx - this.gyro.gy) * 0.85;
            this.gyro.bx = nextGy;
            this.gyro.gy = nextGx;

            gx = nextGx;
            gy = nextGy;
            forceX_global = (gx / 45) * 1.5;
            forceY_global = (gy / 45) * 1.5;
            requiresGyroRedraw = true;
        }

        // Decay scroll velocity
        this.scroll.vel *= 0.92;
        if (Math.abs(this.scroll.vel) < 0.01) this.scroll.vel = 0;
        else needsUpdate = true;

        for (let p of this.points) {
            let forceX = 0, forceY = 0;
            let distToMouse = 9999;

            // Mouse or direct touch interaction
            if (this.mouse.active) {
                let dx = this.mouse.x - p.ox;
                let dy = this.mouse.y - p.oy;
                distToMouse = Math.sqrt(dx * dx + dy * dy);

                if (distToMouse < this.mouseRadius) {
                    let pull = Math.pow((this.mouseRadius - distToMouse) / this.mouseRadius, 2);
                    forceX += dx * pull * 0.025;
                    forceY += dy * pull * 0.025;
                    needsUpdate = true;
                }
            }

            // Scroll displacement (slosh on scroll for desktop and mobile)
            if (Math.abs(this.scroll.vel) > 0.01) {
                forceY += this.scroll.vel * (this.isMobile ? 0.35 : 0.2);
                needsUpdate = true;
            }

            // Gyroscope tilt and motion
            if (this.isMobile && requiresGyroRedraw) {
                forceX += forceX_global * 0.2;
                forceY += forceY_global * 0.2;

                // Add velocity-based inertial slosh (Lag/Overshoot)
                forceX += this.gyro.vgy * 0.35;
                forceY += this.gyro.vbx * 0.35;

                needsUpdate = true;
            }

            for (let r of this.ripples) {
                let dx = p.x - r.x;
                let dy = p.y - r.y;
                let dist = Math.sqrt(dx * dx + dy * dy);
                let thick = 25;
                if (Math.abs(dist - r.radius) < thick) {
                    let push = r.life * ((thick - Math.abs(dist - r.radius)) / thick);
                    forceX += (dx / dist) * push * 20;
                    forceY += (dy / dist) * push * 20;
                    needsUpdate = true;
                }
            }

            let spX = (p.ox - p.x) * (this.isMobile ? this.tension * 2 : this.tension);
            let spY = (p.oy - p.y) * (this.isMobile ? this.tension * 2 : this.tension);
            forceX += spX;
            forceY += spY;

            p.vx = (p.vx + forceX) * (this.isMobile ? 0.85 : this.dampening);
            p.vy = (p.vy + forceY) * (this.isMobile ? 0.85 : this.dampening);
            p.x += p.vx;
            p.y += p.vy;

            if (Math.abs(p.vx) > 0.05 || Math.abs(p.vy) > 0.05) needsUpdate = true;

            this.ctx.beginPath();
            let size = this.isMobile ? 0.8 : 1.5; // Smaller dots on mobile
            let opacity = 0.1;

            if (distToMouse < this.mouseRadius) {
                let shine = (this.mouseRadius - distToMouse) / this.mouseRadius;
                size += shine * 0.5;
                opacity += shine * 0.25;
            } else if (this.isMobile && requiresGyroRedraw) {
                let normX = (p.ox - this.width / 2) / (this.width / 2 || 1);
                let normY = (p.oy - this.height / 2) / (this.height / 2 || 1);
                let tiltX = gx / 45;
                let tiltY = gy / 45;

                let shine = Math.max(0, (normX * tiltX) + (normY * tiltY));
                size += shine * 1;
                opacity += shine * 0.45;
            }

            this.ctx.fillStyle = `rgba(235, 217, 205, ${opacity})`;
            this.ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
            this.ctx.fill();
        }

        if (needsUpdate || (!this.isMobile && this.mouse.active) || (this.isMobile && requiresGyroRedraw)) {
            requestAnimationFrame(this.animate);
        } else {
            this.isAnimating = false;
        }
    }
}

function loadParticleBackground(portrait) {
    const library = document.createElement('script');
    library.src = 'js/three.min.js';
    library.fetchPriority = 'low';
    library.addEventListener('load', () => {
        if (document.getElementById('talk-to-me')) {
            import('./contact-glow.js').then(module => module.mountContactGlow())
                .catch(error => console.warn('Contact effect unavailable.', error));
        }
        const background = document.createElement('script');
        background.src = 'js/three-hero.js?v=organic-wake';
        background.addEventListener('load', async () => {
            const experience = window.threeGlobalExperience;
            if (!experience) return;
            import('./three-cta-arrows.js?v=1').then(({ mountCTAArrows }) => mountCTAArrows())
                .catch(error => console.warn('CTA arrows are using their text fallback.', error));
            if (portrait) {
                try {
                    const { createPortraitLayer } = await import('./three-face.js?v=full-beard');
                    experience.portraitLayer = await createPortraitLayer(experience.renderer, portrait);
                } catch (error) {
                    console.warn('The portrait is using its image fallback.', error);
                }
            }
            try {
                const { createJourneyLayer } = await import('./three-journey.js?v=print-deck');
                experience.journeyLayer = createJourneyLayer(experience.renderer);
            } catch (error) {
                console.warn('The journey is using its layout fallback.', error);
            }
        }, { once: true });
        document.body.append(background);
    }, { once: true });
    document.body.append(library);
}

async function revealFirstFold() {
    const loader = document.querySelector('.home-loader');
    if (!loader || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const images = [...document.querySelectorAll('img[data-first-fold]')];
    const input = new AbortController();
    let deadline;
    let settled = 0;
    const ready = Promise.allSettled(images.map(image => image.decode().finally(() => {
        settled++;
        if (!input.signal.aborted) loader.style.setProperty('--intro-progress', .12 + .88 * settled / images.length);
    }))).then(() => true);
    const interrupted = new Promise(resolve => {
        const skip = () => resolve(false);
        deadline = setTimeout(skip, 1750);
        for (const event of ['pointerdown', 'keydown']) {
            window.addEventListener(event, skip, { capture: true, once: true, signal: input.signal });
        }
    });

    const complete = await Promise.race([ready, interrupted]);
    clearTimeout(deadline);
    input.abort();
    if (complete) await new Promise(resolve => setTimeout(resolve, 140));
    loader.classList.add('is-leaving');
}

document.addEventListener('DOMContentLoaded', () => {
    App.init();
    revealFirstFold().finally(() => {
        loadParticleBackground(App.setupFaceAnimation());
    });
});
