const {
  getFrameStartEnd,
  createPageChooser,
  createPageChooserChild,
  addKeyHandlerToDocument,
  changePageTo,
} = require('../src/pagination-utils.js');

function makeTable(overrides = {}) {
  return {
    pagination: {
      active: true,
      currentPage: 1,
      totalPages: 5,
      ...overrides.pagination,
    },
    elements: {
      pageChooser: document.createElement('div'),
      ...overrides.elements,
    },
    serializeLinkOptions: jest.fn(),
    redrawData: jest.fn(),
  };
}

describe('pagination-utils', () => {
  describe('getFrameStartEnd', () => {
    test('returns full range when totalPages < 5', () => {
      expect(getFrameStartEnd(1, 1)).toEqual({ start: 1, end: 1 });
      expect(getFrameStartEnd(2, 3)).toEqual({ start: 1, end: 3 });
      expect(getFrameStartEnd(4, 4)).toEqual({ start: 1, end: 4 });
    });

    test('clamps window to start for first two pages', () => {
      expect(getFrameStartEnd(1, 10)).toEqual({ start: 1, end: 5 });
      expect(getFrameStartEnd(2, 10)).toEqual({ start: 1, end: 5 });
    });

    test('centers a 5-page window around middle pages', () => {
      expect(getFrameStartEnd(5, 10)).toEqual({ start: 3, end: 7 });
      expect(getFrameStartEnd(6, 10)).toEqual({ start: 4, end: 8 });
    });

    test('clamps window to end for last two pages', () => {
      expect(getFrameStartEnd(9, 10)).toEqual({ start: 6, end: 10 });
      expect(getFrameStartEnd(10, 10)).toEqual({ start: 6, end: 10 });
    });
  });

  describe('changePageTo', () => {
    test('updates currentPage, serializes options, and redraws data', () => {
      const table = makeTable({ pagination: { currentPage: 2, totalPages: 5 } });

      changePageTo(table, 4);

      expect(table.pagination.currentPage).toBe(4);
      expect(table.serializeLinkOptions).toHaveBeenCalledTimes(1);
      expect(table.redrawData).toHaveBeenCalledTimes(1);
    });
  });

  describe('createPageChooserChild', () => {
    test('marks active page without attaching click handler', () => {
      const table = makeTable();
      const el = createPageChooserChild('1', table, 1, true, false);

      expect(el.innerHTML).toBe('1');
      expect(el.classList.contains('page-change')).toBe(true);
      expect(el.classList.contains('wgt-pagination')).toBe(true);
      expect(el.classList.contains('active-page')).toBe(true);

      el.click();
      expect(table.redrawData).not.toHaveBeenCalled();
    });

    test('marks disabled button without attaching click handler', () => {
      const table = makeTable();
      const el = createPageChooserChild('<', table, 0, false, true);

      expect(el.classList.contains('page-change-disabled')).toBe(true);

      el.click();
      expect(table.redrawData).not.toHaveBeenCalled();
    });

    test('changes page when an enabled button is clicked', () => {
      const table = makeTable({ pagination: { currentPage: 1, totalPages: 5 } });
      const el = createPageChooserChild('3', table, 3, false, false);

      el.click();
      expect(table.pagination.currentPage).toBe(3);
      expect(table.serializeLinkOptions).toHaveBeenCalledTimes(1);
      expect(table.redrawData).toHaveBeenCalledTimes(1);
    });
  });

  describe('createPageChooser', () => {
    test('returns empty div when pagination is inactive', () => {
      const table = makeTable({ pagination: { active: false, currentPage: 1, totalPages: 5 } });
      const el = createPageChooser(table);

      expect(el.classList.contains('page-chooser')).toBe(false);
      expect(el.children).toHaveLength(0);
    });

    test('disables backward buttons on first page and renders active page', () => {
      const table = makeTable({ pagination: { active: true, currentPage: 1, totalPages: 3 } });
      const el = createPageChooser(table);
      const children = Array.from(el.children);

      expect(el.classList.contains('page-chooser')).toBe(true);
      expect(children.map((c) => c.textContent)).toEqual(['<<', '<', '1', '2', '3', '>', '>>']);
      expect(children[0].classList.contains('page-change-disabled')).toBe(true);
      expect(children[1].classList.contains('page-change-disabled')).toBe(true);
      expect(children[2].classList.contains('active-page')).toBe(true);
      expect(children[5].classList.contains('page-change-disabled')).toBe(false);
      expect(children[6].classList.contains('page-change-disabled')).toBe(false);
    });

    test('disables forward buttons on last page and windows around middle page', () => {
      const lastTable = makeTable({ pagination: { active: true, currentPage: 3, totalPages: 3 } });
      const lastChildren = Array.from(createPageChooser(lastTable).children);
      expect(lastChildren[5].classList.contains('page-change-disabled')).toBe(true);
      expect(lastChildren[6].classList.contains('page-change-disabled')).toBe(true);
      expect(lastChildren[4].classList.contains('active-page')).toBe(true);

      const midTable = makeTable({ pagination: { active: true, currentPage: 5, totalPages: 10 } });
      const midChildren = Array.from(createPageChooser(midTable).children);
      expect(midChildren.map((c) => c.textContent)).toEqual([
        '<<', '<', '3', '4', '5', '6', '7', '>', '>>',
      ]);
      expect(midChildren[4].classList.contains('active-page')).toBe(true);
    });
  });

  describe('addKeyHandlerToDocument', () => {
    test('selects pageChooser on click and handles left/right arrow keys', () => {
      const table = makeTable({ pagination: { active: true, currentPage: 2, totalPages: 3 } });
      const child = document.createElement('span');
      table.elements.pageChooser.appendChild(child);
      document.body.appendChild(table.elements.pageChooser);

      addKeyHandlerToDocument(table);
      child.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(table.elements.pageChooser.classList.contains('selected')).toBe(true);

      document.dispatchEvent(new KeyboardEvent('keyup', { keyCode: 39 }));
      expect(table.pagination.currentPage).toBe(3);

      // Right arrow on last page stays clamped at totalPages.
      document.dispatchEvent(new KeyboardEvent('keyup', { keyCode: 39 }));
      expect(table.pagination.currentPage).toBe(3);

      document.dispatchEvent(new KeyboardEvent('keyup', { keyCode: 37 }));
      expect(table.pagination.currentPage).toBe(2);

      // Clicking outside clears selection.
      document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(table.elements.pageChooser.classList.contains('selected')).toBe(false);

      table.elements.pageChooser.remove();
    });
  });
});
