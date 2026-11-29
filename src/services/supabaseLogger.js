import logger from '../utils/logger';

const OPERATIONS = ['select', 'insert', 'update', 'delete', 'upsert'];
const QBUILDER_PROPS = new Set(['then', 'select', 'insert', 'update', 'delete', 'upsert', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'like', 'ilike', 'is', 'in', 'contains', 'containedBy', 'rangeLt', 'rangeGt', 'rangeGte', 'rangeLte', 'rangeAdjacent', 'overlaps', 'textSearch', 'not', 'filter', 'match', 'or', 'order', 'limit', 'offset', 'range', 'abortSignal', 'single', 'maybeSingle', 'csv', 'csvFilter', 'url']);

function formatPayload(p) {
  if (!p) return p;
  if (Array.isArray(p) && p.length === 1) {
    const obj = { ...p[0] };
    if (obj.images) obj.images = `[${obj.images.length} items]`;
    if (obj.description) obj.description = obj.description.length > 50 ? obj.description.slice(0, 50) + '…' : obj.description;
    return obj;
  }
  return p;
}

export function withSupabaseLogging(supabase) {
  if (import.meta.env.VITE_LOG_LEVEL === 'silent') return supabase;

  const origFrom = supabase.from.bind(supabase);

  supabase.from = (table) => {
    const qb = origFrom(table);
    let operation = '';
    let payload = null;
    let opStart = 0;

    return new Proxy(qb, {
      get(target, prop) {
        if (prop === 'then') {
          return (resolve, reject) => {
            const promise = target.then(
              (val) => {
                if (val && typeof val === 'object' && 'error' in val) {
                  if (val.error) {
                    logger.api(operation || prop, table, payload, val.error, performance.now() - opStart);
                  } else {
                    logger.api(operation || 'select', table, payload, `[${val.data?.length || 1} rows]`, performance.now() - opStart);
                  }
                }
                return val;
              },
              (err) => {
                logger.api(operation || prop, table, payload, err, performance.now() - opStart);
                throw err;
              }
            );
            if (resolve) promise.then(resolve, reject);
            return promise;
          };
        }

        if (OPERATIONS.includes(prop)) {
          return (...args) => {
            operation = prop;
            payload = formatPayload(args[0]);
            opStart = performance.now();
            const result = target[prop](...args);
            return result;
          };
        }

        if (typeof target[prop] === 'function') {
          return (...args) => {
            const result = target[prop](...args);
            return result;
          };
        }

        return target[prop];
      }
    });
  };

  return supabase;
}
