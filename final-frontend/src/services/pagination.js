import { api, params } from './api';

// One instance per list. Freeze the submitted filters for both reads.
export function pagedList(url) {
  let applied;
  let sequence = 0;
  return async (filters, page, active = () => true) => {
    const request = ++sequence;
    const current = () => request === sequence && active();
    const query = filters === null ? applied : params(filters);
    if (query !== applied) page = 1;
    const read = () => api(url + '?' + query + '&page=' + page);
    try {
      let result = await read();
      if (!current()) return;
      if (page > result.pagination?.total_pages) {
        page = result.pagination.total_pages;
        result = await read();
        if (!current()) return;
        if (page > result.pagination.total_pages)
          throw Error('Danh sách vừa thay đổi. Vui lòng thử lại.');
      }
      applied = query;
      return result;
    } catch (e) {
      if (current()) throw e;
    }
  };
}
