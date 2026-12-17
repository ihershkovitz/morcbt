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

    // 4. Honest Zero-Backend Inquiry Composer (WhatsApp, Email Draft & Copy)
    const contactForm = document.getElementById('clinicContactForm');
    const formStatus = document.getElementById('formStatus');
    const formEmailBtn = document.getElementById('formEmailBtn');
    const formCopyBtn = document.getElementById('formCopyBtn');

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
            name: document.getElementById('formName').value.trim(),
            phone: document.getElementById('formPhone').value.trim(),
            email: document.getElementById('formEmail').value.trim(),
            message: document.getElementById('formChildAge').value.trim()
        };
    }

    function showFormStatus(msg, type) {
        if (!formStatus) return;
        formStatus.textContent = msg;
        formStatus.className = `form-status ${type}`;
    }

    function validateFormData(data) {
        if (!data.name || data.name.length < 2) {
            showFormStatus('אנא הזינו שם מלא תקין', 'error');
            return false;
        }

        const cleanPhone = data.phone.replace(/[\s\-\(\)]/g, '');
        const phoneRegex = /^0(5\d|7\d|[23489])\d{7}$/;
        if (!phoneRegex.test(cleanPhone)) {
            showFormStatus('אנא הזינו מספר טלפון ישראלי תקין (לדוגמה: 052-3367127)', 'error');
            return false;
        }

        if (data.email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(data.email)) {
                showFormStatus('אנא הזינו כתובת דוא"ל תקינה או השאירו את השדה ריק', 'error');
                return false;
            }
        }

        return true;
    }

    function buildInquiryText(data) {
        const lines = [
            'שלום מור,',
            'אשמח לתיאום שיחת היכרות ראשונית:'
        ];
        if (data.name) lines.push(`שם מלא: ${data.name}`);
        if (data.phone) lines.push(`טלפון לחזרה: ${data.phone}`);
        if (data.email) lines.push(`דוא"ל: ${data.email}`);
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
            const data = collectFormData();
            if (!validateFormData(data)) return;

            const phoneRaw = (typeof SITE_CONTENT !== 'undefined' && SITE_CONTENT.contact && SITE_CONTENT.contact.phoneRaw)
                ? SITE_CONTENT.contact.phoneRaw
                : '+972523367127';
            const digits = phoneRaw.replace(/\D/g, '');
            const inquiryText = buildInquiryText(data);
            const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(inquiryText)}`;

            const win = window.open(waUrl, '_blank', 'noopener,noreferrer');
            if (win) {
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
                    'error'
                );
            }
        });

        // Secondary action: open pre-filled email draft without resetting inputs
        if (formEmailBtn) {
            formEmailBtn.addEventListener('click', () => {
                const data = collectFormData();
                if (!validateFormData(data)) return;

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
                        'נפתחה טיוטת דוא"ל בתוכנת המייל שלך — יש ללחוץ על שליחה כדי להשלים את הפנייה.'
                    ),
                    'success'
                );
                window.location.href = mailtoUrl;
            });
        }

        // Tertiary fallback: copy formatted inquiry details to clipboard
        if (formCopyBtn) {
            formCopyBtn.addEventListener('click', async () => {
                const data = collectFormData();
                if (!data.name && !data.phone && !data.email && !data.message) {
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
});