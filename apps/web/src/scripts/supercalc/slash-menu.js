import { SC_SLASH } from './commands';
import { escHtml } from './format';

export function setupSlashMenu(input, opts) {
  const autoResize = opts.autoResize;
  const slashEl = document.createElement('div');
  slashEl.className = 'sc-slash-menu';
  slashEl.style.display = 'none';
  const inputWrap = input.closest('.sc-input-wrap');
  if (inputWrap) inputWrap.appendChild(slashEl);

  const slash = { isOpen: false, start: 0, items: [], header: '', active: -1 };

  function slashItemsFor(query) {
    const q = (query || '').trim().toLowerCase();
    const tok = q.split(/\s+/)[0] || '';
    let cat = null;
    if (tok)
      cat = SC_SLASH.find(function (c) {
        return c.alias.indexOf(tok) !== -1;
      });
    if (cat) {
      const rest = q.slice(tok.length).trim();
      const cmds = rest
        ? cat.commands.filter(function (x) {
            return (x.cmd + ' ' + x.desc).toLowerCase().indexOf(rest) !== -1;
          })
        : cat.commands;
      return {
        header: cat.label,
        items: cmds.map(function (x) {
          return { kind: 'cmd', title: x.cmd, sub: x.desc, insert: x.cmd };
        }),
      };
    }
    const catMatch = SC_SLASH.filter(function (c) {
      return (
        c.alias.some(function (a) {
          return a.indexOf(tok) === 0;
        }) || c.label.toLowerCase().indexOf(tok) !== -1
      );
    });
    if (catMatch.length) {
      return {
        header: 'Danh mục lệnh',
        items: catMatch.map(function (c) {
          return {
            kind: 'cat',
            title: c.label,
            sub: '/' + c.alias[0],
            insert: '/' + c.alias[0] + ' ',
          };
        }),
      };
    }
    const out = [];
    SC_SLASH.forEach(function (c) {
      c.commands.forEach(function (x) {
        if ((x.cmd + ' ' + x.desc + ' ' + c.label).toLowerCase().indexOf(q) !== -1) {
          out.push({ kind: 'cmd', title: x.cmd, sub: c.label + ' — ' + x.desc, insert: x.cmd });
        }
      });
    });
    return { header: 'Kết quả', items: out };
  }

  function slashRender() {
    if (slash.items.length === 0) {
      slashEl.style.display = 'none';
      return;
    }
    if (slash.active < 0) slash.active = 0;
    if (slash.active >= slash.items.length) slash.active = slash.items.length - 1;
    let html = '<div class="sc-slash-head">' + escHtml(slash.header) + '</div>';
    slash.items.forEach(function (it, i) {
      const cls = i === slash.active ? 'sc-slash-item is-active' : 'sc-slash-item';
      const left =
        it.kind === 'cmd'
          ? '<code>' + escHtml(it.title) + '</code>'
          : '<span class="sc-slash-cat-title">' + escHtml(it.title) + '</span>';
      const right = it.sub ? '<span class="sc-slash-sub">' + escHtml(it.sub) + '</span>' : '';
      html += '<div class="' + cls + '" data-i="' + i + '">' + left + right + '</div>';
    });
    slashEl.innerHTML = html;
    slashEl.style.display = 'block';
  }

  function slashRefresh() {
    const text = input.value;
    const idx = text.lastIndexOf('/');
    if (idx < 0 || (idx > 0 && text[idx - 1] !== '\\n')) {
      slashClose();
      return;
    }
    slash.start = idx;
    const res = slashItemsFor(text.slice(idx + 1));
    slash.items = res.items || [];
    slash.header = res.header || '';
    slash.isOpen = slash.items.length > 0;
    slash.active = 0;
    slashRender();
  }

  function slashSelect() {
    const it = slash.items[slash.active];
    if (!it) {
      slashClose();
      return;
    }
    input.value = input.value.slice(0, slash.start) + it.insert;
    if (it.kind === 'cat') {
      slashRefresh();
    } else {
      slashClose();
    }
    autoResize();
    input.focus();
  }

  function slashMove(dir) {
    if (!slash.isOpen || slash.items.length === 0) return;
    slash.active = (slash.active + dir + slash.items.length) % slash.items.length;
    slashRender();
  }

  function slashClose() {
    slash.isOpen = false;
    slash.items = [];
    slash.active = -1;
    slashEl.style.display = 'none';
  }

  input.addEventListener('input', slashRefresh);

  slashEl.addEventListener('mousedown', function (e) {
    e.preventDefault();
    const it = e.target.closest('.sc-slash-item');
    if (!it) return;
    slash.active = parseInt(it.dataset.i, 10);
    slashSelect();
  });
  slashEl.addEventListener('mousemove', function (e) {
    const it = e.target.closest('.sc-slash-item');
    if (it && parseInt(it.dataset.i, 10) !== slash.active) {
      slash.active = parseInt(it.dataset.i, 10);
      slashRender();
    }
  });
  document.addEventListener('click', function (e) {
    if (slash.isOpen && !slashEl.contains(e.target) && e.target !== input) slashClose();
  });

  function onKeyDown(e) {
    if (!slash.isOpen) return false;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      slashMove(1);
      return true;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      slashMove(-1);
      return true;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      slashSelect();
      return true;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      slashSelect();
      return true;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      slashClose();
      return true;
    }
    return false;
  }

  return { onKeyDown, close: slashClose };
}
