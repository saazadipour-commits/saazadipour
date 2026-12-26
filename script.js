/**
 * Azadipour Medical - Core JavaScript
 * Optimized for Performance & Speed
 */

document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    // 1. Cache DOM Elements
    const body = document.body;
    const header = document.querySelector(".site-header");
    const menuToggle = document.getElementById("menuToggle");
    const mainNav = document.getElementById("mainNav");
    const intro = document.getElementById("intro");
    const currentYearEl = document.getElementById("currentYear");

    /* =========================================================
       01. INTRO SCREEN (Failsafe & Fast Hide)
    ========================================================= */
    if (intro) {
        // Hide intro when everything is loaded, or after max 1 second
        const hideIntro = () => {
            if (!intro.classList.contains("hide")) {
                intro.classList.add("hide");
                setTimeout(() => { intro.style.display = "none"; }, 600);
            }
        };

        window.addEventListener('load', hideIntro);
        setTimeout(hideIntro, 1000); // Failsafe
    }

    /* =========================================================
       02. MOBILE NAVIGATION (Using Event Delegation for Performance)
    ========================================================= */
    function closeMenu() {
        if (!menuToggle || !mainNav) return;
        mainNav.classList.remove("open", "active");
        menuToggle.classList.remove("active");
        menuToggle.setAttribute("aria-expanded", "false");
        body.classList.remove("menu-open");
    }

    if (menuToggle && mainNav) {
        menuToggle.addEventListener("click", function () {
            const isOpen = mainNav.classList.toggle("open");
            mainNav.classList.toggle("active", isOpen);
            menuToggle.classList.toggle("active", isOpen);
            menuToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
            body.classList.toggle("menu-open", isOpen);
        });

        // Event Delegation: Only ONE listener for all links instead of many
        mainNav.addEventListener("click", function(e) {
            if (e.target.tagName === "A") {
                closeMenu();
            }
        });

        document.addEventListener("keydown", (e) => { 
            if (e.key === "Escape") closeMenu(); 
        });
    }

    /* =========================================================
       03. HEADER SCROLL (Throttled with requestAnimationFrame)
       Prevents CPU throttling on mobile devices
    ========================================================= */
    if (header) {
        let isScrolling = false;
        
        window.addEventListener("scroll", () => {
            if (!isScrolling) {
                window.requestAnimationFrame(() => {
                    header.classList.toggle("scrolled", window.scrollY > 35);
                    isScrolling = false;
                });
                isScrolling = true;
            }
        }, { passive: true });
    }

    /* =========================================================
       04. AUTOMATIC FOOTER YEAR
    ========================================================= */
    if (currentYearEl) {
        currentYearEl.textContent = new Date().getFullYear();
    }

});
