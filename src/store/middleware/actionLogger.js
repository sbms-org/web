import logger from '../../utils/logger';

const actionLogger = () => (next) => (action) => {
  const { type, payload, meta } = action;
  const status = type.split('/').pop();

  if (status === 'pending') {
    logger.action(type, payload, '…');
  } else if (status === 'fulfilled') {
    logger.action(type, payload, '✓');
  } else if (status === 'rejected') {
    logger.action(type, payload, '✗');
  } else {
    logger.debug(`[ACTION] ${type}`, payload);
  }

  return next(action);
};

export default actionLogger;
