/**
 * Mor Hershkovitz CBT Clinic - Interactive Scripts
 * Language: Hebrew (RTL)
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Mobile Navigation Menu Toggle
    const mobileToggle = document.getElementById('mobileMenuToggle');
    const mainNav = document.getElementById('mainNav');
    const navLinks = document.querySelectorAll('.nav-link');

    if (mobileToggle && mainNav) {
        mobileToggle.addEventListener('click', () => {
            const isOpen = mainNav.classList.toggle('open');
            mobileToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            mobileToggle.innerHTML = isOpen ? '<i class="fas fa-times"></i>' : '<i class="fas fa-bars"></i>';
        });

        // Close mobile menu when clicking any nav link
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                if (mainNav.classList.contains('open')) {
                    mainNav.classList.remove('open');
                    mobileToggle.setAttribute('aria-expanded', 'false');
                    mobileToggle.innerHTML = '<i class="fas fa-bars"></i>';
                }
            });
        });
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

    // 3. FAQ Accordion Interaction
    const faqItems = document.querySelectorAll('.faq-item');

    faqItems.forEach(item => {
        const button = item.querySelector('.faq-question');

        if (button) {
            button.addEventListener('click', () => {
                const isActive = item.classList.contains('active');

                // Close other open accordion items for clean single-focus UX
                faqItems.forEach(otherItem => {
                    if (otherItem !== item && otherItem.classList.contains('active')) {
                        otherItem.classList.remove('active');
                        otherItem.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
                    }
                });

                // Toggle current item
                if (isActive) {
                    item.classList.remove('active');
                    button.setAttribute('aria-expanded', 'false');
                } else {
                    item.classList.add('active');
                    button.setAttribute('aria-expanded', 'true');
                }
            });
        }
    });

    // 4. Contact Form Validation & Submission
    const contactForm = document.getElementById('clinicContactForm');
    const formStatus = document.getElementById('formStatus');

    if (contactForm && formStatus) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const name = document.getElementById('formName').value.trim();
            const phone = document.getElementById('formPhone').value.trim();
            const email = document.getElementById('formEmail').value.trim();
            const message = document.getElementById('formChildAge').value.trim();

            // Name validation
            if (!name || name.length < 2) {
                showFormStatus('אנא הזינו שם מלא תקין', 'error');
                return;
            }

            // Phone validation (Israeli phone regex: 05X-XXXXXXX or landline)
            const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
            const phoneRegex = /^0(5\d|7\d|[23489])\d{7}$/;
            if (!phoneRegex.test(cleanPhone)) {
                showFormStatus('אנא הזינו מספר טלפון ישראלי תקין (לדוגמה: 052-3367127)', 'error');
                return;
            }

            // Optional email validation if filled
            if (email) {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(email)) {
                    showFormStatus('אנא הזינו כתובת דוא"ל תקינה או השאירו את השדה ריק', 'error');
                    return;
                }
            }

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
            showFormStatus('תודה רבה! פנייתך נשלחה בהצלחה. מור תחזור אליך בהקדם לתיאום שיחת היכרות.', 'success');

            // Trigger mailto client
            const mailtoUrl = `mailto:mor.hershkovitz.cbt@gmail.com?subject=${emailSubject}&body=${emailBody}`;
            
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