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

        // Apply text content
        document.querySelectorAll('[data-content]').forEach(el => {
            const key = el.getAttribute('data-content');
            const val = getNested(content, key);
            if (val !== null && val !== undefined) {
                el.textContent = val;
            }
        });

        // Apply raw HTML content
        document.querySelectorAll('[data-content-html]').forEach(el => {
            const key = el.getAttribute('data-content-html');
            const val = getNested(content, key);
            if (val !== null && val !== undefined) {
                el.innerHTML = val;
            }
        });

        // Apply meta tags
        document.querySelectorAll('[data-content-meta]').forEach(el => {
            const key = el.getAttribute('data-content-meta');
            const val = getNested(content, key);
            if (val !== null && val !== undefined) {
                el.setAttribute('content', val);
            }
        });

        // Document Title
        if (content.meta && content.meta.title) {
            document.title = content.meta.title;
        }

        // WhatsApp URLs
        if (content.contact && content.contact.phoneRaw && content.contact.whatsappGreeting) {
            const digits = content.contact.phoneRaw.replace(/\D/g, '');
            const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(content.contact.whatsappGreeting)}`;
            document.querySelectorAll('[data-content-wa]').forEach(el => {
                el.setAttribute('href', waUrl);
            });
        }

        // Phone URLs
        if (content.contact && content.contact.phoneRaw) {
            document.querySelectorAll('[data-content-phone]').forEach(el => {
                el.setAttribute('href', `tel:${content.contact.phoneRaw}`);
            });
        }

        // Email URLs
        if (content.contact && content.contact.email) {
            document.querySelectorAll('[data-content-email]').forEach(el => {
                el.setAttribute('href', `mailto:${content.contact.email}`);
            });
        }

        // Form Placeholders
        if (content.contactSection && content.contactSection.form) {
            const f = content.contactSection.form;
            const nameInput = document.getElementById('formName');
            const phoneInput = document.getElementById('formPhone');
            const emailInput = document.getElementById('formEmail');
            const msgInput = document.getElementById('formChildAge');
            if (nameInput && f.namePlaceholder) nameInput.placeholder = f.namePlaceholder;
            if (phoneInput && f.phonePlaceholder) phoneInput.placeholder = f.phonePlaceholder;
            if (emailInput && f.emailPlaceholder) emailInput.placeholder = f.emailPlaceholder;
            if (msgInput && f.messagePlaceholder) msgInput.placeholder = f.messagePlaceholder;
        }
    }

    if (typeof SITE_CONTENT !== 'undefined') {
        applySiteContent(SITE_CONTENT);
    }

    // 1. Mobile Navigation Menu Toggle
    const mobileToggle = document.getElementById('mobileMenuToggle');
    const mainNav = document.getElementById('mainNav');
    const navLinks = document.querySelectorAll('.nav-link');
    const headerCtaBtn = mainNav ? mainNav.querySelector('.header-cta-btn') : null;

    function openMobileMenu() {
        if (!mobileToggle || !mainNav) return;
        mainNav.classList.add('open');
        mobileToggle.setAttribute('aria-expanded', 'true');
        mobileToggle.setAttribute('aria-label', 'סגירת תפריט ניווט');
        mobileToggle.innerHTML = '<i class="fas fa-times" aria-hidden="true"></i>';
    }

    function closeMobileMenu({ returnFocus = false } = {}) {
        if (!mobileToggle || !mainNav || !mainNav.classList.contains('open')) return;
        mainNav.classList.remove('open');
        mobileToggle.setAttribute('aria-expanded', 'false');
        mobileToggle.setAttribute('aria-label', 'פתיחת תפריט ניווט');
        mobileToggle.innerHTML = '<i class="fas fa-bars" aria-hidden="true"></i>';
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

        // Close mobile menu when clicking any nav link or header CTA
        navLinks.forEach(link => {
            link.addEventListener('click', () => closeMobileMenu());
        });
        if (headerCtaBtn) {
            headerCtaBtn.addEventListener('click', () => closeMobileMenu());
        }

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
            if (window.innerWidth > 960 && mainNav.classList.contains('open')) {
                closeMobileMenu();
            }
        }, { passive: true });
    }

    // 2. Active Navigation Link on Scroll (ScrollSpy)
    const sections = document.querySelectorAll('section[id]');
    
    function updateActiveNavLink() {
        const scrollY = window.pageYOffset;

        sections.forEach(section => {
            const sectionHeight = section.offsetHeight;
            const sectionTop = section.offsetTop - 100;
            const sectionId = section.getAttribute('id');
            const correspondingLink = document.querySelector(`.nav-link[href="#${sectionId}"]`);

            if (correspondingLink) {
                if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
                    correspondingLink.classList.add('active');
                } else {
                    correspondingLink.classList.remove('active');
                }
            }
        });
    }

    window.addEventListener('scroll', updateActiveNavLink, { passive: true });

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

                // Close other open accordion items for clean single-focus UX
                faqItems.forEach(otherItem => {
                    if (otherItem !== item && otherItem.classList.contains('active')) {
                        closeFaqItem(otherItem);
                    }
                });

                if (isActive) {
                    closeFaqItem(item);
                } else {
                    openFaqItem(item);
                }
            });
        }
    });

    // 4. Contact Form Validation & Submission
    const contactForm = document.getElementById('clinicContactForm');
    const formStatus = document.getElementById('formStatus');
    const formNameInput = document.getElementById('formName');
    const formPhoneInput = document.getElementById('formPhone');
    const formEmailInput = document.getElementById('formEmail');
    const formNameError = document.getElementById('formNameError');
    const formPhoneError = document.getElementById('formPhoneError');
    const formEmailError = document.getElementById('formEmailError');

    function normalizeIsraeliPhone(rawPhone) {
        let cleaned = rawPhone.replace(/[\s\-\(\)\.\u200e\u200f\u202a-\u202e]/g, '');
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

    function validateContactForm() {
        clearAllFieldErrors();

        const name = formNameInput ? formNameInput.value.trim() : '';
        const phone = formPhoneInput ? formPhoneInput.value.trim() : '';
        const email = formEmailInput ? formEmailInput.value.trim() : '';

        let firstInvalid = null;

        if (!name || name.length < 2) {
            setFieldError(formNameInput, formNameError, 'אנא הזינו שם מלא (לפחות 2 תווים)');
            firstInvalid = firstInvalid || formNameInput;
        }

        const normalizedPhone = normalizeIsraeliPhone(phone);
        const phoneRegex = /^0(5\d|7\d|[23489])\d{7}$/;
        if (!phoneRegex.test(normalizedPhone)) {
            setFieldError(formPhoneInput, formPhoneError, 'אנא הזינו מספר טלפון ישראלי תקין (לדוגמה: 052-3367127 או ‎+972 52-336-7127)');
            firstInvalid = firstInvalid || formPhoneInput;
        }

        if (email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                setFieldError(formEmailInput, formEmailError, 'אנא הזינו כתובת דוא"ל תקינה או השאירו את השדה ריק');
                firstInvalid = firstInvalid || formEmailInput;
            }
        }

        if (firstInvalid) {
            showFormStatus('אנא תקנו את השדות המסומנים לפני השליחה', 'error');
            firstInvalid.focus();
            return false;
        }

        if (formStatus.classList.contains('error')) {
            formStatus.textContent = '';
            formStatus.className = 'form-status';
        }
        return true;
    }

    if (contactForm && formStatus) {
        [
            [formNameInput, formNameError],
            [formPhoneInput, formPhoneError],
            [formEmailInput, formEmailError]
        ].forEach(([input, errorEl]) => {
            if (!input || !errorEl) return;
            input.addEventListener('input', () => {
                clearFieldError(input, errorEl);
                if (!contactForm.querySelector('[aria-invalid="true"]') && formStatus.classList.contains('error')) {
                    formStatus.textContent = '';
                    formStatus.className = 'form-status';
                }
            });
        });

        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();

            if (!validateContactForm()) {
                return;
            }

            const name = formNameInput.value.trim();
            const phone = formPhoneInput.value.trim();
            const email = formEmailInput.value.trim();
            const message = document.getElementById('formChildAge').value.trim();

            // Prepare friendly mailto and WhatsApp options
            const emailSubject = encodeURIComponent(`פנייה חדשה מהאתר - ${name}`);
            const emailBody = encodeURIComponent(
                `שלום מור,\n\nהתקבלה פנייה חדשה מהאתר:\n` +
                `שם מלא: ${name}\n` +
                `טלפון: ${phone}\n` +
                `דוא"ל: ${email || 'לא צוין'}\n` +
                `פרטי הפנייה / גיל הילד:\n${message || 'לא צוין'}\n\n` +
                `בברכה,\nפנייה מאתר הקליניקה`
            );

            // Display success feedback
            const successMsg = (typeof SITE_CONTENT !== 'undefined' && SITE_CONTENT.contactSection && SITE_CONTENT.contactSection.form && SITE_CONTENT.contactSection.form.successMessage)
                ? SITE_CONTENT.contactSection.form.successMessage
                : 'תודה רבה! פנייתך נשלחה בהצלחה. מור תחזור אליך בהקדם לתיאום שיחת היכרות.';
            showFormStatus(successMsg, 'success');

            // Trigger mailto client
            const clinicEmail = (typeof SITE_CONTENT !== 'undefined' && SITE_CONTENT.contact && SITE_CONTENT.contact.email)
                ? SITE_CONTENT.contact.email
                : 'mor.hershkovitz.cbt@gmail.com';
            const mailtoUrl = `mailto:${clinicEmail}?subject=${emailSubject}&body=${emailBody}`;
            
            // Allow a short delay so the user sees the confirmation message before opening client
            setTimeout(() => {
                window.location.href = mailtoUrl;
            }, 600);

            // Reset form fields
            contactForm.reset();
        });
    }

    function showFormStatus(msg, type) {
        formStatus.textContent = msg;
        formStatus.className = `form-status ${type}`;
    }

    // 5. Design Preview Switcher Interaction & LocalStorage Persistence
    const switcherBtn = document.getElementById('previewSwitcherBtn');
    const previewModal = document.getElementById('previewModal');
    const closeModalBtn = document.getElementById('closePreviewModal');
    const logoCards = document.querySelectorAll('.preview-option-card[data-type="logo"]');
    const bannerCards = document.querySelectorAll('.preview-option-card[data-type="banner"]');
    const brandLogoImgs = document.querySelectorAll('.brand-logo-img, .about-logo-frame img');
    const heroBannerImg = document.querySelector('.hero-banner-img');

    // Restore saved choices
    const savedLogo = localStorage.getItem('morcbt_selected_logo');
    const savedBanner = localStorage.getItem('morcbt_selected_banner');

    if (savedLogo) {
        brandLogoImgs.forEach(img => img.src = savedLogo);
        logoCards.forEach(card => {
            card.classList.toggle('active', card.dataset.src === savedLogo);
        });
    }

    if (savedBanner && heroBannerImg) {
        heroBannerImg.src = savedBanner;
        bannerCards.forEach(card => {
            card.classList.toggle('active', card.dataset.src === savedBanner);
        });
    }

    if (switcherBtn && previewModal) {
        switcherBtn.addEventListener('click', () => {
            previewModal.classList.add('open');
        });

        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => {
                previewModal.classList.remove('open');
            });
        }

        previewModal.addEventListener('click', (e) => {
            if (e.target === previewModal) {
                previewModal.classList.remove('open');
            }
        });

        // Logo selection
        logoCards.forEach(card => {
            card.addEventListener('click', () => {
                const src = card.dataset.src;
                brandLogoImgs.forEach(img => img.src = src);
                logoCards.forEach(c => c.classList.remove('active'));
                card.classList.add('active');
                localStorage.setItem('morcbt_selected_logo', src);
            });
        });

        // Banner selection
        bannerCards.forEach(card => {
            card.addEventListener('click', () => {
                const src = card.dataset.src;
                if (heroBannerImg) heroBannerImg.src = src;
                bannerCards.forEach(c => c.classList.remove('active'));
                card.classList.add('active');
                localStorage.setItem('morcbt_selected_banner', src);
            });
        });
    }
});