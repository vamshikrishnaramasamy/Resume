const clock = document.querySelector('#clock');
const localTime = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
});
function updateClock() { clock.textContent = localTime.format(new Date()); }
updateClock();
setInterval(updateClock, 15000);

// Hold Alt to see the alternate captions.
document.querySelectorAll('[data-alt]').forEach(element => {
    const original = [...element.childNodes];
    const restore = () => element.replaceChildren(...original);
    window.addEventListener('keydown', e => {
        if (e.key === 'Alt' && !e.repeat) element.textContent = element.dataset.alt;
    });
    window.addEventListener('keyup', e => { if (e.key === 'Alt') restore(); });
    window.addEventListener('blur', restore);
});

// This demo only looks up strings. No commands leave the browser.
const input = document.querySelector('#terminal-input');
const log = document.querySelector('.terminal-history');
const layers = [...document.querySelectorAll('.layers button')];
const responses = new Map([
    ['software', 'Apps: SwiftUI, Java\nWeb services: Python, Flask, Node.js'],
    ['ai', 'Edge hardware: Raspberry Pi\nLocal model runner: Ollama'],
    ['infra', 'Hosts: Linux, Proxmox, VPS\nContainers: Docker'],
    ['status', '12 simulated services running'],
    ['uptime', '18 days, 04:12'],
    ['ls', 'api/  ollama/  portfolio/  proxy/  backups/'],
    ['help', 'software  ai  infra  status  uptime  ls  clear']
]);
function execute(command) {
    if (!command) return;
    if (command === 'clear') {
        log.replaceChildren();
        return;
    }
    const index = layers.findIndex(button => button.dataset.command === command);
    if (index >= 0) {
        layers.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
        document.querySelector('.lab').dataset.active = index;
    }
    const entry = document.createElement('div');
    const prompt = document.createElement('b');
    prompt.textContent = '$ ' + command;
    entry.append(prompt, responses.get(command) ?? 'Unknown command. Type help for options.');
    log.append(entry);
    if (log.children.length > 20) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
}
layers.forEach(button => button.onclick = () => execute(button.dataset.command));
document.querySelector('.terminal-command').onsubmit = event => {
    event.preventDefault();
    execute(input.value.trim().toLowerCase());
    input.value = '';
    input.focus();
};
execute('software');

// Keep the project list readable before enhancement or with scripts disabled.
const projects = [...document.querySelectorAll('.project')];
const choices = [...document.querySelectorAll('.project-index button')];
let current = 0;
function selectProject(index) {
    current = (index + projects.length) % projects.length;
    projects.forEach((project, i) => {
        project.hidden = i !== current;
        choices[i].setAttribute('aria-pressed', i === current);
    });
}
selectProject(0);
document.querySelector('.projects').setAttribute('aria-live', 'polite');
choices.forEach((choice, i) => choice.onclick = () => selectProject(i));
document.querySelector('#previous').onclick = () => selectProject(current - 1);
document.querySelector('#next-project').onclick = () => selectProject(current + 1);
const work = document.querySelector('#work');
work.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        selectProject(current + (event.key === 'ArrowRight' ? 1 : -1));
        choices[current].focus({preventScroll:true});
    }
});
let start;
work.addEventListener('touchstart', event => { start = event.touches[0]; }, {passive:true});
work.addEventListener('touchend', event => {
    if (!start) return;
    const dx = start.clientX - event.changedTouches[0].clientX;
    const dy = start.clientY - event.changedTouches[0].clientY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.7) selectProject(current + Math.sign(dx));
    start = null;
});

const dialog = document.querySelector('#photo-dialog');
document.querySelectorAll('[data-photo]').forEach(button => {
    button.onclick = () => {
        dialog.querySelector('img').src = 'images/' + button.dataset.photo + '.png';
        dialog.querySelector('figcaption').textContent = button.dataset.description;
        dialog.showModal();
    };
});
dialog.querySelector('button').onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };

const copy = document.querySelector('#copy-email');
copy.onclick = async () => {
    const address = document.querySelector('.email-line a');
    try {
        await navigator.clipboard.writeText(address.textContent);
        copy.textContent = 'Copied';
    } catch {
        window.getSelection().selectAllChildren(address);
        copy.textContent = 'Email selected';
    }
    setTimeout(() => copy.textContent = 'Copy email', 2000);
};

const root = document.documentElement;
const motion = document.querySelector('#motion-toggle');
const dock = document.createElement('button');
dock.className = 'motion-dock';
document.body.append(dock);
function showDock() {
    dock.hidden = document.querySelector('#research').getBoundingClientRect().top > 80;
}
function syncDock() {
    dock.setAttribute('aria-label', motion.querySelector('span').textContent);
    dock.setAttribute('aria-pressed', motion.getAttribute('aria-pressed'));
    dock.replaceChildren(motion.querySelector('svg').cloneNode(true));
    showDock();
}
dock.onclick = () => motion.click();
new MutationObserver(syncDock).observe(motion, {attributes:true});
addEventListener('scroll',showDock,{passive:true});
syncDock();
