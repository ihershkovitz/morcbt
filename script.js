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
});