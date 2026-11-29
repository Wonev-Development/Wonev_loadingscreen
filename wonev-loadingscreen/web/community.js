(() => {
    const community = document.querySelector('.community');
    const byId = id => document.getElementById(id);
    document.querySelector('.top-left h1').textContent = CONFIG.serverName;
    function element(tag, className, value) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (value !== undefined) node.textContent = String(value);
        return node;
    }
    function panel(id, options, render) {
        const section = byId(id + 'Panel');
        if (!options.enabled) return;
        section.hidden = false;
        community.hidden = false;
        const button = section.querySelector('button');
        const content = byId(id + 'Content');
        function setOpen(open) {
            content.hidden = !open;
            button.setAttribute('aria-expanded', String(open));
        }
        render();
        setOpen(Boolean(options.defaultOpen));
        button.addEventListener('click', () => setOpen(content.hidden));
    }
    panel('updates', CONFIG.updates, () => {
        const list = byId('updatesList');
        for (const item of CONFIG.updates.items) {
            const card = element('article', 'update-card');
            const meta = element('div', 'update-meta');
            meta.append(element('span', 'update-version', item.version || 'NEWS'), element('time', '', item.date || ''));
            card.append(meta, element('h3', '', item.title || ''), element('p', '', item.description || ''));
            list.append(card);
        }
        if (!list.children.length) list.append(element('p', 'empty-state', 'Henüz güncelleme yok.'));
    });
    panel('team', CONFIG.team, () => {
        const list = byId('teamList');
        for (const member of CONFIG.team.members) {
            const card = element('article', 'team-card');
            const avatar = element('div', 'team-avatar', String(member.name || '?').trim().split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase());
            if (member.photo) {
                const img = element('img');
                img.alt = '';
                img.addEventListener('error', () => img.remove(), { once: true });
                img.src = member.photo;
                avatar.append(img);
            }
            const info = element('div', 'team-info');
            info.append(element('strong', '', member.name || '—'), element('span', 'team-role', member.role || 'Team'));
            card.append(avatar, info);
            list.append(card);
        }
        if (!list.children.length) list.append(element('p', 'empty-state', 'Henüz ekip üyesi yok.'));
    });
})();
