// youtube-subscriptions-exporter.js
(async () => {
    let lastHeight = 0;
    for (let i = 0; i < 60; i++) {
        window.scrollTo(0, document.documentElement.scrollHeight);
        await new Promise(r => setTimeout(r, 600));
        const h = document.documentElement.scrollHeight;
        if (h === lastHeight) break;   // nothing more is loading
        lastHeight = h;
    }

    // Escape a value per CSV rules (commas, quotes, newlines)
    const csv = v => {
        v = (v ?? '').toString();
        return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    };

    const rows = [];
    const seen = new Set();

    for (const r of document.querySelectorAll('ytd-channel-renderer')) {
        // YouTube stores the channel data on the Polymer element's .data property
        const data = r.data || (r.__data && r.__data.data) || {};
        const nav = data.navigationEndpoint || {};

        // UC... id comes from the component data, not from the @handle link
        const channelId =
            data.channelId ||
            (nav.browseEndpoint && nav.browseEndpoint.browseId) || '';

        // @handle URL (relative -> absolute)
        let url =
            (nav.commandMetadata &&
             nav.commandMetadata.webCommandMetadata &&
             nav.commandMetadata.webCommandMetadata.url) || '';
        if (!url) {
            const a = r.querySelector('a#main-link, a');
            url = a ? a.getAttribute('href') : '';
        }
        if (url.startsWith('/')) url = 'https://www.youtube.com' + url;

        // Channel title
        const title =
            (data.title && (data.title.simpleText ||
              (data.title.runs && data.title.runs.map(x => x.text).join('')))) ||
            (r.querySelector('#text') || {}).textContent?.trim() ||
            '';

        // Skip empty ids and duplicates
        if (!channelId || seen.has(channelId)) continue;
        seen.add(channelId);
        rows.push([channelId, url, title]);
    }

    if (rows.length === 0) {
        alert('No channels found. Open the subscriptions page (youtube.com/feed/channels) and run again.');
        return;
    }

    // Build CSV: header + escaped rows
    const header = 'Channel Id,Channel Url,Channel Title';
    const content = [header, ...rows.map(c => c.map(csv).join(','))].join('\n');

    // Trigger download
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'youtube_subscribed_channels.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    console.log(`Exported ${rows.length} channels.`);
})();
