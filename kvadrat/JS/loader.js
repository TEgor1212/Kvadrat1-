/**
 * Loader Animation Controller
 * Handles the entrance animation and hides loader after completion
 */

document.addEventListener('DOMContentLoaded', () => {
    const loader = document.getElementById('loader-overlay');
    
    // Wait for page load + animation duration (2s) + extra time to read slogan (0.6s)
    window.addEventListener('load', () => {
        setTimeout(() => {
            loader.classList.add('fade-out');
            
            // Remove from DOM after fade out
            setTimeout(() => {
                loader.style.display = 'none';
            }, 500);
        }, 2600);
    });
});