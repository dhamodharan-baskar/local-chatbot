// Keyboard-friendly suggestion list shown above the prompt. Used for "/" commands and "@" files.

/** Items are { label, description, pick }. The input keeps focus while the menu is open. */
function createMenu(container, input) {
  let items = [];
  let active = 0;

  function highlight(index) {
    active = (index + items.length) % items.length;
    [...container.children].forEach((el, i) => el.setAttribute('aria-selected', String(i === active)));
    container.children[active].scrollIntoView({ block: 'nearest' });
    input.setAttribute('aria-activedescendant', container.children[active].id);
  }

  function hide() {
    items = [];
    container.hidden = true;
    container.replaceChildren();
    input.removeAttribute('aria-activedescendant');
  }

  function pick(item) {
    hide();
    item.pick();
  }

  function show(newItems) {
    if (newItems.length === 0) return hide();
    items = newItems;
    container.replaceChildren(...items.map((item, i) => {
      const option = document.createElement('div');
      option.id = 'menu-option-' + i;
      option.className = 'menu-option';
      option.setAttribute('role', 'option');
      const label = document.createElement('span');
      label.textContent = item.label;
      const description = document.createElement('span');
      description.className = 'menu-description';
      description.textContent = item.description;
      option.append(label, description);
      // mousedown would move focus out of the input and close the menu before the click.
      option.addEventListener('mousedown', e => e.preventDefault());
      option.addEventListener('click', () => pick(item));
      return option;
    }));
    container.hidden = false;
    highlight(0);
  }

  /** Returns true when the key was used by the menu. */
  function handleKey(e) {
    if (container.hidden) return false;
    if (e.key === 'ArrowDown') highlight(active + 1);
    else if (e.key === 'ArrowUp') highlight(active - 1);
    else if (e.key === 'Escape') hide();
    else if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) pick(items[active]);
    else return false;
    e.preventDefault();
    return true;
  }

  return { show, hide, handleKey };
}
