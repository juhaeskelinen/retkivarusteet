// The widths that the columns of the list have been dragged to. They are kept in the browser, so that the
// list looks the same the next time the page is opened.

const storageKey = 'retkivarusteet.columnWidths';

/** The width in pixels of each resized column, by the id of the column. */
export type ColumnWidths = Record<string, number>;

export function readColumnWidths(): ColumnWidths {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    if (stored === null || typeof stored !== 'object') return {};
    const widths: ColumnWidths = {};
    for (const [column, width] of Object.entries(stored)) {
      if (typeof width === 'number' && Number.isFinite(width) && width > 0) widths[column] = width;
    }
    return widths;
  } catch {
    return {};
  }
}

export function saveColumnWidths(widths: ColumnWidths): void {
  try {
    if (Object.keys(widths).length) localStorage.setItem(storageKey, JSON.stringify(widths));
    else localStorage.removeItem(storageKey);
  } catch {
    // The browser does not let the page store anything: the widths last until the page is loaded again.
  }
}
