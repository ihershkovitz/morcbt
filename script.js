/**
 * Mor Hershkovitz CBT Clinic - Interactive Scripts
 * Language: Hebrew (RTL)
 */

document.addEventListener('DOMContentLoaded', () => {
    // 0. Live External Content Synchronization (from content.js)
    function applySiteContent(content) {
        if (!content) return;

        function getNested(obj, path) {
            return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined) ? acc[part] : null, obj);
        }

        // Apply text content (skip unchanged DOM writes)
        document.querySelectorAll('[data-content]').forEach(el => {
            const key = el.getAttribute('data-content');
            const val = getNested(content, key);
            if (val !== null && val !== undefined) {
                const textVal = String(val);
                if (el.textContent !== textVal) {
                    el.textContent = textVal;
                }
            }
        });

        // Apply raw HTML content (skip unchanged DOM writes)
        document.querySelectorAll('[data-content-html]').forEach(el => {
            const key = el.getAttribute('data-content-html');
            const val = getNested(content, key);
            if (val !== null && val !== undefined) {
                const htmlVal = String(val);
                if (el.innerHTML !== htmlVal) {
                    el.innerHTML = htmlVal;
                }
            }
        });

        // Apply meta tags (skip unchanged DOM writes)
        document.querySelectorAll('[data-content-meta]').forEach(el => {
            const key = el.getAttribute('data-content-meta');
            const val = getNested(content, key);
            if (val !== null && val !== undefined) {
                const metaVal = String(val);
                if (el.getAttribute('content') !== metaVal) {
                    el.setAttribute('content', metaVal);
                }
            }
        });

        // Document Title
        if (content.meta && content.meta.title && document.title !== content.meta.title) {
            document.title = content.meta.title;
        }

        // WhatsApp URLs
        if (content.contact && content.contact.phoneRaw && content.contact.whatsappGreeting) {
            const digits = content.contact.phoneRaw.replace(/\D/g, '');
            const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(content.contact.whatsappGreeting)}`;
            document.querySelectorAll('[data-content-wa]').forEach(el => {
                if (el.getAttribute('href') !== waUrl) {
                    el.setAttribute('href', waUrl);
                }
            });
        }

        // Phone URLs
        if (content.contact && content.contact.phoneRaw) {
            const telHref = `tel:${content.contact.phoneRaw}`;
            document.querySelectorAll('[data-content-phone]').forEach(el => {
                if (el.getAttribute('href') !== telHref) {
                    el.setAttribute('href', telHref);
                }
            });
        }

        // Email URLs
        if (content.contact && content.contact.email) {
            const mailHref = `mailto:${content.contact.email}`;
            document.querySelectorAll('[data-content-email]').forEach(el => {
                if (el.getAttribute('href') !== mailHref) {
                    el.setAttribute('href', mailHref);
                }
            });
        }

        // Form Placeholders & Age Chip Options
        if (content.contactSection && content.contactSection.form) {
            const f = content.contactSection.form;
            const nameInput = document.getElementById('formName');
            const phoneInput = document.getElementById('formPhone');
            const emailInput = document.getElementById('formEmail');
            const msgInput = document.getElementById('formChildAge');
            if (nameInput && f.namePlaceholder && nameInput.placeholder !== f.namePlaceholder) {
                nameInput.placeholder = f.namePlaceholder;
            }
            if (phoneInput && f.phonePlaceholder && phoneInput.placeholder !== f.phonePlaceholder) {
                phoneInput.placeholder = f.phonePlaceholder;
            }
            if (emailInput && f.emailPlaceholder && emailInput.placeholder !== f.emailPlaceholder) {
                emailInput.placeholder = f.emailPlaceholder;
            }
            if (msgInput && f.messagePlaceholder && msgInput.placeholder !== f.messagePlaceholder) {
                msgInput.placeholder = f.messagePlaceholder;
            }
            if (Array.isArray(f.ageOptions)) {
                document.querySelectorAll('#formAgeChips .age-chip').forEach((chip, idx) => {
                    const optVal = f.ageOptions[idx];
                    if (optVal && chip.getAttribute('data-age-range') !== optVal) {
                        chip.setAttribute('data-age-range', optVal);
                    }
                });
            }
        }
    }

    if (typeof SITE_CONTENT !== 'undefined') {
        applySiteContent(SITE_CONTENT);
    }

    // 1. Mobile Navigation Menu Toggle
    const mobileToggle = document.getElementById('mobileMenuToggle');
    const mainNav = document.getElementById('mainNav');
    const navBackdrop = document.getElementById('navBackdrop');
    const navLinks = document.querySelectorAll('.nav-link');
    const headerCtaBtn = mainNav ? mainNav.querySelector('.header-cta-btn') : null;

    const MENU_ICON_OPEN = '<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>';
    const MENU_ICON_CLOSE = '<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>';

    function openMobileMenu() {
        if (!mobileToggle || !mainNav) return;
        mainNav.classList.add('open');
        if (navBackdrop) navBackdrop.hidden = false;
        mobileToggle.setAttribute('aria-expanded', 'true');
        mobileToggle.setAttribute('aria-label', 'סגירת תפריט ניווט');
        mobileToggle.innerHTML = MENU_ICON_CLOSE;
    }

    function closeMobileMenu({ returnFocus = false } = {}) {
        if (!mobileToggle || !mainNav || !mainNav.classList.contains('open')) return;
        mainNav.classList.remove('open');
        if (navBackdrop) navBackdrop.hidden = true;
        mobileToggle.setAttribute('aria-expanded', 'false');
        mobileToggle.setAttribute('aria-label', 'פתיחת תפריט ניווט');
        mobileToggle.innerHTML = MENU_ICON_OPEN;
        if (returnFocus) {
            mobileToggle.focus();
        }
    }

    if (mobileToggle && mainNav) {
        mobileToggle.addEventListener('click', () => {
            if (mainNav.classList.contains('open')) {
                closeMobileMenu();
            } else {
                openMobileMenu();
            }
        });

        // Close mobile menu when clicking any nav link, header CTA, or backdrop scrim
        navLinks.forEach(link => {
            link.addEventListener('click', () => closeMobileMenu());
        });
        if (headerCtaBtn) {
            headerCtaBtn.addEventListener('click', () => closeMobileMenu());
        }
        if (navBackdrop) {
            navBackdrop.addEventListener('click', () => closeMobileMenu());
        }

        // Close mobile menu when keyboard focus leaves both nav drawer and toggle button
        const handleMenuFocusOut = (e) => {
            if (!mainNav.classList.contains('open')) return;
            const nextTarget = e.relatedTarget || document.activeElement;
            if (!nextTarget || (!mainNav.contains(nextTarget) && !mobileToggle.contains(nextTarget))) {
                window.requestAnimationFrame(() => {
                    if (!mainNav.classList.contains('open')) return;
                    const active = document.activeElement;
                    if (!mainNav.contains(active) && !mobileToggle.contains(active)) {
                        closeMobileMenu();
                    }
                });
            }
        };
        mainNav.addEventListener('focusout', handleMenuFocusOut);
        mobileToggle.addEventListener('focusout', handleMenuFocusOut);

        // Close mobile menu on Escape or outside click
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && mainNav.classList.contains('open')) {
                closeMobileMenu({ returnFocus: true });
            }
        });

        document.addEventListener('click', (e) => {
            if (mainNav.classList.contains('open') && !mainNav.contains(e.target) && !mobileToggle.contains(e.target)) {
                closeMobileMenu();
            }
        });

        window.addEventListener('resize', () => {
            if (!window.matchMedia('(max-width: 60em)').matches && mainNav.classList.contains('open')) {
                closeMobileMenu();
            }
        }, { passive: true });
    }

    // 2. Active Navigation Link on Scroll (IntersectionObserver + bottom guard)
    const navTargetSections = Array.from(navLinks)
        .map(link => {
            const href = link.getAttribute('href');
            if (!href || !href.startsWith('#')) return null;
            return document.getElementById(href.slice(1));
        })
        .filter(Boolean);
    const intersectingSections = new Set();

    function setActiveNavLink(activeId) {
        navLinks.forEach(link => {
            const isMatch = Boolean(activeId && link.getAttribute('href') === `#${activeId}`);
            link.classList.toggle('active', isMatch);
            if (isMatch) {
                link.setAttribute('aria-current', 'location');
            } else {
                link.removeAttribute('aria-current');
            }
        });
    }

    function syncActiveNavSection() {
        if (!navTargetSections.length) return;

        const docHeight = document.documentElement.scrollHeight;
        if (window.innerHeight + window.scrollY >= docHeight - 48) {
            setActiveNavLink('contact');
            return;
        }

        if (intersectingSections.size > 0) {
            let bestSection = null;
            let bestDistance = Infinity;
            intersectingSections.forEach(section => {
                const dist = Math.abs(section.getBoundingClientRect().top - 120);
                if (dist < bestDistance) {
                    bestDistance = dist;
                    bestSection = section;
                }
            });
            if (bestSection) {
                setActiveNavLink(bestSection.id);
                return;
            }
        }

        // Initial/fallback geometry check when no observed band matches
        let activeSection = null;
        for (const section of navTargetSections) {
            const rect = section.getBoundingClientRect();
            if (rect.top <= 160 && rect.bottom > 160) {
                activeSection = section;
            }
        }
        setActiveNavLink(activeSection ? activeSection.id : null);
    }

    if (navTargetSections.length && 'IntersectionObserver' in window) {
        const navObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    intersectingSections.add(entry.target);
                } else {
                    intersectingSections.delete(entry.target);
                }
            });
            syncActiveNavSection();
        }, {
            rootMargin: '-96px 0px -45% 0px',
            threshold: [0, 0.15, 0.4]
        });

        navTargetSections.forEach(section => navObserver.observe(section));
        window.addEventListener('scroll', syncActiveNavSection, { passive: true });
        syncActiveNavSection();
    } else if (navTargetSections.length) {
        window.addEventListener('scroll', syncActiveNavSection, { passive: true });
        syncActiveNavSection();
    }

    // 3. FAQ Accordion Interaction (uncapped Grid animation + hidden state)
    const faqItems = document.querySelectorAll('.faq-item');

    function openFaqItem(item) {
        const button = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');
        if (!button || !answer) return;

        answer.hidden = false;
        // Force reflow so transition from 0fr -> 1fr runs smoothly after un-hiding
        void answer.offsetHeight;
        item.classList.add('active');
        button.setAttribute('aria-expanded', 'true');
    }

    function closeFaqItem(item) {
        const button = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');
        if (!button || !answer) return;

        item.classList.remove('active');
        button.setAttribute('aria-expanded', 'false');

        const finishHide = () => {
            if (!item.classList.contains('active')) {
                answer.hidden = true;
            }
        };

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            finishHide();
            return;
        }

        const onTransitionEnd = (e) => {
            if (e.target === answer && e.propertyName === 'grid-template-rows') {
                answer.removeEventListener('transitionend', onTransitionEnd);
                finishHide();
            }
        };

        answer.addEventListener('transitionend', onTransitionEnd);
        setTimeout(() => {
            answer.removeEventListener('transitionend', onTransitionEnd);
            finishHide();
        }, 350);
    }

    faqItems.forEach(item => {
        const button = item.querySelector('.faq-question');

        if (button) {
            button.addEventListener('click', () => {
                const isActive = item.classList.contains('active');
                if (isActive) {
                    closeFaqItem(item);
                } else {
                    openFaqItem(item);
                }
            });
        }
    });

    // 4. Honest Zero-Backend Inquiry Composer (WhatsApp, Email Draft & Copy)
    const contactForm = document.getElementById('clinicContactForm');
    const formStatus = document.getElementById('formStatus');
    const formEmailBtn = document.getElementById('formEmailBtn');
    const formCopyBtn = document.getElementById('formCopyBtn');
    const formClearBtn = document.getElementById('formClearBtn');
    const formAgeChipButtons = document.querySelectorAll('#formAgeChips .age-chip');
    const formNameInput = document.getElementById('formName');
    const formPhoneInput = document.getElementById('formPhone');
    const formEmailInput = document.getElementById('formEmail');
    const formChildAgeInput = document.getElementById('formChildAge');
    const formCharCounter = document.getElementById('formCharCounter');
    const formNameError = document.getElementById('formNameError');
    const formPhoneError = document.getElementById('formPhoneError');
    const formEmailError = document.getElementById('formEmailError');
    const DRAFT_STORAGE_KEY = 'morcbt_inquiry_draft_v1';
    const PHONE_REGEX = /^0(5\d|7\d|[23489])\d{7}$/;
    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function updateCharCounter() {
        if (!formChildAgeInput || !formCharCounter) return;
        const maxLen = Number(formChildAgeInput.getAttribute('maxlength')) || 600;
        formCharCounter.textContent = `${formChildAgeInput.value.length} / ${maxLen}`;
    }

    function getSelectedAgeRange() {
        for (const chip of formAgeChipButtons) {
            if (chip.getAttribute('aria-pressed') === 'true') {
                return chip.getAttribute('data-age-range') || chip.textContent.trim();
            }
        }
        return '';
    }

    function setSelectedAgeRange(ageRange) {
        formAgeChipButtons.forEach(chip => {
            const chipVal = chip.getAttribute('data-age-range') || chip.textContent.trim();
            chip.setAttribute('aria-pressed', Boolean(ageRange && chipVal === ageRange) ? 'true' : 'false');
        });
    }

    function saveFormDraft() {
        try {
            const draft = {
                name: formNameInput ? formNameInput.value : '',
                phone: formPhoneInput ? formPhoneInput.value : '',
                email: formEmailInput ? formEmailInput.value : '',
                ageRange: getSelectedAgeRange(),
                message: formChildAgeInput ? formChildAgeInput.value : ''
            };
            const hasContent = Boolean(draft.name || draft.phone || draft.email || draft.ageRange || draft.message);
            if (!hasContent) {
                window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
            } else {
                window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
            }
        } catch (_) {
            // sessionStorage unavailable in restricted browsing contexts
        }
    }

    function restoreFormDraft() {
        try {
            const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
            if (!raw) return;
            const draft = JSON.parse(raw);
            if (!draft || typeof draft !== 'object') return;
            if (formNameInput && typeof draft.name === 'string') formNameInput.value = draft.name;
            if (formPhoneInput && typeof draft.phone === 'string') formPhoneInput.value = draft.phone;
            if (formEmailInput && typeof draft.email === 'string') formEmailInput.value = draft.email;
            if (formChildAgeInput && typeof draft.message === 'string') formChildAgeInput.value = draft.message;
            if (typeof draft.ageRange === 'string') setSelectedAgeRange(draft.ageRange);
        } catch (_) {
            // Ignore malformed or blocked sessionStorage
        }
    }

    if (contactForm) {
        restoreFormDraft();
    }

    if (formChildAgeInput && formCharCounter) {
        updateCharCounter();
        formChildAgeInput.addEventListener('input', () => {
            updateCharCounter();
            saveFormDraft();
        });
    }

    formAgeChipButtons.forEach(chip => {
        chip.addEventListener('click', () => {
            const isPressed = chip.getAttribute('aria-pressed') === 'true';
            formAgeChipButtons.forEach(btn => btn.setAttribute('aria-pressed', 'false'));
            if (!isPressed) {
                chip.setAttribute('aria-pressed', 'true');
            }
            saveFormDraft();
        });
    });

    function getFormCopy(key, fallback) {
        if (typeof SITE_CONTENT !== 'undefined' &&
            SITE_CONTENT.contactSection &&
            SITE_CONTENT.contactSection.form &&
            SITE_CONTENT.contactSection.form[key]) {
            return SITE_CONTENT.contactSection.form[key];
        }
        return fallback;
    }

    function collectFormData() {
        return {
            name: formNameInput ? formNameInput.value.trim() : '',
            phone: formPhoneInput ? formPhoneInput.value.trim() : '',
            email: formEmailInput ? formEmailInput.value.trim() : '',
            ageRange: getSelectedAgeRange(),
            message: formChildAgeInput ? formChildAgeInput.value.trim() : ''
        };
    }

    function normalizeIsraeliPhone(rawPhone) {
        let cleaned = rawPhone.replace(/[\s\-\u2013\u2014\/\(\)\.\u200e\u200f\u202a-\u202e]/g, '');
        if (cleaned.startsWith('+972')) {
            cleaned = cleaned.slice(4);
            cleaned = cleaned.startsWith('0') ? cleaned : `0${cleaned}`;
        } else if (cleaned.startsWith('00972')) {
            cleaned = cleaned.slice(5);
            cleaned = cleaned.startsWith('0') ? cleaned : `0${cleaned}`;
        } else if (cleaned.startsWith('972')) {
            cleaned = cleaned.slice(3);
            cleaned = cleaned.startsWith('0') ? cleaned : `0${cleaned}`;
        }
        return cleaned;
    }

    function setFieldError(input, errorEl, message) {
        if (!input || !errorEl) return;
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', errorEl.id);
        errorEl.textContent = message;
        errorEl.hidden = false;
    }

    function clearFieldError(input, errorEl) {
        if (!input || !errorEl) return;
        input.removeAttribute('aria-invalid');
        input.removeAttribute('aria-describedby');
        errorEl.textContent = '';
        errorEl.hidden = true;
    }

    function clearAllFieldErrors() {
        clearFieldError(formNameInput, formNameError);
        clearFieldError(formPhoneInput, formPhoneError);
        clearFieldError(formEmailInput, formEmailError);
    }

    function validateSingleFieldOnBlur(input, errorEl) {
        if (!input || !errorEl) return;
        const val = input.value.trim();
        if (!val) {
            clearFieldError(input, errorEl);
            return;
        }
        if (input === formNameInput && val.length < 2) {
            setFieldError(formNameInput, formNameError, 'אנא הזינו שם מלא (לפחות 2 תווים)');
        } else if (input === formPhoneInput && !PHONE_REGEX.test(normalizeIsraeliPhone(val))) {
            setFieldError(formPhoneInput, formPhoneError, 'אנא הזינו מספר טלפון ישראלי תקין (לדוגמה: 052-3367127 או ‎+972 52-336-7127)');
        } else if (input === formEmailInput && !EMAIL_REGEX.test(val)) {
            setFieldError(formEmailInput, formEmailError, 'אנא הזינו כתובת דוא"ל תקינה או השאירו את השדה ריק');
        } else {
            clearFieldError(input, errorEl);
        }
    }

    function validateContactForm() {
        clearAllFieldErrors();

        const data = collectFormData();
        let firstInvalid = null;

        if (!data.name || data.name.length < 2) {
            setFieldError(formNameInput, formNameError, 'אנא הזינו שם מלא (לפחות 2 תווים)');
            firstInvalid = firstInvalid || formNameInput;
        }

        const normalizedPhone = normalizeIsraeliPhone(data.phone);
        if (!PHONE_REGEX.test(normalizedPhone)) {
            setFieldError(formPhoneInput, formPhoneError, 'אנא הזינו מספר טלפון ישראלי תקין (לדוגמה: 052-3367127 או ‎+972 52-336-7127)');
            firstInvalid = firstInvalid || formPhoneInput;
        }

        if (data.email && !EMAIL_REGEX.test(data.email)) {
            setFieldError(formEmailInput, formEmailError, 'אנא הזינו כתובת דוא"ל תקינה או השאירו את השדה ריק');
            firstInvalid = firstInvalid || formEmailInput;
        }

        if (firstInvalid) {
            showFormStatus('אנא תקנו את השדות המסומנים לפני השליחה', 'error');
            firstInvalid.focus();
            return null;
        }

        if (formStatus && formStatus.classList.contains('error')) {
            showFormStatus('', '');
        }
        return data;
    }

    if (contactForm) {
        [
            [formNameInput, formNameError],
            [formPhoneInput, formPhoneError],
            [formEmailInput, formEmailError]
        ].forEach(([input, errorEl]) => {
            if (!input || !errorEl) return;
            input.addEventListener('input', () => {
                clearFieldError(input, errorEl);
                saveFormDraft();
                if (!contactForm.querySelector('[aria-invalid="true"]') && formStatus && formStatus.classList.contains('error')) {
                    showFormStatus('', '');
                }
            });
            input.addEventListener('blur', () => {
                validateSingleFieldOnBlur(input, errorEl);
            });
        });

        if (formClearBtn) {
            formClearBtn.addEventListener('click', () => {
                if (formNameInput) formNameInput.value = '';
                if (formPhoneInput) formPhoneInput.value = '';
                if (formEmailInput) formEmailInput.value = '';
                if (formChildAgeInput) formChildAgeInput.value = '';
                setSelectedAgeRange('');
                updateCharCounter();
                clearAllFieldErrors();
                try {
                    window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
                } catch (_) {
                    // Ignore blocked sessionStorage
                }
                showFormStatus(getFormCopy('clearedStatusMessage', 'הפרטים נוקו'), 'success');
            });
        }
    }

    function showFormStatus(msg, type, options = {}) {
        if (!formStatus) return;
        formStatus.textContent = '';

        if (!msg || !type) {
            formStatus.className = 'form-status';
            formStatus.setAttribute('role', 'status');
            formStatus.setAttribute('aria-live', 'polite');
            return;
        }

        if (type === 'error') {
            formStatus.setAttribute('role', 'alert');
            formStatus.setAttribute('aria-live', 'assertive');
        } else {
            formStatus.setAttribute('role', 'status');
            formStatus.setAttribute('aria-live', 'polite');
        }

        formStatus.appendChild(document.createTextNode(msg));

        if (options.fallbackHref && options.fallbackLabel) {
            formStatus.appendChild(document.createElement('br'));
            const fallbackLink = document.createElement('a');
            fallbackLink.href = options.fallbackHref;
            fallbackLink.target = '_blank';
            fallbackLink.rel = 'noopener noreferrer';
            fallbackLink.className = 'form-status-link';
            fallbackLink.textContent = options.fallbackLabel;
            const srHint = document.createElement('span');
            srHint.className = 'sr-only';
            srHint.textContent = ' (נפתח בחלון חדש)';
            fallbackLink.appendChild(srHint);
            formStatus.appendChild(fallbackLink);
        }

        formStatus.className = `form-status ${type}`;
    }

    function buildInquiryText(data) {
        const lines = [
            'שלום מור,',
            'אשמח לתיאום שיחת היכרות ראשונית:'
        ];
        if (data.name) lines.push(`שם מלא: ${data.name}`);
        if (data.phone) lines.push(`טלפון לחזרה: ${data.phone}`);
        if (data.email) lines.push(`דוא"ל: ${data.email}`);
        if (data.ageRange) lines.push(`טווח גיל הילד/ה: ${data.ageRange}`);
        if (data.message) lines.push(`גיל הילד/ה ותמצית הפנייה:\n${data.message}`);
        return lines.join('\n');
    }

    async function copyTextToClipboard(text) {
        if (navigator.clipboard && window.isSecureContext) {
            try {
                await navigator.clipboard.writeText(text);
                return true;
            } catch (_) {
                // Fall through to temporary textarea fallback
            }
        }

        const tempArea = document.createElement('textarea');
        tempArea.value = text;
        tempArea.setAttribute('readonly', '');
        tempArea.style.position = 'fixed';
        tempArea.style.top = '0';
        tempArea.style.left = '-9999px';
        tempArea.style.opacity = '0';
        document.body.appendChild(tempArea);
        tempArea.focus({ preventScroll: true });
        tempArea.select();
        tempArea.setSelectionRange(0, text.length);

        let copied = false;
        try {
            copied = document.execCommand('copy');
        } catch (_) {
            copied = false;
        }
        document.body.removeChild(tempArea);
        return copied;
    }

    if (contactForm && formStatus) {
        // Primary action: open pre-filled WhatsApp message without resetting inputs
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const data = validateContactForm();
            if (!data) return;

            const phoneRaw = (typeof SITE_CONTENT !== 'undefined' && SITE_CONTENT.contact && SITE_CONTENT.contact.phoneRaw)
                ? SITE_CONTENT.contact.phoneRaw
                : '+972523367127';
            const digits = phoneRaw.replace(/\D/g, '');
            const inquiryText = buildInquiryText(data);
            const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(inquiryText)}`;

            const win = window.open(waUrl, '_blank');
            if (win) {
                try {
                    win.opener = null;
                } catch (_) {
                    // Cross-origin opener detachment already enforced or disallowed
                }
                showFormStatus(
                    getFormCopy(
                        'whatsappStatusMessage',
                        'נפתחה עבורכם הודעת WhatsApp מוכנה עם הפרטים — יש לעבור לחלון שנפתח וללחוץ על שליחה. הפרטים נשארו בטופס במקרה הצורך.'
                    ),
                    'success'
                );
            } else {
                showFormStatus(
                    getFormCopy(
                        'whatsappPopupBlockedMessage',
                        'הדפדפן חסם פתיחת חלון חדש ל-WhatsApp. ניתן ללחוץ על "העתקת פרטי הפנייה" או לפנות ישירות בטלפון/וואטסאפ.'
                    ),
                    'error',
                    {
                        fallbackHref: waUrl,
                        fallbackLabel: 'פתיחת הודעת WhatsApp בחלון חדש'
                    }
                );
            }
        });

        // Secondary action: open pre-filled email draft without resetting inputs
        if (formEmailBtn) {
            formEmailBtn.addEventListener('click', () => {
                const data = validateContactForm();
                if (!data) return;

                const clinicEmail = (typeof SITE_CONTENT !== 'undefined' && SITE_CONTENT.contact && SITE_CONTENT.contact.email)
                    ? SITE_CONTENT.contact.email
                    : 'mor.hershkovitz.cbt@gmail.com';
                const emailSubject = encodeURIComponent(`פנייה חדשה מהאתר - ${data.name}`);
                const emailBody = encodeURIComponent(
                    `${buildInquiryText(data)}\n\nבברכה,\nפנייה מאתר הקליניקה`
                );
                const mailtoUrl = `mailto:${clinicEmail}?subject=${emailSubject}&body=${emailBody}`;

                showFormStatus(
                    getFormCopy(
                        'emailStatusMessage',
                        'נפתחה טיוטת דוא"ל אל mor.hershkovitz.cbt@gmail.com בתוכנת המייל שלכם — אם תוכנת המייל לא נפתחה אוטומטית, ניתן להעתיק את הפרטים ולשלוח לכתובת זו.'
                    ),
                    'success'
                );
                window.location.href = mailtoUrl;
            });
        }

        // Tertiary fallback: copy formatted inquiry details to clipboard
        if (formCopyBtn) {
            formCopyBtn.addEventListener('click', async () => {
                clearAllFieldErrors();
                const data = collectFormData();
                if (!data.name && !data.phone && !data.email && !data.ageRange && !data.message) {
                    showFormStatus('אנא מלאו את פרטי הפנייה לפני ההעתקה', 'error');
                    return;
                }

                const copied = await copyTextToClipboard(buildInquiryText(data));
                if (copied) {
                    showFormStatus(
                        getFormCopy(
                            'copySuccessMessage',
                            'פרטי הפנייה הועתקו — ניתן להדביק ולשלוח למור בוואטסאפ או במייל.'
                        ),
                        'success'
                    );
                } else {
                    showFormStatus(
                        getFormCopy(
                            'copyErrorMessage',
                            'לא ניתן היה להעתיק אוטומטית. ניתן לשלוח ישירות בוואטסאפ או במייל.'
                        ),
                        'error'
                    );
                }
            });
        }
    }

    // 5. IS 5568 Accessibility Statement Dialog
    const a11yBtn = document.getElementById('a11yStatementBtn');
    const a11yDialog = document.getElementById('accessibilityDialog');
    const closeA11yBtn = document.getElementById('closeA11yDialog');

    if (a11yBtn && a11yDialog) {
        a11yBtn.addEventListener('click', () => {
            if (typeof a11yDialog.showModal === 'function') {
                a11yDialog.showModal();
            } else {
                a11yDialog.setAttribute('open', '');
            }
        });

        if (closeA11yBtn) {
            closeA11yBtn.addEventListener('click', () => {
                if (typeof a11yDialog.close === 'function') {
                    a11yDialog.close();
                } else {
                    a11yDialog.removeAttribute('open');
                }
            });
        }

        a11yDialog.addEventListener('click', (e) => {
            if (e.target === a11yDialog) {
                if (typeof a11yDialog.close === 'function') {
                    a11yDialog.close();
                } else {
                    a11yDialog.removeAttribute('open');
                }
            }
        });
    }
});