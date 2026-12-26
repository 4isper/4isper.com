(() => {
  const sections = [...document.querySelectorAll('main section[id]')];
  const langLinks = document.querySelectorAll('.lang a');

  const sectionAtScroll = () => {
    const doc = document.documentElement;
    const atBottom = window.scrollY > 0 && window.scrollY + window.innerHeight >= doc.scrollHeight - 2;
    if (atBottom) return sections[sections.length - 1]?.id ?? '';

    const probe = window.scrollY + 90;
    let current = '';
    for (const section of sections) {
      if (section.getBoundingClientRect().top + window.scrollY <= probe) current = section.id;
    }
    return current;
  };

  for (const link of langLinks) {
    const base = link.getAttribute('href');
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const section = sectionAtScroll();
      window.location.href = base + (section ? '#' + section : '');
    });
  }
})();
