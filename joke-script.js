// JokeAPI Base URL
const JOKE_API_URL = 'https://v2.jokeapi.dev/joke/';

// Variables to track state
let currentJoke = null;
let jokeCount = 0;
let jokeHistory = [];
const MAX_HISTORY = 10;

// DOM Elements
const getJokeBtn = document.getElementById('getJokeBtn');
const shareBtn = document.getElementById('shareBtn');
const copyBtn = document.getElementById('copyBtn');
const categorySelect = document.getElementById('categorySelect');
const jokeContent = document.getElementById('jokeContent');
const jokeText = document.getElementById('jokeText');
const jokeSetup = document.getElementById('jokeSetup');
const jokePunchline = document.getElementById('jokePunchline');
const loadingSpinner = document.getElementById('loadingSpinner');
const jokeCountSpan = document.getElementById('jokeCount');
const errorMessage = document.getElementById('errorMessage');
const historyContainer = document.getElementById('historyContainer');

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    getJokeBtn.addEventListener('click', fetchJoke);
    shareBtn.addEventListener('click', shareJoke);
    copyBtn.addEventListener('click', copyJoke);
    categorySelect.addEventListener('change', fetchJoke);
    
    // Keyboard shortcut: Press Space to get a new joke
    document.addEventListener('keypress', (e) => {
        if (e.code === 'Space' && e.target === document.body) {
            e.preventDefault();
            fetchJoke();
        }
    });

    // History items click
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('history-item')) {
            // You could reload from history if needed
            console.log('History item clicked:', e.target.textContent);
        }
    });
});

/**
 * Fetch a random joke from JokeAPI
 */
async function fetchJoke() {
    try {
        // Show loading spinner
        showLoading(true);
        clearError();
        
        // Get selected category
        const category = categorySelect.value;
        
        // Build the API URL
        const apiUrl = category === 'any' 
            ? `${JOKE_API_URL}Any?type=single,twopart`
            : `${JOKE_API_URL}${category}?type=single,twopart`;
        
        // Fetch joke from API
        const response = await fetch(apiUrl);
        
        if (!response.ok) {
            throw new Error(`API Error: ${response.statusCode}`);
        }
        
        const data = await response.json();
        
        // Check if joke is safe
        if (data.error) {
            throw new Error('Unable to fetch joke. Please try again.');
        }
        
        // Process the joke
        currentJoke = data;
        displayJoke(data);
        jokeCount++;
        jokeCountSpan.textContent = jokeCount;
        addToHistory(data);
        
    } catch (error) {
        console.error('Error fetching joke:', error);
        showError(`Failed to load joke: ${error.message}`);
    } finally {
        showLoading(false);
    }
}

/**
 * Display the joke on the page
 */
function displayJoke(joke) {
    jokeContent.style.display = 'block';
    
    if (joke.type === 'single') {
        // Single part joke
        jokeText.textContent = joke.joke;
        jokeText.style.display = 'block';
        jokeSetup.style.display = 'none';
        jokePunchline.style.display = 'none';
    } else if (joke.type === 'twopart') {
        // Two part joke (setup and delivery)
        jokeSetup.textContent = joke.setup;
        jokePunchline.textContent = joke.delivery;
        jokeText.style.display = 'none';
        jokeSetup.style.display = 'block';
        jokePunchline.style.display = 'block';
    }
}

/**
 * Get the full joke text for sharing/copying
 */
function getJokeFullText() {
    if (!currentJoke) return '';
    
    if (currentJoke.type === 'single') {
        return currentJoke.joke;
    } else {
        return `${currentJoke.setup}\n\n${currentJoke.delivery}`;
    }
}

/**
 * Copy joke to clipboard
 */
async function copyJoke() {
    if (!currentJoke) {
        showError('No joke to copy. Get a joke first!');
        return;
    }
    
    try {
        const jokeText = getJokeFullText();
        await navigator.clipboard.writeText(jokeText);
        
        // Show success message
        const originalText = copyBtn.textContent;
        copyBtn.textContent = '✓ Copied!';
        setTimeout(() => {
            copyBtn.textContent = originalText;
        }, 2000);
    } catch (error) {
        console.error('Failed to copy:', error);
        showError('Failed to copy joke to clipboard');
    }
}

/**
 * Share joke on social media
 */
function shareJoke() {
    if (!currentJoke) {
        showError('No joke to share. Get a joke first!');
        return;
    }
    
    const jokeText = getJokeFullText();
    const shareUrl = encodeURIComponent(window.location.href);
    const shareText = encodeURIComponent(`Check out this joke: ${jokeText}`);
    
    // Create a menu with share options
    const shareOptions = {
        'Twitter': `https://twitter.com/intent/tweet?text=${shareText}`,
        'Facebook': `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`,
        'WhatsApp': `https://wa.me/?text=${shareText}`,
        'Email': `mailto:?subject=A Funny Joke&body=${shareText}`
    };
    
    // For simplicity, copy and show options
    const platform = prompt(
        'Choose a platform to share:\n\n1. Twitter\n2. Facebook\n3. WhatsApp\n4. Email\n\nOr just copy the joke text!',
        '1'
    );
    
    if (!platform) return;
    
    switch (platform) {
        case '1':
            window.open(shareOptions['Twitter'], '_blank');
            break;
        case '2':
            window.open(shareOptions['Facebook'], '_blank');
            break;
        case '3':
            window.open(shareOptions['WhatsApp'], '_blank');
            break;
        case '4':
            window.open(shareOptions['Email']);
            break;
        default:
            copyJoke();
    }
}

/**
 * Add joke to history
 */
function addToHistory(joke) {
    let jokeText = '';
    
    if (joke.type === 'single') {
        jokeText = joke.joke;
    } else {
        jokeText = `${joke.setup} / ${joke.delivery}`;
    }
    
    jokeHistory.unshift({
        text: jokeText,
        timestamp: new Date().toLocaleTimeString()
    });
    
    // Keep only the last MAX_HISTORY jokes
    if (jokeHistory.length > MAX_HISTORY) {
        jokeHistory.pop();
    }
    
    updateHistoryDisplay();
}

/**
 * Update history display
 */
function updateHistoryDisplay() {
    if (jokeHistory.length === 0) {
        historyContainer.innerHTML = '<p class="empty-history">No jokes loaded yet</p>';
        return;
    }
    
    historyContainer.innerHTML = jokeHistory
        .map((joke, index) => `
            <div class="history-item" title="Click to load this joke">
                <strong>#${jokeHistory.length - index}</strong> (${joke.timestamp})<br>
                <small>${joke.text.substring(0, 50)}${joke.text.length > 50 ? '...' : ''}</small>
            </div>
        `)
        .join('');
}

/**
 * Show loading spinner
 */
function showLoading(show) {
    if (show) {
        loadingSpinner.style.display = 'flex';
        getJokeBtn.disabled = true;
    } else {
        loadingSpinner.style.display = 'none';
        getJokeBtn.disabled = false;
    }
}

/**
 * Show error message
 */
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.style.display = 'block';
}

/**
 * Clear error message
 */
function clearError() {
    errorMessage.textContent = '';
    errorMessage.style.display = 'none';
}

/**
 * Category mapping for API
 */
const categoryMap = {
    'any': 'Any',
    'general': 'General',
    'programming': 'Programming',
    'knock-knock': 'Knock-knock'
};

// Initialize on page load
console.log('✨ Joke Generator loaded successfully!');
console.log('Using JokeAPI: v2.jokeapi.dev');
